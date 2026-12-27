#!/usr/bin/env python3
"""Builds the TeX files that ship with the app.

  tex/pack.py download                 fetch the pinned Ubuntu packages
  tex/pack.py collect --program PATH   find out which files the templates use
  tex/pack.py build --program PATH     write tex.zip for the Android app

`collect` runs on a developer's computer after a template changed and updates
files.json. `build` only accepts files whose checksum is listed there and whose
license is known, so every build ships exactly the same reviewed files.
"""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = ROOT / "build/tex"
DEBS = WORK / "debs"
TREE = WORK / "tree"
OWN = HERE / "src"
FILES = HERE / "files.json"
ZIP = ROOT / "android/app/src/main/assets/tex.zip"

# Later folders lose when two files have the same name, like in TeX Live
TEXMF = ("usr/share/texlive/texmf-dist", "usr/share/texmf")
SEARCH = (
    "tex/xelatex",
    "tex/latex",
    "tex/generic",
    "tex/plain",
    "fonts/tfm",
    "fonts/opentype",
    "fonts/type1",
    "fonts/map",
    "fonts/enc",
    "fonts/misc",
)


def digest(path, algorithm="sha256"):
    with open(path, "rb") as file:
        return hashlib.file_digest(file, algorithm).hexdigest()


def download():
    DEBS.mkdir(parents=True, exist_ok=True)
    shutil.rmtree(TREE, ignore_errors=True)
    for line in (HERE / "debs.txt").read_text().splitlines():
        checksum, url = line.split()
        deb = DEBS / url.rsplit("/", 1)[1]
        if not deb.exists() or digest(deb, "sha512") != checksum:
            subprocess.run(
                ["curl", "-fsSL", "--retry", "5", "-o", deb, url], check=True
            )
            if digest(deb, "sha512") != checksum:
                sys.exit(f"wrong checksum: {url}")
        subprocess.run(["dpkg-deb", "-x", deb, TREE], check=True)
        print(deb.name)


def license_of(path, licenses):
    """Finds the entry for a file or for the closest folder above it."""
    for candidate in (path, *Path(path).parents):
        if str(candidate) in licenses:
            return licenses[str(candidate)]
    return None


def fill(bundle, sources):
    """Copies {name: path} into one flat folder."""
    shutil.rmtree(bundle, ignore_errors=True)
    bundle.mkdir(parents=True)
    for name, path in sources.items():
        shutil.copyfile(path, bundle / name)


def seal(bundle):
    """The checksum over all files names the format that belongs to them."""
    listing = "".join(
        f"{digest(path)}  {path.name}\n" for path in sorted(bundle.iterdir())
    )
    checksum = hashlib.sha256(listing.encode()).hexdigest()
    (bundle / "SHA256SUM").write_text(checksum)
    return checksum


def collect(program):
    found = {}
    for texmf in TEXMF:
        for folder in SEARCH:
            for parent, _, names in os.walk(TREE / texmf / folder):
                for name in names:
                    found.setdefault(name, Path(parent, name))
    own = {path.name: path for path in OWN.iterdir()}

    bundle = WORK / "everything"
    shutil.rmtree(bundle, ignore_errors=True)
    bundle.mkdir(parents=True)
    for name, path in {**found, **own}.items():
        (bundle / name).symlink_to(path)
    (bundle / "SHA256SUM").write_text("0" * 64)

    output = WORK / "collect"
    shutil.rmtree(output, ignore_errors=True)
    npm = ["npm", "run", "--silent"]
    subprocess.run([*npm, "cases:render"], cwd=ROOT, check=True)
    subprocess.run(
        [*npm, "cases:compile", "--", program, bundle, output / "formats", output],
        cwd=ROOT,
        check=True,
    )
    used = set()
    for trace in output.glob("*.files"):
        used.update(trace.read_text().split("\n"))
    used -= {"", "SHA256SUM", *own}

    files = {}
    for name in sorted(used):
        path = found[name].relative_to(TREE)
        files[name] = {"path": str(path), "sha256": digest(TREE / path)}
    FILES.write_text(json.dumps(files, indent=2) + "\n")
    print(f"{len(files)} files are used")


def build(program):
    licenses = json.loads((HERE / "licenses.json").read_text())
    sources = {path.name: path for path in OWN.iterdir()}
    problems = []
    for name, entry in json.loads(FILES.read_text()).items():
        path = TREE / entry["path"]
        if digest(path) != entry["sha256"]:
            problems.append(f"changed: {name}")
        inside = next(
            entry["path"][len(texmf) + 1 :]
            for texmf in TEXMF
            if entry["path"].startswith(texmf + "/")
        )
        if not license_of(inside, licenses):
            problems.append(f"license unknown: {inside}")
        sources[name] = path
    if problems:
        sys.exit("\n".join(problems))

    pack = WORK / "pack"
    shutil.rmtree(pack, ignore_errors=True)
    fill(pack / "bundle", sources)
    checksum = seal(pack / "bundle")

    # Any document makes the compiler write the format
    probe = WORK / "probe.tex"
    probe.write_text("\\documentclass{article}\\begin{document}x\\end{document}\n")
    subprocess.run(
        [
            program,
            *("--source", probe),
            *("--bundle", pack / "bundle"),
            *("--formats", pack / "formats"),
            *("--output", WORK / "probe.pdf"),
        ],
        check=True,
    )

    ZIP.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(pack.rglob("*")):
            if path.is_file():
                # A fixed date keeps the archive identical between builds
                info = zipfile.ZipInfo(str(path.relative_to(pack)))
                info.compress_type = zipfile.ZIP_DEFLATED
                archive.writestr(info, path.read_bytes(), compresslevel=9)
    # The app compares this with the unpacked version
    ZIP.with_name("tex.version").write_text(digest(ZIP))
    print(f"{ZIP.name}: {ZIP.stat().st_size / 1e6:.1f} MB, bundle {checksum[:12]}")


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("command", choices=("download", "collect", "build"))
    parser.add_argument("--program", type=Path, help="cvset-tex for this computer")
    args = parser.parse_args()
    if args.command == "download":
        return download()
    if not args.program:
        parser.error("--program is needed")
    return {"collect": collect, "build": build}[args.command](args.program.resolve())


if __name__ == "__main__":
    main()

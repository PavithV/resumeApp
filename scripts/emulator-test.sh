#!/usr/bin/env bash
# Tests the app on the connected device or emulator:
#   scripts/emulator-test.sh <folder with the APKs> <output folder>
# Collects PDFs, measurements, screenshots and logcat even when a test fails.
set -uo pipefail

apks="$(realpath "${1:?folder with the APKs}")"
out="${2:?output folder}"
app=org.example.cvset
flows="$(realpath "$(dirname "$0")/../maestro")"
failed=0
mkdir -p "$out/screenshots" "$out/pdf" "$out/app"
out="$(realpath "$out")"

step() {
  echo "== $1"
  shift
  "$@" || { echo "FAILED: $*"; failed=1; }
}

pull() { # local folder, folder inside the app's data, names of files or folders
  local target="$1" source="$2"
  shift 2
  adb exec-out run-as "$app" tar -c -C "$source" "$@" | tar -x -C "$target"
}

instrument() {
  adb shell am instrument -w "$app.test/androidx.test.runner.AndroidJUnitRunner" |
    tee "$out/instrumentation.txt"
  # `am instrument` succeeds even when tests fail
  grep -q '^OK (' "$out/instrumentation.txt"
}

maestro_flow() { # name of a file in maestro/
  maestro test --test-output-dir "$out/screenshots" \
    --format junit --output "$out/screenshots/$1.xml" "$flows/$1.yaml"
  local result=$?
  adb exec-out screencap -p >"$out/screenshots/$1-last.png"
  return "$result"
}

stored_resume() { # what maestro/edit-resume.yaml types has to be in the file
  adb shell "run-as $app sh -c 'cat files/resumes/*.json'" >"$out/edited-resume.json"
  grep -F '"basics":{"name":"Ada Example"}' "$out/edited-resume.json" &&
    grep -F '"work":[{"name":"Example Ltd","highlights":["First point"]}]' "$out/edited-resume.json"
}

adb logcat -c
adb logcat >"$out/logcat.txt" &
logcat=$!

step "Install" adb install -r -t "$apks/app-debug.apk"
step "Install tests" adb install -r -t "$apks/app-debug-androidTest.apk"
step "Compiler tests" instrument
step "Collect PDFs" pull "$out/pdf" files test-output
mv "$out"/pdf/test-output/* "$out/pdf/" && rmdir "$out/pdf/test-output"
step "Create a PDF" maestro_flow create-pdf
step "Collect the PDF of the app" pull "$out/app" cache resume.pdf resume.log
# The app shows testdata/resumes/de/demo.json with template 10
for file in "$out"/app/resume.*; do
  mv "$file" "$out/app/demo-t10.${file##*.}"
done

step "Edit a resume" maestro_flow edit-resume
step "Check the stored resume" stored_resume

# Starts with an empty app, so it has to come after the PDF is collected
step "Manage resumes" maestro_flow manage-resumes
step "Collect the resumes" pull "$out/app" files resumes

kill "$logcat"
exit "$failed"

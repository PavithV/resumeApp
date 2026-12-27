#!/usr/bin/env bash
# Tests the app on the connected device or emulator:
#   scripts/emulator-test.sh <folder with the APKs> <output folder>
# Collects PDFs, measurements, screenshots and logcat even when a test fails.
set -uo pipefail

apks="$(realpath "${1:?folder with the APKs}")"
out="${2:?output folder}"
app=org.example.cvset
flow="$(realpath "$(dirname "$0")/../maestro/create-pdf.yaml")"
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

maestro_flow() {
  maestro test --test-output-dir "$out/screenshots" \
    --format junit --output "$out/screenshots/report.xml" "$flow"
}

adb logcat -c
adb logcat >"$out/logcat.txt" &
logcat=$!

step "Install" adb install -r -t "$apks/app-debug.apk"
step "Install tests" adb install -r -t "$apks/app-debug-androidTest.apk"
step "Compiler tests" instrument
step "Collect PDFs" pull "$out/pdf" files test-output
mv "$out"/pdf/test-output/* "$out/pdf/" && rmdir "$out/pdf/test-output"
step "Whole app" maestro_flow
adb exec-out screencap -p >"$out/screenshots/last.png"
step "Collect the PDF of the app" pull "$out/app" cache resume.pdf resume.log
# The app shows testdata/resumes/de/demo.json with template 10
for file in "$out"/app/resume.*; do
  mv "$file" "$out/app/demo-t10.${file##*.}"
done

kill "$logcat"
exit "$failed"

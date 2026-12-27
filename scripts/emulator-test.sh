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
mkdir -p "$out/screenshots" "$out/pdf"
out="$(realpath "$out")"

step() {
  echo "== $1"
  shift
  "$@" || { echo "FAILED: $*"; failed=1; }
}

pull() { # folder inside the app's data, name of the file or folder
  adb exec-out run-as "$app" tar -c -C "$1" "$2" | tar -x -C "$out/pdf"
}

instrument() {
  adb shell am instrument -w "$app.test/androidx.test.runner.AndroidJUnitRunner" |
    tee "$out/instrumentation.txt"
  # `am instrument` succeeds even when tests fail
  grep -q '^OK (' "$out/instrumentation.txt"
}

maestro_flow() {
  (cd "$out/screenshots" && maestro test --format junit --output report.xml "$flow")
}

adb logcat -c
adb logcat >"$out/logcat.txt" &
logcat=$!

step "Install" adb install -r -t "$apks/app-debug.apk"
step "Install tests" adb install -r -t "$apks/app-debug-androidTest.apk"
step "Compiler tests" instrument
step "Collect PDFs" pull files test-output
mv "$out"/pdf/test-output/* "$out/pdf/" && rmdir "$out/pdf/test-output"
step "Whole app" maestro_flow
adb exec-out screencap -p >"$out/screenshots/last.png"
step "Collect the PDF of the app" pull cache resume.pdf

kill "$logcat"
exit "$failed"

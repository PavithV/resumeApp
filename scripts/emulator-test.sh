#!/usr/bin/env bash
# Tests the app on the connected device or emulator:
#   scripts/emulator-test.sh <folder with the APKs> <output folder>
# Collects PDFs, measurements, screenshots and logcat even when a test fails.
set -uo pipefail

apks="$(realpath "${1:?folder with the APKs}")"
out="${2:?output folder}"
app=org.example.cvset
scripts="$(realpath "$(dirname "$0")")"
flows="$scripts/../maestro"
failed=0
mkdir -p "$out/screenshots" "$out/pdf" "$out/app" "$out/exchange"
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

store_demo() { # testdata/resumes/de/demo.json, as if the user had typed it
  adb shell pm clear "$app"
  npx tsx "$scripts/demo-document.ts" >"$out/demo-document.json" &&
    adb shell "run-as $app sh -c 'mkdir -p files/resumes && cat > files/resumes/demo.json'" \
      <"$out/demo-document.json"
}

collect_pdf() { # the last PDF of the app, under the name of a case
  pull "$out/app" cache resume.pdf resume.log &&
    mv "$out/app/resume.pdf" "$out/app/$1.pdf" &&
    mv "$out/app/resume.log" "$out/app/$1.log"
}

collect_saved_pdf() { # name of the case. The saved file has to be the one of the app.
  adb exec-out cat /sdcard/Download/Demo.pdf >"$out/exchange/$1.pdf" &&
    cmp "$out/exchange/$1.pdf" "$out/app/$1.pdf"
}

collect_export() { # what the user has saved in the folder for downloads
  adb exec-out cat /sdcard/Download/Demo.json >"$out/exported.json" &&
    pull "$out/exchange" files resumes &&
    npx tsx "$scripts/check-export.ts" "$out/exported.json" "$out/exchange/resumes"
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

step "Store a resume" store_demo
step "Create a PDF" maestro_flow create-pdf
step "Collect the PDF" collect_pdf demo-t10

# From the beginning again, see maestro/change-template.yaml
step "Store a resume again" store_demo
step "Change the template, save and share the PDF" maestro_flow save-pdf
step "Collect the new PDF" collect_pdf demo-t12
step "Collect the saved PDF" collect_saved_pdf demo-t12

step "Store a resume for the export" store_demo
step "Export and import" maestro_flow exchange
step "Check the exported and the imported resume" collect_export

step "Licenses and privacy" maestro_flow about

step "Edit a resume" maestro_flow edit-resume
step "Check the stored resume" stored_resume

step "Manage resumes" maestro_flow manage-resumes
step "Collect the resumes" pull "$out/app" files resumes

# Last, because it replaces the app. Its code is shortened, which can break it.
step "Remove the test version" adb uninstall "$app"
step "Install the version for the store" adb install "$apks/store.apk"
step "Use the version for the store" maestro_flow store-version

kill "$logcat"
exit "$failed"

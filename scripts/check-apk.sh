#!/usr/bin/env bash
# Fails when an APK wants to use the internet or has native code that does not
# work with 16 KB memory pages, or when the licenses are missing: scripts/check-apk.sh <apk>...
set -euo pipefail

tools="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
folder="$(mktemp -d)"
trap 'rm -rf "$folder"' EXIT

for apk in "$@"; do
  echo "== $apk ($(du -h "$apk" | cut -f1))"
  permissions="$("$tools/aapt2" dump permissions "$apk")"
  echo "$permissions"
  if grep -q 'android.permission.INTERNET' <<<"$permissions"; then
    echo "The app must work without the INTERNET permission"
    exit 1
  fi

  if ! unzip -p "$apk" assets/public/licenses.json | cmp - "$(dirname "$0")/../public/licenses.json"; then
    echo "The licenses are missing or out of date"
    exit 1
  fi

  rm -rf "${folder:?}/lib"
  unzip -q "$apk" 'lib/*' -d "$folder"
  while read -r library; do
    # The last column of each LOAD segment is its alignment
    alignments="$(readelf -lW "$library" | awk '$1 == "LOAD" { print $NF }' | sort -u)"
    echo "${library#"$folder/"}: $(tr '\n' ' ' <<<"$alignments")"
    for alignment in $alignments; do
      if ((alignment < 16384)); then
        echo "not aligned for 16 KB pages"
        exit 1
      fi
    done
  done < <(find "$folder/lib" -name '*.so')
done

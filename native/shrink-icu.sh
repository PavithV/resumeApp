#!/usr/bin/env bash
# Replaces the 30 MB data library of ICU by one that only knows the names of
# the built-in Unicode converters:
#   native/shrink-icu.sh <libicudata.a> <folder with the ICU tools> <C compiler>
# XeTeX needs the rest only for \XeTeXinputencoding and \XeTeXlinebreaklocale,
# which no template uses. The idea comes from LaTeX Mobile (MIT).
set -euo pipefail

library="$(realpath "${1:?libicudata.a}")"
tools="$(realpath "${2:?folder with icupkg and genccode}")"
compiler="${3:?C compiler for the target}"
objcopy="${OBJCOPY:-llvm-objcopy}"
archiver="${AR:-llvm-ar}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"

"$archiver" x "$library"
object="$(ls ./icudt*_dat.o)" # for example icudt78l_dat.o
name="$(basename "$object" _dat.o)"
"$objcopy" -O binary -j .rodata "$object" "$name.dat"

mkdir small
echo cnvalias.icu >keep.txt
"$tools/icupkg" -x keep.txt -d . "$name.dat"
"$tools/icupkg" -a keep.txt -s . new "small/$name.dat"
# The symbol has no letter for the byte order: icudt78_dat
"$tools/genccode" -a gcc -e "${name%l}" -d . "small/$name.dat"
"$compiler" -c "${name}_dat.S" -o "$object"

"$archiver" rcs small.a "$object"
echo "$(basename "$library"): $(stat -c %s "$library") -> $(stat -c %s small.a) bytes"
# A new file instead of new content, vcpkg may share the old one with its cache
mv -f small.a "$library"

#!/usr/bin/env bash
# Builds the compiler for one Android ABI: native/build-android.sh arm64-v8a|x86_64
# Needs ANDROID_NDK_HOME and VCPKG_ROOT. The build recipe follows LaTeX Mobile
# (MIT, https://github.com/snooplsm/pdf-latex-mobile).
set -euo pipefail
cd "$(dirname "$0")"

abi="${1:?usage: build-android.sh arm64-v8a|x86_64}"
: "${ANDROID_NDK_HOME:?}" "${VCPKG_ROOT:?}"
export VCPKG_ROOT

case "$abi" in
  arm64-v8a) target=aarch64-linux-android triplet=arm64-android ;;
  x86_64) target=x86_64-linux-android triplet=x64-android ;;
  *) echo "unknown ABI $abi" >&2; exit 2 ;;
esac

export VCPKG_OVERLAY_TRIPLETS="$PWD/triplets"
"$VCPKG_ROOT/vcpkg" install --clean-after-build --triplet "$triplet" \
  icu "freetype[core,png,zlib]" graphite2 libpng "fontconfig[core]"

export PATH="$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH"
clang="${target}28-clang"

icu_tools="$(dirname "$(find "$VCPKG_ROOT/installed/x64-linux/tools/icu" -name icupkg)")"
./shrink-icu.sh "$VCPKG_ROOT/installed/$triplet/lib/libicudata.a" "$icu_tools" "$clang"

rustup target add "$target"

# Android 15+ devices may use 16 KB memory pages
flags=(
  -C link-arg=-Wl,-z,max-page-size=16384
  -C link-arg=-Wl,-z,common-page-size=16384
  -C link-arg=-lc++_static
  -C link-arg=-lc++abi
)
env "CARGO_TARGET_$(tr 'a-z-' 'A-Z_' <<<"$target")_LINKER=$clang" \
  TECTONIC_DEP_BACKEND=vcpkg VCPKGRS_TRIPLET="$triplet" \
  CC="$clang" CXX="${clang}++" AR=llvm-ar CXXSTDLIB=c++_static \
  RUSTFLAGS="${flags[*]}" \
  cargo build --locked --release --target "$target"

# Android only unpacks files named lib*.so, programs included
out="../android/app/src/main/jniLibs/$abi"
mkdir -p "$out"
llvm-strip --strip-unneeded -o "$out/libcvsettex.so" \
  "${CARGO_TARGET_DIR:-target}/$target/release/cvset-tex"
ls -l "$out/libcvsettex.so"

llvm-readelf -lW "$out/libcvsettex.so" | awk '
  $1 == "LOAD" { n++; if (strtonum($NF) < 16384) bad = 1 }
  END { if (!n || bad) { print "not aligned for 16 KB pages"; exit 1 } }'
llvm-readelf -d "$out/libcvsettex.so" | grep NEEDED

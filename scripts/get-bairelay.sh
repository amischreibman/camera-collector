#!/usr/bin/env bash
# Downloads the pinned bairelay release for Windows x64 into bin/ and checks its SHA256.
# bairelay (https://github.com/mgc8/bairelay, AGPL-3.0) bridges Reolink battery cameras to RTSP.
set -euo pipefail

VERSION="v1.1.2"
NAME="bairelay-${VERSION}-x86_64-pc-windows-msvc"
SHA256="33bda287fd4e4eefe76276766b70945d5921c217d8abf81def3d1d414a808fbd"
URL="https://github.com/mgc8/bairelay/releases/download/${VERSION}/${NAME}.zip"

cd "$(dirname "$0")/.."
mkdir -p bin
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL -o "$tmp/bairelay.zip" "$URL"
echo "${SHA256}  $tmp/bairelay.zip" | sha256sum -c -
unzip -q "$tmp/bairelay.zip" -d "$tmp/out"
cp "$tmp/out/${NAME}/bairelay.exe" bin/bairelay.exe
echo "bairelay ${VERSION} -> bin/bairelay.exe"

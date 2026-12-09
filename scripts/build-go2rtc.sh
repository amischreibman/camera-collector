#!/usr/bin/env bash
# Builds go2rtc (official v1.9.14 sources) + the go2rtc-xiaomi-control patch, which adds Xiaomi pan/tilt commands.
# Output: bin/go2rtc.exe (Windows x64) and bin/go2rtc for the current OS when GOOS is not set.
# Requires git and Go 1.24+.
#   bash scripts/build-go2rtc.sh            -> Windows x64 (default)
#   TARGET=native bash scripts/build-go2rtc.sh -> this machine's OS/arch (for development)
set -euo pipefail

GO2RTC_VERSION="1.9.14"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PATCH="$ROOT/third_party/go2rtc/go2rtc-xiaomi-control.patch"
OUT="$ROOT/bin"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "Downloading go2rtc v$GO2RTC_VERSION..."
git -c core.autocrlf=false -c advice.detachedHead=false clone --quiet --depth 1 \
  --branch "v$GO2RTC_VERSION" https://github.com/AlexxIT/go2rtc.git "$WORK/go2rtc"

cd "$WORK/go2rtc"
git apply --check "$PATCH"
git apply "$PATCH"

mkdir -p "$OUT"
if [ "${TARGET:-windows}" = "native" ]; then
  name="go2rtc"
  [ "$(go env GOOS)" = "windows" ] && name="go2rtc.exe"
  CGO_ENABLED=0 go build -ldflags "-s -w" -trimpath -o "$OUT/$name" .
else
  CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -ldflags "-s -w" -trimpath -o "$OUT/go2rtc.exe" .
  name="go2rtc.exe"
fi
echo "Built $OUT/$name"

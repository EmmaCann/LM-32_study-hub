#!/bin/bash
set -euo pipefail

if [[ $# != 1 || -e "$1" || "$1" != *.app ]]; then
  echo 'Uso: bash macos/build.sh "/percorso/Study Hub.app" (destinazione nuova)' >&2
  exit 1
fi

project_dir=$(cd "$(dirname "$0")/.." && pwd)
stage=$(mktemp -d /tmp/lm32-macos-build.XXXXXX)
trap 'rm -rf "$stage"' EXIT
bundle="$stage/Study Hub.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources"
cp "$project_dir/macos/Info.plist" "$bundle/Contents/Info.plist"
swift_args=(-O -target "$(uname -m)-apple-macos14.0" -module-cache-path "$stage/swift-cache")
if [[ ${STUDY_HUB_LOCAL_PREVIEW:-0} == 1 ]]; then
  swift_args+=(-D LOCAL_PREVIEW)
  /usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier app.vercel.lm32-study-hub.preview' "$bundle/Contents/Info.plist"
  /usr/libexec/PlistBuddy -c 'Set :CFBundleName Study Hub Anteprima' "$bundle/Contents/Info.plist"
  /usr/libexec/PlistBuddy -c 'Set :CFBundleDisplayName Study Hub Anteprima' "$bundle/Contents/Info.plist"
fi

for size in 128 256 512 1024; do
  sips -z "$size" "$size" "$project_dir/public/study-hub-icon.png" --out "$stage/$size.png" >/dev/null
done
python3 - "$stage" "$bundle/Contents/Resources/StudyHub.icns" <<'PY'
import struct
import sys
from pathlib import Path

source, target = map(Path, sys.argv[1:])
chunks = []
for size, icon_type in [(128, b"ic07"), (256, b"ic08"), (512, b"ic09"), (1024, b"ic10")]:
    image = (source / f"{size}.png").read_bytes()
    chunks.append(struct.pack(">4sI", icon_type, len(image) + 8) + image)
payload = b"".join(chunks)
target.write_bytes(struct.pack(">4sI", b"icns", len(payload) + 8) + payload)
PY

xcrun swiftc "${swift_args[@]}" "$project_dir/macos/StudyHub.swift" -o "$bundle/Contents/MacOS/StudyHub"
plutil -lint "$bundle/Contents/Info.plist"
codesign --force --sign - "$bundle"
codesign --verify --strict "$bundle"
ditto "$bundle" "$1"

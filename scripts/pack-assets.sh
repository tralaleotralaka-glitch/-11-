#!/usr/bin/env bash
# Copies the static launcher into the Android WebView asset directory.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/android/app/src/main/assets/www"

rm -rf "$DEST"
mkdir -p "$DEST"
cp "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$ROOT/sw.js" "$DEST/"
cp -R "$ROOT/css" "$ROOT/js" "$ROOT/assets" "$DEST/"
echo "Packed web app into $DEST"

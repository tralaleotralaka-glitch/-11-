#!/usr/bin/env bash
# Copies the Win11 Launcher into its Android WebView asset directory.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/win11"
DEST="$ROOT/android/win11/src/main/assets/www"

rm -rf "$DEST"
mkdir -p "$DEST"
cp "$SRC/index.html" "$SRC/manifest.webmanifest" "$SRC/sw.js" "$DEST/"
cp -R "$SRC/css" "$SRC/js" "$SRC/assets" "$DEST/"
echo "Packed Win11 Launcher into $DEST"

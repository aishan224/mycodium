#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SVG="$ROOT_DIR/assets/icon.svg"
OUT_DIR="$ROOT_DIR/assets/win32"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

mkdir -p "$OUT_DIR"

# 1. Render crisp PNGs for multi-resolution code.ico
SIZES=(16 24 32 48 64 128 256)
ICO_INPUTS=()
for s in "${SIZES[@]}"; do
  rsvg-convert -w "$s" -h "$s" "$SVG" -o "$TMP_DIR/icon_${s}.png"
  ICO_INPUTS+=("$TMP_DIR/icon_${s}.png")
done
magick "${ICO_INPUTS[@]}" "$OUT_DIR/code.ico"

# 2. Windows Start Menu tiles / fallback window icons
rsvg-convert -w 150 -h 150 "$SVG" -o "$OUT_DIR/code_150x150.png"
rsvg-convert -w 70 -h 70 "$SVG" -o "$OUT_DIR/code_70x70.png"

# High-res master PNG for Inno Setup BMP compositing
rsvg-convert -w 512 -h 512 "$SVG" -o "$TMP_DIR/icon_512.png"

# 3. Inno Setup WizardImageFile (inno-big-*.bmp) — deep midnight panel with centered icon
BIG_SPECS=(
  "100:164:314:116"
  "125:192:386:140"
  "150:246:459:176"
  "175:273:556:200"
  "200:328:604:236"
  "225:355:700:260"
  "250:410:797:296"
)
for spec in "${BIG_SPECS[@]}"; do
  IFS=':' read -r dpi w h icon_sz <<< "$spec"
  magick -size "${w}x${h}" "gradient:#132038-#070C18" \
    \( "$TMP_DIR/icon_512.png" -resize "${icon_sz}x${icon_sz}" \) \
    -gravity center -composite \
    -alpha remove -alpha off -type TrueColor \
    "BMP3:$OUT_DIR/inno-big-${dpi}.bmp"
done

# 4. Inno Setup WizardSmallImageFile (inno-small-*.bmp) — white header background with centered icon
SMALL_SPECS=(
  "100:55:55:47"
  "125:64:68:56"
  "150:83:80:70"
  "175:92:97:80"
  "200:110:106:94"
  "225:119:123:104"
  "250:138:140:122"
)
for spec in "${SMALL_SPECS[@]}"; do
  IFS=':' read -r dpi w h icon_sz <<< "$spec"
  magick -size "${w}x${h}" "xc:#FFFFFF" \
    \( "$TMP_DIR/icon_512.png" -resize "${icon_sz}x${icon_sz}" \) \
    -gravity center -composite \
    -alpha remove -alpha off -type TrueColor \
    "BMP3:$OUT_DIR/inno-small-${dpi}.bmp"
done

echo "Generated Windows icon assets in $OUT_DIR:"
ls -lh "$OUT_DIR"

#!/bin/bash
# Bakes and compresses the kit rooms: tools/bake-rooms.sh [room ...]
# With no arguments, every scene except the office (npm run bake does that one).
set -u
cd "$(dirname "$0")/.."
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
rooms="$*"
[ -z "$rooms" ] && rooms=$(ls tools/blender/scenes/*.py | xargs -n1 basename | sed 's/\.py$//' | grep -v '^office$')
for r in $rooms; do
  out="tools/.cache/bake/$r"
  mkdir -p "$out"
  if ! "$BLENDER" --background --factory-startup --python tools/blender/run.py -- --scene "$r" --mode bake --out "$out" --samples "${SAMPLES:-128}" > "$out/bake.log" 2>&1 || [ ! -f "$out/$r.glb" ]; then
    echo "FAIL bake $r (see $out/bake.log)"; continue
  fi
  if node tools/optimize-room.mjs "$out/$r.glb" "public/assets/room/$r.glb" --tex etc1s > "$out/optimize.log" 2>&1; then
    echo "ok $r $(du -h "public/assets/room/$r.glb" | cut -f1)"
  else
    echo "FAIL optimize $r (see $out/optimize.log)"
  fi
done
echo done

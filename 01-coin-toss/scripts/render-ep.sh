#!/usr/bin/env bash
# usage: scripts/render-ep.sh <CompositionId> <episode-folder>
set -u
comp=$1; ep=$2
L=episodes/$ep/out/render-final.log
rm -rf build && npx remotion bundle --out-dir=build --log=error
date > "$L"
npx remotion render build "$comp" "episodes/$ep/out/$ep.mp4" ${GL:+--gl=$GL} --concurrency=6 --codec=h264 --pixel-format=yuv420p --audio-codec=aac --timeout=240000 --log=error >> "$L" 2>&1
echo "exit=$?" >> "$L"; date >> "$L"

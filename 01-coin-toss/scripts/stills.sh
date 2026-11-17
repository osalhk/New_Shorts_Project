#!/usr/bin/env bash
# Render stills of CartoonExplainer at the given frames from the bundle in ./build
# usage: scripts/stills.sh OUTDIR frame1 frame2 ...
set -e
out=$1; shift
mkdir -p "$out"
for f in "$@"; do
  npx remotion still build CartoonExplainer "$out/f$(printf %04d $f).png" --frame=$f ${GL:+--gl=$GL} --log=error >/dev/null 2>"$out/err-$f.log" || { echo "FAILED frame $f"; head -5 "$out/err-$f.log"; }
  [ -s "$out/err-$f.log" ] || rm -f "$out/err-$f.log"
done

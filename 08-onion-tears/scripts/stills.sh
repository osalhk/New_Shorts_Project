#!/bin/bash
# usage: scripts/stills.sh f1 f2 ...  → out/sheet/fNNNN.jpg + out/sheet-all.jpg (scale 0.4)
cd "$(dirname "$0")/.."
for f in "$@"; do
  npx remotion still build ChocolateDebug "out/sheet/f$(printf %04d $f).jpg" --frame=$f --scale=0.4 --concurrency=1 >/dev/null 2>&1 || echo "fail $f"
done
~/.venv-analysis/bin/python -I scripts/contact_sheet.py out/sheet-all.jpg 6 300 $(for f in "$@"; do echo out/sheet/f$(printf %04d $f).jpg; done)

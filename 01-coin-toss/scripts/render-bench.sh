#!/usr/bin/env bash
# Benchmark Remotion render backends on a fixed heavy frame range of CoinToss.
# usage: scripts/render-bench.sh "label|extra flags" ...
#   e.g. scripts/render-bench.sh "swangle|--gl=swangle" "angle-cft|--gl=angle --chrome-mode=chrome-for-testing"
set -uo pipefail
cd "$(dirname "$0")/.."
RANGE=${RANGE:-680-739}
SCALE=${SCALE:-1}
OUT=${OUT:-out/bench}
mkdir -p "$OUT"
for spec in "$@"; do
  label=${spec%%|*}; flags=${spec#*|}
  start=$(date +%s.%N)
  # shellcheck disable=SC2086
  if npx remotion render build CoinToss "$OUT/$label.mp4" --frames=$RANGE --scale=$SCALE --log=error --props='{"withAudio":false}' $flags >"$OUT/$label.log" 2>&1; then
    end=$(date +%s.%N)
    n=$(( ${RANGE#*-} - ${RANGE%-*} + 1 ))
    awk -v s="$start" -v e="$end" -v n="$n" -v l="$label" 'BEGIN { t = e - s; printf "%-22s %6.1fs  %5.2f fps  (%d frames)\n", l, t, n / t, n }'
  else
    echo "$label FAILED (see $OUT/$label.log)"; tail -3 "$OUT/$label.log"
  fi
done

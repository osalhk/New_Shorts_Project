# 07-infinite-chocolate — The infinite chocolate bar (and why you'd run out)

**Status:** final v1 rendered (blocking approved "no chnages" → polish: MacroHand knife grip, check-grip.ts) — 31.6 s
**Spec:** 1080×1920, 30 fps, 949 frames (31.6 s). Voice: Chris (take-chris-1), Rafi reactions in Callum's voice.

## Compositions
| Id | What |
|----|------|
| `Chocolate` | the short (after blocking) |

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/` plans and journey · `scripts/` pipelines · `src/` code · `public/` assets · `reference/` (gitignored, the user's video)

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts chris take-chris-1 && npx tsx scripts/audio/stt-check.ts take-chris-1
npx tsx scripts/audio/gen-sfx.ts && npx tsx scripts/audio/gen-reactions.ts
npx tsx scripts/audio/build-timeline.ts && npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Checks before a render
```bash
npx tsx scripts/check-grip.ts          # Jo's knife hand: reach, wrist jumps, fingers vs table
npx remotion bundle --out-dir build && scripts/stills.sh 0 99 236 385 560 700 800 900   # contact sheet → out/sheet-all.jpg
```

## Final render
```bash
npx remotion render build Chocolate out/infinite-chocolate.mp4 --concurrency=1
npx tsx scripts/audio/srt.ts out/infinite-chocolate.srt
```

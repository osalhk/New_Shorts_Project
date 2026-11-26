# 07-infinite-chocolate — The infinite chocolate bar (and why you'd run out)

**Status:** audio approved → blocking preview (half-res) awaiting review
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

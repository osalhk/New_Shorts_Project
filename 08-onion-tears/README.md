# 08-onion-tears — Why onions make you cry (Niko vs the onion)

**Status:** final v1 rendered (audio "No changes — approved"; blocking + fair skin "okay")
**Spec:** 1080×1920, 30 fps, 1028 frames (34.3 s). Voices: Niko = Liam, Mira = Sarah, narrator = Callum (ElevenLabs v3, per-line takes).
Re-cut + rebuild of `~/cartoon-explainer` episode `04_onion_interrogation` (60 s) — see `docs/plan.md`.

## Compositions
| Id | What |
|----|------|
| `Onion` | the short (with mix) |
| `OnionDebug` | same, silent (stills) |

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/` plans · `scripts/` pipelines · `src/episodes/onion/` script + timeline + picture · `public/onion/` takes, sfx, mix

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts [lineId ...] && npx tsx scripts/audio/stt-check.ts
npx tsx scripts/audio/gen-sfx.ts
npx tsx scripts/audio/build-timeline.ts && npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Checks before a render
```bash
npx tsc --noEmit -p . && npx remotion bundle --out-dir build && scripts/stills.sh 60 200 232 320 520 700 745 900 990   # → out/sheet-all.jpg
```

## Final render
```bash
npx remotion render build Onion out/onion-tears.mp4 --concurrency=1
npx tsx scripts/audio/srt.ts out/onion-tears.srt
```

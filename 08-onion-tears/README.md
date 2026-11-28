# 08-onion-tears — Why onions make you cry (Niko vs the onion)

**Status:** audio approved ("No changes") → blocking preview (half-res) awaiting approval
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

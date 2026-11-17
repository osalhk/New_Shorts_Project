# 02-pizza-box-fridge — "Make the box shrink"

Pizza box won't fit in the fridge → tear the lid into 4 plates, fold the base into a small wedge that slides in.
**Status:** milestone 1 ✅ audio approved (Liam, `mix-preview.mp3`); milestone 2 — blocking preview. **Spec:** 1080×1920, 30 fps, ~24.5 s (Liam), ElevenLabs v3.

## Audio pipeline
```bash
npx tsx scripts/audio/tts.ts liam take-liam-1       # narration from src/episodes/pizza-box/script.ts (voices: liam/will/chris/matilda/callum)
npx tsx scripts/audio/build-timeline.ts take-liam-1
npx tsx scripts/audio/gen-sfx.ts                   # SFX + music (skips existing)
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```
Docs: `docs/reference-analysis.md`, `docs/plan.md`. Preview: `public/pizza-box/mix-preview.mp3`.

# 02-pizza-box-fridge — "Make the box shrink"

Pizza box won't fit in the fridge → tear the lid into 4 plates, fold the base into a small wedge that slides in.
**Status:** milestone 1 — script + voice + mix ready for approval. **Spec:** 1080×1920, 30 fps, ~28.3 s, Callum v3.

## Audio pipeline
```bash
npx tsx scripts/audio/tts.ts take1-callum          # narration from src/episodes/pizza-box/script.ts
npx tsx scripts/audio/build-timeline.ts take1-callum
npx tsx scripts/audio/gen-sfx.ts                   # SFX + music (skips existing)
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```
Docs: `docs/reference-analysis.md`, `docs/plan.md`. Preview: `public/pizza-box/mix-preview.mp3`.

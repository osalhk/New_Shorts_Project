# 10-grilled-cheese-hotdog — The crispy grilled-cheese hot dog hack

**Status:** audio mix done — awaiting approval (`out/hotdog-audio-mix.mp3`, also `public/hotdog/mix-preview.mp3`)
**Spec:** 1080×1920, 30 fps, 1119 frames (37.3 s). Voices: narrator Liam, Mira = Sarah (ElevenLabs v3, per-line takes, STT word-perfect).
Re-creation of the user's reference (`reference/`, gitignored) with our cartoon cast — see `docs/reference-analysis.md`, `docs/plan.md` (incl. SEO pack).

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/` plans · `scripts/` pipelines · `src/episodes/hotdog/` script + timeline (+ picture, next) · `public/hotdog/` takes, sfx, mix

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts [lineId ...] && npx tsx scripts/audio/stt-check.ts
npx tsx scripts/audio/gen-sfx.ts
npx tsx scripts/audio/build-timeline.ts && npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Next (after audio approval)
Picture: port the 09 cast/rig/hands/collision gate (`src/three`, `src/huhly`, `scripts/check-collisions.ts`), build the
kitchen counter + griddle set and food props, one continuous camera per `docs/plan.md` → stills → half-res blocking.

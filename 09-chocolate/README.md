# 09-chocolate — Win the last chocolate bar with rock-paper-scissors psychology

**Status:** audio mix awaiting approval
**Spec:** 1080×1920, 30 fps, 1222 frames (40.7 s). Voices: narrator Callum, Niko = Liam, Mira = Sarah (ElevenLabs v3, per-line takes).
Re-creation of the user's RPS mind-trick reference (`reference/`, gitignored) — see `docs/reference-analysis.md`, `docs/plan.md` (incl. SEO pack).

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/` plans · `scripts/` pipelines · `src/episodes/rps/` script + timeline + picture · `public/rps/` takes, sfx, mix
- `src/episodes/_onion08/`, `src/ref07/` = code carried over from 08/07 to port from (removed once the picture is built)

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts [lineId ...] && npx tsx scripts/audio/stt-check.ts
npx tsx scripts/audio/gen-sfx.ts
npx tsx scripts/audio/build-timeline.ts && npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

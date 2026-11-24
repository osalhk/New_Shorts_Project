# 06-sheriff-notch — "The sheriff and the tally stick"

A farmer's split tally stick proves the sheriff faked three notches. Centuries later, the same kind of sticks burn down Parliament.
A retelling (our own words) of the user's reference video, with the coin-toss cast: Jo = farmer, Rafi = sheriff.

**Status:** final v1 rendered (blocking approved with "no changes") — `out/sheriff-final.mp4` + `out/sheriff-final.srt` (re-render: `npx remotion render src/index.ts Sheriff out/sheriff-final.mp4 --concurrency=1`; srt: `npx tsx scripts/audio/srt.ts out/sheriff-final.srt`)
**Spec:** 1080×1920, 30 fps, 1900 frames (63.3 s). Voice: `take-chris-3` (Chris, ElevenLabs v3).

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/reference-analysis.md`, `docs/plan.md` · `reference/` (user's video + analysis, gitignored)
- `src/episodes/sheriff/script.ts` (narration, cues, captions = single source of truth) → `timeline.json`
- `scripts/audio/` pipeline · `public/sheriff/` takes, sfx, stems, `mix.wav`, `mix-preview.mp3`

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts chris take-chris-3 && npx tsx scripts/audio/stt-check.ts take-chris-3
npx tsx scripts/audio/build-timeline.ts
npx tsx scripts/audio/gen-sfx.ts && npx tsx scripts/audio/gen-reactions.ts
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

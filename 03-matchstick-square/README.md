# 03-matchstick-square — "Plus into a square"

Four matches make a plus; move one to make a square. Slide the bottom match down one width and the four ends frame a tiny square.
**Status:** ✅ audio approved 2026-11-18 (Callum, `public/matchstick/mix-preview.mp3`); blocking preview `out/blocking-half.mp4` awaiting review.
**Spec:** 1080×1920, 30 fps, 966 frames (32.2 s). Voice: Callum `take-callum-1` (ElevenLabs v3).

## Audio pipeline
```bash
npx tsx scripts/audio/tts.ts callum take-callum-1     # narration from src/episodes/matchstick/script.ts
npx tsx scripts/audio/build-timeline.ts take-callum-1
npx tsx scripts/audio/gen-sfx.ts                      # SFX + music (skips existing)
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Layout
- `docs/plan.md` plan · `docs/reference-transcript.md` the user's reference breakdown
- `scripts/audio/` pipeline · `src/episodes/matchstick/` script, timeline, picture · `public/matchstick/` takes, sfx, mix

## Picture
```bash
npx remotion studio                                   # Matchstick (with audio), MatchstickDebug (frame/word overlay)
npx remotion render Matchstick out/matchstick.mp4 --concurrency=1   # --scale=0.5 for preview (~3 min)
npx tsx scripts/audio/srt.ts out/matchstick.srt
```
Code: `src/episodes/matchstick/` — `layout.ts` (set, match geometry, cast spots), `beats.ts` (all motion, keyed to timeline cues),
`Set.tsx` (room, table, Match, overlay lines), `Matchstick.tsx` (camera path, cast, overlays, captions).

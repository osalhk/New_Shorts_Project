# 01-coin-toss — "The fake coin flip"

A café-table magic trick: Rafi "flips" a coin for Jo, but it only **wobbles**, so gold stays up and Jo
always loses. The short shows a slow-motion ghost real flip (lands silver) beside the actual wobble.

**Status:** approved (3D-cartoon v2).
**Spec:** 1080×1920, 30 fps, 1238 frames (41.27 s). Voice `take4-callum` (ElevenLabs v3, Callum). −14 LUFS.

## Composition
`CoinToss` (registered in `src/Root.tsx`) — one continuous café scene, eased camera glides, captions, full SFX/music mix.

## Run
```bash
npm install
npx remotion studio
npx remotion render CoinToss out/coin-toss.mp4
```

## Layout
- `docs/coin-toss-journey.md` — full story v1 → v2 with top-15 learnings (start here)
- `docs/coin-toss-v2-plan.md` — the merged plan; `docs/archive/` — v1 code snapshot and v2 snapshot
- `src/episodes/coin-toss/` — `script.ts` (cues + captions, single source of truth), `timeline.json`, `trick.ts` (all motion on one trick clock), `CoinToss.tsx` (stage, camera, overlays), `Coin.tsx`, `CafeSet.tsx`
- `src/three/` (cartoon characters, props, stage), `src/huhly/MacroHand.tsx`, `src/lib`, `src/overlay` — shared helpers
- `scripts/coin/` — audio pipeline: TTS, splice, SFX/music gen, timeline, mix, sync + continuity checks
- `scripts/` — `render-ep.sh`, `stills.sh`, `render-bench.sh`, `contact_sheet.py`
- `public/coin-toss/` — voice takes, SFX, stems, final `mix.wav`; `public/fonts/`

## Regenerating audio
```bash
npx tsx scripts/coin/elevenlabs-tts.ts        # needs .env ELEVENLABS_API_KEY
npx tsx scripts/coin/build-timeline.ts
npx tsx scripts/coin/gen-sfx.ts && npx tsx scripts/coin/mix.ts && npx tsx scripts/coin/check-sync.ts
npx tsx scripts/coin/check-continuity.ts
```

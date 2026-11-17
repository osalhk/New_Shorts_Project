# 02-pizza-box-fridge — "Make the box shrink"

Pizza box won't fit in the fridge → tear the lid into 4 plates, fold the base into a small wedge that slides in.
**Status:** milestone 1 ✅ audio approved (Liam, `mix-preview.mp3`); ✅ **Approved 2026-11-18** — `out/pizza-box.mp4` (1080×1920, 24.5 s) + `out/pizza-box.srt`; blocking approved 2026-11-18. **Spec:** 1080×1920, 30 fps, ~24.5 s (Liam), ElevenLabs v3.

## Audio pipeline
```bash
npx tsx scripts/audio/tts.ts liam take-liam-1       # narration from src/episodes/pizza-box/script.ts (voices: liam/will/chris/matilda/callum)
npx tsx scripts/audio/build-timeline.ts take-liam-1
npx tsx scripts/audio/gen-sfx.ts                   # SFX + music (skips existing)
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```
Docs: `docs/reference-analysis.md`, `docs/plan.md`. Preview: `public/pizza-box/mix-preview.mp3`.

## Picture
```bash
npx remotion studio                                   # PizzaBox (with audio), PizzaBoxDebug (frame/word overlay)
npx remotion render PizzaBox out/pizza-box.mp4 --concurrency=1   # full res ≈ 2 m 45 s (--scale=0.5 for preview)
npx tsx scripts/audio/srt.ts out/pizza-box.srt
```
Code: `src/episodes/pizza-box/` — `layout.ts` (set + cue frames), `beats.ts` (all motion, keyed to timeline cues),
`BoxRig.tsx` (hinged box panels, lid quadrants, slices), `Kitchen.tsx`, `PizzaBox.tsx` (camera path, overlays, captions).

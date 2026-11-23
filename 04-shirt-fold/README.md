# 04-shirt-fold — "Fold a shirt in 2 seconds"

Two imaginary lines → pinch the crossing, grip the shoulder, cross over to the hem, uncross → the shirt folds itself in the air → sleeve down, set it over → a neat rectangle.
Re-creation of the user's reference (`samples-video/How To Fold A Shirt In 2 Seconds 😮.mp4`, analysed in `docs/reference-analysis.md`) with our cartoon cast.

**Status:** v2 test (half-res) awaiting approval — `out/shirt-test-v2.mp4` (hook, fist grips, rolling folds, energetic mix). Audio: hook + Liam `take-liam-2` = `take-liam-2h` (STT word-perfect) + Theo reactions + SFX/music, −14.08 LUFS, 41.3 s (1239 f).
**Spec:** 1080×1920, 30 fps, 1239 frames (41.3 s incl. a 3.5 s hook).

## Audio pipeline
```bash
npx tsx scripts/audio/tts.ts liam take-liam-2 0.4     # narration from src/episodes/shirt/script.ts
npx tsx scripts/audio/stt-check.ts take-liam-2        # word-for-word check (scribe_v1)
npx tsx scripts/audio/splice-hook.ts take-liam-2 take-liam-2h   # prepend the hook line to the approved take
npx tsx scripts/audio/build-timeline.ts               # → src/episodes/shirt/timeline.json
npx tsx scripts/audio/gen-sfx.ts                      # SFX + music (skips existing)
npx tsx scripts/audio/gen-reactions.ts                # Theo's "hmm? / huh? / wait… what? / whoa!" (v3 tags, sequential)
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Picture
```bash
npx tsx scripts/check-hands.ts                        # hand/arm health first
npx remotion bundle src/index.ts --out-dir build
npx remotion still build ShirtFoldDebug out/f.jpg --frame=700 --scale=0.4
npx remotion render build ShirtFold out/shirt-test.mp4 --scale=0.5 --concurrency=1   # ≈ 5 fps half-res on the Intel Arc
npx remotion render build ShirtFold out/shirt-fold.mp4 --concurrency=1             # final
npx tsx scripts/audio/srt.ts out/shirt-fold.srt
```
Compositions: `ShirtFold` (with audio), `ShirtFoldDebug` (frame/word/cue overlay).

## Reference analysis (reusable)
`python scripts/analyze-reference.py <video.mp4> <outdir> [audio.wav]` — every frame, 1/3/10 fps grids, cut detection,
optical-flow motion energy (OpenCV OpenCL/GPU), camera pan/zoom/roll per frame, audio onsets. Needs a venv with
`opencv-python numpy pillow` (`../../.venv-analysis`). Extract audio with `npx remotion ffmpeg -i in.mp4 -vn -ac 1 -ar 22050 out.wav`.

## Code
`src/episodes/shirt/` — `layout.ts` (set, shirt dims, cue frames), `cloth.ts` (the fold as a pure function: hinge folds + drape
mappings), `Shirt.tsx` (outline-clipped grid mesh + fabric texture), `beats.ts` (hands keyed to cues, overlay timing),
`acting.ts` (poses, faces, gaze, solved arms), `Set.tsx` (sky, oak table, glow lines), `ShirtFold.tsx` (camera with roll, overlays, captions).

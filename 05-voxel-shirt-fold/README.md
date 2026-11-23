# 05-voxel-shirt-fold — "Fold a T-shirt in two seconds" (voxel world)

The 2-second shirt fold, re-made in an original voxel world lit like shaders: blocky folder with jointed box fingers,
pixel tee, oak-plank table. Absolute rule from the user: **nothing passes through anything**.

**Status:** v2 approved and rendered clean (`out/shirt-v2.mp4` + `.srt`). v3 (toy hands/face, POV + orbit cameras, real-speed replay, full sound pass) rendered as `out/shirt-v3.mp4` but its collision check has OPEN issues — see LEARNINGS.md (2026-11-24 v3 check); fix, re-check, re-render.
**Spec:** 1080×1920, 30 fps, 1066 frames (35.5 s incl. 2.2 s real-speed replay). Voice: Liam `take-liam-1` (ElevenLabs v3, STT word-perfect).

## Audio
```bash
npx tsx scripts/audio/tts.ts liam take-liam-1          # narration from src/episodes/shirt/script.ts
npx tsx scripts/audio/build-timeline.ts                # → src/episodes/shirt/timeline.json
npx tsx scripts/audio/gen-sfx.ts                       # SFX + music (skips existing)
npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Picture
```bash
npx tsx scripts/check-collisions.ts 0 981 1            # gate: cloth/hands/arms/body/table never intersect (~11 min)
npx tsx scripts/check-motion.ts                        # gate: no wrist pops
npx tsx scripts/diag.ts 400 600                        # per-box penetration depths for given frames
npx remotion bundle src/index.ts --out-dir build
npx remotion render build Shirt out/shirt-preview.mp4 --scale=0.5 --concurrency=1
npx remotion render build Shirt out/shirt.mp4 --concurrency=1        # final
npx tsx scripts/audio/srt.ts out/shirt.srt
```
Compositions: `Shirt` (with audio), `ShirtDebug` (frame/word overlay; accepts a `debugCam` prop).

## Code (`src/episodes/shirt/`)
- `layout.ts` — world numbers (table, shirt texels, fold lines A/B/C, crease radii).
- `cloth.ts` — thick sheet + bend-fold chain, lifts, gravity/table contact solve, all keyed to timeline cues.
- `body.ts` — voxel folder, arm IK, box hands, fingertip-target grips, elbow-swivel and grip-roll clearance solvers.
- `Voxel.tsx` — pixel textures, room, table, shirt mesh, guide lines, folder rendering, lights.
- `Shirt.tsx` — camera path, captions, "2 SECONDS" stamp.

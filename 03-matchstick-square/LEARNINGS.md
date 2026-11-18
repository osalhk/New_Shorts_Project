# 03-matchstick-square — learnings

## Journal
- 2026-11-18 — reference — the user supplied a frame-sampled breakdown of a matchstick-puzzle reel (`docs/reference-transcript.md`). It had ~40 jump cuts in 28 s and repeated, out-of-order caption fragments, so it could not be used as a story. We kept only the puzzle (plus → square; slide the bottom match one width to open a tiny centre square) and rebuilt it under LEARNINGS: continuous space, phrase captions, mechanism in a slow macro.
- 2026-11-18 — voice — Callum (puzzle = mystery/trick rule), 2 takes (stability 0.5 / 0.4): 32.2 s vs 31.8 s. Both were word-perfect by ElevenLabs scribe_v1 STT, which is a cheap check on v3 takes before building on them. Picked take 1.
- 2026-11-18 — mix — swells/risers must END on their word: added `endAt` to `place()`. Long continuous foley (the scrape) gets `until` = time to the next cue + fade, so it stops when the motion stops. The soft-onset scrape reads −3 f in check-sync (acceptable: it starts on the motion's anticipation frame).
- 2026-11-18 — mix — music at −26 dB gave a 9.9 dB voice gap; −28 dB → 11.9 dB (target ~12).
- 2026-11-18 — user — approved the Callum mix ("yes") → blocking preview next.
- 2026-11-18 — render — GPU (ANGLE+NVIDIA) stills randomly MISSED the last-drawn meshes (the two vertical matches), and swangle was correct → the screenshot caught a half-finished GPU frame (likely also 02's 'split tiles'). Fix: `scene.onAfterRender = () => gl.getContext().finish()` in Stage.tsx (GpuFinish).
- 2026-11-18 — staging — at scale 1 the cartoon cast dwarfed a 0.28 m match (head ≈ 2× match length) and every lean put a head over the puzzle → cast at `scale={0.7}`, table top 0.62, Theo behind the table, Niko at its right end (beside every front camera). No `sitReach` lean near the puzzle: a leaning head blocked the push-in for ~1 s. IK arms do the reaching.
- 2026-11-18 — staging — a hand pulling the bottom match only reads if the macro is aimed a little low (target z +0.04) so the fingertip enters the bottom of the frame.
- 2026-11-18 — render — half-res blocking, 966 f at concurrency 1 ≈ 3 min (with GpuFinish).

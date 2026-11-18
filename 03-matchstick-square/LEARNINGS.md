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
- 2026-11-18 — user — "fingers, hand gestures and facial expressions want to be more accurate and more enhanced, use the fingers in the coin toss video" → all four hands are now the coin-toss `MacroHand` (jointed capsule fingers + nails). Each is a world transform placed by fingertip FK (`placeTip`), and the arm IK reaches its wrist (`hideHands`). Gestures: point-tap, raised "one", palm-up present, chin-touch, pinch-lift-place, palm-up shrug, fingertip slide, "whoa" palms, "tiny" pinch. New expressions: thinking / amazed / intrigued / frustrated, keyed on almost every line, with eye contact between the characters on the reaction beats.
- 2026-11-18 — hands — a gesture only reads if it faces the lens: aim the raised finger along screen-up for that camera (yaw/pitch toward the camera), not along the character's forward direction. From a high camera, an upright finger foreshortens into a stub.
- 2026-11-18 — hands — HAND_POSES is `Record<string,…>`: spreading it into a typed object loses the keys → list the poses explicitly.
- 2026-11-18 — user — "hands not like animation, it's like a fake look… hands move without arm… movements not smooth… make animation like real" → root causes, found with the new `scripts/check-hands.ts`: (1) Theo's hand was authored 25 cm beyond arm reach (the corner was on the far side of the puzzle), so it floated; (2) every key eased to zero velocity (stop-start); (3) the hand met a square box sleeve with no cuff; (4) the camera also stopped dead at each key.
  Fixes: `solveArm` (same IK as Character.tsx, from the real shoulder incl. lean/breath) clamps the hand to reach, limits wrist bend to 50° vs the forearm, aims contact hands along the forearm with a 0.38 rad flex and re-places the fingertip (6 iterations) → attached + accurate contact. Corner attempt moved to Theo's side. Hand and camera tracks = piecewise-linear path × Gaussian time filter (σ 5.5 f hands, 7 f camera) → continuous velocity, still deterministic. MacroHand sleeve + cuff in shirt colours. Life layer: breathing, head drift, eye saccades every 0.6–1.6 s.
- 2026-11-18 — check — `npx tsx scripts/check-hands.ts` before any render: detach runs, wrist jumps > 2.5 cm/f, jerk, wrist-limit hits. Keep hands.ts/acting.ts free of React imports so node can run it.
- 2026-11-18 — user — v3 "this is good, but try to smooth the hands and try to continue the joints of the hands and enhance the hand gestures more" → Character `smoothArms`: IK arm = tapered open cylinders with ball joints at the shoulder, elbow and wrist, plus a cuff ring (no box seams). The MacroHand's own skin wrist bridges into the cuff, so the hand sleeve is off. Hand σ 6.5 f. Fingers staggered in time (thumb leads, index, then middle/ring/pinky +1.5/3/4.5 f) and get a small independent idle curl drift (damped on contact). New gestures: fingertip traces the plus with the cyan line, palm-up "go on" offer to Theo, finger point at the tiny square on "your square", Theo's pinky→index finger drum while thinking. Fast motifs (tap bob, drum) are layered on AFTER the Gaussian smoothing; smoothing turns them to mush.

## Retro — v4 (Callum, hands rework), 2026-11-18

- **What the user approved / praised** (quotes): audio mix — "yes"; v3 hands rework — "yes this is good"; v4 → final render — "yes".
- **What the user rejected** (quotes → what changed):
  - v2 — "fingers, hand gestures and facial expressions want to be more accurate and more enhanced, use the fingers in the coin toss video" → coin-toss MacroHands, gesture set, new expressions.
  - v2.5 — "hands not like animation… fake look… hands move without arm… not smooth" → shoulder-based arm solve, Gaussian-filtered tracks, sleeves, life layer.
  - v3 — "smooth the hands… continue the joints… enhance the hand gestures more" → `smoothArms` ball-joint limbs, staggered/living fingers, trace/offer/point/drum gestures.
- **What cost the most time** (symptom → root cause → fix):
  - Matches missing at random → GPU frame captured half-drawn → `GpuFinish`.
  - Heads blocking the puzzle → cast at scale 1 is too big for 0.28 m props → CS 0.7, re-staged.
  - Floating hands → targets out of reach, no solver → `solveArm` + `check-hands.ts`.
- **Measured numbers worth keeping:**
  - Callum take 30.4 s + 1.8 s outro = 32.2 s (966 f); mix −14.05 LUFS / −1.1 dBTP, voice 11.9 dB over music.
  - Half-res render ≈ 3 min (concurrency 1); stills at --scale=0.4 ≈ 3–4 s each.
  - Hands HK = 0.14 × CS; arm reach 0.67 × CS; wrist limit 50°; σ 6.5 f hands / 7 f camera.
- **Reusable code produced:**
  - `src/episodes/matchstick/hands.ts`: MacroHand placement, fingertip FK, `solveArm`, smoothed/staggered `track`.
  - `acting.ts`: life layer (breath, saccades), solved actors.
  - `scripts/check-hands.ts`; `Character.tsx` `smoothArms`; `Stage.tsx` `GpuFinish`; `mix.ts` `place({endAt, until})`.
- **Do differently next time:**
  - Start character work from the `character-hands` skill (reach-checked targets, smoothing, joints) instead of discovering it through three rounds of feedback.
  - Size the cast against the props before blocking.
- **Promoted to root LEARNINGS.md:** 15b, 15c, 17a, 19b, 19c (+ `character-hands` skill, playbook/rendering.md, production-pipeline.md).
- 2026-11-18 — render — final full res 966 f at concurrency 1 ≈ 2 m 17 s (GPU + GpuFinish); 1.5 fps review sheet clean (no missing meshes).

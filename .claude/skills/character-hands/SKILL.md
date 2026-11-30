---
name: character-hands
description: Use when a short needs character hands that touch props or gesture (pinch, point, tap, slide, shrug, count, offer) — attaching detailed MacroHands to the cartoon Character IK arms so hands never float, motion stays smooth, and gestures read on camera. Project recipe proven on 01-coin-toss and 03-matchstick-square.
version: 1.0.0
---

# Character hands that look attached and alive

The user's quality bar is "like real animation". These are the failures they called out on 03: hands floating off the arm, stop-start motion, box-seam joints and stiff fingers. Reference implementation: `03-matchstick-square/src/episodes/matchstick/{hands.ts,acting.ts,beats.ts}`, `src/three/Character.tsx` (`smoothArms`), `scripts/check-hands.ts`.

## Rig
- **Hand:** `MacroHand` (src/huhly). Native frame: right hand, back +y, fingers −z, wrist at native `[0,0,0.85]`. Scale `HK = 0.14 × characterScale`. For a left hand, use scale-x −1 and mirror native x in the maths.
- **Arm:** `<Character reach={{L/R: {a: wrist, b: wrist, u: 0}}} hideHands={{L:true,R:true}} smoothArms />`. `smoothArms` draws tapered limbs with ball joints at the shoulder, elbow and wrist, plus a cuff. Render the MacroHand with `sleeve={false}`: its skin wrist runs into the cuff.
- **Author a hand as a world transform** `{pos, yaw, pitch, roll, pose}` (Euler YXZ; pitch > 0 raises the fingers):
  - contact: `placeTip(tipWorld, …)`, using the index-tip FK, which records `tip` for the solver;
  - gesture: `local(character, [x, height, z], …)`, in the character frame.

## Look: match the cast style (04 user rule)
- Style reference: `../sample images for animations/` (clay/vinyl-toy characters). Hands are chunky and soft: each finger is one smooth tapered tube (a sphere at every joint + a cone between), fingers touching at the base, a thick rounded palm, matte skin, tiny nails. No crease, tendon or knuckle-ball decals: they read as a wooden puppet. See `04-shirt-fold/src/huhly/MacroHand.tsx` (v4).
- Faces: rounded eye whites, round dark iris + pupil + two catch-lights, dark upper lid line, thick sculpted brows.
- Grips: contact sits between the thumb pad and the index pad (`pinchN`); solve the thumb pose so the pads meet (`scripts/solve-thumb.ts`). Per-joint shape: `hook`/`ihook` (straight base joint, curled middle/end joints) and thumb `opp`.

## Never float: solve every hand against the real arm (`solveArm`)
1. **Shoulder.** Compute the shoulder exactly as Character.tsx does: torso lean, twist, recoil, hipY, shrug and scale. This includes the "life" layer, so solve after it.
2. **Reach.** If the wrist is beyond 0.96 × (0.33 + 0.34) × scale, slide the hand back toward the shoulder.
3. **Wrist bend.** Limit the bend to 50° from the forearm, rotating the hand about the wrist.
4. **Contact hands.** Aim the fingers along the forearm, flexed 0.38 rad down (slerp 0.8). Put the fingertip back on its target. Iterate 6 times.
5. **Author targets within reach.** If a prop action is on the far side of a character, move the action, not the hand: in 03, Theo's corner was 25 cm out of reach.

## Smooth, not stop-start
- Tracks are piecewise-**linear** between keys, then a **Gaussian time filter** (σ ≈ 6.5 f hands, 7 f camera). Never ease to zero at every key. The result is a pure function of the frame (deterministic in Remotion).
- **Fingers are staggered:** the thumb leads (−1 f), then index (0), middle (+1.5), ring (+3), pinky (+4.5). Add a small idle curl drift (±0.03–0.05), damped while touching.
- **Fast motifs go on after smoothing**, or they turn to mush: a tap bob, a finger drum (pinky → index at ~3.3 Hz), a nod.

## Gestures that read
- Every line gets a gesture or an acting beat. Library: point-tap, raised "one", fingertip tracing an overlay, palm-up present/offer, chin-touch, pinch-lift-place, palm-up shrug, fingertip slide, "whoa" palms, "tiny" thumb+index, point-at-result, finger drum.
- **Aim a gesture at the lens.** Align the finger with screen-up for that shot's camera, not with the character's forward. From a high camera, an upright finger foreshortens into a stub.
- Shoot hands from the thumb side (end-on hands read as tubes). Check that the hand is actually in frame on its beat; contact-sheet the stills.
- **Faces:** an expression key on most lines (thinking / amazed / intrigued / frustrated / realization …), eye contact between characters on reaction beats, and the delivery line to camera. Add a life layer: breathing (~3.6 s), head drift, and eye saccades every 0.6–1.6 s.

## Never through each other
- Hands must not pass through each other or the other forearm. `check-hands.ts` flags `overlap` (sphere proxies from `handSpheres`). Fix the staging: park the idle hand clear of the other's path, turn the holding hand so its forearm clears the working hand, and lift carried cloth over an arm.
- **Nothing passes through anything (user's absolute rule).** Besides hand↔hand/forearm `overlap`, fingers must never enter the table or props: `keepAboveTable` (04 hands.ts) curls each finger that meets the surface just enough to rest on it, then lifts the hand by any remainder. Contact hands flex down at the wrist (`flex` ≈ 0.75) and pointing hands curl the other fingers tight, so the lift stays ≤ ~1 cm. Cloth must not pass through faces or arms either.
- Elbow pole by hand height, identical in Character.tsx and `solveArm` (`ARM_POLE`): back/down for table work, mostly-down for raised hands. A fixed back pole is singular for hands held up in front, a fixed down pole sinks elbows into the table, and a fixed out pole is singular for cross-body reaches. Check `poleAngle` stays below ~160° on every beat.
- Scale the table to the cast: a seated cast needs it ≥ ~20 cm below the shoulders, or the elbows sink into it.

## Verify before any render
`npx tsx scripts/check-hands.ts` flags, per frame:
- detach (authored pose out of reach);
- wrist jumps over 2.5 cm per frame, and jerk;
- frames held at the wrist limit.

Keep `hands.ts`/`acting.ts` free of React imports so node can run it. Then render stills at every gesture beat and look at them before a video render.

## Hands that hold cloth (05 voxel shirt fold)
Reference: `05-voxel-shirt-fold/src/episodes/shirt/{cloth.ts,body.ts}`, `scripts/check-collisions.ts`, `scripts/check-motion.ts`.
- **Cloth without a simulator:** thick sheet (two layers + rim) folded by a chain of bend folds whose radius exceeds the stack thickness, so layers can't cross. Hand lifts are displacements applied equally to every layer at an (x,z). Gravity and drag come from a bisection on the hang angle, so no vertex drops below the table.
- **Place contact hands from fingertip targets** on the cloth's outer faces (index + thumb, with an offset of half a finger plus 2.5 mm). Solve the thumb per gap, then orient the hand so its index→thumb axis matches the targets. Never let a hand sit inside a fold that later re-folds: release and re-pinch instead.
- **1-DOF clearance solvers:** elbow swivel about shoulder→wrist (against the other arm, torso/head and cloth; each elbow stays on its own side) and grip roll about the fingertip line (contacts stay exact). Smooth them with a **circular** mean; if the blend collides, move toward the frame's own solution only as far as needed.
- **Graded fallback:** if the smoothed solution collides, move toward the frame's own solution only as far as needed — a hard switch caused 5–20 cm wrist pops. A circular (not linear) mean is required for angles near ±π (linear gave 85 mm arm overlaps).
- **Solvers use the checker's rules:** the grip-roll solver must apply the same grip-contact exemption as `check-collisions.ts`, otherwise it chases allowed fingertip contact and jumps frame to frame (7.8 cm pop in 05).
- **Pocket topology:** a pinching hand can't stay inside a fold that later re-folds — slip out low while the strip sweeps over, then re-pinch the stack. An edge pinch hooks under first, then turns upright as it lifts.
- **Uncrossing arms:** the top arm's elbow goes up, the held line tilts with that end high, and the body leans in. Grid-search staging parameters against the collision score.
- **Gate every render on** `check-collisions.ts` (strict: held cloth may press ≤ 7 mm only within 3 cm of the grip — the user rejected loosening this) and `check-motion.ts` (no wrist pops > 3 cm and > 2.5× the neighbouring frames).

## Whole-body consistency (10 v2, user: "body parts … disjoint")
- Never mix arm styles on one cast: IK and FK arms both render `SmoothArm` (sleeve, hem, toy hand). FK hands hang palm-to-thigh, wrist flexed ~0.2 rad, curl graded index→pinky; `palmUp` for shrugs.
- No sphere cuffs: an oval skin wrist from the palm heel into a sleeve-coloured hem with a dark inner disc.
- Hand material = the face material (matte standard), colour toned 40 % toward skinShade.
- Legs: IK to planted feet from `gait.ts` (lead/trail steps, pelvis dip, weight shift); offsets live in `CharState.pos`. Check with a floor-level side camera (`HotdogWide`).
- Reference: `10-grilled-cheese-hotdog/src/huhly/ToyHand.tsx`, `src/three/Character.tsx`, `src/episodes/hotdog/gait.ts`.

## Toy-block hands and faces (05, user-approved style)
- Square blocks with soft bevels, not raw voxels and not round: `RoundedBoxGeometry` r ≈ 10–14 % of the smallest side (≤ 1.4 cm). Chunky fingers close together, a thick palm, smooth painted/matte surfaces, head ~1.3×.
- **Visual boxes stay inside the collision boxes**, so `check-collisions.ts` stays valid after restyling.
- **Faces:** big eyes with highlights, thick brows, blush. Key expressions to story beats (hmm on the setup lines, focus during the work, wow at the money moment, smile at the end) and add eye darts toward the working hands.

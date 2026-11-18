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

## Verify before any render
`npx tsx scripts/check-hands.ts` flags, per frame:
- detach (authored pose out of reach);
- wrist jumps over 2.5 cm per frame, and jerk;
- frames held at the wrist limit.

Keep `hands.ts`/`acting.ts` free of React imports so node can run it. Then render stills at every gesture beat and look at them before a video render.

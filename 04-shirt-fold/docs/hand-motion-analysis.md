# Hand, finger and cloth motion — reference analysis (2026-11-23)

Source: `reference/shirt-ref.mp4` (720×1280, 29.97 fps). Frames `fNNNN` below are **reference** frames (t = f / 29.97 s).
Companion to `reference-analysis.md` (style, beats, camera). Tools: `scripts/analyze-hands.py`
(`keys`, `range`, `list`, `gridimg` → crops and contact sheets; `track` → LK hand tracking against the scene; `cloth` → shirt silhouette metrics).
Outputs are in `reference/analysis/hands/` (gitignored):

| file | what |
|---|---|
| `keys_pinch_grip.jpg`, `keys_cross_grab.jpg`, `keys_lift_flip.jpg`, `keys_lay_set_pat.jpg` | full-res key crops per action |
| `close_pinchB.jpg` (f204–238 /2), `close_gripA.jpg` (f300–326 /2), `close_grabC.jpg` (f452–486 /2) | finger-closing order, every 2nd frame |
| `air_hands.jpg`, `lay_set.jpg` | in-air hands and the lay-down / set-over |
| `cloth_air.jpg/.csv` (f596–726), `cloth_lay.jpg/.csv` (f718–812) | shirt silhouette per frame: bbox, width at 30 % height, aspect, principal axis |
| `track_pinchB.csv`, `track_gripA.csv`, `track_cross.csv`, `track_lift.csv` | hand speed relative to the scene (px/f in start-frame pixels, camera similarity removed) |
| `v2_compare_sheet.jpg` | our v2 next to the reference at the same beats (before this pass) |
| `pairs_v3_*.jpg` | our v3 stills next to the matching reference frames (verification) |

Method notes. The reference is an AI render: hands sometimes morph for a frame (tracking spikes of 35–55 px/f at f322 and
f416 are such pops or camera whips; they are ignored below). The camera moves during most actions, so hand speeds come
from LK features inside a hand box minus a RANSAC similarity fitted to the features outside it.

## 1. Hand shapes and finger bends

Joint angles are estimated from the full-res crops: MCP = knuckle, PIP = middle joint, DIP = end joint. 0° = straight.

| action (ref frames) | hand shape | index | middle / ring / pinky | thumb | wrist and orientation |
|---|---|---|---|---|---|
| **Pinch B at the crossing** (f210–f290) | tip pinch inside a loose fist | MCP ≈ 45°, PIP ≈ 80°, DIP ≈ 55° (hooked) | folded into the palm: MCP 70–80°, PIP 90°+ | opposed; the pad meets the index tip from below and ahead | wrist ≈ neutral (0–15° flexion); **knuckles and back of the hand toward the camera**; fingers point down at the cloth |
| **Grip A at the shoulder** (f300–f390) | precision tip pinch, the other fingers open | MCP ≈ 20–30° (straighter), PIP ≈ 90°, DIP ≈ 30° | relaxed and **fanned**: MCP 15–25°, PIP 30–50°, ring and pinky splayed ~10° apart | opposed; lands first; its nail faces the camera | seen from the thumb side, hand pitched ~45° down, slight ulnar deviation |
| **Cross over** (f387–f450) | pointing hand that "walks" on its fingertip | extended, tip on the table | curled 60–90° | tucked | wrist flexed ~40–50° (hand hangs down off the forearm); the forearm crosses diagonally over the other arm |
| **Grab C at the hem** (f456–f540) | **claw** | MCP ≈ 15–25°, PIP ≈ 80–90°, DIP ≈ 30–40° | same claw, spread ~8–12°, all four tips planted on the hem | under the hem (hidden) | back of the hand up and toward the camera, wrist neutral to slightly extended |
| **Arms crossed** (f555–f600) | both hands in a closed tip pinch (fingers curled) | as for pinch B | folded | opposed | wrists stacked; the upper forearm crosses at ~60° |
| **Holding it up in the air** (f630–f720) | thumb–index tip pinch, fingers **pointing down** | MCP ≈ 30°, PIP ≈ 70°, DIP ≈ 40° | curled under, 80–100° | opposed | **wrist flexed 40–60°**, the hand hangs from the wrist; the left hand shows its back, the right hand its palm side (it pinches the far corner) |
| **Smoothing** (f810–f855) | flat hand | ≈ 0–10° at every joint | same; spread ~8–10° at f830, closed together at f850 | **abducted ~40–50°** (an L-shape) at f830, tucked by f850 | wrist extended ~20–30° (palm flat on the shirt, forearm descending) |

## 2. Approach paths, speed profiles and finger closing

| action | frames | path and speed (LK, start-frame px/f) | finger closing |
|---|---|---|---|
| **Pinch B** | enters f187; the index touches ~f208–212; the pinch is closed by f220; a tent rises f226–f236 | **fast entry, long ease-out**: ~20 px/f for 10 f (f187–196), then decelerates 7 → 1 px/f over 14 f (f197–210); then 2–4 px/f of fine adjustment while the pinch closes (f211–245); ends with a small upward tug (tent) | **the index touches first** (f208); the thumb closes onto it over ~8 f (f212–220); middle/ring/pinky curl in 4–8 f later (f216–226); then the tent lifts over ~10 f |
| **Grip A** | f298–f322 | **bell**: 5 → 10 px/f by f304, ~10 px/f for 5 f, decelerates to ~1 px/f by f313 (15 f in total); then holds still (~1 px/f) | **the thumb lands first** (f304); the index closes onto it over ~12 f (f306–318); the glow comes at f322. The other three fingers only curl ~10–15° more |
| **Cross over** | f388–f440 | **slow ramp**: 2–4 px/f for 12 f, 5–8 px/f by f400–411, peak ~10–15 px/f at f412–420, decelerates to 3 px/f by f432; then a second, shorter push (f433–439, ~12 px/f) as the fingertips walk on | the index stays extended throughout; the fingers spread just before the grab |
| **Grab C** | f456–f480 | descends ~2 cm onto the hem in ~10 f, then holds | middle, ring and pinky tips come down after the index (f466–476), spread, then curl at PIP/DIP (claw) by f480 |
| **Uncross and lift** | f598–f632 | **two stages**: peel 6–9 px/f (f599–608, the edge peels off the table); **pause** ~1 px/f (f609–614); rise 10–20 px/f, peaking at f625, stopping at f631 | the pinches stay closed |
| **Hands apart in the air** | f630–f660 | the right hand travels sideways while the left holds; then both hold with a slow sway | the right hand re-pinches the far corner (f640–650) |
| **Smooth** | f808–f858 | the hands slide in from the sides and press; 0.0–0.4 px/f still hold for ~25 f (f815–840); both slide off sideways together (f845–858, ~13 f) | the fingers stay flat; the thumb tucks in as they slide off |

General: no hand ever stops dead and restarts. Every approach is one continuous profile: ease-out for "aimed" pinches,
bell-shaped for grips. A hold is never frozen (1–3 px/f micro-motion). The camera holds on each grip (flow < 0.5 px/f) and moves between them.

## 3. Cloth response

### Lift, flip and the in-air turn (`cloth_air.csv`)
| ref frames | what the shirt does | measurement |
|---|---|---|
| f596–f616 | the held edge peels up; the shirt rotates **about the held edge** (B–C, which runs along the depth, away from the viewer) until it hangs | principal axis 14° → 60°, area 186k → 86k px (turning edge-on) |
| f616–f636 | **hangs edge-on**: a narrow vertical strip under the two hands, which are close together (arms still crossed); the lower flaps swing | aspect 0.76 → **0.25** (narrowest at f636); axis 60° → 87° (vertical); ≈ 20 f |
| f636–f674 | **turns ~70–80° about the vertical** as the hands separate (the uncross) and opens face-on: "folds over itself" | aspect 0.25 → 0.75 in 20 f (f636–656), then → 0.89 at f674. **Ease-out**: ~70 % of the turn in the first 20 of 38 f. cos θ ≈ aspect/0.89 → θ: 73° → 30° → 0° |
| f656–f690 | hangs face-on and **sways**; one hand is higher than the other, levelling out | the held-edge axis swings 67° → 89° → 100° (f664–f690): ±10–12° in plane, period ~1.1 s, damped within ~1.5 s |
| f690–f722 | the hands come together again; the shirt turns back edge-on and is lowered | aspect 0.89 → 0.21, nearly linear (−0.014/f) over 48 f |

**Hanging shape (face-on, f660–f690):** the top edge is nearly taut between the pinches (sag ≲ 3–5 % of the span); the
rounded shoulder/sleeve bulges on one side; the body tapers to a V with 2–3 points (hem corners and the sleeve) at the bottom. Its height is ≈ 1.2× the width of the top edge.

### Lay-down and set-over (`cloth_lay.csv`, `lay_set.jpg`)
| ref frames | what happens |
|---|---|
| f718–f722 | the edge-on strip is lowered; **the loose sleeve tip touches first** (f722) |
| f722–f760 | it keeps lowering, **decelerating**; the part on the table **bends forward at the contact and slides out flat** (a triangle of sleeve grows forward). Width at the bottom: 157 → 684 px over f724–f760 (while the camera pushes in) |
| f776–f800 | **set-over**: the standing half tips over, **rotating about the line where it meets the table**, onto the sleeve. The silhouette axis goes from 87° to 124° (f776 → f796), decelerating: ≈ 24 f. The hand guides it from the bottom edge |
| f800–f808 | lands; a short settle (~6–8 f) as the air under the top layer escapes, and the hands arrive flat |

## 4. What we implemented (v3) and how it maps

| reference | v3 implementation |
|---|---|
| tip pinch with a hooked index, opposed thumb (B); precision pinch with the other fingers fanned (A); claw (C); air pinch | `MacroHand` per-joint shape (`hook`, `ihook`: straighter MCP, more PIP/DIP) and **thumb opposition** (`opp`). Thumb values are solved so the thumb pad meets the index pad (`scripts/solve-thumb.ts`). New poses in `hands.ts` P: `pinchB`, `pinchBOpen`, `pinchBTouch`, `pinchA`, `pinchAOpen`, `claw`, `airPinch`, `release`, `smooth` |
| contact is between the thumb and index pads | `anchorN` with grip = 1 is the **thumb–index pinch point** (FK `pinchN`), not the inside of a fist |
| index touches first → thumb closes ~8 f later → the rest fold in 4–8 f behind | pinch-B keys: open/pointing → index touch (pinchOn − 8) → closed; `STAGGER` middle/ring/pinky 2 / 3.5 / 5 f, hook +1.5 f, opposition with the thumb |
| B approach: fast entry, long ease-out; A: bell with the thumb landing first | `approach()` helper in beats.ts ("out" adds keys at 70 % of the path by 35 % of the time and 94 % by 65 %; "bell" with a ~1 cm anticipation rise); then Gaussian σ 6.5 |
| a fabric tent where the fingers pinch | `tentA/B/C` in `phase` (0.9–1.2 cm, σ 2.5 cm) |
| cross: slow ramp, late peak | F1 `lateEase` = easeInOut(x^1.35), ending 20 f before grabOn; then the claw closes on C |
| lift in two stages | lift = 0.22 (peel, 14 f) + pause 4 f + 0.78 (rise, 24 f) |
| hangs edge-on first, hands close together | new `R_LIFT` (rotation about the held edge only; the edge stays along the depth); `gather` bunches the held edge (−42 %) into soft pleats |
| turn ~90° about the vertical with ease-out as the hands separate | `turn` (outEase over 38 f): R_AIR = yaw(−90°)·R_LIFT, so it is a pure rotation about the vertical |
| sway ±10–12°, ~1.1 s, damped in ~1.5 s; one hand higher | `yaw` (0.17 rad, 0.9 Hz, decay 1.5/s) and `tilt` (0.12 rad); calmed before the lay-down |
| the sleeve touches first, then a decelerating lowering as it lies forward | `lower`: fast to the touch (0.39 by lay2 + 8), then ease-out to sleeveDown |
| set-over ≈ 24–26 f about the table line, then a settle | `over`: a slow pre-tilt to 0.22 rad while the hand lifts, then a 26 f fall that lands on setDown; `settle` (5 mm, ~8 f) |
| flat hands slide in, press, hold, slide off sideways | `palmAt` with the `smooth` pose (thumb out); land → slide in 4 cm → hold → slide off |

**Not reproduced (on purpose):** the reference turns the shirt back edge-on before lowering it (f690–f722). Our lay-down
and the final rectangle (overlay frame, "2 SECONDS" placement, top-down camera) are built in the face-on plane, so v3 keeps it
face-on and only sways. The reference's cross-over hand travels empty with a pointing index (an AI-render artefact); ours keeps
carrying A in the pinch, which is how the real fold works.

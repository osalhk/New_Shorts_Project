import { clamp, easeInOut, easeOut } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { clothFinal, grip } from "./cloth";
import type { FingerPose } from "../../huhly/MacroHand";
import { local, mixPose, mixXf, P, placeTip, track, yawTo, type HandXf, type HKey } from "./hands";
import { F, FA, FOLDER, SH, TOP, UA } from "./layout";

/**
 * All motion keyed to cue frames (timeline.json). Hands: the character-hands recipe —
 * contact keys are functions of the frame that follow the moving cloth point; tracks are linear between
 * keys and Gaussian-filtered (hands.ts `track`); arms are solved in acting.ts.
 * React-free (scripts/check-hands.ts imports it).
 */
export const p = (g: number, a: number, b: number, ease = easeInOut) => ease((g - a) / Math.max(1, b - a));
/** visible weight over [a,b] with fade-in `i` and fade-out `o` frames */
export const win = (g: number, a: number, b: number, i = 6, o = 8) => easeInOut(clamp((g - a) / i)) * easeInOut(clamp((b - g) / o));
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const { W, L } = SH;

/* ---------------- hand building blocks ---------------- */
const yawFrom = (tip: Vec3) => yawTo(FOLDER.pos, tip);
/** holding the shirt up (ref f630–f720: wrist flexed 40–60°, fingers down, knuckles to the viewer). The arm IK keeps this
 *  small cast's elbows low, so the forearm points up: aim along it with a strong palmar flex → fingers forward-down,
 *  back of the hand up (an authored fingers-down pose alone ended palm-to-camera, fingers up after the wrist limit) */
const AIRHOLD = { pitch: -1.35, aim: 0.9, flex: 0.8 };
/** B hold while the right arm works beside/under it: fingers steeply down, little forearm re-aim → wrist and forearm high */
/** the B hand comes in from its own side, fingers turned inward (−0.7 rad): its forearm then runs well outside A instead of
 *  straight over it (the right hand gripping A cut through it by 2.5 cm, f499–650) */
const B_YAW = -0.7;
const STEEP = { pitch: -1.25, aim: 0.3, yawOff: B_YAW };
/** v5: palmar wrist flex for hands working ON the table (rad). The forearm reaches the table almost level, and a hand aimed
 *  straight along it lay flat, so its curled fingers sank 4–7 cm into the table (user screenshot 193837). A real hand
 *  touching a table in front of you bends down at the wrist so the fingertips meet the surface. */
const TABLE_FLEX = 0.75;
type GripO = { pitch?: number; roll?: number; yawOff?: number; aim?: number; flex?: number };
/** 04 v3: a hand gripping a cloth point with an explicit finger pose. The contact anchor is the thumb–index pinch point
 *  (pose.grip = 1), so the fabric sits exactly between the thumb pad and the index pad. */
const gripAt = (pt: (g: number) => Vec3, left: boolean, pose: FingerPose, o: GripO = {}, off: Vec3 = [0, 0, 0]) => (g: number): HandXf => {
  const tip = add(pt(g), off);
  return { ...placeTip(add(tip, [0, 0.003, 0]), { yaw: yawFrom(tip) + (o.yawOff ?? 0), pitch: o.pitch ?? -0.8, roll: o.roll ?? (left ? 0.18 : -0.18), pose }, left), aim: o.aim ?? 0.8, flex: o.flex ?? TABLE_FLEX };
};
/** index fingertip touching / tracing a point on the cloth */
const touchAt = (pt: (g: number) => Vec3, left: boolean, hover = 0) => (g: number): HandXf => {
  const tip = pt(g);
  return { ...placeTip(add(tip, [0, 0.004 + hover, 0]), { yaw: yawFrom(tip), pitch: -0.75, roll: left ? 0.12 : -0.12, pose: P.point }, left), flex: TABLE_FLEX };
};
/** palm flat on the folded shirt (smoothing): fingers straight, thumb out (ref f810–f850) */
const palmAt = (pt: Vec3, left: boolean, lift = 0): HandXf =>
  placeTip(add(pt, [0, 0.012 + lift, 0]), { yaw: yawFrom(pt) + (left ? -0.35 : 0.35), pitch: -0.1, roll: left ? 0.05 : -0.05, pose: P.smooth }, left);
/** resting on the table near the folder */
const rest = (side: 1 | -1): HandXf => local(FOLDER, [0.24 * side, TOP + 0.03, 0.26], { yawOff: -side * 0.35, pitch: -0.08, pose: P.relaxed });
/** resting out at the side of the shirt, clear of the other hand's tracing path */
const side = (sd: 1 | -1): HandXf => local(FOLDER, [0.36 * sd, TOP + 0.025, 0.2], { yawOff: -sd * 0.5, pitch: -0.1, pose: P.relaxed });
/** hovering just above the table, ready */
const ready = (side: 1 | -1, fwd = 0.32): HandXf => local(FOLDER, [0.2 * side, TOP + 0.08, fwd], { yawOff: -side * 0.25, pitch: -0.3, pose: P.relaxed });

/** a key part-way between two keys (both may be functions of the frame): shapes the speed profile of an approach */
type K = HandXf | ((g: number) => HandXf);
const at = (k: K, g: number) => (typeof k === "function" ? k(g) : k);
const via = (a: K, b: K, u: number) => (g: number) => mixXf(at(a, g), at(b, g), u);
/**
 * Reference approach profiles (docs/hand-motion-analysis.md §2) as keys for `track`:
 *  - "out": fast entry, then a long deceleration (pinch at B: ~20 px/f for 10 f, then 14 f easing to ~1 px/f);
 *  - "bell": symmetric ease-in-out (grip at A: 5 → 10 → 1 px/f over 15 f);
 * with a small anticipation (the hand first rises ~1 cm) when `antic` > 0.
 */
const approach = (a: K, b: K, f0: number, f1: number, shape: "out" | "bell", antic = 0): HKey[] => {
  const d = f1 - f0;
  const keys: HKey[] = [[f0, a]];
  if (antic > 0) keys.push([f0 + Math.round(d * 0.18), (g: number) => { const x = at(a, g); return { ...x, pos: [x.pos[0], x.pos[1] + antic, x.pos[2]] as Vec3 }; }]);
  if (shape === "out") keys.push([f0 + Math.round(d * 0.35), via(a, b, 0.7)], [f0 + Math.round(d * 0.65), via(a, b, 0.94)]);
  else keys.push([f0 + Math.round(d * 0.55), via(a, b, 0.5)]);
  keys.push([f1, b]);
  return keys;
};

/** a point on the finished rectangle (x across; fingertips near its far edge so the palm lies on it) for the smoothing hands */
const onRect = (x: number): Vec3 => [x, TOP + 0.017, 0.15];
/** a flat-lay point → its world position now */
const cp = (u: number, v: number) => (g: number) => clothFinal(u, v, g);
const B = (g: number) => grip("B", g), A = (g: number) => grip("A", g), C = (g: number) => grip("C", g);

/* ---------------- left hand: shoulder at the start, traces line 2, pinches B and never lets go ---------------- */
const L_SHOULDER = cp(0.12, 0.015);
const R_SHOULDER = cp(-0.12, 0.015);
const LINE2_A: Vec3 = [UA, 0, 0.0];
const holdB = (pose: FingerPose, o: GripO = {}, off: Vec3 = [0, 0, 0]) => gripAt(B, true, pose, { pitch: -0.85, ...o }, off);
export const leftHand = (g: number): HandXf =>
  track(
    [
      [0, gripAt(L_SHOULDER, true, P.pinchA, { pitch: -0.6 })],
      [F("land") - 2, gripAt(L_SHOULDER, true, P.pinchA, { pitch: -0.6 })],
      [F("land") + 8, gripAt(L_SHOULDER, true, P.release, { pitch: -0.5 }, [0, 0.05, -0.02])],
      [F("land") + 26, rest(1)],
      // v4: wait at the side while the right hand traces line 1 (ready() sat ON line 1 → the hands collided, f222–248)
      [F("line1") - 8, side(1)],
      [F("then") + 24, side(1)],
      // trace line 2 from the shoulder down to the hem as it draws
      [F("line2") - 18, touchAt((f) => add(cp(LINE2_A[0], 0.0)(f), [0, 0.03, 0]), true)],
      [F("line2"), touchAt(cp(UA, 0.0), true)],
      [F("edge1") - 4, touchAt(cp(UA, L - 0.01), true)],
      [F("edge1") + 10, touchAt(cp(UA, L - 0.02), true, 0.05)],
      // pinch B (ref f186–f236): fast entry with the index pointing, long deceleration, the index touches first,
      // the thumb closes ~8 f later, the other fingers fold in behind; then a small tug lifts a tent of fabric (cloth tentB)
      ...approach(ready(1, 0.36), holdB(P.pinchBOpen, { pitch: -0.7, yawOff: B_YAW }, [0, 0.03, 0]), F("edge1") + 22, F("pinchOn") - 16, "out"),
      [F("pinchOn") - 8, holdB(P.pinchBTouch, { pitch: -0.8, yawOff: B_YAW }, [0, 0.004, 0])],
      [F("pinchOn"), holdB(P.pinchB, { yawOff: B_YAW })],
      // v4: before the other hand reaches A (which lies under this forearm), stand the B hand up steeply (ref f240–f290:
      // knuckles up, wrist high) so the forearm rises clear of the right hand instead of cutting through it
      [FA("grip") - 14, holdB(P.pinchB, STEEP)],
      // in the air: fingers down, knuckles to the viewer (no forearm re-aim — the forearm points up here)
      [F("uncross") + 20, holdB(P.pinchB, STEEP)],
      [F("uncross") + 44, holdB(P.airPinch, AIRHOLD)],
      [F("sleeveDown") - 8, holdB(P.airPinch, AIRHOLD)],
      // sleeve is down: let go of B (the fingers open first, then the hand leaves) while the right hand sets the shirt over
      [F("sleeveDown") + 2, holdB(P.airPinch, { pitch: -1.2, aim: 0.8, flex: 0.7 })],
      [F("sleeveDown") + 10, holdB(P.release, { pitch: -1.0, aim: 0.7, flex: 0.55 })],
      // …then away down and out to the side (up/back toward the shoulder crosses the arm IK's singular cone → elbow flip)
      [F("sleeveDown") + 20, gripAt((f) => grip("B", Math.min(f, F("sleeveDown") + 10)), true, P.relaxed, { pitch: -0.7, aim: 0.6 }, [0.06, -0.1, 0.03])],
      [F("sleeveDown") + 40, ready(1, 0.42)],
      [F("setDown") - 6, ready(1, 0.42)],
      // smooth the rectangle (ref f808–f858): the flat hand lands at the edge, slides in ~4 cm, presses, holds, slides off sideways
      [F("forms") - 12, palmAt(onRect(0.115), true, 0.03)],
      [F("forms") - 4, palmAt(onRect(0.1), true)],
      [F("forms") + 6, palmAt(onRect(0.06), true)],
      [F("forms") + 22, palmAt(onRect(0.06), true)],
      [F("rectangle") + 2, palmAt(onRect(0.17), true, 0.02)],
      [F("rectangle") + 14, rest(1)],
      // payoff: a V for "two" by the face, aimed at the lens (acting.ts aims it per camera)
      [F("two") - 12, rest(1)],
      [F("two"), local(FOLDER, [0.2, TOP + 0.36, 0.3], { yawOff: -0.15, pitch: 1.2, roll: 0.15, pose: P.two })],
      [F("seconds") + 30, local(FOLDER, [0.2, TOP + 0.37, 0.3], { yawOff: -0.15, pitch: 1.22, roll: 0.15, pose: P.two })],
    ] as HKey[],
    g,
  );

/* ---------------- right hand: other shoulder at the start, traces line 1, grips A, crosses over to C ---------------- */
const holdR = (pt: (g: number) => Vec3, pose: FingerPose, o: GripO = {}, off: Vec3 = [0, 0, 0]) => gripAt(pt, false, pose, { pitch: -0.8, ...o }, off);
export const rightHand = (g: number): HandXf =>
  track(
    [
      [0, gripAt(R_SHOULDER, false, P.pinchA, { pitch: -0.6 })],
      [F("land") - 2, gripAt(R_SHOULDER, false, P.pinchA, { pitch: -0.6 })],
      [F("land") + 8, gripAt(R_SHOULDER, false, P.release, { pitch: -0.5 }, [0, 0.05, -0.02])],
      // trace line 1 across the middle as it draws
      [F("line1") - 6, touchAt((f) => add(cp(-W / 2 - 0.01, L / 2)(f), [0, 0.03, 0]), false)],
      [F("line1"), touchAt(cp(-W / 2 - 0.01, L / 2), false)],
      [F("middle") - 2, touchAt(cp(W / 2 + 0.01, L / 2), false)],
      [F("middle") + 10, touchAt(cp(W / 2, L / 2), false, 0.05)],
      [F("then") + 24, rest(-1)],
      [FA("grip") - 6, rest(-1)],
      // grip the shoulder A (ref f297–f322): ~1 cm anticipation, bell-shaped approach, the thumb lands first and the
      // index closes onto it over ~12 f; middle/ring/pinky stay relaxed and fanned
      ...approach(rest(-1), holdR(A, P.pinchAOpen, { pitch: -0.75 }, [0, 0.03, 0]), FA("grip") - 6, F("gripOn") - 10, "bell", 0.012),
      [F("gripOn") - 5, holdR(A, mixPose(P.pinchAOpen, P.pinchA, 0.35), { pitch: -0.8 }, [0, 0.008, 0])],
      [F("gripOn"), holdR(A, P.pinchA)],
      // cross over: carry A over the left hand to the hem (cloth F1 moves A on a slow-ramp, late-peak ease; the hand follows)
      [FA("crossOver"), holdR(A, P.pinchA)],
      [F("grabOn") - 20, holdR(A, P.pinchA, { pitch: -0.95 })],
      // …and close a claw on the hem C (A now lies on it): fingers spread, tips down, thumb under (ref f456–f480)
      [F("grabOn") - 10, holdR(C, mixPose(P.pinchA, P.claw, 0.4), { pitch: -1.0 })],
      [F("grabOn"), holdR(C, P.claw, { pitch: -1.0 })],
      // arms crossed, then the lift: the claw becomes an air pinch as the shirt comes up (fingers down, knuckles forward)
      [F("uncross") + 20, holdR(C, P.claw, { pitch: -1.0 })],
      [F("uncross") + 44, holdR(C, P.airPinch, AIRHOLD)],
      // lowering: the right elbow passes the IK's singular point (pole ≈ 175°, f950–956) → follow the forearm less there
      [F("lay2") + 4, holdR(C, P.airPinch, AIRHOLD)],
      [F("lay2") + 18, holdR(C, P.airPinch, { ...AIRHOLD, aim: 0.45 })],
      [F("sleeveDown") - 8, holdR(C, P.airPinch, { ...AIRHOLD, aim: 0.45 })],
      [FA("set"), holdR(C, P.airPinch, { pitch: -0.9 })],
      [F("setDown") - 12, holdR(C, P.pinchB, { pitch: -0.35 })],
      [F("setDown"), holdR(C, P.pinchB, { pitch: -0.5 })],
      [F("setDown") + 8, holdR(C, P.release, { pitch: -0.4 }, [0, 0.04, -0.03])],
      [F("forms") - 12, palmAt(onRect(-0.115), false, 0.03)],
      [F("forms") - 4, palmAt(onRect(-0.1), false)],
      [F("forms") + 6, palmAt(onRect(-0.06), false)],
      [F("forms") + 22, palmAt(onRect(-0.06), false)],
      [F("rectangle") + 2, palmAt(onRect(-0.17), false, 0.02)],
      [F("rectangle") + 14, rest(-1)],
    ] as HKey[],
    g,
  );

/* ---------------- overlay timing ---------------- */
export const outlineDraw = (g: number) => p(g, F("outline") - 2, F("outline") + 22, easeOut);
export const outlineO = (g: number) => win(g, F("outline") - 2, F("imagine") + 34, 4, 14);
export const line1Draw = (g: number) => p(g, F("line1") - 2, F("middle") - 2, easeInOut);
export const line2Draw = (g: number) => p(g, F("line2") - 2, F("edge1") - 2, easeInOut);
export const linesO = (g: number) => win(g, F("line1") - 4, F("uncross") + 6, 4, 14);
export const line2O = (g: number) => win(g, F("line2") - 4, F("uncross") + 6, 4, 14);
export const dotPop = (g: number) => clamp((g - F("edge1")) / 5);
/** cyan grip glows at B, A, C (fade in on contact, hold, fade) */
export const glowO = (g: number, k: "B" | "A" | "C") => {
  const on = { B: F("pinchOn"), A: F("gripOn"), C: F("grabOn") }[k];
  return win(g, on - 2, F("uncross") - 4, 5, 10) * (1 + 0.25 * Math.sin((g - on) * 0.35) * clamp((g - on) / 8));
};
export const arrowO = (g: number) => win(g, F("now2") - 2, F("folds") + 4, 6, 10);
export const arrowDraw = (g: number) => p(g, F("now2") - 2, F("uncross") + 18, easeOut);
export const swooshO = (g: number) => win(g, F("folds") - 6, F("air") + 26, 5, 12);
export const frameO = (g: number) => win(g, F("rectangle") - 2, F("rectangle") + 46, 5, 16);
export const frameDraw = (g: number) => p(g, F("rectangle") - 2, F("rectangle") + 16, easeOut);
export const twoO = (g: number) => clamp((g - F("two") + 2) / 6);

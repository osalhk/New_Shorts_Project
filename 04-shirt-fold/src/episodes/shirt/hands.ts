import * as THREE from "three";
import type { FingerPose } from "../../huhly/MacroHand";
import { ik2, toLocal, toWorld } from "../../fable/kit";
import { hipHeight, type CharState } from "../../lib/rig";
import { clamp, lerp, lerp3 } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { CS, TABLE, TOP } from "./layout";

/**
 * Detailed MacroHand placement (the coin-toss rig): every hand is a full transform + finger pose in world
 * space. The character's arm IK reaches the hand's wrist and its box hand is hidden.
 * MacroHand native frame: right hand, back of hand +y, fingers −z, thumb on −x, 1 unit ≈ palm/0.92.
 */
export const HK = 0.14 * CS; // macro units → world (coin-toss used 0.14 for a scale-1 character)
/** tip/tipW: optional fingertip contact (world) the solver must keep after reach + wrist limits */
export type HandXf = { pos: Vec3; yaw: number; pitch: number; roll: number; pose: FingerPose; tip?: Vec3; tipW?: number; /** 04: how much a contact hand is re-aimed along the forearm (default 0.8; ~0 keeps the authored orientation, e.g. holding a shirt up) */ aim?: number;
  /** 04 v3: palmar wrist flex (rad) used when a contact hand is aimed along the forearm (default 0.38) */ flex?: number };
export const WRIST_N: Vec3 = [0, 0, 0.85];

/* ---------------- poses (coin-toss set + gestures for this short) ---------------- */
// kept free of React imports so node checks (scripts/check-hands.ts) can load this file
export const mixPose = (a: FingerPose, b: FingerPose, t: number): FingerPose => ({
  index: lerp(a.index, b.index, t), middle: lerp(a.middle, b.middle, t), ring: lerp(a.ring, b.ring, t), pinky: lerp(a.pinky, b.pinky, t),
  thumb: lerp(a.thumb, b.thumb, t), thumbLift: lerp(a.thumbLift, b.thumbLift, t), spread: lerp(a.spread ?? 0, b.spread ?? 0, t),
  grip: lerp(a.grip ?? 0, b.grip ?? 0, t),
  hook: lerp(a.hook ?? 0, b.hook ?? 0, t), ihook: lerp(a.ihook ?? 0, b.ihook ?? 0, t), opp: lerp(a.opp ?? 0, b.opp ?? 0, t),
});
export const P = {
  relaxed: { index: 0.25, middle: 0.3, ring: 0.35, pinky: 0.4, thumb: 0.3, thumbLift: 0 } as FingerPose,
  /** v5: pointing at a surface — the other three curl TIGHT into the palm (sample images) so they never hang below the index */
  point: { index: 0.05, middle: 1.15, ring: 1.2, pinky: 1.2, thumb: 0.8, thumbLift: 0 } as FingerPose,
  pinch: { index: 0.55, middle: 0.6, ring: 0.7, pinky: 0.75, thumb: 1, thumbLift: 0.25 } as FingerPose,
  press: { index: 0.35, middle: 0.85, ring: 0.95, pinky: 0.95, thumb: 0.8, thumbLift: 0 } as FingerPose,
  /** fingertip resting on a match, ready to slide it */
  touch: { index: 0.3, middle: 0.75, ring: 0.85, pinky: 0.9, thumb: 0.75, thumbLift: 0.05 } as FingerPose,
  /** thumb + index closing on a match */
  pinchClosed: { index: 0.62, middle: 0.75, ring: 0.85, pinky: 0.9, thumb: 1.25, thumbLift: 0.35 } as FingerPose,
  /** "one" — index straight up, the rest folded */
  one: { index: 0.0, middle: 1.0, ring: 1.05, pinky: 1.05, thumb: 1.1, thumbLift: 0.2 } as FingerPose,
  /** "this tiny" — thumb and index almost touching, other fingers loosely curled */
  tiny: { index: 0.42, middle: 0.95, ring: 1.0, pinky: 1.0, thumb: 1.15, thumbLift: 0.3 } as FingerPose,
  /** open, slightly cupped palm for presenting / shrugging */
  open: { index: 0.08, middle: 0.1, ring: 0.14, pinky: 0.18, thumb: 0.1, thumbLift: -0.1, spread: 0.08 } as FingerPose,
  /** palm-up offering ("go on, try it") */
  offer: { index: 0.18, middle: 0.22, ring: 0.28, pinky: 0.34, thumb: 0.15, thumbLift: -0.05, spread: 0.06 } as FingerPose,
  /** fingertips resting on the table, drumming base */
  drum: { index: 0.45, middle: 0.5, ring: 0.55, pinky: 0.6, thumb: 0.45, thumbLift: 0.05 } as FingerPose,
  /** loose curl touching the chin */
  chin: { index: 0.55, middle: 0.85, ring: 0.95, pinky: 1.0, thumb: 0.5, thumbLift: 0.1 } as FingerPose,
  /** 04 cloth grip: a closed fist around the fabric edge; contact anchored INSIDE the fist (grip = 1) */
  fist: { index: 1.02, middle: 1.08, ring: 1.12, pinky: 1.15, thumb: 1.3, thumbLift: 0.38, spread: 0, grip: 1 } as FingerPose,
  /** …the same anchor with the fingers still open: reaching in to grab */
  grabOpen: { index: 0.32, middle: 0.36, ring: 0.42, pinky: 0.48, thumb: 0.35, thumbLift: -0.05, spread: 0.06, grip: 1 } as FingerPose,
  /** flat palm smoothing fabric (04 shirt) */
  flat: { index: 0.04, middle: 0.04, ring: 0.06, pinky: 0.08, thumb: 0.15, thumbLift: -0.05, spread: 0.05 } as FingerPose,
  /* ---- 04 cloth grips, measured from the reference (docs/hand-motion-analysis.md); thumb values solved so the thumb
   *      pad meets the index pad (scripts/solve-thumb.ts). grip = 1 → contact at the thumb–index pinch point. ---- */
  /** B, at the crossing: tip pinch with the index hooked (PIP ≈ 75°, DIP ≈ 60°), the other three folded into a loose fist */
  pinchB: { index: 1.0, middle: 1.12, ring: 1.18, pinky: 1.2, thumb: 1.025, thumbLift: -0.225, opp: 0.95, ihook: 0.35, spread: 0, grip: 1 } as FingerPose,
  /** …arriving: index pointing at the crossing, the rest loosely curled, thumb still open */
  pinchBOpen: { index: 0.22, middle: 0.7, ring: 0.82, pinky: 0.9, thumb: 0.45, thumbLift: 0.05, opp: 0.25, ihook: 0.1, grip: 1 } as FingerPose,
  /** …index tip down on the cloth, thumb on its way (ref: the thumb closes ~8 f after the index touches) */
  pinchBTouch: { index: 0.62, middle: 0.95, ring: 1.02, pinky: 1.05, thumb: 0.8, thumbLift: -0.1, opp: 0.55, ihook: 0.25, grip: 1 } as FingerPose,
  /** A, the shoulder: precision tip pinch (index PIP ≈ 90°, MCP straighter), middle/ring/pinky relaxed and fanned */
  pinchA: { index: 0.85, middle: 0.42, ring: 0.52, pinky: 0.58, thumb: 1.0, thumbLift: -0.2, opp: 1.175, ihook: 0.55, spread: 0.14, grip: 1 } as FingerPose,
  /** …arriving: thumb already reaching down (it lands first), index lifted, the rest relaxed */
  pinchAOpen: { index: 0.42, middle: 0.3, ring: 0.38, pinky: 0.45, thumb: 0.85, thumbLift: -0.12, opp: 0.75, ihook: 0.3, spread: 0.12, grip: 1 } as FingerPose,
  /** C, the hem: claw — base joints nearly straight, middle/end joints curled, fingertips planted, thumb under the hem */
  claw: { index: 0.85, middle: 0.92, ring: 0.92, pinky: 0.88, thumb: 0.95, thumbLift: -0.225, opp: 1.025, hook: 0.75, spread: 0.12, grip: 1 } as FingerPose,
  /** holding the shirt up in the air: thumb–index pinch, fingers pointing down, the rest curled under */
  airPinch: { index: 0.8, middle: 0.95, ring: 1.05, pinky: 1.1, thumb: 1.2, thumbLift: -0.15, opp: 1.15, ihook: 0.45, spread: 0.02, grip: 1 } as FingerPose,
  /** letting go: the pinch opens ~2 cm (a wide-open thumb would drag the pinch anchor through the hand) */
  release: { index: 0.55, middle: 0.8, ring: 0.9, pinky: 0.95, thumb: 0.95, thumbLift: -0.1, opp: 0.8, ihook: 0.3, spread: 0.04, grip: 1 } as FingerPose,
  /** flat hand smoothing (ref f810–f850): fingers straight, a little spread, thumb abducted ~45° */
  smooth: { index: 0.05, middle: 0.04, ring: 0.06, pinky: 0.09, thumb: 0.05, thumbLift: -0.32, spread: 0.1 } as FingerPose,
  /** "two" — index + middle up in a V, the rest folded (04 shirt payoff) */
  two: { index: 0.0, middle: 0.0, ring: 1.05, pinky: 1.05, thumb: 1.15, thumbLift: 0.25, spread: 0.32 } as FingerPose,
};

/* ---------------- kinematics ---------------- */
const quatOf = (x: { yaw: number; pitch: number; roll: number }) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x.pitch, x.yaw, x.roll, "YXZ"));
export const handQuat = quatOf;
/** native → world for a hand transform (left hands are mirrored in native x) */
export const toW = (x: HandXf, n: Vec3, left: boolean): Vec3 => {
  const v = new THREE.Vector3((left ? -1 : 1) * n[0], n[1], n[2]).multiplyScalar(HK).applyQuaternion(quatOf(x));
  return [x.pos[0] + v.x, x.pos[1] + v.y, x.pos[2] + v.z];
};
export const wristOf = (x: HandXf, left: boolean) => toW(x, WRIST_N, left);

/** index fingertip in native units — same forward kinematics as MacroHand's Finger (3 segments, −z, curl about x) */
/** MacroHand jointAngles (React-free copy: keep in sync) — [MCP, PIP, DIP] flexion for a curl + hook */
export const jointAngles = (curl: number, hook = 0): [number, number, number] => {
  const h = clamp(hook);
  return [-curl * 0.9 * (1 - 0.7 * h), -curl * 1.3 * (1 + 0.32 * h), -curl * 0.9 * (1 + 0.45 * h)];
};
/** index fingertip centre (bone line end) in native units, same FK as MacroHand's Finger */
export const indexEndN = (pose: FingerPose): Vec3 => {
  const len = 0.35, j = jointAngles(pose.index, (pose.hook ?? 0) + (pose.ihook ?? 0));
  let y = 0, z = -0.46, a = 0;
  for (const [ang, l] of [[j[0], len], [j[1], len * 0.85], [j[2], len * 0.62]] as const) {
    a += ang;
    y += l * Math.sin(a); // rotate (0,0,−l) by a about x: y' = −z·sin(a) = l·sin(a)
    z += -l * Math.cos(a);
  }
  return [-0.33, y, z];
};
export const indexTipN = (pose: FingerPose): Vec3 => {
  const e = indexEndN(pose);
  // pad of the fingertip sits ~one finger radius below the bone line
  return [e[0], e[1] - 0.085, e[2]];
};
/** 04: thumb tip centre in native units — MacroHand's thumb (group Euler XYZ [−0.85·opp, 0.9 − 0.6·thumb, 0.35 + lift], two segments) */
const _e = new THREE.Euler(), _m = new THREE.Vector3();
export const thumbTipN = (pose: FingerPose): Vec3 => {
  const o = pose.opp ?? 0;
  const q1 = new THREE.Quaternion().setFromEuler(_e.set(-o * 0.85, 0.9 - pose.thumb * 0.6, 0.35 + pose.thumbLift, "XYZ"));
  const q2 = new THREE.Quaternion().setFromEuler(_e.set(-o * 0.35, -0.5 * pose.thumb, 0, "XYZ"));
  _m.set(0, 0, -0.32).applyQuaternion(q2).add(new THREE.Vector3(0, 0, -0.34)).applyQuaternion(q1);
  return [-0.5 + _m.x, 0.05 + _m.y, -0.12 + _m.z];
};
/** 04: where the fabric sits in a grip — between the thumb pad and the index pad (pinch point) */
export const pinchN = (pose: FingerPose): Vec3 => {
  const i = indexEndN(pose), t = thumbTipN(pose);
  return [(i[0] + t[0]) / 2, (i[1] + t[1]) / 2 - 0.03, (i[2] + t[2]) / 2];
};
/** the hand point that must touch the target: the index tip, or (grip = 1) the thumb–index pinch point for cloth grips */
export const anchorN = (pose: FingerPose): Vec3 => {
  const t = indexTipN(pose), w = clamp(pose.grip ?? 0);
  if (w < 1e-4) return t;
  const g = pinchN(pose);
  return [lerp(t[0], g[0], w), lerp(t[1], g[1], w), lerp(t[2], g[2], w)];
};
/** place a hand so its contact anchor (index tip, or fist centre for cloth grips) lands exactly on `tip` (world) */
export const placeTip = (tip: Vec3, o: { yaw: number; pitch: number; roll?: number; pose: FingerPose }, left: boolean): HandXf => {
  const x: HandXf = { pos: [0, 0, 0], yaw: o.yaw, pitch: o.pitch, roll: o.roll ?? 0, pose: o.pose };
  const t = toW(x, anchorN(o.pose), left);
  return { ...x, pos: [tip[0] - t[0], tip[1] - t[1], tip[2] - t[2]], tip, tipW: 1 };
};

/** yaw that points the fingers along the horizontal direction from a → b */
export const yawTo = (a: Vec3, b: Vec3) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
/** yaw that points the fingers along a character's facing */
export const yawFwd = (face: number) => face + Math.PI;

/** a hand pose expressed in the character's local frame (x = its left, z = forward), heights in world metres */
export const local = (c: { pos: Vec3; face: number }, l: Vec3, o: { yawOff?: number; pitch: number; roll?: number; pose: FingerPose }): HandXf => ({
  pos: toWorld([l[0] * CS, l[1], l[2] * CS], c.pos, c.face),
  yaw: yawFwd(c.face) + (o.yawOff ?? 0),
  pitch: o.pitch,
  roll: o.roll ?? 0,
  pose: o.pose,
});

const angLerp = (a: number, b: number, u: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * u;
};
/** plain linear blend (smoothing happens in `track`, so no per-key easing → no stop-start at keys) */
export const mixXf = (a: HandXf, b: HandXf, u: number): HandXf => {
  const k = clamp(u);
  const pos = lerp3(a.pos, b.pos, k);
  // lift between distant keys so hands travel over the table, not through it
  const d = Math.hypot(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]);
  pos[1] += Math.sin(k * Math.PI) * Math.min(0.05, d * 0.3);
  const wa = a.tipW ?? 0, wb = b.tipW ?? 0;
  const tip: Vec3 | undefined = a.tip && b.tip ? lerp3(a.tip, b.tip, k) : (a.tip ?? b.tip);
  return { pos, yaw: angLerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: angLerp(a.roll, b.roll, k), pose: mixPose(a.pose, b.pose, k), tip, tipW: lerp(wa, wb, k), aim: lerp(a.aim ?? 0.8, b.aim ?? 0.8, k), flex: lerp(a.flex ?? 0.38, b.flex ?? 0.38, k) };
};

/** keyframed hand track: [frame, transform (or fn of frame for contact-tracking keys)] */
export type HKey = [number, HandXf | ((g: number) => HandXf)];
const rawTrack = (keys: HKey[], g: number): HandXf => {
  const at = (k: HKey) => (typeof k[1] === "function" ? k[1](g) : k[1]);
  if (g <= keys[0][0]) return at(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0] = keys[i], [f1] = keys[i + 1];
    if (g < f1) return mixXf(at(keys[i]), at(keys[i + 1]), (g - f0) / Math.max(1, f1 - f0));
  }
  return at(keys[keys.length - 1]);
};
/**
 * Smooth track: the piecewise-linear path filtered with a Gaussian in time (σ frames).
 * Velocity stays continuous through every key (humans don't stop dead at each pose), it is a pure
 * function of the frame (deterministic for Remotion), and holds still hold.
 */
/** per-finger timing: the thumb leads, the index follows, the rest trail a frame or two each (fingers never move in unison) */
// 04 reference (docs/hand-motion-analysis.md): the trailing fingers fold in 4–8 f after the pinch closes → middle/ring/pinky
// trail 2 / 3.5 / 5 f; joint shape (hook) follows the curl, the thumb's opposition leads with the thumb.
const STAGGER: Record<string, number> = { thumb: -1, thumbLift: -1, opp: -1, index: 0, ihook: 0, middle: 2, ring: 3.5, pinky: 5, spread: 1, hook: 1.5, grip: 0 };
export const track = (keys: HKey[], g: number, sigma = 6.5, life = 1): HandXf => {
  const R = Math.ceil(sigma * 2.5);
  const cache = new Map<number, HandXf>();
  const at = (f: number) => {
    let x = cache.get(f);
    if (!x) { x = rawTrack(keys, f); cache.set(f, x); }
    return x;
  };
  let wsum = 0;
  const acc = { p: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, t: [0, 0, 0], tw: 0, tn: 0, aim: 0, flex: 0 };
  const pose: Record<string, number> = {};
  const c = at(g);
  for (let k = -R; k <= R; k++) {
    const w = Math.exp(-(k * k) / (2 * sigma * sigma));
    const x = at(g + k);
    wsum += w;
    for (let i = 0; i < 3; i++) acc.p[i] += x.pos[i] * w;
    acc.yaw += angLerp(c.yaw, x.yaw, 1) * w;
    acc.pitch += x.pitch * w;
    acc.roll += angLerp(c.roll, x.roll, 1) * w;
    acc.tw += (x.tipW ?? 0) * w;
    acc.aim += (x.aim ?? 0.8) * w;
    acc.flex += (x.flex ?? 0.38) * w;
    if (x.tip) { for (let i = 0; i < 3; i++) acc.t[i] += x.tip[i] * w; acc.tn += w; }
    // fingers: staggered in time (integer-frame lerp of the cached samples)
    for (const n of Object.keys(STAGGER)) {
      const d = STAGGER[n], f0 = Math.floor(g + k - d), u = g + k - d - f0;
      const v0 = (at(f0).pose as Record<string, number | undefined>)[n] ?? 0, v1 = (at(f0 + 1).pose as Record<string, number | undefined>)[n] ?? 0;
      pose[n] = (pose[n] ?? 0) + (v0 + (v1 - v0) * u) * w;
    }
  }
  for (const n of Object.keys(pose)) pose[n] /= wsum;
  // living fingers: tiny independent curl drift (never frozen), damped while touching something
  const still = 1 - 0.7 * (acc.tw / wsum);
  const T = g / 30;
  pose.index += life * still * 0.035 * Math.sin(T * 1.7 + 0.3);
  pose.middle += life * still * 0.04 * Math.sin(T * 1.3 + 1.1);
  pose.ring += life * still * 0.045 * Math.sin(T * 1.1 + 2.0);
  pose.pinky += life * still * 0.05 * Math.sin(T * 0.9 + 2.9);
  pose.thumb += life * still * 0.03 * Math.sin(T * 1.5 + 4.0);
  return {
    pos: [acc.p[0] / wsum, acc.p[1] / wsum, acc.p[2] / wsum],
    yaw: acc.yaw / wsum,
    pitch: acc.pitch / wsum,
    roll: acc.roll / wsum,
    pose: pose as unknown as FingerPose,
    tip: acc.tn > 0 ? [acc.t[0] / acc.tn, acc.t[1] / acc.tn, acc.t[2] / acc.tn] : undefined,
    tipW: acc.tw / wsum,
    aim: acc.aim / wsum,
    flex: acc.flex / wsum,
  };
};

/* ------------------------------------------------------------------ */
/* Arm solve: the same two-bone IK as Character.tsx, so the drawn arm    */
/* and the drawn hand always meet at the wrist.                          */
/* ------------------------------------------------------------------ */
const ARM_A = 0.33, ARM_B = 0.34; // Character.tsx IK segment lengths (character units)
const torsoQ = (st: CharState) => new THREE.Quaternion().setFromEuler(new THREE.Euler(st.pose.lean + st.expr.lean - st.expr.recoil, st.pose.twist, 0));
const hipYOf = (st: CharState) => hipHeight(st.pose) - st.expr.recoil * 0.05;
/** character-torso local → world */
const torsoToWorld = (st: CharState, scale: number, v: Vec3): Vec3 => {
  const q = new THREE.Vector3(...v).applyQuaternion(torsoQ(st));
  return toWorld([q.x * scale, (q.y + hipYOf(st)) * scale, q.z * scale], st.pos, st.face);
};
const worldToTorso = (st: CharState, scale: number, w: Vec3): Vec3 => {
  const r = toLocal(w, st.pos, st.face);
  const v = new THREE.Vector3(r[0] / scale, r[1] / scale - hipYOf(st), r[2] / scale).applyQuaternion(torsoQ(st).invert());
  return [v.x, v.y, v.z];
};
const shoulderT = (st: CharState, side: 1 | -1): Vec3 => [0.37 * side, 0.6 + st.expr.shrug * 0.05, 0];

/** bend = solved wrist angle vs the forearm; bendRaw = what the authored pose asked for (before the soft limit) */
export type SolvedHand = { pos: Vec3; quat: THREE.Quaternion; pose: FingerPose; wrist: Vec3; elbow: Vec3; detach: number; bend: number; bendRaw: number; tip?: Vec3; tipW?: number };
/** elbow pole in torso space — identical to Character.tsx (v6): back/down [0.4, −0.5, −1] while the hand is below the
 *  shoulder (elbow up/back → forearm slopes down to the table), blending to mostly-down [0.5, −1, −0.3] for a raised hand
 *  (back/down is anti-parallel to a hand held up in front → elbow flip). Worst case over the short: 148°. */
export const ARM_POLE = (side: 1 | -1, S: Vec3 = [0, 0, 0], T: Vec3 = [0, -1, 0]): Vec3 => {
  const pd = Math.hypot(T[0] - S[0], T[1] - S[1], T[2] - S[2]) || 1;
  const pu0 = clamp(((T[1] - S[1]) / pd + 0.15) / 0.45), pu = pu0 * pu0 * (3 - 2 * pu0);
  return [side * (0.4 + 0.1 * pu), -0.5 - 0.5 * pu, -1 + 0.7 * pu];
};
const MAX_BEND = (50 * Math.PI) / 180; // wrist flexion/deviation limit vs the forearm
/** 04: soft limit. A real wrist stiffens progressively: bends past SOFT_BEND are compressed (tanh) toward MAX_BEND and never
 *  pin on it, so a hand that is asked for too much eases into the limit instead of sticking to a hard 50° stop. */
const SOFT_BEND = (42 * Math.PI) / 180; // v5: 34° → 42°: a wrist flexes freely to ~45° (a hand touching a table in front)
const softBend = (b: number) => (b <= SOFT_BEND ? b : SOFT_BEND + (MAX_BEND - SOFT_BEND) * Math.tanh((b - SOFT_BEND) / (MAX_BEND - SOFT_BEND)) * 0.985);
/**
 * Make a desired hand pose physically attached to `st`'s arm:
 *  1. if the wrist is out of reach, slide the whole hand back toward the shoulder (never float);
 *  2. if the hand bends more than MAX_BEND from the forearm, rotate it about the wrist toward the forearm.
 * `detach` (world m) reports how far the authored pose was out of reach, for scripts/check-hands.ts.
 */
export const solveArm = (st: CharState, scale: number, side: 1 | -1, x: HandXf, left: boolean): SolvedHand => {
  let q = quatOf(x);
  let pos = new THREE.Vector3(...x.pos);
  const sgn = left ? -1 : 1;
  const nat = (n: Vec3, qq: THREE.Quaternion) => new THREE.Vector3(sgn * n[0], n[1], n[2]).multiplyScalar(HK).applyQuaternion(qq);
  const tipN = anchorN(x.pose);
  const S = shoulderT(st, side);
  const maxL = (ARM_A + ARM_B) * 0.96;
  let detach = 0, bend = 0, bendRaw = 0;
  let elbow: Vec3 = [0, 0, 0];
  let w = pos.clone().add(nat(WRIST_N, q));
  for (let it = 0; it < 6; it++) {
    // 1. reach: slide the hand so the wrist is within the arm (never float)
    w = pos.clone().add(nat(WRIST_N, q));
    const wt = worldToTorso(st, scale, [w.x, w.y, w.z]);
    const d = new THREE.Vector3(wt[0] - S[0], wt[1] - S[1], wt[2] - S[2]);
    detach = 0;
    if (d.length() > maxL) {
      detach = (d.length() - maxL) * scale;
      const okT = new THREE.Vector3(...S).add(d.setLength(maxL));
      const okW = torsoToWorld(st, scale, [okT.x, okT.y, okT.z]);
      pos.add(new THREE.Vector3(okW[0] - w.x, okW[1] - w.y, okW[2] - w.z));
      w = pos.clone().add(nat(WRIST_N, q));
    }
    // 2. wrist bend vs forearm: rotate about the wrist toward the forearm
    const T = worldToTorso(st, scale, [w.x, w.y, w.z]);
    const k = ik2(S, T, ARM_A, ARM_B, ARM_POLE(side, S, T));
    elbow = torsoToWorld(st, scale, k.e);
    const fore = new THREE.Vector3(w.x - elbow[0], w.y - elbow[1], w.z - elbow[2]).normalize();
    // contact hands: aim the fingers along the forearm with a natural downward wrist flex.
    // 04: aim ONCE (first iteration). Re-aiming every iteration flip-flopped when the hand was close to the
    // shoulder (folded arm → ambiguous elbow) and the wrist jumped up to 12 cm/frame.
    if (it === 0 && x.tipW && x.tipW > 1e-3) {
      const yawA = Math.atan2(-fore.x, -fore.z);
      // v5: a contact hand's fingers always point DOWN to its contact (≥ 20°): with the low elbows of this seated cast the
      // forearm rises, and aiming along it put the wrist under the table (fingers sank 10 cm into it, user screenshot 193837)
      const pitchA = Math.min(Math.asin(Math.max(-1, Math.min(1, fore.y))) - (x.flex ?? 0.38), -0.35);
      const qAim = quatOf({ yaw: yawA, pitch: pitchA, roll: x.roll });
      const q0 = quatOf(x);
      q = q0.clone().slerp(qAim, (x.aim ?? 0.8) * x.tipW);
      pos = w.clone().sub(nat(WRIST_N, q));
    }
    const fingers = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    bend = fingers.angleTo(fore);
    bendRaw = Math.max(bendRaw, bend);
    if (bend > SOFT_BEND) {
      const axis = new THREE.Vector3().crossVectors(fingers, fore).normalize();
      const nb = softBend(bend);
      q = new THREE.Quaternion().setFromAxisAngle(axis, bend - nb).multiply(q);
      pos = w.clone().sub(nat(WRIST_N, q));
      bend = nb;
    }
    // 3. contact: put the fingertip back on its target, then re-check reach/bend
    if (!x.tip || !x.tipW || x.tipW < 1e-3) break;
    const cur = pos.clone().add(nat(tipN, q));
    const want = cur.clone().lerp(new THREE.Vector3(...x.tip), x.tipW);
    if (cur.distanceTo(want) < 5e-4) break;
    pos.add(want.sub(cur));
  }
  w = pos.clone().add(nat(WRIST_N, q));
  return { pos: [pos.x, pos.y, pos.z], quat: q, pose: x.pose, wrist: [w.x, w.y, w.z], elbow, detach, bend, bendRaw, tip: x.tip, tipW: x.tipW };
};

/** check helper: angle (rad) between the shoulder→wrist direction (torso space) and the arm IK pole
 *  (ARM_POLE, same as Character.tsx). Near π the two-bone IK is singular and the elbow can flip. */
export const poleAngle = (st: CharState, scale: number, side: 1 | -1, wristW: Vec3) => {
  const T = worldToTorso(st, scale, wristW), S = shoulderT(st, side);
  const d = new THREE.Vector3(T[0] - S[0], T[1] - S[1], T[2] - S[2]).normalize();
  return d.angleTo(new THREE.Vector3(...ARM_POLE(side, S, T)).normalize());
};

/* ------------------------------------------------------------------ */
/* 04 v4: collision proxies. User: "hands pass through each other" →   */
/* check-hands flags hand↔hand and hand↔other-forearm penetration.     */
/* ------------------------------------------------------------------ */
const fingerPts = (curl: number, hook: number, x: number, len: number): Vec3[] => {
  const j = jointAngles(curl, hook);
  const out: Vec3[] = [];
  let y = 0, z = -0.46, a = 0;
  for (const [ang, l] of [[j[0], len], [j[1], len * 0.85], [j[2], len * 0.62]] as const) {
    a += ang;
    y += l * Math.sin(a);
    z += -l * Math.cos(a);
    out.push([x, y, z]);
  }
  return out;
};
/** world-space spheres [centre, radius] approximating a solved MacroHand (same geometry as v4 MacroHand.tsx) */
export const handSpheres = (h: { pos: Vec3; quat: THREE.Quaternion; pose: FingerPose }, left: boolean): [Vec3, number][] => {
  const p = h.pose, hk = (p.hook ?? 0);
  const nat: [Vec3, number][] = [
    [[0, 0, 0.12], 0.42], [[0, 0, -0.3], 0.36], [[0, 0, 0.62], 0.26],
    ...fingerPts(p.index, hk + (p.ihook ?? 0), -0.33, 0.35).map((q) => [q, 0.12] as [Vec3, number]),
    ...fingerPts(p.middle, hk, -0.11, 0.38).map((q) => [q, 0.125] as [Vec3, number]),
    ...fingerPts(p.ring, hk, 0.11, 0.35).map((q) => [q, 0.12] as [Vec3, number]),
    ...fingerPts(p.pinky, hk, 0.32, 0.28).map((q) => [q, 0.105] as [Vec3, number]),
    [thumbTipN(p), 0.13],
  ];
  const sg = left ? -1 : 1;
  return nat.map(([n, r]) => {
    const v = new THREE.Vector3(sg * n[0], n[1], n[2]).multiplyScalar(HK).applyQuaternion(h.quat);
    return [[h.pos[0] + v.x, h.pos[1] + v.y, h.pos[2] + v.z], r * HK] as [Vec3, number];
  });
};
const segDist = (p: Vec3, a: Vec3, b: Vec3) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = clamp((ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / Math.max(1e-9, ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2));
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
};
/** deepest penetration (m, > 0 = overlapping): hand↔hand, and each hand↔the OTHER forearm (Character limb r ≈ 0.06 × scale) */
export const handOverlap = (L: SolvedHand, R: SolvedHand, scale: number) => {
  const sl = handSpheres(L, true), sr = handSpheres(R, false);
  let hands = -1, armL = -1, armR = -1;
  for (const [a, ra] of sl) for (const [b, rb] of sr) hands = Math.max(hands, ra + rb - Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  const fr = 0.065 * scale;
  for (const [a, ra] of sl) armR = Math.max(armR, ra + fr - segDist(a, R.elbow, R.wrist)); // left hand vs right forearm
  for (const [b, rb] of sr) armL = Math.max(armL, rb + fr - segDist(b, L.elbow, L.wrist)); // right hand vs left forearm
  return { hands, armL, armR };
};

/**
 * v5 (user: "fingertips go inside things"): no part of a hand may sink into the table/shirt. Lifts the solved hand by the
 * deepest penetration of its sphere proxies below the surface (table top + 6 mm of cloth). Continuous in the frame, so it
 * never pops; `lift` is reported for the checks.
 */
export const FLOOR = TOP + 0.006;
const floorPen = (h: SolvedHand, left: boolean) => {
  let pen = 0;
  for (const [c, r] of handSpheres(h, left)) {
    if (c[0] < TABLE.x0 || c[0] > TABLE.x1 || c[2] < TABLE.z0 || c[2] > TABLE.z1) continue;
    pen = Math.max(pen, FLOOR - (c[1] - r));
  }
  return pen;
};
/** penetration (m) of one finger chain below the surface, for a given curl */
const fingerPen = (h: SolvedHand, left: boolean, curl: number, hook: number, x: number, len: number, r: number) => {
  const sg = left ? -1 : 1;
  let pen = 0;
  for (const n of fingerPts(curl, hook, x, len)) {
    const v = new THREE.Vector3(sg * n[0], n[1], n[2]).multiplyScalar(HK).applyQuaternion(h.quat);
    const c: Vec3 = [h.pos[0] + v.x, h.pos[1] + v.y, h.pos[2] + v.z];
    if (c[0] < TABLE.x0 || c[0] > TABLE.x1 || c[2] < TABLE.z0 || c[2] > TABLE.z1) continue;
    pen = Math.max(pen, FLOOR - (c[1] - r * HK));
  }
  return pen;
};
const FINGERS = [
  ["middle", -0.11, 0.38, 0.125], ["ring", 0.11, 0.35, 0.12], ["pinky", 0.32, 0.28, 0.105], ["index", -0.33, 0.35, 0.12],
] as const;
/**
 * v5 (user: "fingertips go inside things… never let one object pass through another"): nothing of a hand may sink into the
 * table/shirt. 1. like a real hand, a finger that meets the surface stops on it and curls: each finger (the index only when it
 * is not the contact finger) gets just enough extra curl to rest on the surface (bisection → continuous); 2. whatever still
 * penetrates lifts the whole hand. `lift`/`curled` are reported for the checks.
 */
export const keepAboveTable = (h0: SolvedHand, left: boolean): SolvedHand & { lift: number; curled: number } => {
  const pose = { ...h0.pose } as FingerPose & Record<string, number>;
  const contactIndex = (h0.tipW ?? 0) > 0.3 && (pose.grip ?? 0) < 0.5;
  let curled = 0;
  for (const [name, x, len, r] of FINGERS) {
    if (name === "index" && contactIndex) continue;
    const hook = (pose.hook ?? 0) + (name === "index" ? pose.ihook ?? 0 : 0);
    const c0 = pose[name];
    if (fingerPen(h0, left, c0, hook, x, len, r) <= 0) continue;
    let lo = 0, hi = 0.9;
    if (fingerPen(h0, left, c0 + hi, hook, x, len, r) > 0) lo = hi;
    else for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (fingerPen(h0, left, c0 + m, hook, x, len, r) > 0) lo = m; else hi = m; }
    const add = lo === 0.9 ? 0.9 : hi;
    pose[name] = c0 + add;
    curled = Math.max(curled, add);
  }
  const h: SolvedHand = { ...h0, pose };
  const pen = floorPen(h, left);
  if (pen <= 0) return { ...h, lift: 0, curled };
  return { ...h, pos: [h.pos[0], h.pos[1] + pen, h.pos[2]], wrist: [h.wrist[0], h.wrist[1] + pen, h.wrist[2]], lift: pen, curled };
};

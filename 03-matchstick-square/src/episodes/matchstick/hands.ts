import * as THREE from "three";
import type { FingerPose } from "../../huhly/MacroHand";
import { ik2, toLocal, toWorld } from "../../fable/kit";
import { hipHeight, type CharState } from "../../lib/rig";
import { clamp, lerp, lerp3 } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { CS } from "./layout";

/**
 * Detailed MacroHand placement (the coin-toss rig): every hand is a full transform + finger pose in world
 * space. The character's arm IK reaches the hand's wrist and its box hand is hidden.
 * MacroHand native frame: right hand, back of hand +y, fingers −z, thumb on −x, 1 unit ≈ palm/0.92.
 */
export const HK = 0.14 * CS; // macro units → world (coin-toss used 0.14 for a scale-1 character)
/** tip/tipW: optional fingertip contact (world) the solver must keep after reach + wrist limits */
export type HandXf = { pos: Vec3; yaw: number; pitch: number; roll: number; pose: FingerPose; tip?: Vec3; tipW?: number };
export const WRIST_N: Vec3 = [0, 0, 0.85];

/* ---------------- poses (coin-toss set + gestures for this short) ---------------- */
// kept free of React imports so node checks (scripts/check-hands.ts) can load this file
export const mixPose = (a: FingerPose, b: FingerPose, t: number): FingerPose => ({
  index: lerp(a.index, b.index, t), middle: lerp(a.middle, b.middle, t), ring: lerp(a.ring, b.ring, t), pinky: lerp(a.pinky, b.pinky, t),
  thumb: lerp(a.thumb, b.thumb, t), thumbLift: lerp(a.thumbLift, b.thumbLift, t), spread: lerp(a.spread ?? 0, b.spread ?? 0, t),
});
export const P = {
  relaxed: { index: 0.25, middle: 0.3, ring: 0.35, pinky: 0.4, thumb: 0.3, thumbLift: 0 } as FingerPose,
  point: { index: 0.05, middle: 0.9, ring: 0.95, pinky: 0.95, thumb: 0.8, thumbLift: 0 } as FingerPose,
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
export const indexTipN = (pose: FingerPose): Vec3 => {
  const c = pose.index, len = 0.35;
  let y = 0, z = -0.46, a = 0;
  for (const [ang, l] of [[-c * 0.9, len], [-c * 1.3, len * 0.85], [-c * 0.9, len * 0.62]] as const) {
    a += ang;
    y += l * Math.sin(-a) * -1; // rotate (0,0,−l) by a about x: y' = l·sin(a)
    z += -l * Math.cos(a);
  }
  // pad of the fingertip sits ~one finger radius below the bone line
  return [-0.33, y - 0.085, z];
};

/** place a hand so its index fingertip lands exactly on `tip` (world) */
export const placeTip = (tip: Vec3, o: { yaw: number; pitch: number; roll?: number; pose: FingerPose }, left: boolean): HandXf => {
  const x: HandXf = { pos: [0, 0, 0], yaw: o.yaw, pitch: o.pitch, roll: o.roll ?? 0, pose: o.pose };
  const t = toW(x, indexTipN(o.pose), left);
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
  return { pos, yaw: angLerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: angLerp(a.roll, b.roll, k), pose: mixPose(a.pose, b.pose, k), tip, tipW: lerp(wa, wb, k) };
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
const STAGGER: Record<string, number> = { thumb: -1, thumbLift: -1, index: 0, middle: 1.5, ring: 3, pinky: 4.5, spread: 1 };
export const track = (keys: HKey[], g: number, sigma = 6.5, life = 1): HandXf => {
  const R = Math.ceil(sigma * 2.5);
  const cache = new Map<number, HandXf>();
  const at = (f: number) => {
    let x = cache.get(f);
    if (!x) { x = rawTrack(keys, f); cache.set(f, x); }
    return x;
  };
  let wsum = 0;
  const acc = { p: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, t: [0, 0, 0], tw: 0, tn: 0 };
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

export type SolvedHand = { pos: Vec3; quat: THREE.Quaternion; pose: FingerPose; wrist: Vec3; elbow: Vec3; detach: number; bend: number };
const MAX_BEND = (50 * Math.PI) / 180; // wrist flexion/deviation limit vs the forearm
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
  const tipN = indexTipN(x.pose);
  const S = shoulderT(st, side);
  const maxL = (ARM_A + ARM_B) * 0.96;
  let detach = 0, bend = 0;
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
    const k = ik2(S, T, ARM_A, ARM_B, [side * 0.4, -0.5, -1]);
    elbow = torsoToWorld(st, scale, k.e);
    const fore = new THREE.Vector3(w.x - elbow[0], w.y - elbow[1], w.z - elbow[2]).normalize();
    // contact hands: aim the fingers along the forearm with a natural downward wrist flex
    if (x.tipW && x.tipW > 1e-3) {
      const yawA = Math.atan2(-fore.x, -fore.z);
      const pitchA = Math.asin(Math.max(-1, Math.min(1, fore.y))) - 0.38;
      const qAim = quatOf({ yaw: yawA, pitch: pitchA, roll: x.roll });
      const q0 = quatOf(x);
      q = q0.clone().slerp(qAim, 0.8 * x.tipW);
      pos = w.clone().sub(nat(WRIST_N, q));
    }
    const fingers = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    bend = fingers.angleTo(fore);
    if (bend > MAX_BEND) {
      const axis = new THREE.Vector3().crossVectors(fingers, fore).normalize();
      q = new THREE.Quaternion().setFromAxisAngle(axis, bend - MAX_BEND).multiply(q);
      pos = w.clone().sub(nat(WRIST_N, q));
      bend = MAX_BEND;
    }
    // 3. contact: put the fingertip back on its target, then re-check reach/bend
    if (!x.tip || !x.tipW || x.tipW < 1e-3) break;
    const cur = pos.clone().add(nat(tipN, q));
    const want = cur.clone().lerp(new THREE.Vector3(...x.tip), x.tipW);
    if (cur.distanceTo(want) < 5e-4) break;
    pos.add(want.sub(cur));
  }
  w = pos.clone().add(nat(WRIST_N, q));
  return { pos: [pos.x, pos.y, pos.z], quat: q, pose: x.pose, wrist: [w.x, w.y, w.z], elbow, detach, bend };
};

import * as THREE from "three";
import { HAND_POSES, mixPose, type FingerPose } from "../../huhly/MacroHand";
import { toWorld } from "../../fable/kit";
import { clamp, easeInOut, lerp, lerp3 } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { CS } from "./layout";

/**
 * Detailed MacroHand placement (the coin-toss rig): every hand is a full transform + finger pose in world
 * space. The character's arm IK reaches the hand's wrist and its box hand is hidden.
 * MacroHand native frame: right hand, back of hand +y, fingers −z, thumb on −x, 1 unit ≈ palm/0.92.
 */
export const HK = 0.14 * CS; // macro units → world (coin-toss used 0.14 for a scale-1 character)
export type HandXf = { pos: Vec3; yaw: number; pitch: number; roll: number; pose: FingerPose };
export const WRIST_N: Vec3 = [0, 0, 0.85];

/* ---------------- poses (coin-toss set + gestures for this short) ---------------- */
export const P = {
  relaxed: HAND_POSES.relaxed,
  point: HAND_POSES.point,
  pinch: HAND_POSES.pinch,
  press: HAND_POSES.press,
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
  return { ...x, pos: [tip[0] - t[0], tip[1] - t[1], tip[2] - t[2]] };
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
export const mixXf = (a: HandXf, b: HandXf, u: number): HandXf => {
  const k = easeInOut(clamp(u));
  // arc slightly upwards between distant keys so hands lift off the table instead of sliding through it
  const pos = lerp3(a.pos, b.pos, k);
  const d = Math.hypot(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]);
  pos[1] += Math.sin(k * Math.PI) * Math.min(0.06, d * 0.35);
  return { pos, yaw: angLerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: angLerp(a.roll, b.roll, k), pose: mixPose(a.pose, b.pose, k) };
};

/** keyframed hand track: [frame, transform (or fn of frame for contact-tracking keys)] */
export type HKey = [number, HandXf | ((g: number) => HandXf)];
export const track = (keys: HKey[], g: number): HandXf => {
  const at = (k: HKey) => (typeof k[1] === "function" ? k[1](g) : k[1]);
  if (g <= keys[0][0]) return at(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0] = keys[i], [f1] = keys[i + 1];
    if (g < f1) return mixXf(at(keys[i]), at(keys[i + 1]), (g - f0) / Math.max(1, f1 - f0));
  }
  return at(keys[keys.length - 1]);
};

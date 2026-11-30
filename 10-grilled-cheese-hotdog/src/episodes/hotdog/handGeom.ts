/**
 * Hand skeleton shared by the ToyHand renderer and the collision proxies (pure TS).
 * Right hand, native units: back of hand +y, fingers −z, wrist at [0, 0, 0.85]. Bone lengths/pivots are the
 * MacroHand ones (grips in layout.ts depend on them); only splay is tighter so fingers sit together like a real
 * relaxed hand (v2, user: "hands … disjoint … make it as same as human behaviours").
 */
import * as THREE from "three";
import type { FP } from "./layout";

export const FINGERS = (pose: FP): { name: string; x: number; curl: number; len: number; splay: number; w: number }[] => [
  { name: "index", x: -0.33, curl: pose.index, len: 0.35, splay: 0.03 + pose.spread + pose.vee, w: 0.205 },
  { name: "middle", x: -0.11, curl: pose.middle, len: 0.38, splay: 0.008 - pose.vee, w: 0.21 },
  { name: "ring", x: 0.11, curl: pose.ring, len: 0.35, splay: -0.012 - pose.spread * 0.5, w: 0.2 },
  { name: "pinky", x: 0.32, curl: pose.pinky, len: 0.28, splay: -0.035 - pose.spread, w: 0.182 },
];
/** joint angles: knuckle, middle, end (human fingers curl most at the middle joint) */
export const JOINTS = (curl: number): [number, number, number] => [-curl * 0.9, -curl * 1.3, -curl * 0.9];
export const SEG_LEN = (len: number) => [len, len * 0.85, len * 0.62];
export const THUMB = {
  base: [-0.5, 0.05, -0.12] as const,
  rot: (pose: FP) => [0, 0.9 - pose.thumb * 0.6, 0.35 + pose.thumbLift] as const,
  tipRot: (pose: FP) => [0, -0.5 * pose.thumb, 0] as const,
  len: [0.34, 0.3] as const,
  w: 0.21,
};
/** wrist: an oval tube from the palm heel into the sleeve cuff */
export const WRIST = { z0: 0.42, z1: 1.04, rx: 0.3, ry: 0.23 };

export const handLocalSpheres = (pose: FP): { p: THREE.Vector3; r: number; part: string }[] => {
  const out: { p: THREE.Vector3; r: number; part: string }[] = [];
  // palm (0.92 × 0.27 × 0.98) as a 3×3 grid of r 0.14
  for (const x of [-0.3, 0, 0.3]) for (const z of [-0.33, 0, 0.33]) out.push({ p: new THREE.Vector3(x, 0, z), r: 0.14, part: "palm" });
  // heel + wrist oval (rx 0.3, ry 0.23): two rows of r 0.23
  for (const z of [0.52, 0.67, 0.82]) for (const x of [-0.07, 0.07]) out.push({ p: new THREE.Vector3(x, 0, z), r: 0.23, part: "heel" });
  for (const f of FINGERS(pose)) {
    const [a0, a1, a2] = JOINTS(f.curl);
    const [l0, l1, l2] = SEG_LEN(f.len);
    const m0 = new THREE.Matrix4().compose(new THREE.Vector3(f.x, 0, -0.46), new THREE.Quaternion().setFromEuler(new THREE.Euler(a0, f.splay, 0)), new THREE.Vector3(1, 1, 1));
    const m1 = m0.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -l0), new THREE.Quaternion().setFromEuler(new THREE.Euler(a1, 0, 0)), new THREE.Vector3(1, 1, 1)));
    const m2 = m1.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -l1), new THREE.Quaternion().setFromEuler(new THREE.Euler(a2, 0, 0)), new THREE.Vector3(1, 1, 1)));
    const segs: [THREE.Matrix4, number][] = [[m0, l0], [m1, l1], [m2, l2]];
    segs.forEach(([m, l], i) => {
      for (const t of [0.15, 0.55, 0.95]) out.push({ p: new THREE.Vector3(0, 0, -l * t).applyMatrix4(m), r: 0.1, part: `${f.name}${i}` });
    });
  }
  const mt = new THREE.Matrix4().compose(new THREE.Vector3(...THUMB.base), new THREE.Quaternion().setFromEuler(new THREE.Euler(...THUMB.rot(pose))), new THREE.Vector3(1, 1, 1));
  const mt1 = mt.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -THUMB.len[0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...THUMB.tipRot(pose))), new THREE.Vector3(1, 1, 1)));
  out.push({ p: new THREE.Vector3(0.05, -0.02, 0.12).applyMatrix4(mt), r: 0.16, part: "thumbBall" });
  for (const t of [0.2, 0.6, 0.95]) out.push({ p: new THREE.Vector3(0, 0, -THUMB.len[0] * t).applyMatrix4(mt), r: 0.1, part: "thumb0" });
  for (const t of [0.2, 0.6, 0.95]) out.push({ p: new THREE.Vector3(0, 0, -THUMB.len[1] * t).applyMatrix4(mt1), r: 0.095, part: "thumb1" });
  return out;
};

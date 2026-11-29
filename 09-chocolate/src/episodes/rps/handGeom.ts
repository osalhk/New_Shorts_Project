/** MacroHand sphere proxies in native hand units (right hand), from MacroHand's own FK. Pure TS. */
import * as THREE from "three";
import type { FP } from "./layout";

export const handLocalSpheres = (pose: FP): { p: THREE.Vector3; r: number; part: string }[] => {
  const out: { p: THREE.Vector3; r: number; part: string }[] = [];
  // palm (0.92 × 0.27 × 0.98) as a 3×3 grid of r 0.135 + heel capsule
  for (const x of [-0.3, 0, 0.3]) for (const z of [-0.33, 0, 0.33]) out.push({ p: new THREE.Vector3(x, 0, z), r: 0.14, part: "palm" });
  for (const z of [0.45, 0.62, 0.8]) out.push({ p: new THREE.Vector3(0, -0.02, z), r: 0.21, part: "heel" });
  const fingers: [number, number, number, number, string][] = [
    [-0.33, pose.index, 0.35, 0.06 + pose.spread + pose.vee, "index"],
    [-0.11, pose.middle, 0.38, 0.02 - pose.vee, "middle"],
    [0.11, pose.ring, 0.35, -0.02 - pose.spread * 0.5, "ring"],
    [0.33, pose.pinky, 0.28, -0.07 - pose.spread, "pinky"],
  ];
  for (const [x, curl, len, splay, name] of fingers) {
    const m0 = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, -0.46), new THREE.Quaternion().setFromEuler(new THREE.Euler(-curl * 0.9, splay, 0)), new THREE.Vector3(1, 1, 1));
    const m1 = m0.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -len), new THREE.Quaternion().setFromEuler(new THREE.Euler(-curl * 1.3, 0, 0)), new THREE.Vector3(1, 1, 1)));
    const m2 = m1.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -len * 0.85), new THREE.Quaternion().setFromEuler(new THREE.Euler(-curl * 0.9, 0, 0)), new THREE.Vector3(1, 1, 1)));
    const segs: [THREE.Matrix4, number][] = [[m0, len], [m1, len * 0.85], [m2, len * 0.62]];
    segs.forEach(([m, l], i) => {
      for (const t of [0.15, 0.55, 0.95]) out.push({ p: new THREE.Vector3(0, 0, -l * t).applyMatrix4(m), r: 0.09, part: `${name}${i}` });
    });
  }
  const mt = new THREE.Matrix4().compose(new THREE.Vector3(-0.5, 0.05, -0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.9 - pose.thumb * 0.6, 0.35 + pose.thumbLift)), new THREE.Vector3(1, 1, 1));
  const mt1 = mt.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -0.34), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.5 * pose.thumb, 0)), new THREE.Vector3(1, 1, 1)));
  out.push({ p: new THREE.Vector3(0.05, -0.02, 0.12).applyMatrix4(mt), r: 0.16, part: "thumbBall" });
  for (const t of [0.2, 0.6, 0.95]) out.push({ p: new THREE.Vector3(0, 0, -0.34 * t).applyMatrix4(mt), r: 0.1, part: "thumb0" });
  for (const t of [0.2, 0.6, 0.95]) out.push({ p: new THREE.Vector3(0, 0, -0.3 * t).applyMatrix4(mt1), r: 0.095, part: "thumb1" });
  return out;
};


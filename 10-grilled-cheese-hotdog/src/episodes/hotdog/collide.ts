/**
 * 10 collision proxies (ported from 09) (pure TS) — user rule: "objects cannot go through any objects".
 * Bodies = oriented boxes built with the same transforms as Character.tsx (pelvis, thighs, torso, neck, head + hair,
 * Mira's bag, the idle far arm). Playing arms = sphere chains along the IK upper arm and forearm. Hands = spheres per
 * finger segment from MacroHand's own FK (palm, heel, 4 fingers × 3 segments, thumb). Table = cylinder, bar = box.
 */
import * as THREE from "three";
import { toWorld } from "../../fable/kit";
import { clamp } from "../../lib/anim";
import { hipHeight, type CharState } from "../../lib/rig";
import type { Vec3 } from "../../lib/types";
import { handLocalSpheres } from "./handGeom";
import { BOARD, BT, COUNTER, GRIDDLE, GT, HK, handQuat, originFromWrist, TOP, type FP } from "./layout";

/** oriented box; `rr` = corner rounding radius (Character.tsx `round`), world units */
export type OBB = { name: string; c: THREE.Vector3; q: THREE.Quaternion; h: THREE.Vector3; rr?: number };
export type Sph = { name: string; p: THREE.Vector3; r: number };

const v3 = (a: Vec3) => new THREE.Vector3(...a);

/** body boxes of one character (world) */
export const bodyBoxes = (st: CharState, scale: number, who: string, cameraPos: Vec3, playSide: 1 | -1): OBB[] => {
  const hipY = hipHeight(st.pose) - st.expr.recoil * 0.05;
  const qFace = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, st.face, 0));
  const qT = new THREE.Quaternion().setFromEuler(new THREE.Euler(st.pose.lean + st.expr.lean - st.expr.recoil, st.pose.twist, 0));
  const P = v3(st.pos);
  // local (root, unscaled) → world
  const W = (l: THREE.Vector3) => v3(toWorld([l.x * scale, l.y * scale, l.z * scale], st.pos, st.face));
  const box = (name: string, center: THREE.Vector3, q: THREE.Quaternion, size: Vec3, round = 0.04): OBB => ({
    name: `${who}.${name}`, c: W(center), q: qFace.clone().multiply(q), h: v3(size).multiplyScalar(scale / 2), rr: round * scale,
  });
  const hip = new THREE.Vector3(0, hipY, 0);
  const torso = (p: Vec3) => hip.clone().add(v3(p).applyQuaternion(qT));
  const out: OBB[] = [];
  out.push(box("pelvis", hip.clone().add(new THREE.Vector3(0, 0.02, 0)), new THREE.Quaternion(), [0.52, 0.2, 0.3], 0.05));
  for (const s of [1, -1]) out.push(box(`thigh${s}`, hip.clone().add(new THREE.Vector3(0.15 * s, -0.21, 0)), new THREE.Quaternion(), [0.21, 0.46, 0.23]));
  out.push(box("torso", torso([0, 0.36, 0]), qT, [0.58, 0.62, 0.32], 0.06));
  out.push(box("neck", torso([0, 0.72, 0]), qT, [0.2, 0.14, 0.2]));
  // head yaw/pitch from gaze, exactly as Character.tsx
  const headWorld: Vec3 = [st.pos[0], st.pos[1] + hipY * scale + 1.0 * scale, st.pos[2]];
  const tgt = st.gaze === "camera" ? cameraPos : st.gaze;
  const dx = tgt[0] - headWorld[0], dy = tgt[1] - headWorld[1], dz = tgt[2] - headWorld[2];
  let yaw = Math.atan2(dx, dz) - st.face;
  while (yaw > Math.PI) yaw -= Math.PI * 2;
  while (yaw < -Math.PI) yaw += Math.PI * 2;
  const pitch = Math.atan2(dy, Math.hypot(dx, dz));
  const hYaw = st.pose.headYaw + clamp(yaw * 0.5, -0.75, 0.75);
  const hPitch = st.pose.headPitch + clamp(-pitch * 0.4, -0.35, 0.45) - st.expr.recoil * 0.6;
  const hRoll = st.pose.headRoll + st.expr.headRoll;
  const qH = qT.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(hPitch, hYaw, hRoll)));
  const headAt = (p: Vec3) => torso([0, 0.74, 0]).add(v3(p).applyQuaternion(qH));
  // head 0.64×0.58×0.56 from 0.75 (+ bob/curls hair to ~1.45 and ±0.40): one box 0.80 × 0.70 × 0.66
  out.push(box("head", headAt([0, 0.37, -0.02]), qH, [0.8, 0.7, 0.66], 0.08));
  if (who === "mira") out.push(box("bag", torso([-0.33, 0.06, 0.02]), qT, [0.12, 0.3, 0.32]));
  // the idle far arm (box arm, FK as Character.tsx)
  const side = (-playSide) as 1 | -1;
  const shX = side === 1 ? st.pose.lShX : st.pose.rShX, shZ = side === 1 ? st.pose.lShZ : st.pose.rShZ, el = side === 1 ? st.pose.lEl : st.pose.rEl;
  const qS = qT.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(shX, 0, shZ * side)));
  const sh = torso([0.37 * side, 0.6 + st.expr.shrug * 0.05, 0]);
  out.push(box("farUpper", sh.clone().add(new THREE.Vector3(0, -0.16, 0).applyQuaternion(qS)), qS, [0.16, 0.36, 0.16]));
  const qE = qS.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-el, 0, 0)));
  const elb = sh.clone().add(new THREE.Vector3(0, -0.33, 0).applyQuaternion(qS));
  out.push(box("farFore", elb.clone().add(new THREE.Vector3(0, -0.14, 0).applyQuaternion(qE)), qE, [0.145, 0.3, 0.145]));
  out.push(box("farHand", elb.clone().add(new THREE.Vector3(0, -0.33, 0).applyQuaternion(qE)), qE, [0.14, 0.14, 0.12]));
  void P;
  return out;
};

export type HandLike = { W: Vec3; F: Vec3; B: Vec3; pose: FP; S: Vec3; E: Vec3 };
export const handSpheres = (h: HandLike, scale: number, left: boolean, who: string): Sph[] => {
  const hk = HK(scale);
  const q = handQuat(h.F, h.B);
  const o = v3(originFromWrist(h.W, q, hk));
  return handLocalSpheres(h.pose).map((s) => ({
    name: `${who}.hand.${s.part}`,
    p: new THREE.Vector3(left ? -s.p.x : s.p.x, s.p.y, s.p.z).multiplyScalar(hk).applyQuaternion(q).add(o),
    r: s.r * hk,
  }));
};
/** IK arm as sphere chains (smoothArms radii: upper 0.088→0.07, fore 0.07→0.06) */
export const armSpheres = (h: HandLike, scale: number, who: string): Sph[] => {
  const out: Sph[] = [];
  const S = v3(h.S), E = v3(h.E), Wr = v3(h.W);
  for (let i = 0; i <= 8; i++) { const t = i / 8; out.push({ name: `${who}.upper${t < 0.3 ? ".root" : ""}`, p: S.clone().lerp(E, t), r: (0.088 - 0.018 * t) * scale }); }
  for (let i = 1; i <= 8; i++) { const t = i / 8; out.push({ name: `${who}.fore`, p: E.clone().lerp(Wr, t), r: (0.07 - 0.008 * t) * scale }); }
  return out;
};

/** penetration depth of a sphere into an OBB (> 0 = inside) */
export const depthOBB = (s: Sph, b: OBB) => {
  // rounded box = box shrunk by rr, inflated by rr (signed distance)
  const rr = Math.min(b.rr ?? 0, b.h.x, b.h.y, b.h.z);
  const l = s.p.clone().sub(b.c).applyQuaternion(b.q.clone().invert());
  const d = new THREE.Vector3(Math.abs(l.x) - (b.h.x - rr), Math.abs(l.y) - (b.h.y - rr), Math.abs(l.z) - (b.h.z - rr));
  const outside = new THREE.Vector3(Math.max(d.x, 0), Math.max(d.y, 0), Math.max(d.z, 0)).length();
  const inside = Math.min(Math.max(d.x, d.y, d.z), 0);
  return s.r - (outside + inside - rr);
};
/** counter (top slab + cabinet), cutting board, griddle body: the static environment */
export const envBoxes = (): OBB[] => {
  const q = new THREE.Quaternion();
  const box = (name: string, c: Vec3, size: Vec3, rr = 0.004): OBB => ({ name, c: v3(c), q, h: v3(size).multiplyScalar(0.5), rr });
  const cx = (COUNTER.x0 + COUNTER.x1) / 2, cz = (COUNTER.z0 + COUNTER.z1) / 2;
  return [
    box("counter", [cx, TOP / 2, cz], [COUNTER.x1 - COUNTER.x0, TOP, COUNTER.z1 - COUNTER.z0], 0.01),
    box("board", [BOARD.c[0], (TOP + BT) / 2, BOARD.c[1]], [BOARD.w, BT - TOP, BOARD.d]),
    box("griddle", [GRIDDLE.c[0], (TOP + GT) / 2, GRIDDLE.c[1]], [GRIDDLE.w + 0.02, GT - TOP, GRIDDLE.d + 0.02]),
  ];
};

/**
 * Fable kit: global-time keyframe tracks (seconds), small vector helpers and a toon gradient.
 * Tracks are authored on the whole-episode timeline so continuity (jar level, baskets, curtains,
 * character positions) is a single source of truth that every camera simply looks at.
 */
import * as THREE from "three";
import type { Vec3 } from "../lib/types";

export const FPS = 30;
/** key: [seconds, value, mode]. "cut" = jump to this value exactly at t (hold the previous value until then). */
export type Mode = "ease" | "lin" | "cut" | "out" | "in";
export type Key<T> = [number, T, Mode?];

const ease = (m: Mode | undefined, u: number) => {
  const x = Math.min(1, Math.max(0, u));
  if (m === "lin") return x;
  if (m === "out") return 1 - Math.pow(1 - x, 3);
  if (m === "in") return x * x * x;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** find the segment around t; returns [k0, k1, eased u] */
export const seg = <T>(keys: Key<T>[], t: number): [Key<T>, Key<T>, number] => {
  if (keys.length === 1 || t <= keys[0][0]) return [keys[0], keys[0], 0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t < b[0]) {
      if (b[2] === "cut") return [a, a, 0];
      return [a, b, ease(b[2], (t - a[0]) / Math.max(1e-6, b[0] - a[0]))];
    }
  }
  const z = keys[keys.length - 1];
  return [z, z, 0];
};
export const num = (keys: Key<number>[] | undefined, t: number, fb = 0) => {
  if (!keys || !keys.length) return fb;
  const [a, b, u] = seg(keys, t);
  return a[1] + (b[1] - a[1]) * u;
};
export const vec = (keys: Key<Vec3>[] | undefined, t: number, fb: Vec3 = [0, 0, 0]): Vec3 => {
  if (!keys || !keys.length) return fb;
  const [a, b, u] = seg(keys, t);
  return [0, 1, 2].map((k) => a[1][k] + (b[1][k] - a[1][k]) * u) as Vec3;
};
export const step = <T>(keys: Key<T>[] | undefined, t: number, fb: T): T => {
  if (!keys || !keys.length) return fb;
  let v = fb;
  for (const k of keys) if (t >= k[0]) v = k[1];
  return v;
};
/** nullable vector (null = "rest", resolved by the consumer) */
export type Opt = Vec3 | null;
export const opt = (keys: Key<Opt>[] | undefined, t: number): { a: Opt; b: Opt; u: number } => {
  if (!keys || !keys.length) return { a: null, b: null, u: 0 };
  const [a, b, u] = seg(keys, t);
  return { a: a[1], b: b[1], u };
};

/* ---- tiny vector helpers ---- */
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const lerp3 = (a: Vec3, b: Vec3, u: number): Vec3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/** world → body-local (body at pos, yaw `face`, facing +z at face=0) */
export const toLocal = (w: Vec3, pos: Vec3, face: number): Vec3 => {
  const d = sub(w, pos);
  const c = Math.cos(-face), s = Math.sin(-face);
  return [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c];
};
export const toWorld = (l: Vec3, pos: Vec3, face: number): Vec3 => {
  const c = Math.cos(face), s = Math.sin(face);
  return [pos[0] + l[0] * c + l[2] * s, pos[1] + l[1], pos[2] - l[0] * s + l[2] * c];
};
/** yaw that faces from a to b (body faces +z at 0) */
export const faceTo = (a: Vec3, b: Vec3) => Math.atan2(b[0] - a[0], b[2] - a[2]);

/** analytic two-bone IK; returns elbow/knee and the reachable end point */
export const ik2 = (s: Vec3, t: Vec3, a: number, b: number, pole: Vec3) => {
  const S = new THREE.Vector3(...s), T = new THREE.Vector3(...t), P = new THREE.Vector3(...pole);
  const d = T.clone().sub(S);
  const L = Math.min(Math.max(d.length(), Math.abs(a - b) + 1e-3), (a + b) * 0.999);
  const dn = d.lengthSq() < 1e-9 ? new THREE.Vector3(0, -1, 0) : d.normalize();
  const end = S.clone().add(dn.clone().multiplyScalar(L));
  const A = Math.acos(Math.min(1, Math.max(-1, (a * a + L * L - b * b) / (2 * a * L))));
  let pp = P.clone().sub(dn.clone().multiplyScalar(P.dot(dn)));
  if (pp.lengthSq() < 1e-6) pp = new THREE.Vector3(0, 0, 1).sub(dn.clone().multiplyScalar(dn.z));
  pp.normalize();
  const e = S.clone().add(dn.clone().multiplyScalar(a * Math.cos(A))).add(pp.multiplyScalar(a * Math.sin(A)));
  return { e: [e.x, e.y, e.z] as Vec3, t: [end.x, end.y, end.z] as Vec3 };
};

let GRAD: THREE.DataTexture | null = null;
/** four soft bands: restrained storybook shading (not flat, not glossy) */
export const toonGrad = () => {
  if (!GRAD) {
    GRAD = new THREE.DataTexture(new Uint8Array([120, 168, 212, 255]), 4, 1, THREE.RedFormat);
    GRAD.minFilter = THREE.NearestFilter;
    GRAD.magFilter = THREE.NearestFilter;
    GRAD.generateMipmaps = false;
    GRAD.needsUpdate = true;
  }
  return GRAD;
};

/** deterministic pseudo random */
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

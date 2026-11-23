import type { CameraKey, Vec3 } from "./types";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export const easeInOut = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
/** Overshoot ease for anticipation/settle-style moves. */
export const easeOutBack = (t: number) => {
  const x = clamp(t);
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Progress of `frame` through [a,b], eased. */
export const prog = (frame: number, a: number, b: number, ease = easeInOut) =>
  ease((frame - a) / Math.max(1, b - a));

/** Deterministic string hash -> PRNG (mulberry32). */
export const hashString = (s: string) => {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
};
export const seeded = (seed: string) => {
  let a = hashString(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export type CameraState = { pos: Vec3; target: Vec3; fov: number; shot: string; /** screen roll, radians (04) */ roll?: number };

export const sampleCamera = (keys: CameraKey[], frame: number): CameraState => {
  const ks = [...keys].sort((a, b) => a.f - b.f);
  let i = 0;
  while (i + 1 < ks.length && ks[i + 1].f <= frame) i++;
  const k0 = ks[i];
  const k1 = ks[i + 1];
  // which shot are we in: the last key that started a shot (cut or first)
  let shot = ks[0].shot ?? "shot";
  for (let j = 0; j <= i; j++) if (ks[j].shot) shot = ks[j].shot!;
  if (!k1 || k1.move === "cut" || frame < k0.f) {
    return { pos: k0.pos, target: k0.target, fov: k0.fov ?? 40, shot };
  }
  const raw = (frame - k0.f) / Math.max(1, k1.f - k0.f);
  const t = k1.move === "linear" ? clamp(raw) : easeInOut(raw);
  return {
    pos: lerp3(k0.pos, k1.pos, t),
    target: lerp3(k0.target, k1.target, t),
    fov: lerp(k0.fov ?? 40, k1.fov ?? 40, t),
    shot,
  };
};

/** Small deterministic camera shake (sum of sines), amplitude in world units. */
export const shake = (frame: number, amp: number, seed = 1): Vec3 => [
  amp * (Math.sin(frame * 1.7 + seed) * 0.6 + Math.sin(frame * 3.1 + seed * 2) * 0.4),
  amp * (Math.sin(frame * 2.3 + seed * 3) * 0.6 + Math.sin(frame * 4.7) * 0.4),
  0,
];

/** Orbit camera key: spherical position around an eased target (az from +z toward +x, degrees). */
export type OrbitKey = { t: number; target: Vec3; az: number; el: number; dist: number; fov: number };
/** Eased arcs between orbit keys (repeat a key to hold). Never straight-line through subjects. */
export const sampleOrbit = (keys: OrbitKey[], t: number): CameraState => {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[i + 1] ?? a;
  const u = b === a ? 0 : easeInOut((t - a.t) / Math.max(1e-6, b.t - a.t));
  const target = lerp3(a.target, b.target, u);
  const az = (lerp(a.az, b.az, u) * Math.PI) / 180;
  const el = (lerp(a.el, b.el, u) * Math.PI) / 180;
  const dist = lerp(a.dist, b.dist, u);
  return {
    target,
    pos: [target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az)],
    fov: lerp(a.fov, b.fov, u),
    shot: "orbit",
  };
};

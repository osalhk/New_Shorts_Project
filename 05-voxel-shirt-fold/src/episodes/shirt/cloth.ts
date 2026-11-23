/**
 * Voxel T-shirt as a thick sheet (top + bottom layer + rim) driven by a chain of BEND folds.
 * A bend wraps everything beyond a line around a cylinder of radius R > stack thickness, so folded
 * layers can never cross. Gravity + table contact are solved per frame (bisection on the hang angle
 * so no vertex goes below the table top). Pure TS: used by the renderer AND scripts/check-collisions.ts.
 */
import { clamp, easeInOut } from "../../lib/anim";
import { F, NU, NV, RA, RB, T, TEX, TOP, UA, VB, VC, X0, Z0 } from "./layout";

export type V3 = [number, number, number];
export type M3 = number[]; // row-major 3×3

export const inShirt = (iu: number, iv: number) => {
  if (iu < 0 || iu >= NU || iv < 0 || iv >= NV) return false;
  const body = iv >= 6 && iv <= 21;
  const sleeve = iu >= 16 && !(iu === 16 && (iv <= 1 || iv >= 26));
  const neck = (iu >= 22 && iv >= 11 && iv <= 16) || (iu === 21 && iv >= 12 && iv <= 15);
  return (body || sleeve) && !neck;
};

/* ---------------- 3×3 maths ---------------- */
const mul = (a: M3, b: M3): M3 => {
  const r = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
  return r;
};
export const Rx = (a: number): M3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
export const Ry = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
export const Rz = (a: number): M3 => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
export const apply = (m: M3, p: V3): V3 => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];

/* ---------------- the fold chain ---------------- */
/** bend everything beyond the line (axis-aligned) around a cylinder; d = x(0)|z(2) with sign, n = ±y */
const bend = (p: V3, dAx: 0 | 2, dS: number, nS: number, od: number, on: number, R: number, th: number) => {
  const dd = (p[dAx] - od) * dS;
  if (dd <= 0 || th <= 1e-6) return;
  const zz = (p[1] - on) * nS, rho = R - zz;
  let pd: number, pn: number;
  if (dd <= R * th) { const f = dd / R; pd = rho * Math.sin(f); pn = R - rho * Math.cos(f); }
  else { const s = dd - R * th; pd = rho * Math.sin(th) + s * Math.cos(th); pn = R - rho * Math.cos(th) + s * Math.sin(th); }
  p[dAx] = od + dS * pd;
  p[1] = on + nS * pn;
};
export const XA = X0 + UA * TEX, ZB = Z0 + VB * TEX, ZC = Z0 + VC * TEX;
const Y0 = TOP + T / 2; // mid-plane of the flat shirt
const OB = Y0 - T / 2 + 2 * RA + 0.001; // top of the fold-A stack (outer surface for the under-folds)
/** hold line (segment B after fold A) midpoint, local frame = flat world */
export const BM: V3 = [X0 + (UA * TEX) / 2, Y0 + RA - T / 2, ZB];

export type Bump = { x: number; z: number; h: number; sx: number; sz: number };
export type ClothState = {
  wr: number; aA: number; bumps: Bump[]; pre: Bump[]; lay: Bump[]; beta: number; gamma: number;
  rot: M3; q: V3; // world = q + rot·(p − BM)
};

const wrinkle = (x: number, z: number) => 0.6 * Math.sin(x * 23 + z * 7) * Math.sin(z * 19 - x * 5) + 0.4 * Math.sin(x * 41 - z * 33);

/** material point (u, v in texels; w = −T/2…+T/2 across the thickness) → local (pre-rigid) position */
export const local = (u: number, v: number, w: number, s: ClothState): V3 => {
  const p: V3 = [X0 + u * TEX, Y0 + w, Z0 + v * TEX];
  // carried-edge lift in material space (rotates with the folding half)
  for (const b of s.pre) p[1] += b.h * Math.exp(-((p[0] - b.x) ** 2) / (b.sx * b.sx) - ((p[2] - b.z) ** 2) / (b.sz * b.sz));
  bend(p, 0, 1, 1, XA, Y0 - T / 2, RA, s.aA); // A: collar half over the hem half
  // after fold A: lifts by the hands (same for every layer at that x,z ⇒ can't create crossings)
  let lift = s.wr * 0.006 * (0.5 + 0.5 * wrinkle(p[0], p[2]));
  const g2 = (b: Bump) => b.h * Math.exp(-((p[0] - b.x) ** 2) / (b.sx * b.sx) - ((p[2] - b.z) ** 2) / (b.sz * b.sz));
  for (const b of s.bumps) lift += g2(b);
  // the carried (top) layer only: held up off the bottom layer where a thumb sits between them
  if (u > UA) for (const b of s.lay) lift += g2(b);
  p[1] += lift;
  bend(p, 2, -1, -1, ZB, OB, RB, s.beta); // B: near strip under (hangs on the far side of the held line)
  bend(p, 2, 1, -1, ZC, OB, RB, s.gamma); // C: loose sleeve strip under
  return p;
};
export const world = (u: number, v: number, w: number, s: ClothState): V3 => {
  const p = local(u, v, w, s);
  const r = apply(s.rot, [p[0] - BM[0], p[1] - BM[1], p[2] - BM[2]]);
  return [s.q[0] + r[0], s.q[1] + r[1], s.q[2] + r[2]];
};

/* ---------------- sample sets for contact solving ---------------- */
const corners = (pred: (u: number, v: number) => boolean) => {
  const out: [number, number][] = [];
  for (let iu = 0; iu <= NU; iu++)
    for (let iv = 0; iv <= NV; iv++)
      if ([[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => inShirt(iu + a, iv + b)) && pred(iu, iv)) out.push([iu, iv]);
  return out;
};
const MAIN = corners((_u, v) => v >= VB + 0.5);
const PANEL = corners((_u, v) => v >= VB + 0.5 && v <= VC - 0.5);
const NEAR = corners((_u, v) => v <= VB - 0.5);
const STRIP = corners((_u, v) => v >= VC + 0.5);
const minY = (set: [number, number][], s: ClothState) => {
  let m = Infinity;
  for (const [u, v] of set) for (const w of [-T / 2, T / 2]) m = Math.min(m, world(u, v, w, s)[1]);
  return m;
};
/** largest x in [lo, hi] with ok(x) (ok monotone: true … false) */
const bisect = (lo: number, hi: number, ok: (x: number) => boolean) => {
  if (ok(hi)) return hi;
  if (!ok(lo)) return lo;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  return lo;
};
const FLOOR = TOP + 0.0008;

/* ---------------- choreography (all keyed to timeline cues) ---------------- */
const pr = (g: number, a: number, b: number, e = easeInOut) => e((g - a) / Math.max(1, b - a));
export const ANCH = {
  P: [UA - 0.7, VB] as [number, number], // pinch: just inside the crease on the stationary half
  S: [NU - 0.5, VB] as [number, number], // shoulder edge
  H: [0.5, VB] as [number, number], // hem edge
};
export const T_ = () => {
  const lift = F("lift"), unc = F("uncross"), air = F("air"), sl = F("sleeve0"), touch = F("touch"), flip = F("flip0"), lay = F("lay");
  return {
    flat0: F("flat") - 14, flat1: F("flat") + 26,
    pinch: F("pinch"), grip: F("grip"), cross0: F("cross0") + 2, cross1: F("grab") - 14, grab: F("grab"),
    // the pinch hand slips out (low, toward the body) while the shoulder strip sweeps over, then re-pinches the stack
    rel0: F("cross0") + 4, re1: F("grab") + 12,
    lift0: lift - 2, lift1: unc + 4, unc0: unc, unc1: Math.round((unc + air) / 2) + 6, air,
    low0: sl - 4, touch, low1: flip, flip0: flip, flip1: lay, lay,
  };
};
/** where the shirt hangs before laying: the C crease comes down at (cx, cz) */
/** uncross: yaw direction and roll (which end rides high while the arms swap) */
const env = (k: string, d: number) => (typeof process !== "undefined" && process.env?.[k] ? Number(process.env[k]) : d);
export const UNC = { dir: env("UNC_DIR", 1), roll: env("UNC_ROLL", -0.9) };
const HANG_Q: V3 = [-0.06, TOP + env("HANG_Y", 0.44), env("HANG_Z", -0.14)];
const LAY_CZ = -0.4;

const MEMO = new Map<number, ClothState>();
export const clothState = (g: number): ClothState => {
  const m = MEMO.get(g);
  if (m) return m;
  const r = clothState0(g);
  if (MEMO.size > 400) MEMO.clear();
  MEMO.set(g, r);
  return r;
};
const clothState0 = (g: number): ClothState => {
  const K = T_();
  const s: ClothState = { wr: 0, aA: 0, bumps: [], pre: [], lay: [], beta: 0, gamma: 0, rot: Rx(0), q: [...BM] as V3 };
  s.wr = 1 - pr(g, K.flat0, K.flat1);
  s.aA = Math.PI * pr(g, K.cross0, K.cross1);
  // hand lifts (all keyed to the hand windows in body.ts via T_()):
  const fadeLift = 1 - pr(g, K.lift0, K.lift0 + 18);
  const xP = X0 + (UA - 1) * TEX;
  // P ridge: first on the single layer, re-pinched on the stack after the fold lands
  const pin1 = pr(g, K.pinch - 4, K.pinch + 6) * (1 - pr(g, K.rel0, K.rel0 + 6));
  const pin2 = pr(g, K.re1 - 4, K.re1 + 6) * fadeLift;
  s.bumps.push({ x: xP, z: ZB, h: 0.022 * pin1 + 0.02 * pin2, sx: 0.035, sz: 0.006 });
  // shoulder edge lifted by the fingers under it (material space → rides the fold), easing off as it lands
  s.pre.push({ x: X0 + (NU - 1.5) * TEX + (1.5 * TEX + 0.03) * pr(g, K.grip + 6, K.grip + 30), z: ZB, h: (0.046 * pr(g, K.grip - 10, K.grip - 2) + 0.1 * pr(g, K.grip, K.grip + 18)) * (1 - pr(g, K.cross0 + 4, (K.cross0 + K.cross1) / 2 - 2)), sx: 0.08, sz: 0.08 });
  // after landing, the shoulder layer is held up by the thumb between the layers until the re-grip
  s.lay.push({ x: X0 + 0.005, z: ZB, h: 0.065 * pr(g, (K.cross0 + K.cross1) / 2 - 8, K.cross1 - 6) * (1 - pr(g, K.grab + 4, K.grab + 12)), sx: 0.055, sz: 0.06 });
  // hem corner ridge for the re-grip on the stack
  s.bumps.push({ x: X0 - 0.03, z: ZB, h: 0.06 * pr(g, K.grab - 8, K.grab + 2) * fadeLift, sx: 0.055, sz: 0.06 });
  if (g < K.lift0) return s;

  /* ---- lift + uncross: hold line rises, yaws 180° (arms uncross), rolls so the crossing hand passes over ---- */
  const up = pr(g, K.lift0, K.lift1);
  const yaw = UNC.dir * Math.PI * pr(g, K.unc0, K.unc1);
  const roll = UNC.roll * Math.sin(Math.PI * clamp((g - K.unc0) / (K.unc1 - K.unc0)));
  const startQ: V3 = [BM[0], BM[1], BM[2]];
  const toHang = pr(g, K.lift0 + 8, K.unc1);
  let q: V3 = [startQ[0] + (HANG_Q[0] - startQ[0]) * toHang, startQ[1] + (HANG_Q[1] - startQ[1]) * up, startQ[2] + (HANG_Q[2] - startQ[2]) * toHang];
  // lower to the drop point, the loose sleeve meets the table first
  const low = pr(g, K.low0, K.low1);
  const LM = (VC - VB) * TEX;
  q = [q[0], q[1] + (TOP + LM + 0.035 - HANG_Q[1]) * low, q[2] + (LAY_CZ - HANG_Q[2]) * low];
  const rotOf = (a: number) => mul(Ry(yaw), mul(Rz(roll), Rx(a)));
  s.q = q;
  // gravity: the main side hangs as far as the table allows (its far end drags until free), then sways
  const sway = g > K.air - 20 && g < K.low0 ? 0.1 * Math.exp(-(g - (K.air - 20)) / 14) * Math.sin((g - (K.air - 20)) / 4.2) : 0;
  const ok = (st: ClothState, set: [number, number][]) => minY(set, st) >= FLOOR;
  if (g < K.flip0) {
    let a = 0, b = 0;
    // dragging: the whole far side rests on the table; lowering: the sleeve strip folds instead of tilting the panel
    a = bisect(0, Math.PI / 2, (x) => ok({ ...s, rot: rotOf(x), beta: x }, g >= K.low0 ? PANEL : MAIN));
    s.rot = rotOf(a + (a > 1.55 ? sway : 0));
    b = bisect(0, Math.PI / 2, (x) => ok({ ...s, beta: a + x }, NEAR));
    s.beta = a + b;
    // the loose sleeve strip folds under only as far as the table forces it
    s.gamma = 0;
    // (only while lowering onto the table; while lifting, the strip drags flat — and a strip that is already
    // resting at table height must never be 'solved' by folding it down through the table)
    if (g >= K.low0 && !ok(s, STRIP) && ok({ ...s, gamma: Math.PI / 2 }, STRIP)) s.gamma = Math.PI / 2 - bisect(0, Math.PI / 2, (x) => ok({ ...s, gamma: Math.PI / 2 - x }, STRIP));
    s.gamma = Math.min(Math.PI / 2, s.gamma);
    return s;
  }
  /* ---- flip: the panel pivots about the C crease (resting on the table) and lands over the sleeve ---- */
  const f = pr(g, K.flip0, K.flip1);
  const a = (Math.PI / 2) * (1 - f);
  const s0 = clothState(K.flip0 - 1);
  // keep the C crease where it was at the start of the flip
  const cL: V3 = [BM[0], OB, ZC];
  const c0 = (() => { const r = apply(s0.rot, [cL[0] - BM[0], cL[1] - BM[1], cL[2] - BM[2]]); return [s0.q[0] + r[0], s0.q[1] + r[1], s0.q[2] + r[2]] as V3; })();
  s.rot = mul(Ry(Math.PI), Rx(a));
  s.beta = Math.PI;
  s.gamma = Math.PI - a;
  const r = apply(s.rot, [cL[0] - BM[0], cL[1] - BM[1], cL[2] - BM[2]]);
  s.q = [c0[0] - r[0], c0[1] - r[1], c0[2] - r[2]];
  // rest exactly on the table (no float, no sink)
  const all = [...MAIN, ...NEAR];
  s.q[1] += FLOOR - minY(all, s);
  return s;
};

/** world position of an anchor (both layers' midpoint when the fold has stacked them) */
export const anchor = (k: keyof typeof ANCH, s: ClothState): V3 => {
  const [u, v] = ANCH[k];
  return world(u, v, 0, s);
};

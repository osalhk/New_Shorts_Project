import * as THREE from "three";
import { clamp, easeInOut, easeOut } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { AIR, F, FA, HANG, SH, TOP, UA } from "./layout";

/**
 * The shirt as a pure function of (flat-lay point, frame) → world position. No physics: a sequence of
 * hinge folds with soft seams (LEARNINGS 16b) and two drape mappings (hanging ↔ lying), every
 * parameter keyed to timeline cues. Deterministic, React-free (node checks import it).
 *
 * The 2-second fold, as the reference shows it:
 *   F1  on the table: the shoulder A is carried to the hem C over the pinch B → the strip right of the line
 *       (u > UA) folds in half about the middle line.
 *   lift + uncross: the held edge B–C swings up to hang in the air along x.
 *   F2  in the air: the rest of the top half follows (the whole shirt is now folded in half).
 *   F3  in the air: the strip falls about the held edge → everything hangs below the hands.
 *   lay down: the loose sleeve (the bottom of the hang) touches first and drapes forward,
 *   then the held half folds over it → a neat rectangle (L/2 × HANG/2).
 */
const { W, L, S, X0, Z0 } = SH;
const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const p = (g: number, a: number, b: number, e = easeInOut) => e((g - a) / Math.max(1, b - a));

/* ------------------------------------------------------------------ */
/* outline (flat-lay polygon, u across, v from the shoulder line down)  */
/* ------------------------------------------------------------------ */
const half: [number, number][] = [
  [0, L], [W / 2 - 0.004, L], [W / 2 + 0.004, L - 0.01], // hem corner
  [W / 2 + 0.006, 0.16], // side seam up to the armpit
  [W / 2 + S * 0.93, 0.205], [W / 2 + S, 0.19], // sleeve hem (angled down/out)
  [W / 2 + S * 0.97, 0.06], [W / 2 + S * 0.9, 0.045], // sleeve top
  [W / 2 - 0.004, 0.0], // shoulder point
  [0.085, -0.03], // shoulder seam up to the neck
];
const NECK: [number, number][] = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 8) * Math.PI; // front neckline dips to v = 0.05
  return [0.07 * Math.cos(a), -0.03 + 0.08 * Math.sin(a) * 0.98] as [number, number];
});
export const OUTLINE: [number, number][] = [
  ...half,
  ...NECK.slice(1, -1).map(([u, v]) => [u, v] as [number, number]),
  ...[...half].reverse().map(([u, v]) => [-u, v] as [number, number]),
].filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-6);

export const inside = (u: number, v: number) => {
  let c = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [ui, vi] = OUTLINE[i], [uj, vj] = OUTLINE[j];
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
};
/** nearest point on the outline */
export const snap = (u: number, v: number): [number, number] => {
  let best: [number, number] = [u, v], bd = Infinity;
  for (let i = 0; i < OUTLINE.length; i++) {
    const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length];
    const du = b[0] - a[0], dv = b[1] - a[1];
    const t = clamp(((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv));
    const q: [number, number] = [a[0] + du * t, a[1] + dv * t];
    const d = Math.hypot(q[0] - u, q[1] - v);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
};

/* ------------------------------------------------------------------ */
/* phase parameters — all from cue frames                              */
/* ------------------------------------------------------------------ */
export type Phase = {
  /** start: held edge (shoulder line) height above the table while it is laid down */
  drop: number;
  f1: number; f2: number; f3: number;
  /** 0 table → 1 hanging in the air */
  lift: number;
  /** extra swing about the held edge (rad) */
  sway: number;
  /** lay-down: 0 hanging → 1 bottom half lying on the table; then fold-over angle 0 → π/2 */
  lower: number; over: number;
  /** cloth flatten pat (0..1 squash) */
  pat: number;
  /** 04 v3 (reference f598–f722): turn 0 = hanging edge-on (held edge along the depth, arms still crossed) → 1 = face-on;
   *  gather = the hands close together while edge-on (held edge bunched); yaw = swing about the vertical (rad);
   *  tilt = one hand higher than the other (rad, in the shirt plane) */
  turn: number; gather: number; yaw: number; tilt: number;
  /** small tents where the fingers pinch (m) and the landing settle of the set-over (0..1, decaying) */
  tentA: number; tentB: number; tentC: number; settle: number;
};
export const DROP_H = 0.22;
/** slow ramp, late peak, eased landing (reference cross-over: 25 f ramp → peak at ~60 % → 15 f deceleration) */
const lateEase = (x: number) => easeInOut(Math.pow(clamp(x), 1.35));
/** quick start, long deceleration (reference turn to face-on: ~70 % of the turn in the first 20 of 38 f) */
const outEase = (x: number) => { const c = clamp(x); return 0.3 * easeInOut(c) + 0.7 * (1 - Math.pow(1 - c, 2.4)); };
export const phase = (g: number): Phase => {
  const flip = F("folds");
  const U = F("uncross");
  // reference timing mapped onto our cues (ref "uncross" word f573 ≙ our F("uncross")): peel f598–608, pause, rise f614–630,
  // vertical edge-on hang f636, turn to face-on f636–674, sway, lower from f716, sleeve touches f722, set-over f776–800.
  const lift = 0.22 * p(g, U + 22, U + 36) + 0.78 * p(g, U + 40, U + 64);
  const turn = outEase((g - (U + 63)) / 38);
  const tSw = Math.max(0, (g - (U + 92)) / 30);
  const calm = 1 - p(g, F("lay2") - 16, F("lay2") + 6);
  const swayAir = g > U + 50 && g < F("sleeveDown") ? 0.16 * Math.exp(-Math.max(0, (g - flip) / 30) * 2.2) * Math.sin(Math.max(0, (g - flip) / 30) * Math.PI * 2 * 1.4) * calm : 0;
  // lower: quick until the sleeve tip touches (just after "lay"), then a slow, decelerating set-down as it lies forward
  const L2 = F("lay2");
  const lower = g < L2 + 8 ? 0.39 * Math.pow(clamp((g - (L2 - 20)) / 28), 1.5) : 0.39 + 0.61 * (1 - Math.pow(1 - clamp((g - (L2 + 8)) / (F("sleeveDown") - 4 - (L2 + 8))), 2));
  // set-over: the hand lifts and starts tipping the standing half, then it falls over in ~26 f and lands on "…sleeve"
  const SD = F("setDown");
  const over = 0.22 * p(g, FA("set"), SD - 26) + (Math.PI / 2 - 0.22) * clamp(0.45 * Math.pow(clamp((g - (SD - 26)) / 26), 2) + 0.55 * easeInOut(clamp((g - (SD - 26)) / 26)));
  return {
    drop: DROP_H * (1 - p(g, F("lay") - 2, F("land"), (x) => easeInOut(x) * 0.85 + easeOut(x) * 0.15)),
    // the shoulder hand carries A over B to the hem C (slow ramp, late peak), then grabs C with a claw
    f1: Math.PI * lateEase((g - (FA("crossOver") + 2)) / (F("grabOn") - 20 - (FA("crossOver") + 2))),
    // in the air: the rest of the top half opens over while the shirt turns to face the viewer ("folds over itself")
    f2: Math.PI * p(g, U + 65, U + 105),
    // the strip right of the held edge HANGS as the edge rises (v5: it used to flip over the top and poke up into the face,
    // user screenshot 193825): folding it by π·hang keeps it pointing down at every moment of the lift
    f3: Math.PI * easeInOut(clamp(lift * 1.15 - 0.1)),
    lift,
    sway: swayAir,
    lower,
    over,
    pat: Math.max(0, Math.sin(clamp((g - F("forms")) / 10) * Math.PI)) * 0.6 + Math.max(0, Math.sin(clamp((g - F("forms") - 14) / 9) * Math.PI)) * 0.4,
    turn,
    gather: smooth(0.45, 1, lift) * (1 - turn),
    // swing about the vertical after the turn (ref: ±10–12°, ~1.1 s period, gone in ~1.5 s)
    yaw: 0.17 * Math.exp(-tSw * 1.5) * Math.sin(tSw * Math.PI * 2 * 0.9) * smooth(0, 0.3, tSw) * calm,
    // one hand a little higher, levelling out (ref: held-edge axis 67° → 89° → 100° over f664–f690)
    tilt: 0.12 * Math.exp(-tSw * 1.1) * Math.cos(tSw * Math.PI * 2 * 0.55) * smooth(0, 0.25, tSw) * calm,
    tentB: 0.012 * p(g, F("pinchOn") - 2, F("pinchOn") + 10) * (1 - p(g, U + 25, U + 40)),
    tentA: 0.01 * p(g, F("gripOn") - 2, F("gripOn") + 10) * (1 - p(g, FA("crossOver"), FA("crossOver") + 20)),
    tentC: 0.009 * p(g, F("grabOn") - 2, F("grabOn") + 10) * (1 - p(g, U + 25, U + 40)),
    settle: g > SD ? Math.exp(-(g - SD) / 5) * Math.sin(((g - SD) / 9) * Math.PI) : 0,
  };
};

/* ------------------------------------------------------------------ */
/* local folds (table frame: x = u, y = normal, z = v)                 */
/* ------------------------------------------------------------------ */
const LAYER = 0.0035;
/** baked fabric relief: soft wrinkles so the flat shirt doesn't read as paper */
const relief = (u: number, v: number) => 0.0028 +
  0.0016 * Math.sin(u * 37 + v * 11) * Math.sin(v * 23 - u * 7) + 0.0011 * Math.sin(u * 71 - v * 53 + 1.3);
/**
 * Rolling fold ("page curl"), user 2026-11-23: "cloth fold animations … natural look".
 * The moving side wraps over a cylinder of radius r near the fold line, then continues straight. r is large
 * mid-fold (soft rolling bulge) and shrinks to a crease as the fold lands (a = π → flat stack 2r thick).
 * Returns [along, up]: distance from the fold line in the original direction, and height above the plane.
 */
const curlR = (a: number, rMid: number, aMax: number) => 0.003 + rMid * Math.sin(Math.PI * Math.min(1, a / aMax));
const curl = (d: number, a: number, rMid = 0.038, aMax = Math.PI): [number, number] => {
  if (a < 1e-4) return [d, 0];
  const r = curlR(a, rMid, aMax);
  const arc = r * a;
  if (d <= arc) { const t = d / r; return [r * Math.sin(t), r * (1 - Math.cos(t))]; }
  return [r * Math.sin(a) + (d - arc) * Math.cos(a), r * (1 - Math.cos(a)) + (d - arc) * Math.sin(a)];
};
/** secondary motion: a soft ripple that runs along the moving flap while it travels (0 when still) */
const ripple = (d: number, a: number) => 0.006 * Math.sin(a) * Math.sin(d * 34 - a * 5) * smooth(0.02, 0.12, d);
/** fabric pulled up into a small tent where the fingers pinch (σ ≈ 2.5 cm) */
const tent = (u: number, v: number, ph: Phase) => {
  let h = 0;
  for (const [h0, pu, pv] of [[ph.tentA, UA, 0.02], [ph.tentB, UA, L / 2], [ph.tentC, UA, L - 0.01]] as const)
    if (h0 > 1e-5) h += h0 * Math.exp(-((u - pu) ** 2 + (v - pv) ** 2) / (2 * 0.025 * 0.025));
  return h;
};
export const localFold = (u: number, v: number, ph: Phase): Vec3 => {
  let x = u, y = relief(u, v) + tent(u, v, ph), z = v;
  // F1 / F2 about the middle line v = L/2 (top half only). F1 owns the strip at and right of the line,
  // F2 the rest; the soft blend keeps the seam between them a twist, not a tear.
  if (v < L / 2) {
    const w = smooth(UA - 0.06, UA - 0.008, u);
    const a = ph.f1 * w + ph.f2 * (1 - w);
    if (a > 1e-4) {
      const d = L / 2 - v;
      // the far part lags a little while it travels (cloth, not a hinge)
      const aa = a * (1 - 0.12 * Math.sin(a) * smooth(0, L / 2, d));
      const [al, up] = curl(d, aa);
      // carry the relief/thickness along the local normal of the curled sheet
      const th = Math.min(aa, d / curlR(aa, 0.038, Math.PI)), nz = Math.sin(th), ny = Math.cos(th);
      z = L / 2 - al + y * nz;
      y = up + y * ny + ripple(d, aa) + LAYER * (1 - Math.cos(aa)) * 0.5;
      // v4: F1 is carried by a hand that must pass OVER the other forearm (which reaches B on the fold line) → the far part
      // of the flap is lifted up to 7 cm mid-fold (zero at start and landing); without it hand and flap cut through the arm
      y += 0.07 * Math.sin(aa) * (d / (L / 2)) * w * (ph.f2 < 1e-4 ? 1 : 0);
    }
  }
  // F3: the strip right of the held line rolls over it (in the air)
  const w3 = smooth(UA + 0.002, UA + 0.03, u);
  if (w3 > 0 && ph.f3 > 1e-4) {
    const a = ph.f3 * w3;
    const dx = x - UA;
    const [al, up] = curl(Math.max(0, dx), a, 0.03);
    const y0 = y;
    x = UA + al - y0 * Math.sin(a);
    y = up + y0 * Math.cos(a) + ripple(dx, a) * 0.7 + 2 * LAYER * (1 - Math.cos(a)) * 0.5;
  }
  return [x, y, z];
};

/* ------------------------------------------------------------------ */
/* world placement                                                      */
/* ------------------------------------------------------------------ */
/** a strip hanging from height h above the table, lying forward once it reaches it (fillet radius r) */
const drape = (s: number, h: number, r = 0.025): { e: number; f: number } => {
  const rr = Math.min(r, Math.max(1e-4, h));
  const straight = h - rr;
  if (s <= straight) return { e: h - s, f: 0 };
  const arc = (Math.PI / 2) * rr;
  if (s <= straight + arc) {
    const a = (s - straight) / rr;
    return { e: rr - rr * Math.sin(a), f: rr - rr * Math.cos(a) };
  }
  return { e: 0, f: rr + (s - straight - arc) };
};

/** v5: held 6 cm lower than layout AIR.Y so the shirt hangs below the face (user: shirt not clearly visible, hands at the mouth) */
const AIR_Y = AIR.Y - 0.06;
const OL: Vec3 = [UA, 0, (3 * L) / 4]; // held edge midpoint in the local frame
const OT: Vec3 = [X0 + UA, TOP + 0.002, Z0 + (3 * L) / 4]; // …on the table
// in the air: local x (u) → world up, local z (v) → world −x, local y (normal) → world −z
const R_AIR = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
/** edge-on hang (reference f616–f636): local x (u) → world up, local z (v, the held edge) stays along the depth, normal → −x.
 *  R_AIR = yaw(−90°) · R_LIFT, so the turn to face-on is a pure rotation about the vertical. */
const R_LIFT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1)));
const Y_AX = new THREE.Vector3(0, 1, 0), Z_AX = new THREE.Vector3(0, 0, 1);
const _qy = new THREE.Quaternion(), _qt = new THREE.Quaternion();
const ID = new THREE.Quaternion();
const _q = new THREE.Quaternion(), _qs = new THREE.Quaternion(), _v = new THREE.Vector3(), _ax = new THREE.Vector3();

/** world position of the flat-lay point (u, v) at this phase */
export const clothAt = (u: number, v: number, ph: Phase, g: number): Vec3 => {
  // 1. laid down at the start: hanging from the shoulder line, draping forward onto the table
  if (ph.drop > 1e-4) {
    const { e, f } = drape(Math.max(0, v), ph.drop, 0.06);
    const bil = Math.sin(clamp(v / L) * Math.PI) * 0.012 * smooth(0, 0.1, ph.drop) * Math.sin(g * 0.21 + u * 6);
    return [X0 + u * (1 - 0.06 * smooth(0, DROP_H, ph.drop) * clamp(v / L)), TOP + 0.002 + e + relief(u, v) * 0.5, Z0 + f + bil];
  }
  const l = localFold(u, v, ph);
  // 2. on the table (until the lift)
  if (ph.lift <= 1e-4) return [X0 + l[0], TOP + 0.002 + l[1], Z0 + l[2]];
  // 3. lift: the held edge rises first, the cloth turns to hang a little later (it trails the hands)
  const up = easeOut(ph.lift);
  const hangT = easeInOut(clamp(ph.lift * 1.15 - 0.1));
  // 1. rotate about the held edge until it hangs (edge still along the depth: arms crossed), 2. turn about the vertical to
  // face the viewer as the arms uncross, 3. the swing about the vertical and the in-plane tilt (one hand higher)
  _q.copy(ID).slerp(R_LIFT, hangT);
  _qy.setFromAxisAngle(Y_AX, -(Math.PI / 2) * ph.turn + ph.yaw);
  _q.premultiply(_qy);
  _qt.setFromAxisAngle(Z_AX, ph.tilt * ph.turn);
  _q.premultiply(_qt);
  void R_AIR;
  // swing about the held edge (world axis = rotated local z)
  _ax.set(0, 0, 1).applyQuaternion(_q);
  _qs.setFromAxisAngle(_ax, ph.sway);
  _q.premultiply(_qs);
  const O: Vec3 = [
    OT[0] + (AIR.X - OT[0]) * up,
    OT[1] + (AIR_Y - OT[1]) * up + Math.sin(ph.lift * Math.PI) * 0.04,
    // edge-on, the held edge points along the depth: centre it a little nearer the body so the front hand isn't overreaching
    OT[2] + (AIR.Z - OT[2]) * up - 0.045 * (1 - ph.turn) * up,
  ];
  // the held edge sags between the two hands (zero at B and C, deepest midway) — gravity, not a rod
  const sag = 0.022 * (1 - Math.pow((l[2] - OL[2]) / (L / 4), 2)) * smooth(0.25, 1, ph.lift) * (1 - ph.over / (Math.PI / 2));
  // edge-on, the hands are closer together than the edge is long: the held edge bunches into soft pleats
  const dz0 = l[2] - OL[2];
  const pleat = 0.022 * ph.gather * Math.sin((dz0 / (L / 4)) * Math.PI * 1.5) * smooth(0, 0.12, OL[0] - l[0] + 0.12);
  _v.set(l[0] - OL[0] - Math.max(0, sag), l[1] - OL[1] + pleat, dz0 * (1 - 0.42 * ph.gather)).applyQuaternion(_q);
  let wx = O[0] + _v.x, wy = O[1] + _v.y, wz = O[2] + _v.z;
  // flutter: a travelling wave down the hanging cloth, fading once it settles
  const hang = Math.max(0, O[1] - wy);
  wz += 0.012 * Math.sin(hang * 18 - g * 0.33) * smooth(0.3, 0.9, ph.lift) * (0.3 + Math.abs(ph.sway) * 2) * (1 - ph.lower);
  // 4. lay down: lower the edge until the bottom half lies forward on the table, then fold the top over it
  if (ph.lower > 1e-4 || ph.over > 1e-4) {
    const drop = ph.lower * (AIR_Y - (TOP + HANG / 2 + 0.006));
    wy -= drop;
    const e = wy - TOP;
    const dz = wz - AIR.Z;
    if (e < 0) {
      // below the table line: lying forward (+z, away from the folder), soft roll at the bend
      const r = 0.012, d = -e;
      const f = d < r ? r * Math.sin(d / r) : r + (d - r);
      const y = d < r ? r * (1 - Math.cos(d / r)) * 0.3 : 0;
      return [wx, TOP + 0.004 + y, AIR.Z + f];
    }
    if (ph.over > 1e-4) {
      // the standing half rolls over onto the lying half (curl, not a hinge), settling on top of it
      const o = ph.over;
      const [al, up] = curl(e, o, 0.05, Math.PI / 2);
      // landing settle: the far part of the top layer lifts a few mm on an air cushion and sinks back (ref ~6–8 f)
      const st = 0.005 * ph.settle * smooth(0.02, 0.15, e);
      return [wx, TOP + 0.004 + al + 0.007 * Math.sin(o) + ripple(e, o) * 0.6 + st, AIR.Z + up + dz * Math.cos(o) * 0.3];
    }
    return [wx, wy, wz];
  }
  // keep the cloth above the table while it turns (it drags, it doesn't sink)
  if (wy < TOP + 0.003) { wz += (TOP + 0.003 - wy) * 0.6; wy = TOP + 0.003; }
  return [wx, wy, wz];
};

/** pat: flatten the finished rectangle a touch (hands press it) */
export const clothFinal = (u: number, v: number, g: number): Vec3 => {
  const ph = phase(g);
  const q = clothAt(u, v, ph, g);
  if (ph.pat > 0 && q[1] > TOP) q[1] = TOP + (q[1] - TOP) * (1 - 0.35 * ph.pat);
  return q;
};
/** a named grip point in world space */
export const grip = (k: "A" | "B" | "C", g: number, lift = 0): Vec3 => {
  const P = { A: [UA, 0.02], B: [UA, L / 2], C: [UA, L - 0.01] }[k] as [number, number];
  const q = clothFinal(P[0], P[1], g);
  return [q[0], q[1] + lift, q[2]];
};

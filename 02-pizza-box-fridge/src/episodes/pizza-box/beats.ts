import * as THREE from "three";
import { clamp, easeInOut, easeOut, easeOutBack, lerp, lerp3 } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { BASE0, LID0, QUADS, SLICE_R, type BaseState, type LidState } from "./BoxRig";
import { BASE_SPOT, F, FRIDGE_FACE, LID_SPOT, RAFI_COUNTER, RAFI_FRIDGE, RAFI_FRIDGE_FACE, SLOT, THICK, WALL_H } from "./layout";

/** eased progress of frame g through [a,b] */
export const p = (g: number, a: number, b: number, ease = easeInOut) => ease((g - a) / Math.max(1, b - a));
const Y = new THREE.Vector3(0, 1, 0);
const fwd = (face: number): Vec3 => [Math.sin(face), 0, Math.cos(face)];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

/* ------------------------------------------------------------------ */
/* Rafi path: fridge → counter (glide) → fridge (payoff)                 */
/* ------------------------------------------------------------------ */
const WAY: Vec3 = [0.62, 0, -0.88];
const T_WALK0 = F("glide") - 4, T_WAY0 = T_WALK0 + 15, T_ARR = T_WALK0 + 32;
const T_BACK0 = F("open") - 2, T_WAY1 = T_BACK0 + 13, T_FR = T_BACK0 + 27;
export const rafiAt = (g: number): { pos: Vec3; face: number } => {
  const fF = RAFI_FRIDGE_FACE;
  if (g < T_WALK0) return { pos: RAFI_FRIDGE, face: fF };
  if (g < T_WAY0) return { pos: lerp3(RAFI_FRIDGE, WAY, p(g, T_WALK0, T_WAY0)), face: lerp(fF, Math.PI * 0.5 + 0.5, p(g, T_WALK0, T_WAY0)) };
  if (g < T_ARR) return { pos: lerp3(WAY, RAFI_COUNTER, p(g, T_WAY0, T_ARR)), face: lerp(Math.PI * 0.5 + 0.5, 0, p(g, T_WAY0, T_ARR)) };
  if (g < T_BACK0) return { pos: RAFI_COUNTER, face: 0 };
  if (g < T_WAY1) return { pos: lerp3(RAFI_COUNTER, WAY, p(g, T_BACK0, T_WAY1)), face: lerp(0, Math.PI * 0.5 + 0.3, p(g, T_BACK0, T_WAY1)) };
  if (g < T_FR) return { pos: lerp3(WAY, RAFI_FRIDGE, p(g, T_WAY1, T_FR)), face: lerp(Math.PI * 0.5 + 0.3, fF, p(g, T_WAY1, T_FR)) };
  return { pos: RAFI_FRIDGE, face: fF };
};
/** where the box sits when carried (base origin) */
const carried = (g: number, reachOut = 0.0): { pos: Vec3; yaw: number } => {
  const r = rafiAt(g);
  return { pos: add(add(r.pos, mul(fwd(r.face), 0.5 + reachOut)), [0, 1.07, 0]), yaw: r.face };
};

/* ------------------------------------------------------------------ */
/* Base pose (world)                                                    */
/* ------------------------------------------------------------------ */
const T_PLACE0 = T_ARR - 6, T_PLACED = T_ARR + 6;
const T_PICK = F("tucked") - 2, T_LIFT = T_PICK + 8;
const T_IN0 = F("slideIn") - 5, T_IN1 = F("inside") + 2;
/** wedge centre is at base-local z=0.13 → base origin so the wedge centre lands in the slot */
const SLOT_ORIGIN = add(SLOT, mul(fwd(FRIDGE_FACE), -0.13));
export const basePose = (g: number): { pos: Vec3; yaw: number; bump: number } => {
  const bump = F("bump");
  if (g < T_WALK0) {
    // anticipation pull, push into the shelf, bounce back
    const push = g < bump - 4 ? -0.04 * p(g, 0, bump - 4) : g < bump ? lerp(-0.04, 0.2, p(g, bump - 4, bump, (x) => clamp(x) * clamp(x))) : lerp(0.2, 0.06, p(g, bump, bump + 10, easeOut));
    const c = carried(g, push);
    return { ...c, bump: clamp(1 - (g - bump) / 26) * (g >= bump ? 1 : 0) };
  }
  if (g < T_PLACE0) return { ...carried(g), bump: 0 };
  if (g < T_PICK) {
    const c = carried(T_PLACE0);
    const u = p(g, T_PLACE0, T_PLACED);
    return { pos: lerp3(c.pos, BASE_SPOT, u), yaw: lerp(c.yaw, 0, u), bump: 0 };
  }
  if (g < T_IN0) {
    const u = p(g, T_PICK, T_LIFT);
    const c = carried(g);
    return { pos: lerp3(BASE_SPOT, c.pos, u), yaw: lerp(0, c.yaw, u), bump: 0 };
  }
  const c = carried(T_IN0);
  const u = p(g, T_IN0, T_IN1, easeOut);
  return { pos: lerp3(c.pos, SLOT_ORIGIN, u), yaw: FRIDGE_FACE, bump: 0 };
};
export const baseToWorld = (bp: { pos: Vec3; yaw: number }, l: Vec3): Vec3 => {
  const v = new THREE.Vector3(...l).applyAxisAngle(Y, bp.yaw);
  return [v.x + bp.pos[0], v.y + bp.pos[1], v.z + bp.pos[2]];
};

/* ------------------------------------------------------------------ */
/* Lid pose (world) + lid state                                         */
/* ------------------------------------------------------------------ */
const T_OPEN0 = F("tear") - 4, T_OPEN1 = F("tear") + 26, T_LAND = F("lidOff");
const OPEN_END = 0.3;
const lidHinged = (g: number, phi: number) => {
  const bp = basePose(g);
  const M = new THREE.Matrix4()
    .makeTranslation(...bp.pos)
    .multiply(new THREE.Matrix4().makeRotationY(bp.yaw))
    .multiply(new THREE.Matrix4().makeTranslation(0, THICK + WALL_H, -0.2))
    .multiply(new THREE.Matrix4().makeRotationX(phi))
    .multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.2));
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  M.decompose(pos, q, s);
  return { pos: [pos.x, pos.y, pos.z] as Vec3, quat: q };
};
export const lidPose = (g: number): { pos: Vec3; quat: THREE.Quaternion } => {
  if (g < T_OPEN0) return lidHinged(g, Math.PI);
  if (g < T_OPEN1) return lidHinged(g, lerp(Math.PI, OPEN_END, p(g, T_OPEN0, T_OPEN1)));
  const a = lidHinged(T_OPEN1, OPEN_END);
  const u = p(g, T_OPEN1, T_LAND);
  const end: Vec3 = [LID_SPOT[0], LID_SPOT[1], LID_SPOT[2]];
  const pos = lerp3(a.pos, end, u);
  pos[1] += Math.sin(u * Math.PI) * 0.16;
  const settle = g >= T_LAND ? Math.sin((g - T_LAND) * 0.9) * 0.004 * clamp(1 - (g - T_LAND) / 8) : 0;
  pos[1] += settle;
  return { pos, quat: a.quat.clone().slerp(new THREE.Quaternion(), u) };
};

const fA0 = F("fold") - 3, fB0 = F("fold2") - 3, rip = F("rip");
export const PLATE_T = (k: number) => F("plates") + k * 5;
export const lidState = (g: number): LidState => {
  const foldA = g < fA0 + 17 ? p(g, fA0, fA0 + 17) : 1 - p(g, fA0 + 19, fA0 + 28);
  const foldB = g < fB0 + 16 ? p(g, fB0, fB0 + 16) : 1 - p(g, fB0 + 18, fB0 + 28);
  const gapX = 0.012 * p(g, rip - 3, rip + 5, easeOutBack);
  const gapZ = 0.012 * p(g, rip + 9, rip + 17, easeOutBack);
  const spread = QUADS.map((_, k) => 0.04 * p(g, PLATE_T(k) - 6, PLATE_T(k), easeOutBack));
  return {
    ...LID0,
    foldA: g < fA0 ? 0 : foldA,
    foldB: g < fB0 ? 0 : foldB,
    creaseA: clamp((g - (fA0 + 17)) / 6),
    creaseB: clamp((g - (fB0 + 16)) / 6),
    gapX,
    gapZ,
    spread,
    logo: g < T_OPEN0 + 10 ? 1 : 0,
    gFold: clamp((g - (fA0 - 8)) / 6) * (1 - clamp((g - (rip + 6)) / 8)),
  };
};

/* ------------------------------------------------------------------ */
/* Base folding state                                                   */
/* ------------------------------------------------------------------ */
const sd = F("sides"), sd2 = F("sides") + 13, wl = F("walls"), tk = F("tuck"), tkd = F("tucked");
export const baseState = (g: number): BaseState => ({
  ...BASE0,
  gusL: p(g, sd - 10, sd),
  sideL: p(g, sd - 4, sd + 10),
  gusR: p(g, sd2 - 10, sd2),
  sideR: p(g, sd2 - 4, sd2 + 10),
  wall: p(g, tk, tk + 16),
  flap: p(g, tk + 18, tk + 44),
  tab: p(g, tkd - 16, tkd),
  gHinge: clamp((g - (T_OPEN0 - 10)) / 5) * (1 - clamp((g - (T_OPEN0 + 22)) / 6)),
  gWalls: clamp((g - (wl - 8)) / 5) * (1 - clamp((g - (wl + 22)) / 8)),
});

/* ------------------------------------------------------------------ */
/* Slices: 0..3 → plates, 4..7 → stacked in the wedge corner            */
/* ------------------------------------------------------------------ */
export const SLICE_PLATE_T = (k: number) => F("plates") + 8 + k * 6;
export const SLICE_STACK_T = (k: number) => [F("stack"), F("stack") + 12, F("stack") + 23, F("corner")][k];
const bisector = (i: number) => (i * Math.PI) / 4 + Math.PI / 8;
type SP = { pos: Vec3; yaw: number };
/** slice i resting in the pizza (base-local) */
const inPizza = (i: number): SP => ({ pos: [0, THICK, 0], yaw: bisector(i) });
const lidQuadCentre = (k: number, g: number): Vec3 => {
  const [sx, sz] = QUADS[k];
  const s = lidState(g);
  const o = 0.1 + s.gapX + s.spread[k];
  return [LID_SPOT[0] + sx * o, LID_SPOT[1] + THICK, LID_SPOT[2] + sz * (0.1 + s.gapZ + s.spread[k])];
};
const tipFor = (centre: Vec3, yaw: number): Vec3 => add(centre, mul(fwd(yaw), -SLICE_R * 0.55));
export const slicePose = (i: number, g: number): SP => {
  const bp = basePose(g);
  const startW = (): SP => ({ pos: baseToWorld(bp, inPizza(i).pos), yaw: inPizza(i).yaw + bp.yaw });
  const fly = (a: SP, b: SP, u: number, h = 0.12): SP => {
    const pos = lerp3(a.pos, b.pos, u);
    pos[1] += Math.sin(u * Math.PI) * h;
    return { pos, yaw: lerp(a.yaw, b.yaw, u) };
  };
  if (i < 4) {
    const t1 = SLICE_PLATE_T(i), t0 = t1 - 10;
    if (g < t0) return startW();
    const end: SP = { pos: tipFor(lidQuadCentre(i, g), 0), yaw: 0 };
    return fly(startW(), end, p(g, t0, t1));
  }
  const k = i - 4;
  const t1 = SLICE_STACK_T(k), t0 = t1 - 10;
  // stacked in A (base-local), alternating direction, one slice thick each
  const yawL = k % 2 ? -Math.PI / 2 : Math.PI / 2;
  const stackL: SP = { pos: add(tipFor([0, THICK + 0.0125 * k, 0.13], yawL), [0, 0, 0]), yaw: yawL };
  const stackW: SP = { pos: baseToWorld(bp, stackL.pos), yaw: stackL.yaw + bp.yaw };
  if (g < t0) return startW();
  return fly(startW(), stackW, p(g, t0, t1));
};

/* ------------------------------------------------------------------ */
/* Fridge door + Rafi hands                                             */
/* ------------------------------------------------------------------ */
export const doorAt = (g: number) => 1 - p(g, F("space") - 14, F("space"), (x) => clamp(x) * clamp(x));
type Hand = { a: Vec3 | null; b: Vec3 | null; u: number };
const REST: Hand = { a: null, b: null, u: 0 };
/** blend weight for a hand job over [a,b] with `r` frames of ease in/out */
const win = (g: number, a: number, b: number, r = 6) => clamp((g - a) / r) * clamp((b - g) / r);
/** (z,y) direction of a panel that started pointing −z and has been rotated up by angle t */
const dzy = (t: number): [number, number] => [-Math.cos(t), Math.sin(t)];
/** base-local point on the moving edge of each fold (where a hand would push) */
const sideEdge = (side: 1 | -1, u: number): Vec3 => {
  const th = side * (Math.PI / 2) * u; // rot z
  const x = side * 0.06, y = THICK;
  return [side * 0.14 + x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th) + 0.03, 0.13];
};
export const flapEdge = (bs: BaseState): Vec3 => {
  const a = (Math.PI / 2) * bs.wall, b = (Math.PI / 2) * bs.flap;
  const [z1, y1] = dzy(a), [z2, y2] = dzy(a + b);
  return [0, 0.06 * y1 + 0.14 * y2 + 0.03, 0.06 + 0.06 * z1 + 0.14 * z2];
};
/** hands: on the box while carrying, on the moving edge while folding, relaxed otherwise */
export const handsAt = (g: number): { L: Hand; R: Hand } => {
  const holding = g < T_PLACED + 2 || (g >= T_PICK && g < T_IN1 + 4);
  const bp = basePose(g);
  if (holding) {
    const folded = g >= T_PICK;
    const hx = folded ? 0.16 : 0.22, hz = folded ? 0.13 : 0, hy = folded ? 0.04 : 0.03;
    const L = baseToWorld(bp, [hx, hy, hz]), R = baseToWorld(bp, [-hx, hy, hz]);
    return { L: { a: L, b: L, u: 0 }, R: { a: R, b: R, u: 0 } };
  }
  const bs = baseState(g);
  const job = (pt: Vec3 | null, w: number): Hand => (pt && w > 0 ? { a: null, b: pt, u: w } : REST);
  // R hand (world −x side): lifts the lid edge while it tears; tucks the flap
  let R = REST, L = REST;
  const wTear = win(g, T_OPEN0 - 8, T_OPEN1 - 4);
  if (wTear > 0) {
    const lp = lidPose(g);
    const e = new THREE.Vector3(-0.12, 0, -0.2).applyQuaternion(lp.quat);
    R = job([lp.pos[0] + e.x, lp.pos[1] + e.y + 0.02, lp.pos[2] + e.z], wTear);
    L = job(baseToWorld(bp, [0.21, 0.05, -0.05]), wTear); // hold the base down
  }
  const wSL = win(g, sd - 10, sd + 14), wSR = win(g, sd2 - 10, sd2 + 14);
  if (wSL > 0) R = job(baseToWorld(bp, sideEdge(-1, bs.sideL)), wSL);
  if (wSR > 0) L = job(baseToWorld(bp, sideEdge(1, bs.sideR)), wSR);
  const wTk = win(g, tk - 6, tkd + 2);
  if (wTk > 0) {
    // hold the two side walls (hands on the flap hid the fold from camera)
    R = job(baseToWorld(bp, add(sideEdge(-1, 1), [-0.03, 0.02, -0.02])), wTk);
    L = job(baseToWorld(bp, add(sideEdge(1, 1), [0.03, 0.02, -0.02])), wTk);
  }
  return { L, R };
};
export const GHOST_O = (g: number) => clamp((g - F("same")) / 10) * (1 - clamp((g - (F("space") - 16)) / 8));
export { T_ARR, T_PICK, T_FR };

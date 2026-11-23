/**
 * Voxel folder: torso/head/arm boxes, two-bone arm IK, box-jointed hands (3 phalanges per finger, 2+1 thumb).
 * Hands that hold cloth are placed FROM the cloth anchors (grip point = anchor, gap axis = cloth normal),
 * so they can't detach or slip; free hands follow Gaussian-smoothed keys. Pure TS (three maths only).
 */
import * as THREE from "three";
import { clamp, easeInOut, lerp } from "../../lib/anim";
import { clothState, world, XA, type ClothState, type V3, T_ } from "./cloth";
import { F, NU, NV, RB, T, TEX, TOP, UA, VB, VC } from "./layout";

export const L1 = 0.34, L2 = 0.32; // upper arm, forearm
export const ARM_W = [0.088, 0.078] as const; // box widths
export const HIP: V3 = [0, 1.0, -0.74];
export const TORSO = { size: [0.36, 0.56, 0.2] as V3, shoulder: [0.19, 0.45, 0] as V3 };
export const HEAD = 0.31; // big toy head (thumbnail proportions)

/* ---------------- hand geometry (right hand: +z fingers, +y back of hand, thumb at +x) ---------------- */
export const PALM = { c: [0, 0, 0.048] as V3, s: [0.08, 0.031, 0.092] as V3 };
const FINGERS = [
  { x: 0.0288, len: [0.032, 0.022, 0.018] },
  { x: 0.0096, len: [0.035, 0.024, 0.019] },
  { x: -0.0096, len: [0.032, 0.022, 0.018] },
  { x: -0.0288, len: [0.026, 0.018, 0.015] },
];
export const FW = 0.0186; // finger box width/height (chunky toy fingers, ~0.6 mm apart)
const THUMB = { base: [0.036, -0.006, 0.036] as V3, len: [0.033, 0.028, 0.023] };
export type Pose = { f: number[][]; t: number[] }; // f: 4×3 curls; t: [yaw, pitch, flex1, flex2]
export type Box = { c: V3; q: THREE.Quaternion; s: V3; tag: string };

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const qx = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
const qy = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);

/** finger + thumb boxes in hand frame (right hand) */
export const handBoxes = (p: Pose): Box[] => {
  const out: Box[] = [{ c: PALM.c, q: new THREE.Quaternion(), s: PALM.s, tag: "palm" }];
  FINGERS.forEach((fg, i) => {
    let pos = new THREE.Vector3(fg.x, 0, PALM.c[2] + PALM.s[2] / 2 - 0.004);
    let ang = 0;
    fg.len.forEach((l, j) => {
      ang += p.f[i][j];
      const q = qx(ang), d = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      out.push({ c: pos.clone().addScaledVector(d, l / 2).toArray() as V3, q, s: [FW - j * 0.0011, FW - j * 0.0013, l + 0.003], tag: `f${i}${j}` });
      pos = pos.addScaledVector(d, l);
    });
  });
  let pos = v3(THUMB.base);
  const q0 = qy(p.t[0]).multiply(qx(p.t[1]));
  THUMB.len.forEach((l, j) => {
    const q = q0.clone().multiply(qx(j === 0 ? 0 : j === 1 ? p.t[2] : p.t[2] + p.t[3]));
    const d = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    out.push({ c: pos.clone().addScaledVector(d, l / 2).toArray() as V3, q, s: [0.022 - j * 0.0012, 0.02 - j * 0.0012, l + 0.003], tag: `t${j}` });
    pos = pos.addScaledVector(d, l);
  });
  return out;
};
const tip = (b: Box) => v3(b.c).add(new THREE.Vector3(0, 0, b.s[2] / 2 - 0.006).applyQuaternion(b.q));

const RELAX: Pose = { f: [[0.18, 0.22, 0.12], [0.22, 0.26, 0.14], [0.26, 0.3, 0.16], [0.3, 0.34, 0.18]], t: [0.45, 0.35, 0.15, 0.1] };
const FLAT: Pose = { f: [[0.03, 0.03, 0.02], [0.03, 0.03, 0.02], [0.04, 0.03, 0.02], [0.05, 0.04, 0.02]], t: [0.55, 0.15, 0.05, 0.05] };
/** holding poses: index curled, thumb solved so its tip sits `gap` from the index tip along GH (hand frame) */
const HOLD_BASE: Pose = { f: [[0.5, 0.55, 0.35], [1.2, 1.3, 0.8], [1.15, 1.25, 0.75], [1.25, 1.3, 0.75]], t: [0, 0.4, 0.3, 0.2] };
export const GH = new THREE.Vector3(1, -0.25, -0.3).normalize(); // index tip → thumb tip
const solveThumb = (base: Pose, gap: number): Pose => {
  let best = base, bd = Infinity;
  for (let k = 0.2; k <= 1.8; k += 0.1) {
    const f = base.f.map((r, i) => (i === 0 ? r.map((x) => x * k) : r));
    const want = tip(handBoxes({ f, t: base.t })[3]).addScaledVector(GH, gap);
    for (let a = -1.0; a <= 1.3; a += 0.05)
      for (let b = -0.4; b <= 1.4; b += 0.05)
        for (let c = 0; c <= 0.8; c += 0.1) {
          const p: Pose = { f, t: [a, b, c, c * 0.7] };
          const d = tip(handBoxes(p)[15]).distanceTo(want);
          if (d < bd) { bd = d; best = p; }
        }
  }
  return best;
};
const GAPS = [0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08];
const HOLDS = GAPS.map((gp) => solveThumb(HOLD_BASE, gp));
export const GHE = new THREE.Vector3(0.15, 1, 0.15).normalize(); // hooked index under, thumb pressing on top
const HOOK_BASE: Pose = { f: [[0.95, 1.1, 0.7], [0.95, 1.1, 0.7], [0.95, 1.1, 0.7], [0.95, 1.1, 0.7]], t: [0, 0.4, 0.3, 0.2] };
const solveHook = (gap: number): Pose => {
  const want = tip(handBoxes(HOOK_BASE)[3]).addScaledVector(GHE, gap);
  let best = HOOK_BASE, bd = Infinity;
  for (let a = -1.2; a <= 1.2; a += 0.05) for (let b = -0.6; b <= 1.6; b += 0.05) for (let c = 0; c <= 1.0; c += 0.1) {
    const p: Pose = { f: HOOK_BASE.f, t: [a, b, c, c * 0.7] };
    const d = tip(handBoxes(p)[15]).distanceTo(want);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
};
const HOOKS = GAPS.map(solveHook);
const fromTable = (tab: Pose[], gap: number) => {
  const x = clamp((gap - GAPS[0]) / 0.01, 0, GAPS.length - 1.001), i = Math.floor(x);
  return mixPose(tab[i], tab[i + 1], x - i);
};
export const holdPose = (gap: number, hook = 0): Pose => mixPose(fromTable(HOLDS, gap), fromTable(HOOKS, gap), hook);
export const indexTip = (p: Pose) => tip(handBoxes(p)[3]);
export const thumbTip = (p: Pose) => tip(handBoxes(p)[15]);
const OPEN: Pose = { f: [[0.15, 0.2, 0.1], [0.5, 0.6, 0.4], [0.7, 0.8, 0.5], [0.8, 0.85, 0.5]], t: [0.9, 0.3, 0.1, 0.05] };
export const POSES = { RELAX, FLAT, OPEN };
function mixPose(a: Pose, b: Pose, t: number): Pose { return { f: a.f.map((r, i) => r.map((x, j) => lerp(x, b.f[i][j], t))), t: a.t.map((x, i) => lerp(x, b.t[i], t)) }; }

/* ---------------- torso / shoulders ---------------- */
type Key = { g: number; v: number[] };
const track = (keys: Key[], g: number, sigma = 7) => {
  const at = (x: number) => {
    let i = 0;
    while (i + 1 < keys.length && keys[i + 1].g <= x) i++;
    const a = keys[i], b = keys[i + 1] ?? a;
    const t = b === a ? 0 : clamp((x - a.g) / (b.g - a.g));
    return a.v.map((v, k) => lerp(v, b.v[k], t));
  };
  const R = Math.ceil(sigma * 2.5);
  let ws = 0;
  const acc = at(g).map(() => 0);
  for (let k = -R; k <= R; k++) { const w = Math.exp(-(k * k) / (2 * sigma * sigma)); ws += w; at(g + k).forEach((v, i) => (acc[i] += v * w)); }
  return acc.map((v) => v / ws);
};
const envB = (k: string, d: number) => (typeof process !== "undefined" && process.env?.[k] ? Number(process.env[k]) : d);
const K = T_();
// [rootX, lean, twist]
const BODY: Key[] = [
  { g: 0, v: [0, 0.42, 0] }, { g: K.pinch - 40, v: [0, 0.5, 0] },
  { g: K.cross0, v: [0, 0.5, 0] }, { g: K.cross1 - 10, v: [-0.06, 0.55, -0.12] }, { g: K.grab + 6, v: [-0.06, 0.55, -0.12] }, { g: K.lift0, v: [-0.05, 0.52, -0.1] },
  { g: K.lift1, v: [-0.03, envB("LEAN_H", 0.12), 0] }, { g: Math.round((K.unc0 + K.unc1) / 2), v: [0.0, envB("LEAN_M", 0.28), 0.12] }, { g: K.unc1 + 6, v: [-0.03, envB("LEAN_H", 0.12), 0] }, { g: K.low0, v: [-0.04, envB("LEAN_H", 0.12), 0] }, { g: K.flip1, v: [-0.05, 0.45, 0] }, { g: F("rect") + 12, v: [-0.04, 0.45, 0] }, { g: F("end") - 4, v: [-0.02, 0.12, 0] }, { g: F("end") + 40, v: [-0.02, 0.12, 0] },
];
export const body = (g: number) => {
  const [rx, lean0, tw] = track(BODY, g, 8);
  const lean = lean0 + 0.012 * Math.sin((g / 30) * ((2 * Math.PI) / 3.6)); // breathing
  const back = 0.1 * easeInOut(clamp((g - (F("rect") + 14)) / 30));
  const hip: V3 = [HIP[0] + rx, HIP[1], HIP[2] - back];
  const q = qy(tw).multiply(qx(lean));
  const sh = (side: 1 | -1): V3 => v3([side * TORSO.shoulder[0], TORSO.shoulder[1], 0]).applyQuaternion(q).add(v3(hip)).toArray() as V3;
  return { hip, q, lean, tw, L: sh(1), R: sh(-1) };
};

/** head centre (world) at frame g — used to place / hide a first-person camera */
export const headCenter = (g: number): V3 => {
  const b = body(g);
  return v3([0, TORSO.size[1] + 0.02 + HEAD / 2, 0.01]).applyQuaternion(b.q).add(v3(b.hip)).toArray() as V3;
};

/* ---------------- arms ---------------- */
export const ik = (S: V3, W: V3, pole0: V3, phi = 0) => {
  const ax = v3(W).sub(v3(S)).normalize();
  const pole = v3(pole0).applyAxisAngle(ax, phi).toArray() as V3;
  const s = v3(S), w = v3(W);
  let d = w.clone().sub(s);
  const max = (L1 + L2) * 0.999;
  const reach = d.length();
  const detach = Math.max(0, reach - max);
  if (reach > max) d = d.setLength(max);
  const len = d.length(), dir = d.clone().normalize();
  const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pv = v3(pole).sub(dir.clone().multiplyScalar(v3(pole).dot(dir))).normalize();
  const elbow = s.clone().addScaledVector(dir, a).addScaledVector(pv, h);
  return { S, E: elbow.toArray() as V3, W: s.clone().add(d).toArray() as V3, detach };
};

/* ---------------- hand choreography ---------------- */
type HKey = { g: number; p: V3 };
const smoothPath = (keys: HKey[], g: number, sigma = 6) => track(keys.map((k) => ({ g: k.g, v: k.p })), g, sigma) as V3;
const OFF = FW / 2 + 0.0025, OFF_T = 0.018; // fingertip / thumb-tip centre off a surface
/** a fingertip resting on the (wSide) face of the cloth at material (u, v) */
const tipOn = (cs: ClothState, u: number, v: number, wSide: 1 | -1, off = OFF): V3 => {
  const a = world(u, v, (wSide * T) / 2, cs), b = world(u, v, (-wSide * T) / 2, cs);
  const n = v3(a).sub(v3(b)).normalize();
  return v3(a).addScaledVector(n, off).toArray() as V3;
};
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const UP1 = UA - 1.2, UP2 = UA + 2.5; // P on the single layer / on the landed stack (top = carried layer)
type Grip = { I: V3; Th: V3; into: V3; hook?: number };
const EI = 0.6; // edge-pinch inset (texels): the edge sits in the thumb–index web
/** ridge pinch straddling line B on the outer face (wSide) at u: index far side, thumb near side; dv widens as it hangs */
const ridge = (cs: ClothState, u: number, wSide: 1 | -1, dv: number): Grip => {
  // the loop's crest sits mid-arc of the B crease (on the near-strip side), not on line B
  const vc = VB - (RB * cs.beta) / 2 / TEX;
  const I = tipOn(cs, u, vc + dv, wSide), Th = tipOn(cs, u, vc - dv, wSide, OFF_T);
  const crest = world(u, vc, (wSide * T) / 2, cs);
  const nC = v3(crest).sub(v3(world(u, vc, (-wSide * T) / 2, cs))).normalize(); // outward at the crest
  const into = v3(I).add(v3(Th)).multiplyScalar(0.5).sub(v3(crest)).addScaledVector(nC, -0.03).normalize().toArray() as V3;
  return { I, Th, into };
};
/** edge pinch from outside an edge at line B: index on face iw of layer at ui, thumb on face tw of layer at ut */
const edge = (cs: ClothState, ui: number, iw: 1 | -1, ut: number, tw: 1 | -1, inward: 1 | -1): Grip => {
  const into = v3(world(ui + inward, VB, 0, cs)).sub(v3(world(ui, VB, 0, cs))).normalize().toArray() as V3;
  return { I: tipOn(cs, ui, VB, iw), Th: tipOn(cs, ut, VB, tw, OFF_T + 0.006), into };
};
const K2 = T_();
export const gripOf = (side: "L" | "R", g: number, cs: ClothState): Grip => {
  if (side === "R") {
    const dv = lerp(1.0, 2.2, easeInOut(clamp((g - K2.lift0) / (K2.lift1 - K2.lift0))));
    return g < (K2.rel0 + K2.re1) / 2 ? ridge(cs, UP1, 1, dv) : ridge(cs, UP2, -1, dv);
  }
  // left: shoulder edge pinched (fingers under, thumb on top); the fold flips it, so after landing the
  // fingers are on top and the thumb sits under the shoulder layer; on the grab the thumb goes under the hem too
  const sE = { ...edge(cs, NU - EI, -1, NU - EI, 1, -1), hook: 1 - easeInOut(clamp((g - (K2.grip + 6)) / 24)) };
  if (g < K2.grab - 8) return sE;
  const hE = edge(cs, NU - EI, -1, EI, -1, -1);
  const k = clamp((g - (K2.grab - 8)) / 12);
  if (k >= 1) return hE;
  const out = world(-1.2, VB, -T, cs); // just outside the hem edge, below the shoulder layer
  const Th = k < 0.5 ? lerp3(sE.Th, out, easeInOut(k * 2)) : lerp3(out, hE.Th, easeInOut(k * 2 - 1));
  return { I: sE.I, Th, into: sE.into };
};

const RESTR: V3 = [-0.33, TOP, -0.5], RESTL: V3 = [0.33, TOP, -0.5];
const CT = TOP + T + 0.006; // cloth top (+ wrinkle headroom)
const rect = (() => { const s = clothState(F("end")); const a = world(UP2, VB, -T / 2, s), b = world(NU - 1.2, VB, -T / 2, s), c = world(UP2, VC, -T / 2, s); return { a, b, c }; })();
export const rectCenter: V3 = [(rect.a[0] + rect.b[0]) / 2, rect.a[1] + 0.004, (rect.a[2] + rect.c[2]) / 2];
const RC = rectCenter;
/** hold windows (frames, fully welded inside, 6 f ramps at the ends) */
export const HOLD = { R: [[K2.pinch - 3, K2.rel0 + 2], [K2.re1 - 3, K2.lay - 18]], L: [[K2.grip - 3, K2.lay - 12]] } as Record<"L" | "R", [number, number][]>;
const near = (k: "R" | "L", i: number, end: 0 | 1, dy: number): V3 => {
  const g = HOLD[k][i][end], gr = gripOf(k, g, clothState(g));
  const m = lerp3(gr.I, gr.Th, 0.5);
  return [m[0], m[1] + dy, m[2]];
};
const FREE: Record<"L" | "R", HKey[]> = {
  R: [
    { g: 0, p: RESTR }, { g: K2.flat0 - 4, p: [-0.12, CT + 0.05, -0.36] }, { g: K2.flat0 + 6, p: [-0.12, CT, -0.36] },
    { g: K2.flat1, p: [-0.2, CT, -0.16] }, { g: K2.flat1 + 14, p: [-0.3, TOP + 0.04, -0.46] }, { g: K2.flat1 + 24, p: RESTR },
    { g: F("pinch0"), p: RESTR }, { g: K2.pinch - 14, p: near("R", 0, 0, 0.07) }, { g: K2.pinch - 4, p: near("R", 0, 0, 0.01) },
    { g: K2.rel0 + 6, p: near("R", 0, 1, 0.03) }, { g: K2.rel0 + 13, p: [XA - 0.05, TOP + 0.015, -0.535] },
    { g: K2.re1 - 16, p: [XA - 0.05, TOP + 0.015, -0.535] }, { g: K2.re1 - 8, p: near("R", 1, 0, 0.025) }, { g: K2.re1 - 4, p: near("R", 1, 0, 0.01) },
    { g: HOLD.R[1][1], p: near("R", 1, 1, 0) }, { g: K2.lay + 10, p: near("R", 1, 1, 0.08) },
    { g: F("rect") - 8, p: [RC[0] - 0.105, RC[1] + 0.05, RC[2]] }, { g: F("rect"), p: [RC[0] - 0.105, RC[1], RC[2]] },
    { g: F("rect") + 5, p: [RC[0] - 0.105, RC[1] + 0.03, RC[2]] }, { g: F("rect") + 10, p: [RC[0] - 0.105, RC[1], RC[2]] },
    { g: F("rectEnd") + 8, p: [RC[0] - 0.16, RC[1] + 0.05, RC[2] - 0.1] }, { g: F("end") + 14, p: RESTR },
  ],
  L: [
    { g: 0, p: RESTL }, { g: K2.flat0 - 4, p: [0.12, CT + 0.05, -0.36] }, { g: K2.flat0 + 6, p: [0.12, CT, -0.36] },
    { g: K2.flat1, p: [0.2, CT, -0.16] }, { g: K2.flat1 + 14, p: [0.3, TOP + 0.04, -0.46] }, { g: K2.flat1 + 24, p: RESTL },
    { g: F("grip0"), p: RESTL }, { g: K2.grip - 14, p: near("L", 0, 0, 0.07) }, { g: K2.grip - 4, p: near("L", 0, 0, 0.01) },
    { g: HOLD.L[0][1], p: near("L", 0, 1, 0) }, { g: K2.lay + 10, p: near("L", 0, 1, 0.08) },
    { g: F("rect") - 8, p: [RC[0] + 0.105, RC[1] + 0.05, RC[2]] }, { g: F("rect"), p: [RC[0] + 0.105, RC[1], RC[2]] },
    { g: F("rect") + 5, p: [RC[0] + 0.105, RC[1] + 0.03, RC[2]] }, { g: F("rect") + 10, p: [RC[0] + 0.105, RC[1], RC[2]] },
    { g: F("rectEnd") + 8, p: [RC[0] + 0.16, RC[1] + 0.05, RC[2] - 0.1] }, { g: F("end") + 14, p: RESTL },
  ],
};
/** approach: free → hovering above the grip (ap), then descend onto it (hold) */
const winW = (side: "L" | "R", g: number, lead: number, len: number) =>
  Math.max(0, ...HOLD[side].map(([a, b]) => easeInOut(clamp((g - (a - lead)) / len)) * (1 - easeInOut(clamp((g - (b + lead - len)) / len)))));
const holdW = (side: "L" | "R", g: number) => winW(side, g, 6, 6);
const apW = (side: "L" | "R", g: number) => winW(side, g, 16, 10);
const LIFE = (g: number, k: number) => 0.03 * Math.sin(g / 11 + k) * Math.sin(g / 17 + 2 * k);
const mirrorV = (v: THREE.Vector3, left: boolean) => (left ? new THREE.Vector3(-v.x, v.y, v.z) : v.clone());
const basis = (a: THREE.Vector3, b: THREE.Vector3) => {
  const e1 = a.clone().normalize();
  const e2 = b.clone().sub(e1.clone().multiplyScalar(b.dot(e1))).normalize();
  return new THREE.Matrix4().makeBasis(e1, e2, new THREE.Vector3().crossVectors(e1, e2));
};
/** free hand: palm level-ish, fingers away from the shoulder, lowest point resting at key.y */
const freeHand = (side: "L" | "R", key: V3, S: V3, pose: Pose, pitch: number) => {
  const left = side === "L";
  const h = new THREE.Vector3(key[0] - S[0], 0, key[2] - S[2]).normalize();
  const z = h.clone().multiplyScalar(Math.cos(pitch)).add(new THREE.Vector3(0, -Math.sin(pitch), 0));
  const x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z).normalize();
  const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
  let low = Infinity;
  for (const b of handBoxes(pose)) for (const c of boxCorners(b)) low = Math.min(low, mirrorV(c, left).applyQuaternion(quat).y);
  const palm = mirrorV(v3(PALM.c), left).applyQuaternion(quat);
  return { quat, W: [key[0] - palm.x, key[1] + 0.0012 - low, key[2] - palm.z] as V3 };
};
export const boxCorners = (b: Box) => {
  const out: THREE.Vector3[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
    out.push(new THREE.Vector3((sx * b.s[0]) / 2, (sy * b.s[1]) / 2, (sz * b.s[2]) / 2).applyQuaternion(b.q).add(v3(b.c)));
  return out;
};

export type HandState = { side: "L" | "R"; quat: THREE.Quaternion; pose: Pose; W: V3; hold: number; G: V3; S: V3; pole: V3; arm: ReturnType<typeof ik> };
const DOWN_R: number[] = [-0.6, -0.7, -0.4], DOWN_L: number[] = [0.6, -0.7, -0.4];
const envN = (k: string, d: number) => (typeof process !== "undefined" && process.env?.[k] ? Number(process.env[k]) : d);
const LUP: number[] = [0.5, envN("LUP_Y", 0.8), -0.2];
const POLE: Record<"L" | "R", Key[]> = {
  R: [{ g: 0, v: DOWN_R }, { g: K2.pinch - 20, v: [-0.4, -1, -0.1] }, { g: K2.lift0 - 8, v: [-0.4, -1, -0.1] }, { g: K2.lift0 + 6, v: DOWN_R }, { g: 9999, v: DOWN_R }],
  L: [{ g: 0, v: DOWN_L }, { g: K2.cross0 - 6, v: DOWN_L }, { g: K2.cross0 + 10, v: [0.2, 1, 0.1] }, { g: K2.grab, v: [0.2, 1, 0.1] }, { g: K2.unc0 - 6, v: LUP }, { g: K2.unc1 + 2, v: LUP }, { g: K2.air, v: DOWN_L }, { g: 9999, v: DOWN_L }],
};

export const handBase = (side: "L" | "R", g: number, cs: ClothState = clothState(g)): HandState & { I?: V3; gw?: THREE.Vector3 } => {
  const left = side === "L";
  const b = body(g);
  const S = left ? b.L : b.R;
  const hold = holdW(side, g);
  // free part
  const flatW = clamp(1 - Math.abs(g - (K2.flat0 + K2.flat1) / 2) / 26) + clamp(1 - Math.abs(g - (F("rect") + 5)) / 14);
  let fp = mixPose(RELAX, FLAT, clamp(flatW * 1.5));
  fp = { f: fp.f.map((r, i) => r.map((x) => x + LIFE(g, i + (left ? 5 : 0)))), t: fp.t };
  const key = smoothPath(FREE[side], g);
  const fr = freeHand(side, key, S, fp, 0.06 + 0.22 * (1 - clamp(flatW * 1.5)));
  let quat = fr.quat, W = fr.W, pose = fp;
  const ap = apW(side, g);
  let holdInfo: { I: V3; gw: THREE.Vector3 } | null = null;
  if (ap > 0) {
    const gr = gripOf(side, g, cs);
    const gw = v3(gr.Th).sub(v3(gr.I));
    const hk = gr.hook ?? 0;
    const hp = holdPose(gw.length(), hk);
    const ih = indexTip(hp), th = thumbTip(hp);
    const gh = mirrorV(th.clone().sub(ih), left);
    const fd = mirrorV(new THREE.Vector3(0, -0.6 * (1 - hk) - 0.3 * hk, 0.8 + 0.2 * hk), left);
    const arm = new THREE.Vector3(gr.I[0] - S[0], 0, gr.I[2] - S[2]).normalize();
    const R = basis(gw, v3(gr.into).add(arm.multiplyScalar(0.6))).multiply(basis(gh, fd).transpose());
    const qh = new THREE.Quaternion().setFromRotationMatrix(R);
    const Wh = v3(gr.I).sub(mirrorV(ih, left).applyQuaternion(qh)).toArray() as V3;
    holdInfo = { I: gr.I, gw: gw.clone().normalize() };
    // hover 6 cm back along the approach (up and out of the cloth), descend as hold → 1
    const back = v3(gr.into).multiplyScalar(-1).add(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(0.04 * (1 - hold));
    const Wa = v3(Wh).add(back).toArray() as V3;
    quat = fr.quat.clone().slerp(qh, ap);
    W = lerp3(fr.W, Wa, ap);
    pose = mixPose(fp, mixPose(OPEN, hp, hold), ap);
  }
  const G = hold > 0.5 ? lerp3(gripOf(side, g, cs).I, gripOf(side, g, cs).Th, 0.5) : (v3(PALM.c).applyQuaternion(quat).add(v3(W)).toArray() as V3);
  return { side, quat, pose, W, hold, G, S, pole: track(POLE[side], g, 8) as V3, arm: ik(S, W, track(POLE[side], g, 8) as V3), ...(holdInfo ?? {}) };
};

/* ---------------- grip roll: turn a holding hand about its fingertip line (contacts stay exact) ---------------- */
const CLOTH_PTS = new Map<number, V3[]>();
const clothPts = (g: number, cs: ClothState) => {
  let p = CLOTH_PTS.get(g);
  if (!p) {
    p = [];
    for (let u = 0; u <= NU; u += 0.5) for (let v = 0; v <= NV; v += 0.5) for (const w of [-T / 2, T / 2]) p.push(world(u, v, w, cs));
    if (CLOTH_PTS.size > 300) CLOTH_PTS.clear();
    CLOTH_PTS.set(g, p);
  }
  return p;
};
const ROLLS = Array.from({ length: 49 }, (_, i) => ((i - 24) * Math.PI) / 36);
const rolled = (h: HandState & { I?: V3; gw?: THREE.Vector3 }, r: number) => {
  if (!h.I || !h.gw || Math.abs(r) < 1e-6) return { quat: h.quat, W: h.W };
  const q = new THREE.Quaternion().setFromAxisAngle(h.gw, r);
  return { quat: q.clone().multiply(h.quat), W: v3(h.W).sub(v3(h.I)).applyQuaternion(q).add(v3(h.I)).toArray() as V3 };
};
const handPen = (h: HandState, quat: THREE.Quaternion, W: V3, pts: V3[], I: V3) => {
  let p = 0;
  const hb = handBoxes(h.pose);
  for (const b0 of hb) {
    const c = v3(b0.c), q = b0.q.clone();
    if (h.side === "L") { c.x = -c.x; q.y = -q.y; q.z = -q.z; }
    const wc = c.applyQuaternion(quat).add(v3(W)), wq = quat.clone().multiply(q);
    const ax = [0, 1, 2].map((k) => new THREE.Vector3(+(k === 0), +(k === 1), +(k === 2)).applyQuaternion(wq));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const y = wc.y + (ax[0].y * sx * b0.s[0] + ax[1].y * sy * b0.s[1] + ax[2].y * sz * b0.s[2]) / 2;
      if (y < TOP + 0.002) p += TOP + 0.002 - y;
    }
    // same rule as check-collisions: gripping digits may press ≤ 7 mm into held cloth within 3 cm of the grip
    const gripDigit = h.hold > 0.5 && /^(t\d|f[01]\d|palm)$/.test(b0.tag);
    for (const pt of pts) {
      if (Math.abs(pt[0] - I[0]) > 0.16 || Math.abs(pt[1] - I[1]) > 0.16 || Math.abs(pt[2] - I[2]) > 0.16) continue;
      const d = new THREE.Vector3(pt[0] - wc.x, pt[1] - wc.y, pt[2] - wc.z);
      const near = gripDigit && Math.hypot(pt[0] - h.G[0], pt[1] - h.G[1], pt[2] - h.G[2]) < 0.03;
      const pen = Math.min(...ax.map((a, k) => b0.s[k] / 2 + (near ? -0.006 : 0.002) - Math.abs(d.dot(a))));
      if (pen > 0) p += pen;
    }
  }
  return p;
};
type RollSol = { r: number; pen: (r: number) => number };
const ROLL_MEMO = new Map<string, RollSol>();
export const rollAt = (side: "L" | "R", g: number): RollSol => {
  const k = `${side}${g}`;
  let s = ROLL_MEMO.get(k);
  if (!s) {
    const cs = clothState(g), h = handBase(side, g, cs);
    const pts = clothPts(g, cs);
    const pen = (r: number) => { if (!h.I) return 0; const x = rolled(h, r); return handPen(h, x.quat, x.W, pts, h.I); };
    let best = 0, bp = Infinity;
    if (h.I) for (const r of ROLLS) { const p = pen(r) * 100 + Math.abs(r) * 0.5; if (p < bp) { bp = p; best = r; } }
    s = { r: best, pen };
    if (ROLL_MEMO.size > 800) ROLL_MEMO.clear();
    ROLL_MEMO.set(k, s);
  }
  return s;
};
export const hand = (side: "L" | "R", g: number, cs: ClothState = clothState(g)): HandState => {
  const h = handBase(side, g, cs);
  if (!h.I) return h;
  let sn = 0, c = 0;
  for (let k = -10; k <= 10; k += 2) { const w = Math.exp(-(k * k) / 50), r = rollAt(side, g + k).r; sn += Math.sin(r) * w; c += Math.cos(r) * w; }
  let r = Math.atan2(sn, c);
  const raw = rollAt(side, g), ok = Math.max(raw.pen(raw.r) + 1e-5, 0.002);
  const d = Math.atan2(Math.sin(raw.r - r), Math.cos(raw.r - r));
  r = r + d * ([0, 0.25, 0.5, 0.75, 1].find((x) => raw.pen(r + d * x) <= ok) ?? 1);
  const x = rolled(h, r);
  const G = h.hold > 0.5 ? h.G : (v3(PALM.c).applyQuaternion(x.quat).add(v3(x.W)).toArray() as V3);
  return { ...h, quat: x.quat, W: x.W, G, arm: ik(h.S, x.W, h.pole) };
};

/* ---------------- arm clearance: swivel each elbow about the shoulder→wrist axis ---------------- */
const segBox = (a: V3, c: V3, w: number, tag: string): Box => {
  const A = v3(a), C = v3(c), d = C.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
  return { c: A.add(C).multiplyScalar(0.5).toArray() as V3, q, s: [w, w, d.length()], tag };
};
const axesOf = (b: Box) => [0, 1, 2].map((k) => new THREE.Vector3(+(k === 0), +(k === 1), +(k === 2)).applyQuaternion(b.q));
export const overlap = (a: Box, b: Box) => {
  const A = axesOf(a), B = axesOf(b), d = new THREE.Vector3(b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]);
  const cand = [...A, ...B];
  for (const x of A) for (const y of B) { const c = new THREE.Vector3().crossVectors(x, y); if (c.lengthSq() > 1e-8) cand.push(c.normalize()); }
  let min = Infinity;
  for (const ax of cand) {
    const ra = A.reduce((t, v, k) => t + (Math.abs(v.dot(ax)) * a.s[k]) / 2, 0), rb = B.reduce((t, v, k) => t + (Math.abs(v.dot(ax)) * b.s[k]) / 2, 0);
    min = Math.min(min, ra + rb - Math.abs(d.dot(ax)));
    if (min <= 0) return min;
  }
  return min;
};
const handWorld = (h: HandState, W: V3): Box[] =>
  handBoxes(h.pose).map((hb) => {
    const c = v3(hb.c), q = hb.q.clone();
    if (h.side === "L") { c.x = -c.x; q.y = -q.y; q.z = -q.z; }
    return { c: c.applyQuaternion(h.quat).add(v3(W)).toArray() as V3, q: h.quat.clone().multiply(q), s: hb.s, tag: `${h.side}${hb.tag}` };
  });
const armOf = (h: HandState, phi: number) => { const a = ik(h.S, h.W, h.pole, phi); return { a, boxes: [segBox(a.S, a.E, ARM_W[0], "upper"), segBox(a.E, a.W, ARM_W[1], "fore")] }; };
const PHIS = Array.from({ length: 37 }, (_, i) => ((i - 18) * Math.PI) / 18);
/** raw best swivel per side at frame g: the right arm keeps its pole unless it must move; the left clears around it */
type PhiSol = { L: number; R: number; score: (L: number, R: number) => number };
const rawPhi = (g: number): PhiSol => {
  const cs = clothState(g), b = body(g);
  const hs = { L: hand("L", g, cs), R: hand("R", g, cs) };
  const core = [
    { c: v3([0, TORSO.size[1] / 2, 0]).applyQuaternion(b.q).add(v3(b.hip)).toArray() as V3, q: b.q.clone(), s: TORSO.size, tag: "torso" },
    { c: v3([0, TORSO.size[1] + 0.02 + HEAD / 2, 0.01]).applyQuaternion(b.q).add(v3(b.hip)).toArray() as V3, q: b.q.clone(), s: [HEAD, HEAD, HEAD] as V3, tag: "head" },
  ];
  const cl: V3[] = [];
  for (let u = 0; u <= NU; u += 1) for (let v = 0; v <= NV; v += 1) cl.push(world(u, v, 0, cs));
  const inBox = (b: Box, p: V3) => { const d = new THREE.Vector3(p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]); return axesOf(b).every((a, k) => Math.abs(d.dot(a)) < b.s[k] / 2 + 0.012); };
  const pen = (boxes: Box[], others: Box[], fore: Box) => {
    let p = 0;
    for (const x of boxes) for (const q of cl) if (inBox(x, q)) p += 0.01;
    for (const x of boxes) for (const o of others) p += Math.max(0, overlap(x, o) + 0.014);
    for (const o of core) p += 3 * Math.max(0, overlap(fore, o) + 0.014) + Math.max(0, overlap(boxes[0], o) + 0.006) * (o.tag === "head" ? 1 : 0);
    return p;
  };
  const inv = b.q.clone().invert();
  /** elbows stay on their own side of the body (local x), as real elbows do */
  const sidePen = (h: HandState, E: V3) => {
    const x = v3(E).sub(v3(b.hip)).applyQuaternion(inv).x;
    return Math.max(0, 0.08 - (h.side === "L" ? x : -x));
  };
  const best = (h: HandState, others: Box[]) => {
    let bp = Infinity, bphi = 0;
    for (const phi of PHIS) {
      const { a, boxes } = armOf(h, phi);
      const p = pen(boxes, others, boxes[1]) * 100 + sidePen(h, a.E) * 20 + Math.abs(phi) * 0.15;
      if (p < bp) { bp = p; bphi = phi; }
    }
    return bphi;
  };
  const rHand = handWorld(hs.R, hs.R.W), lHand = handWorld(hs.L, hs.L.W);
  let R = best(hs.R, [...lHand, ...armOf(hs.L, 0).boxes]);
  let L = best(hs.L, [...armOf(hs.R, R).boxes, ...rHand]);
  R = best(hs.R, [...lHand, ...armOf(hs.L, L).boxes]);
  L = best(hs.L, [...armOf(hs.R, R).boxes, ...rHand]);
  const score = (l: number, r: number) => {
    const ra = armOf(hs.R, r).boxes, la = armOf(hs.L, l).boxes;
    return pen(ra, [...lHand, ...la], ra[1]) + pen(la, [...rHand, ...ra], la[1]) + 0.2 * (sidePen(hs.R, armOf(hs.R, r).a.E) + sidePen(hs.L, armOf(hs.L, l).a.E));
  };
  return { L, R, score };
};
const PHI_MEMO = new Map<number, PhiSol>();
const phiAt = (g: number) => { let p = PHI_MEMO.get(g); if (!p) { p = rawPhi(g); if (PHI_MEMO.size > 600) PHI_MEMO.clear(); PHI_MEMO.set(g, p); } return p; };
/** swivel smoothed in time (deterministic per frame) */
export const swivel = (g: number) => {
  // circular mean (±π are the same elbow pose)
  let ls = 0, lc = 0, rs = 0, rc = 0;
  for (let k = -6; k <= 6; k += 2) { const w = Math.exp(-(k * k) / 18), p = phiAt(g + k); ls += Math.sin(p.L) * w; lc += Math.cos(p.L) * w; rs += Math.sin(p.R) * w; rc += Math.cos(p.R) * w; }
  const sm = { L: Math.atan2(ls, lc), R: Math.atan2(rs, rc) };
  // never trade smoothness for a collision: fall back to this frame's own solution if the blend collides
  // if the blend collides, move toward this frame's own solution only as far as needed (smallest pop)
  const raw = phiAt(g), ok = raw.score(raw.L, raw.R) + 1e-4;
  const mixA = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  for (const t of [0, 0.25, 0.5, 0.75]) { const c = { L: mixA(sm.L, raw.L, t), R: mixA(sm.R, raw.R, t) }; if (raw.score(c.L, c.R) <= ok) return c; }
  return { L: raw.L, R: raw.R };
};

/** every solid of the folder in world space (for rendering checks and collisions) */
export const solids = (g: number, cs = clothState(g)) => {
  const b = body(g);
  const out: Box[] = [];
  const box = (a: V3, c: V3, w: number, tag: string): Box => {
    const A = v3(a), C = v3(c), d = C.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
    return { c: A.add(C).multiplyScalar(0.5).toArray() as V3, q, s: [w, w, d.length()], tag };
  };
  out.push({ c: v3([0, TORSO.size[1] / 2, 0]).applyQuaternion(b.q).add(v3(b.hip)).toArray() as V3, q: b.q.clone(), s: TORSO.size, tag: "torso" });
  out.push({ c: v3([0, TORSO.size[1] + 0.02 + HEAD / 2, 0.01]).applyQuaternion(b.q).add(v3(b.hip)).toArray() as V3, q: b.q.clone(), s: [HEAD, HEAD, HEAD], tag: "head" });
  const sw = swivel(g);
  const hs = (["L", "R"] as const).map((sd) => { const h = hand(sd, g, cs); return { ...h, arm: ik(h.S, h.W, h.pole, sw[sd]) }; });
  for (const h of hs) {
    out.push(box(h.arm.S, h.arm.E, ARM_W[0], `${h.side}upper`));
    out.push(box(h.arm.E, h.arm.W, ARM_W[1], `${h.side}fore`));
    for (const hb of handBoxes(h.pose)) {
      const c = v3(hb.c);
      if (h.side === "L") c.x = -c.x;
      void 0;
      const q = hb.q.clone();
      if (h.side === "L") { q.y = -q.y; q.z = -q.z; } // mirror about the hand's yz plane
      out.push({ c: c.applyQuaternion(h.quat).add(v3(h.arm.W)).toArray() as V3, q: h.quat.clone().multiply(q), s: hb.s, tag: `${h.side}${hb.tag}` });
    }
  }
  return { boxes: out, hands: hs, body: b };
};

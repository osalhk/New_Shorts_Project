/**
 * 09 chocolate RPS — set layout + the two playing hands (pure TS, no React: scripts/check-hands.ts runs it in node).
 * Hands follow the character-hands recipe: authored as world wrist + finger direction + back-of-hand normal, keys are
 * piecewise-linear then Gaussian-filtered; fast motifs (the three pumps) go on AFTER smoothing; every wrist is clamped
 * to the real shoulder's reach (same maths as Character.tsx), so the hand never floats off the arm.
 */
import * as THREE from "three";
import { ik2, toLocal, toWorld } from "../../fable/kit";
import type { CharState } from "../../lib/rig";
import { hipHeight } from "../../lib/rig";
import type { Vec3 } from "../../lib/types";
import { handLocalSpheres } from "./handGeom";
import TL from "./timeline.json";

export const FPS = TL.fps;
export const FRAMES = TL.durationInFrames;
export const ev = (name: string): number => {
  const e = (TL.events as Record<string, { contact: number }>)[name];
  if (!e) throw new Error(`event ${name}`);
  return e.contact;
};

/* ---------------- set ---------------- */
export const TOP = 1.05; // bistro table top
export const TABLE_R = 0.36;
/** table centre is 15 cm toward the camera: bar + slaps sit on the playing-hand side, so no arm reaches across a body */
export const TABLE_Z = 0.15;
export const SCALE = { castNiko: 1.04, castMira: 0.98 } as const;
export const NIKO_POS: Vec3 = [-0.7, 0, 0];
export const MIRA_POS: Vec3 = [0.7, 0, 0];
/** facing each other, turned 0.3 rad toward the camera (+z) so we see 3/4 faces */
export const NIKO_FACE = Math.PI / 2 - 0.3;
export const MIRA_FACE = -Math.PI / 2 + 0.3;
export const BAR = { len: 0.3, wid: 0.13, h: 0.026 };
/** where the bar lands (slightly on Niko's side: he slaps it down) */
export const BAR_AT: Vec3 = [-0.14, TOP, 0.26];

/* ---------------- finger poses (same numbers as MacroHand HAND_POSES, copied so node needs no React) ---------------- */
export type FP = { index: number; middle: number; ring: number; pinky: number; thumb: number; thumbLift: number; spread: number; vee: number };
const P = (index: number, middle: number, ring: number, pinky: number, thumb: number, thumbLift: number, spread = 0, vee = 0): FP => ({ index, middle, ring, pinky, thumb, thumbLift, spread, vee });
export const POSE = {
  relaxed: P(0.25, 0.3, 0.35, 0.4, 0.3, 0),
  rock: P(0.95, 0.95, 0.95, 0.95, 0.9, 0.05),
  tight: P(1.05, 1.05, 1.05, 1.05, 1.0, 0.1),
  paper: P(0.02, 0.02, 0.03, 0.05, 0.1, -0.1, 0.04),
  flat: P(0.03, 0.03, 0.03, 0.05, 0.05, -0.15, 0.05),
  spread: P(0.25, 0.25, 0.3, 0.35, 0.35, -0.05, 0.08),
  scissors: P(0.02, 0.02, 0.97, 0.97, 0.9, 0.05, 0.12, 0.2),
  snipped: P(0.05, 0.05, 0.97, 0.97, 0.9, 0.05, 0, 0),
  pinch: P(0.55, 0.6, 0.7, 0.75, 1, 0.25),
} satisfies Record<string, FP>;
export type PoseId = keyof typeof POSE;
const FP_KEYS = ["index", "middle", "ring", "pinky", "thumb", "thumbLift", "spread", "vee"] as const;

/* ---------------- shoulder / elbow, exactly as Character.tsx ---------------- */
export const HK = (scale: number) => 0.14 * scale;
export const UPPER = 0.33, FORE = 0.34;
export const DEFAULT_POLE = (side: 1 | -1): Vec3 => [side * 0.4, -0.5, -1];
const torsoFrame = (st: CharState, scale: number) => {
  const hipY = hipHeight(st.pose) - st.expr.recoil * 0.05;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(st.pose.lean + st.expr.lean - st.expr.recoil, st.pose.twist, 0));
  const toW = (v: Vec3): Vec3 => {
    const p = new THREE.Vector3(...v).applyQuaternion(q);
    return toWorld([p.x * scale, (p.y + hipY) * scale, p.z * scale], st.pos, st.face);
  };
  const toT = (w: Vec3): Vec3 => {
    const r = toLocal(w, st.pos, st.face);
    const v = new THREE.Vector3(r[0] / scale, r[1] / scale - hipY, r[2] / scale).applyQuaternion(q.clone().invert());
    return [v.x, v.y, v.z];
  };
  return { toW, toT };
};
export const shoulderLocal = (st: CharState, side: 1 | -1): Vec3 => [0.37 * side, 0.6 + st.expr.shrug * 0.05, 0];
/** `swivel` rotates the pole about the shoulder→wrist axis (elbow clearance solver in build.ts); `pole` = the pole used */
export const armWorld = (st: CharState, side: 1 | -1, scale: number, wrist: Vec3, pole: Vec3, swivel = 0) => {
  const { toW, toT } = torsoFrame(st, scale);
  const S = shoulderLocal(st, side);
  const T = toT(wrist);
  let P = pole;
  if (swivel) {
    const ax = new THREE.Vector3(T[0] - S[0], T[1] - S[1], T[2] - S[2]).normalize();
    P = new THREE.Vector3(...pole).applyAxisAngle(ax, swivel).toArray() as Vec3;
  }
  const k = ik2(S, T, UPPER, FORE, P);
  return { S: toW(S), E: toW(k.e), W: toW(k.t), pole: P };
};
/** pull the wrist back toward the shoulder if it is beyond 96 % of the arm (never a detached hand) */
export const clampReach = (st: CharState, side: 1 | -1, scale: number, w: Vec3): { w: Vec3; ratio: number } => {
  const { toW } = torsoFrame(st, scale);
  const S = new THREE.Vector3(...toW(shoulderLocal(st, side)));
  const W = new THREE.Vector3(...w);
  const max = 0.96 * (UPPER + FORE) * scale;
  const d = W.clone().sub(S);
  const ratio = d.length() / ((UPPER + FORE) * scale);
  if (d.length() <= max) return { w, ratio };
  return { w: S.add(d.setLength(max)).toArray() as Vec3, ratio };
};

/* ---------------- hand frames ---------------- */
const V = (a: Vec3) => new THREE.Vector3(...a);
const norm = (a: Vec3): Vec3 => V(a).normalize().toArray() as Vec3;
/** quaternion: hand local −z → F (fingers), +y → B (back of hand) */
export const handQuat = (F: Vec3, B: Vec3) => {
  const z = V(F).normalize().negate();
  const y = V(B).sub(z.clone().multiplyScalar(V(B).dot(z))).normalize();
  const x = y.clone().cross(z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
/** MacroHand origin from the wrist (native wrist at [0,0,0.85]) */
export const originFromWrist = (W: Vec3, q: THREE.Quaternion, hk: number): Vec3 => V(W).sub(new THREE.Vector3(0, 0, 0.85 * hk).applyQuaternion(q)).toArray() as Vec3;
export const wristFromOrigin = (O: Vec3, q: THREE.Quaternion, hk: number): Vec3 => V(O).add(new THREE.Vector3(0, 0, 0.85 * hk).applyQuaternion(q)).toArray() as Vec3;

/* ---------------- authored hand keys ---------------- */
export type HandKey = { f: number; W?: Vec3; F?: Vec3; B?: Vec3; pose?: PoseId; pole?: Vec3; glow?: number; armGlow?: number };
export type HandFrame = { W: Vec3; F: Vec3; B: Vec3; pose: FP; pole: Vec3; glow: number; armGlow: number; pump: number };

const lin = <T,>(keys: { f: number; v: T }[], f: number, mix: (a: T, b: T, t: number) => T): T => {
  if (f <= keys[0].f) return keys[0].v;
  for (let i = 0; i + 1 < keys.length; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f < b.f) return mix(a.v, b.v, (f - a.f) / Math.max(1, b.f - a.f));
  }
  return keys[keys.length - 1].v;
};
const mixV = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixP = (a: FP, b: FP, t: number): FP => Object.fromEntries(FP_KEYS.map((k) => [k, a[k] + (b[k] - a[k]) * t])) as FP;
/** carry-forward channel: keys that set `field`, piecewise linear */
const channel = <T,>(keys: HandKey[], pick: (k: HandKey) => T | undefined) =>
  keys.filter((k) => pick(k) !== undefined).map((k) => ({ f: k.f, v: pick(k) as T }));
const gauss = (sigma: number) => {
  const R = Math.ceil(sigma * 3);
  const w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * sigma * sigma)));
  return { R, w };
};
const smoothArr = <T,>(raw: T[], sigma: number, add: (acc: T | null, x: T, w: number) => T, div: (acc: T, ws: number) => T): T[] => {
  if (sigma <= 0) return raw;
  const { R, w } = gauss(sigma);
  return raw.map((_, g) => {
    let acc: T | null = null, ws = 0;
    for (let i = -R; i <= R; i++) {
      const x = raw[Math.min(raw.length - 1, Math.max(0, g + i))];
      acc = add(acc, x, w[i + R]);
      ws += w[i + R];
    }
    return div(acc as T, ws);
  });
};
const addV = (acc: Vec3 | null, x: Vec3, w: number): Vec3 => (acc ? [acc[0] + x[0] * w, acc[1] + x[1] * w, acc[2] + x[2] * w] : [x[0] * w, x[1] * w, x[2] * w]);
const divV = (a: Vec3, s: number): Vec3 => [a[0] / s, a[1] / s, a[2] / s];
const addN = (acc: number | null, x: number, w: number) => (acc ?? 0) + x * w;
const addP = (acc: FP | null, x: FP, w: number): FP => Object.fromEntries(FP_KEYS.map((k) => [k, (acc ? acc[k] : 0) + x[k] * w])) as FP;
const divP = (a: FP, s: number): FP => Object.fromEntries(FP_KEYS.map((k) => [k, a[k] / s])) as FP;

/** three "rock, paper, scissors" pumps ending exactly on `land` (lift-and-drop, 10 f each) — added after smoothing */
export const PUMP_LEN = 10;
export const pumpAt = (g: number, lands: number[]) => {
  for (const land of lands) {
    const t = g - (land - 3 * PUMP_LEN);
    if (t >= 0 && t < 3 * PUMP_LEN) return Math.sin(Math.PI * ((t % PUMP_LEN) / PUMP_LEN));
  }
  return 0;
};

export const buildHand = (keys: HandKey[], side: 1 | -1, lands: number[], amp = 0.06): HandFrame[] => {
  const ks = [...keys].sort((a, b) => a.f - b.f);
  const cW = channel(ks, (k) => k.W), cF = channel(ks, (k) => k.F), cB = channel(ks, (k) => k.B);
  const cPose = channel(ks, (k) => (k.pose ? POSE[k.pose] : undefined));
  const cPole = channel(ks, (k) => k.pole);
  const cGlow = channel(ks, (k) => k.glow), cArm = channel(ks, (k) => k.armGlow);
  const def = DEFAULT_POLE(side);
  const raw = Array.from({ length: FRAMES }, (_, g) => ({
    W: lin(cW, g, mixV),
    F: norm(lin(cF, g, mixV)),
    B: norm(lin(cB, g, mixV)),
    pose: lin(cPose, g, mixP),
    pole: cPole.length ? lin(cPole, g, mixV) : def,
    glow: cGlow.length ? lin(cGlow, g, mixN) : 0,
    arm: cArm.length ? lin(cArm, g, mixN) : 0,
  }));
  const W = smoothArr(raw.map((r) => r.W), 5, addV, divV);
  const F = smoothArr(raw.map((r) => r.F), 4, addV, divV).map(norm);
  const B = smoothArr(raw.map((r) => r.B), 4, addV, divV).map(norm);
  const pose = smoothArr(raw.map((r) => r.pose), 1.2, addP, divP);
  const pole = smoothArr(raw.map((r) => r.pole), 5, addV, divV);
  const glow = smoothArr(raw.map((r) => r.glow), 2, addN, (a, s) => a / s);
  const arm = smoothArr(raw.map((r) => r.arm), 3, addN, (a, s) => a / s);
  return raw.map((_, g) => {
    const p = pumpAt(g, lands);
    // pumps: wrist lifts and drops, fingers tip up a little with the lift
    const w: Vec3 = [W[g][0], W[g][1] + amp * p, W[g][2]];
    const f = norm([F[g][0], F[g][1] + 0.35 * p, F[g][2]]);
    return { W: w, F: f, B: B[g], pose: pose[g], pole: pole[g], glow: glow[g], armGlow: arm[g], pump: p };
  });
};

/* ---------------- the duel ---------------- */
/**
 * Staging after the user's "hands are going inside the human bodies" (blocking v1): players stand 1.4 m apart, hands
 * play 0.44 m in FRONT of the chest on the outside (camera) side, and they LEAN in only for table actions. Hand targets
 * are authored in each player's own frame (lx = side, lz = forward) so they stay clear of the torso by construction;
 * build.ts swivels the elbow per frame so the arm never enters the body; check-collisions.ts gates every frame.
 */
const NL = (lx: number, y: number, lz: number): Vec3 => { const w = toWorld([lx, 0, lz], NIKO_POS, NIKO_FACE); return [w[0], y, w[2]]; };
const ML = (lx: number, y: number, lz: number): Vec3 => { const w = toWorld([lx, 0, lz], MIRA_POS, MIRA_FACE); return [w[0], y, w[2]]; };
const NIKO_READY = NL(-0.2, 1.36, 0.44);
const MIRA_READY = ML(0.2, 1.36, 0.44);
const N_F: Vec3 = [1, -0.35, 0];
const M_F: Vec3 = [-1, -0.35, 0];
const SIDE_B: Vec3 = [0, 0.15, 1];
const UP_B: Vec3 = [0, 1, 0.05];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const ROUNDS = { win1: ev("win1"), win2: ev("win2"), win3: ev("reveal") };
const LANDS = [ROUNDS.win1, ROUNDS.win2, ROUNDS.win3];

/** hook: Niko (leaning in) slaps the bar down; the flat palm rides on the bar's top until it lands at slamBar */
export const SLAM = ev("slamBar");
export const barDrop = (g: number) => {
  const t = Math.min(1, Math.max(0, g / SLAM));
  return 0.22 * (1 - t * t); // accelerating down onto the table
};
const NHK = HK(SCALE.castNiko);
const MHK = HK(SCALE.castMira);
/** palm-down flat hand whose palm underside rests `lift` above a surface point */
const palmOn = (at: Vec3, F: Vec3, hk: number, lift: number, left = false, pose: FP = POSE.flat): Vec3 => {
  // the lowest finger/palm sphere rests 3 mm above the surface (contact, never into it); palm centre over `at`
  const q = handQuat(F, UP_B);
  let low = Infinity;
  for (const s of handLocalSpheres(pose)) {
    const p = new THREE.Vector3(left ? -s.p.x : s.p.x, s.p.y, s.p.z).multiplyScalar(hk).applyQuaternion(q);
    low = Math.min(low, p.y - s.r * hk);
  }
  return wristFromOrigin([at[0], at[1] - low + 0.003 + lift, at[2]], q, hk);
};
const SLAP_F: Vec3 = [0.85, -0.22, -0.25];
/** palm centre 6 cm behind the bar centre so the fingertips stay over the bar (never past its end onto the table) */
const barTop = (dx: number, lift: number): Vec3 => [BAR_AT[0] + dx - 0.06, TOP + BAR.h + lift, BAR_AT[2]];

/** end: Niko drags the bar to himself on "how", snaps the end column off on "hands" and bites it */
export const SLIDE = { a: ev("how") - 2, b: ev("how") + 12, dx: -0.06 };
export const barSlide = (g: number) => SLIDE.dx * Math.min(1, Math.max(0, (g - SLIDE.a) / (SLIDE.b - SLIDE.a)));
export const SNAP = ev("hands");
export const CRUNCH = ev("crunch");
/** pinch point between thumb and index pads, native hand units (Episode carries the piece here) */
export const PINCH_LOCAL: Vec3 = [-0.45, -0.32, -1.15];
const wristForPinch = (pinch: Vec3, F: Vec3, B: Vec3, hk: number): Vec3 => {
  const q = handQuat(F, B);
  const o = V(pinch).sub(V(PINCH_LOCAL).multiplyScalar(hk).applyQuaternion(q));
  return wristFromOrigin(o.toArray() as Vec3, q, hk);
};
export const pieceAt = (): Vec3 => [BAR_AT[0] + SLIDE.dx - BAR.len / 2 + BAR.len / 12, TOP + BAR.h * 0.6, BAR_AT[2]];
/** after the snap the piece is shown in front of the chin (fingers forward-up), then popped into the mouth (Episode) */
const SHOW = NL(-0.22, 1.64, 0.5);
const SHOW_F: Vec3 = [0.1, 1, 0.25];
const SHOW_B: Vec3 = [-0.4, 0, 1];
/** mouth front (head group 0.74 + mouth 0.15 above the hip; face 0.30 ahead) — where the piece goes on the crunch */
export const MOUTH_AT: Vec3 = NL(0.0, (0.91 + 0.89) * 1.04, 0.33);
const PINCH_F2: Vec3 = [-0.4, -1, 0.15];
const PINCH_B2: Vec3 = [0.3, 0, 1];

export const nikoKeys = (): HandKey[] => {
  const k: HandKey[] = [];
  // hook: slap the bar down (leaning in), lift off, raise the ready fist on "rock, paper, scissors"
  k.push({ f: 0, W: palmOn(barTop(0, 0.22), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  for (let g = 3; g <= SLAM; g += 3) k.push({ f: g, W: palmOn(barTop(0, barDrop(g)), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: SLAM + 8, W: palmOn(barTop(0, 0), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: SLAM + 18, W: palmOn(barTop(0, 0.1), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: SLAM + 30, W: add(NIKO_READY, [0, -0.06, 0]), F: N_F, B: SIDE_B, pose: "relaxed" });
  k.push({ f: ev("rpsTitle") + 12, W: NIKO_READY, pose: "rock" });
  // flash scissors (quick, raised a touch, glowing)
  const fl = ev("flash");
  k.push({ f: fl - 8, W: NIKO_READY, pose: "rock", glow: 0 });
  k.push({ f: fl - 1, W: add(NIKO_READY, [0, 0.06, 0]), pose: "scissors", glow: 1 });
  k.push({ f: fl + 26, W: add(NIKO_READY, [0, 0.06, 0]), pose: "scissors", glow: 1 });
  k.push({ f: fl + 34, W: NIKO_READY, pose: "rock", glow: 0 });
  // round 1: rock (glow) beats her scissors
  const w1 = ROUNDS.win1;
  k.push({ f: w1 - 3, pose: "rock", glow: 0 }, { f: w1, glow: 1 }, { f: ev("hey") + 4, glow: 1 }, { f: ev("hey") + 12, glow: 0 });
  // round 2: scissors (glow) cut her paper; a snip on the ding
  const w2 = ROUNDS.win2;
  k.push({ f: w2 - 4, pose: "rock", glow: 0 }, { f: w2, pose: "scissors", glow: 1 });
  k.push({ f: ev("win2b") - 5, pose: "scissors" }, { f: ev("win2b"), pose: "snipped" }, { f: ev("win2b") + 5, pose: "scissors" });
  k.push({ f: ev("drop") - 4, pose: "scissors", glow: 1 }, { f: ev("drop") + 8, pose: "rock", glow: 0 });
  // round 3: Niko leans in; flat paper, palm down, hovering over her raised fist
  const w3 = ROUNDS.win3;
  k.push({ f: w3 - 8, W: NIKO_READY, F: N_F, B: SIDE_B, pose: "rock" });
  k.push({ f: w3, W: R3_WRIST, F: R3_F, B: UP_B, pose: "paper", glow: 1 });
  k.push({ f: ev("how") - 14, W: R3_WRIST, glow: 1 });
  // end: drag the bar home (palm on top), snap the end column, lift it to the mouth
  k.push({ f: SLIDE.a - 8, W: palmOn(barTop(0, 0.04), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat", glow: 0 });
  k.push({ f: SLIDE.a, W: palmOn(barTop(0, 0), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: SLIDE.b, W: palmOn(barTop(SLIDE.dx, 0), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: SLIDE.b + 10, W: palmOn(barTop(SLIDE.dx, 0.07), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: SLIDE.b + 20, W: palmOn(barTop(SLIDE.dx, 0.17), SLAP_F, NHK, 0), F: SLAP_F, B: UP_B, pose: "flat" });
  const pc = pieceAt();
  k.push({ f: SNAP - 24, W: wristForPinch(add(pc, [0, 0.14, 0]), PINCH_F2, PINCH_B2, NHK), F: PINCH_F2, B: PINCH_B2, pose: "relaxed" });
  k.push({ f: SNAP - 10, W: wristForPinch(add(pc, [0, 0.04, 0]), PINCH_F2, PINCH_B2, NHK), F: PINCH_F2, B: PINCH_B2, pose: "pinch" });
  k.push({ f: SNAP - 5, W: wristForPinch(add(pc, [0, 0.012, 0]), PINCH_F2, PINCH_B2, NHK), F: PINCH_F2, B: PINCH_B2, pose: "pinch" });
  k.push({ f: SNAP + 1, W: wristForPinch(add(pc, [0, 0.012, 0]), PINCH_F2, PINCH_B2, NHK), F: PINCH_F2, B: PINCH_B2, pose: "pinch" });
  k.push({ f: SNAP + 9, W: wristForPinch(add(pc, [0.01, 0.08, 0.02]), PINCH_F2, PINCH_B2, NHK), F: PINCH_F2, B: PINCH_B2 });
  k.push({ f: SNAP + 26, W: wristForPinch(SHOW, SHOW_F, SHOW_B, NHK), F: SHOW_F, B: SHOW_B });
  k.push({ f: FRAMES - 1, W: wristForPinch(SHOW, SHOW_F, SHOW_B, NHK) });
  return k;
};
/** the rock tell: fist tightens, rises and comes 8 cm forward */
const MIRA_R3: Vec3 = ML(0.2, 1.45, 0.52);
const R3_F: Vec3 = [1, -0.3, 0];
const R3_WRIST: Vec3 = palmOn([MIRA_R3[0] - 0.37, 1.5, MIRA_R3[2] - 0.02], R3_F, NHK, 0.05, false, POSE.paper);
/** Niko's lean windows (pose "lean"): the slap, round 3, the drag + snap */
export const NIKO_LEANS: [number, number][] = [[0, SLAM + 18], [SLIDE.a - 10, SNAP - 2]];
export const MIRA_LEANS: [number, number][] = [[ev("hey") - 10, ev("hey") + 18]];

export const miraKeys = (st0: { rest: Vec3 }): HandKey[] => {
  const k: HandKey[] = [];
  k.push({ f: 0, W: st0.rest, F: [0.1, -1, 0.15], B: [0.3, 0, 1], pose: "relaxed" });
  // "Oh, you're on." → fist up, a squeeze on the knuckle crack
  const on = ev("youreOn");
  k.push({ f: on - 10, W: st0.rest });
  k.push({ f: on + 2, W: ML(0.36, 1.28, 0.3), F: [-0.6, -0.6, 0.3], B: [0.2, 0.2, 1], pose: "relaxed" });
  k.push({ f: on + 10, W: MIRA_READY, F: M_F, B: SIDE_B, pose: "rock" });
  k.push({ f: on + 14, pose: "tight" }, { f: on + 24, pose: "rock" });
  // round 1: scissors (glow) — the flashed image wins
  const w1 = ROUNDS.win1;
  k.push({ f: w1 - 4, pose: "rock", glow: 0 }, { f: w1, pose: "scissors", glow: 1 });
  // "Hey!" — leaning in, flat hand slaps the table on her side
  const hey = ev("hey");
  k.push({ f: hey - 10, W: add(MIRA_READY, [0, 0.06, 0]), F: M_F, B: SIDE_B, pose: "scissors", glow: 1 });
  k.push({ f: hey - 3, glow: 0 });
  k.push({ f: hey, W: palmOn(SLAP_M, MIRA_SLAP_F, MHK, 0, true), F: MIRA_SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: hey + 10, W: palmOn(SLAP_M, MIRA_SLAP_F, MHK, 0, true), F: MIRA_SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: hey + 18, W: palmOn(SLAP_M, MIRA_SLAP_F, MHK, 0.08, true), F: MIRA_SLAP_F, B: UP_B, pose: "flat" });
  k.push({ f: hey + 32, W: MIRA_READY, F: M_F, B: SIDE_B, pose: "rock" });
  // paper tell: forearm glow, arm rotates (palm turns down), elbow moves out, hand starts to spread
  const arm = ev("arm"), rot = ev("rotates"), out = ev("elbowOut"), spr = ev("spread");
  k.push({ f: arm - 4, armGlow: 0 }, { f: arm + 6, armGlow: 1 });
  k.push({ f: rot - 2, B: SIDE_B }, { f: rot + 22, B: [0, 1, 0.25] });
  k.push({ f: out - 2, pole: DEFAULT_POLE(1) }, { f: out + 22, pole: ELBOW_OUT });
  k.push({ f: spr - 4, pose: "rock", glow: 0 }, { f: spr + 10, pose: "spread", glow: 1 }, { f: ev("paperSay") - 6, pose: "spread", glow: 1 }, { f: ev("paperSay") + 6, pose: "rock", glow: 0 });
  // round 2: paper (the tell came true)
  const w2 = ROUNDS.win2;
  k.push({ f: w2 - 4, pose: "rock" }, { f: w2, pose: "paper", glow: 1 }, { f: w2 + 30, armGlow: 1 }, { f: w2 + 40, armGlow: 0 });
  // back to a normal arm for round 3
  const drop = ev("drop");
  k.push({ f: drop - 8, B: [0, 1, 0.25], pole: ELBOW_OUT, pose: "paper", glow: 1 });
  k.push({ f: drop + 10, B: SIDE_B, pole: DEFAULT_POLE(1), pose: "rock", glow: 0 });
  // rock tell: tightens (glow), rises
  const ti = ev("tightens"), ri = ev("rises");
  k.push({ f: ti - 3, pose: "rock", glow: 0, W: MIRA_READY }, { f: ti + 10, pose: "tight", glow: 1 });
  k.push({ f: ri - 2, W: MIRA_READY }, { f: ri + 16, W: MIRA_R3 });
  // round 3: rock again (glow); then she drops her hand to rest while Niko drags the bar away
  const w3 = ROUNDS.win3;
  k.push({ f: w3 - 6, pose: "tight", glow: 1 }, { f: w3 + 30, glow: 1 }, { f: ev("how") - 16, glow: 0, W: MIRA_R3 });
  k.push({ f: ev("how") - 2, W: ML(0.34, 1.2, 0.3), F: [-0.6, -0.6, 0.3], B: [0.2, 0.2, 1], pose: "relaxed" });
  k.push({ f: ev("how") + 14, W: st0.rest, F: [0.1, -1, 0.15], B: [0.3, 0, 1] });
  return k;
};
export const ELBOW_OUT: Vec3 = [1.0, 0.45, -0.15];
const MIRA_SLAP_F: Vec3 = [-0.3, -0.42, 0.9];
/** her slap: beside the bar (+x side), fingers toward the camera */
const SLAP_M: Vec3 = [0.25, TOP, 0.32];

export const HAND_LANDS = LANDS;

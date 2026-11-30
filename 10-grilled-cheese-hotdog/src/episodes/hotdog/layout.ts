/**
 * 10 grilled-cheese hot dog — set layout, tool/food frames and Niko's working (right) hand. Pure TS (no React):
 * scripts/check-collisions.ts + check-hands.ts run it in node.
 * Niko stands behind the counter facing the camera (+z). Everything he touches sits inside his right arm's reach
 * (shoulder ≈ (−0.385, 1.56, 0.12) in "reachIn"; 96 % reach 0.67 m): griddle on his right, board in front, grater +
 * butter just right of centre; for the ketchup dip he steps 0.35 m to his left.
 * Held tools and food FOLLOW the solved hand (learning 15n): a tool pose = hand frame × the tool's grip offset, and a
 * tool's rest pose on the counter is derived from the hand key that puts it down, so grabs/releases never jump.
 */
import * as THREE from "three";
import { ik2, toLocal, toWorld } from "../../fable/kit";
import type { CharState } from "../../lib/rig";
import { hipHeight } from "../../lib/rig";
import type { Vec3 } from "../../lib/types";
import TL from "./timeline.json";

export const FPS = TL.fps;
export const FRAMES = TL.durationInFrames;
export const ev = (name: string): number => {
  const e = (TL.events as Record<string, { contact: number }>)[name];
  if (!e) throw new Error(`event ${name}`);
  return e.contact;
};

/* ---------------- set ---------------- */
export const TOP = 1.0; // counter top
export const COUNTER = { x0: -1.1, x1: 0.85, z0: 0.32, z1: 1.0 };
export const SCALE = { castNiko: 1.04, castMira: 0.98 } as const;
export const NIKO_POS: Vec3 = [0.06, 0, -0.04];
export const NIKO_FACE = 0;
export const MIRA_POS: Vec3 = [1.32, 0, 0.42];
export const MIRA_FACE = -0.85;
/** flat-top griddle (steel body + dark plate) on Niko's right */
export const GRIDDLE = { c: [-0.69, 0.5] as [number, number], w: 0.42, d: 0.36, h: 0.07 };
export const GT = TOP + GRIDDLE.h; // plate surface
/** cutting board in front of him */
export const BOARD = { c: [-0.12, 0.52] as [number, number], w: 0.48, d: 0.29, h: 0.025 };
export const BT = TOP + BOARD.h;
/** food: hot dog (front of the board), bun (back), sandwich = bun + dog + cheese */
export const DOG = { len: 0.24, r: 0.027 };
export const BUN = { len: 0.27, w: 0.1, h: 0.07 };
export const DOG0: Vec3 = [-0.2, BT + DOG.r, 0.627];
export const BUN0: Vec3 = [-0.2, BT, 0.515];
export const GRATER0: Vec3 = [-0.412, TOP, 0.565];
export const BUTTER0: Vec3 = [-0.32, BT, 0.41];
export const BOWL: Vec3 = [0.3, TOP, 0.56];
export const BOWL_R = 0.075;
/** finished hot dog on a plate for the hook (front right, on Mira's side) */
export const HOOK_PLATE: Vec3 = [0.64, TOP, 0.78];
/** where the dog lands on the griddle, and where the sandwich fries */
export const DOG_GRIDDLE: Vec3 = [-0.68, GT + DOG.r, 0.47];
export const FRY: Vec3 = [-0.66, GT, 0.5];

/* ---------------- finger poses (MacroHand numbers, copied so node needs no React) ---------------- */
export type FP = { index: number; middle: number; ring: number; pinky: number; thumb: number; thumbLift: number; spread: number; vee: number };
const P = (index: number, middle: number, ring: number, pinky: number, thumb: number, thumbLift: number, spread = 0, vee = 0): FP => ({ index, middle, ring, pinky, thumb, thumbLift, spread, vee });
export const POSE = {
  relaxed: P(0.25, 0.3, 0.35, 0.4, 0.3, 0),
  grip: P(0.75, 0.8, 0.85, 0.85, 0.9, 0.1),
  /** wide wrap round the bun (sandwich grip) */
  hold: P(0.42, 0.46, 0.5, 0.54, 0.5, 0.15),
  pinch: P(0.55, 0.6, 0.7, 0.75, 1, 0.25),
  /** "OK-sign" pinch: the other three fingers stay out straight, level with the palm (never down into the surface) */
  pinchTuck: P(0.55, 0.22, 0.2, 0.18, 1, 0.25),
  open: P(0.12, 0.14, 0.18, 0.22, 0.25, -0.05, 0.04),
  flat: P(0.03, 0.03, 0.03, 0.05, 0.05, -0.15, 0.05),
  thumbsUp: P(0.95, 0.95, 0.95, 0.95, -0.1, 0.6),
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
export const armWorld = (st: CharState, side: 1 | -1, scale: number, wrist: Vec3, pole: Vec3, swivel = 0) => {
  const { toW, toT } = torsoFrame(st, scale);
  const S = shoulderLocal(st, side);
  const T = toT(wrist);
  let Pl = pole;
  if (swivel) {
    const ax = new THREE.Vector3(T[0] - S[0], T[1] - S[1], T[2] - S[2]).normalize();
    Pl = new THREE.Vector3(...pole).applyAxisAngle(ax, swivel).toArray() as Vec3;
  }
  const k = ik2(S, T, UPPER, FORE, Pl);
  return { S: toW(S), E: toW(k.e), W: toW(k.t), pole: Pl };
};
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
export const originFromWrist = (W: Vec3, q: THREE.Quaternion, hk: number): Vec3 => V(W).sub(new THREE.Vector3(0, 0, 0.85 * hk).applyQuaternion(q)).toArray() as Vec3;
export const wristFromOrigin = (O: Vec3, q: THREE.Quaternion, hk: number): Vec3 => V(O).add(new THREE.Vector3(0, 0, 0.85 * hk).applyQuaternion(q)).toArray() as Vec3;
export const NHK = HK(SCALE.castNiko);

/* ---------------- grips: where a held thing sits in the hand (native hand units) ---------------- */
/**
 * Tool frame convention: tool +x = shaft direction (handle → blade/tip), tool +y = up/spine, origin = grip point.
 * Shaft leaves the fist between thumb and index: mostly toward the thumb (−x_h), a little forward (−z_h).
 */
export type Grip = { pos: Vec3; x: Vec3; y: Vec3 };
const shaft = V([-0.8, 0, -0.6]).normalize();
export const GRIPS = {
  /** knife / spatula handle in the fist */
  fist: { pos: [-0.05, -0.3, -0.58], x: shaft.toArray() as Vec3, y: [0, 1, 0] },
  /** vertical grater body held from the side, thumb up: tool +y = −x_h (thumb), tool +x = fingers (−z_h) */
  side: { pos: [0.0, -0.36, -0.58], x: [0, 0, -1], y: [-1, 0, 0] },
  /** thumb–index pinch point (hot dog / butter), object axis along the thumb line */
  pinch: { pos: [-0.45, -0.32, -1.15], x: [-1, 0, 0], y: [0, 1, 0] },
  /** sandwich held from the top: palm over it, fingers wrapping the far side; sandwich axis along the thumb line */
  hold: { pos: [0.46, -0.6, 0.05], x: [-1, 0, 0], y: [0, 1, 0] },
  /** palm underside centre (flat-hand press) */
  palm: { pos: [0, -0.17, -0.05], x: [-1, 0, 0], y: [0, 1, 0] },
} satisfies Record<string, Grip>;
export type GripId = keyof typeof GRIPS;
const gripQ = (g: Grip) => {
  const x = V(g.x).normalize();
  const y = V(g.y).sub(x.clone().multiplyScalar(V(g.y).dot(x))).normalize();
  const z = x.clone().cross(y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
/** world pose of a held object from the hand */
export const heldPose = (W: Vec3, F: Vec3, B: Vec3, grip: GripId, hk = NHK) => {
  const q = handQuat(F, B);
  const o = V(originFromWrist(W, q, hk));
  const g = GRIPS[grip];
  return { p: o.add(V(g.pos).multiplyScalar(hk).applyQuaternion(q)).toArray() as Vec3, q: q.clone().multiply(gripQ(g)) };
};
/** wrist that puts the object's grip point at `at` with the hand oriented F/B */
export const wristForGrip = (at: Vec3, F: Vec3, B: Vec3, grip: GripId, hk = NHK): Vec3 => {
  const q = handQuat(F, B);
  const o = V(at).sub(V(GRIPS[grip].pos).multiplyScalar(hk).applyQuaternion(q));
  return wristFromOrigin(o.toArray() as Vec3, q, hk);
};
/** hand frame (F, B) that makes a held object's axes = (X, Y) in world */
export const handForObject = (X: Vec3, Y: Vec3, grip: GripId): { F: Vec3; B: Vec3 } => {
  const xw = V(X).normalize();
  const yw = V(Y).sub(xw.clone().multiplyScalar(V(Y).dot(xw))).normalize();
  const qObj = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xw, yw, xw.clone().cross(yw)));
  const qh = qObj.multiply(gripQ(GRIPS[grip]).invert());
  const F = new THREE.Vector3(0, 0, -1).applyQuaternion(qh).toArray() as Vec3;
  const B = new THREE.Vector3(0, 1, 0).applyQuaternion(qh).toArray() as Vec3;
  return { F, B };
};

/* ---------------- authored hand keys → smoothed track ---------------- */
export type HandKey = { f: number; W?: Vec3; F?: Vec3; B?: Vec3; pose?: PoseId; pole?: Vec3 };
export type HandFrame = { W: Vec3; F: Vec3; B: Vec3; pose: FP; pole: Vec3 };
const lin = <T,>(keys: { f: number; v: T }[], f: number, mix: (a: T, b: T, t: number) => T): T => {
  if (f <= keys[0].f) return keys[0].v;
  for (let i = 0; i + 1 < keys.length; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f < b.f) return mix(a.v, b.v, (f - a.f) / Math.max(1, b.f - a.f));
  }
  return keys[keys.length - 1].v;
};
const mixV = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mixP = (a: FP, b: FP, t: number): FP => Object.fromEntries(FP_KEYS.map((k) => [k, a[k] + (b[k] - a[k]) * t])) as FP;
const channel = <T,>(keys: HandKey[], pick: (k: HandKey) => T | undefined) => keys.filter((k) => pick(k) !== undefined).map((k) => ({ f: k.f, v: pick(k) as T }));
export const smoothArr = <T,>(raw: T[], sigma: number, add: (acc: T | null, x: T, w: number) => T, div: (acc: T, ws: number) => T): T[] => {
  if (sigma <= 0) return raw;
  const R = Math.ceil(sigma * 3);
  const w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * sigma * sigma)));
  return raw.map((_, g) => {
    let acc: T | null = null, ws = 0;
    for (let i = -R; i <= R; i++) { acc = add(acc, raw[Math.min(raw.length - 1, Math.max(0, g + i))], w[i + R]); ws += w[i + R]; }
    return div(acc as T, ws);
  });
};
export const addV = (acc: Vec3 | null, x: Vec3, w: number): Vec3 => (acc ? [acc[0] + x[0] * w, acc[1] + x[1] * w, acc[2] + x[2] * w] : [x[0] * w, x[1] * w, x[2] * w]);
export const divV = (a: Vec3, s: number): Vec3 => [a[0] / s, a[1] / s, a[2] / s];
const addP = (acc: FP | null, x: FP, w: number): FP => Object.fromEntries(FP_KEYS.map((k) => [k, (acc ? acc[k] : 0) + x[k] * w])) as FP;
const divP = (a: FP, s: number): FP => Object.fromEntries(FP_KEYS.map((k) => [k, a[k] / s])) as FP;

/** grater twist (cheese mill): the hand turns about the vertical through the grip, added after smoothing */
export const twistAt = (g: number) => {
  for (const [a, b] of GRATE_WIN) {
    if (g < a || g > b) continue;
    const env = Math.min(1, (g - a) / 5, (b - g) / 5);
    return 0.42 * env * Math.sin(((g - a) / FPS) * Math.PI * 2 * 2.4);
  }
  return 0;
};

export const buildHand = (keys: HandKey[], side: 1 | -1): HandFrame[] => {
  const ks = [...keys].sort((a, b) => a.f - b.f);
  const cW = channel(ks, (k) => k.W), cF = channel(ks, (k) => k.F), cB = channel(ks, (k) => k.B);
  const cPose = channel(ks, (k) => (k.pose ? POSE[k.pose] : undefined));
  const cPole = channel(ks, (k) => k.pole);
  const def = DEFAULT_POLE(side);
  const raw = Array.from({ length: FRAMES }, (_, g) => ({
    W: lin(cW, g, mixV), F: norm(lin(cF, g, mixV)), B: norm(lin(cB, g, mixV)), pose: lin(cPose, g, mixP), pole: cPole.length ? lin(cPole, g, mixV) : def,
  }));
  const W = smoothArr(raw.map((r) => r.W), 3.2, addV, divV);
  const F = smoothArr(raw.map((r) => r.F), 3, addV, divV).map(norm);
  const B = smoothArr(raw.map((r) => r.B), 3, addV, divV).map(norm);
  const pose = smoothArr(raw.map((r) => r.pose), 1.5, addP, divP);
  const pole = smoothArr(raw.map((r) => r.pole), 5, addV, divV);
  return raw.map((_, g) => {
    const tw = twistAt(g);
    if (!tw) return { W: W[g], F: F[g], B: B[g], pose: pose[g], pole: pole[g] };
    // turn the hand about the world vertical through the grater grip point (grip stays put, wrist orbits it)
    const pivot = V(heldPose(W[g], F[g], B[g], "side").p);
    const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tw);
    const w = V(W[g]).sub(pivot).applyQuaternion(qy).add(pivot).toArray() as Vec3;
    return { W: w, F: V(F[g]).applyQuaternion(qy).toArray() as Vec3, B: V(B[g]).applyQuaternion(qy).toArray() as Vec3, pose: pose[g], pole: pole[g] };
  });
};

/* ---------------- story frames (all from timeline cues) ---------------- */
const k = (name: string, d = 0) => ev(name) + d;
export const T = {
  stroke1: [k("score1", -4), k("score1", 18)] as [number, number],
  stroke2: [k("score2", -4), k("score2", 16)] as [number, number],
  flick: k("throw", 3), // dog leaves the board
  dogLand: k("griddle1"),
  knifeDown: k("griddle1", 6),
  graterGrab1: k("grate", -6),
  graterDown1: k("bun", 12),
  dogPick: k("add"),
  dogPlace: k("plop"),
  graterGrab2: k("layer", -12),
  graterDown2: k("pack", -7),
  press: k("tight"),
  butterPick: k("butter", -8),
  butterLand: k("butter"),
  sandGrab1: k("flip", -14),
  toss1: k("down", -14),
  spatGrab: k("down", 22),
  land1: k("down"),
  scoop2: k("reveal", -8),
  land2: k("reveal"),
  spatDown: k("reveal", 25),
  sandGrab: k("dip", -26),
  dipIn: k("ketchup"),
  show: k("perfect"),
  bite: k("bite"),
};
export const GRATE_WIN: [number, number][] = [[k("grate", 12), k("bun", 2)], [k("layer", 4), k("cheese2", 10)]];

/* ---------------- Niko's right hand ---------------- */
const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** knife: shaft along +x/+z diagonal (fingers forward, thumb toward +x), edge down */
export const KNIFE = { handle: 0.1, blade: 0.15, bladeH: 0.032 };
const KNIFE_DIR = (tilt: number): Vec3 => [1, -tilt, 0.18];
const knifeHand = (tilt = 0.18) => handForObject(KNIFE_DIR(tilt), [0, 1, 0], "fist");
/** the knife's edge midpoint relative to its grip point, for a given knife frame */
const edgeOff = (tilt = 0.18) => {
  const x = V(KNIFE_DIR(tilt)).normalize();
  return x.multiplyScalar(0.05 + KNIFE.blade * 0.45).add(new THREE.Vector3(0, -KNIFE.bladeH * 0.8, 0)).toArray() as Vec3;
};
/** knife at rest: lying flat on the board (spine toward the body), handle radius on the board */
export const KNIFE_REST = { grip: [-0.15, BT + 0.013, DOG0[2] + 0.005] as Vec3, X: [1, 0, 0.12] as Vec3, Y: [-0.12, 0.05, 1] as Vec3 };
const knifeKey = (f: number, edgeAt: Vec3, tilt = 0.18, pose: PoseId = "grip"): HandKey => {
  const h = knifeHand(tilt);
  const gripAt = V(edgeAt).sub(V(edgeOff(tilt))).toArray() as Vec3;
  return { f, W: wristForGrip(gripAt, h.F, h.B, "fist"), F: h.F, B: h.B, pose };
};
/** spatula: same fist grip, blade pointing left (−x) toward the griddle; tilt dips the blade */
export const SPAT = { handle: 0.16, neck: 0.16, blade: [0.11, 0.004, 0.09] as Vec3 };
export const spatDir = (tilt: number): Vec3 => [-0.95, -tilt, 0.3];
/** shaft tilt (rad) at which the pitched blade lies flat */
export const SPAT_FLAT = 0.45;
const spatHand = (tilt: number) => handForObject(spatDir(tilt), [0, 1, 0], "fist");
/** blade centre relative to the grip point */
const bladeOff = (tilt: number) => V(spatDir(tilt)).normalize().multiplyScalar(SPAT.handle * 0.5 + SPAT.neck + SPAT.blade[0] / 2).toArray() as Vec3;
const spatKey = (f: number, bladeAt: Vec3, tilt = SPAT_FLAT, pose: PoseId = "grip"): HandKey => {
  const h = spatHand(tilt);
  return { f, W: wristForGrip(V(bladeAt).sub(V(bladeOff(tilt))).toArray() as Vec3, h.F, h.B, "fist"), F: h.F, B: h.B, pose };
};
/** grater (cheese mill) held upright from its right side; grip at body mid-height */
export const GRATER = { r: 0.036, h: 0.2, grip: 0.13 };
export const GRATER_X: Vec3 = [0.3, 0, 1];
const graterHand = handForObject(GRATER_X, [0, 1, 0], "side");
const graterKey = (f: number, baseAt: Vec3, pose: PoseId = "grip"): HandKey =>
  ({ f, W: wristForGrip(add3(baseAt, [0, GRATER.grip, 0]), graterHand.F, graterHand.B, "side"), F: graterHand.F, B: graterHand.B, pose });
/** pinch from above, object axis along x */
const pinchHand = handForObject([1, 0, 0.25], [0, 1, -0.45], "pinch");
const pinchKey = (f: number, at: Vec3, pose: PoseId = "pinchTuck"): HandKey => ({ f, W: wristForGrip(at, pinchHand.F, pinchHand.B, "pinch"), F: pinchHand.F, B: pinchHand.B, pose });
/** sandwich hold from the top: sandwich axis along X (default) */
const holdKey = (f: number, center: Vec3, X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0], pose: PoseId = "hold"): HandKey => {
  const h = handForObject(X, Y, "hold");
  return { f, W: wristForGrip(center, h.F, h.B, "hold"), F: h.F, B: h.B, pose };
};
const free = (f: number, W: Vec3, pose: PoseId = "relaxed", F: Vec3 = [0.15, -0.6, 1], B: Vec3 = [0, 1, 0.4]): HandKey => ({ f, W, F, B, pose });

/** Niko's step to the bowl (x of his root), and the mouth front for the bite */
export const STEP = { a: k("dip", -16), b: k("dip", 4), dx: 0.36 };
export const nikoX = (g: number) => {
  const t = Math.min(1, Math.max(0, (g - STEP.a) / (STEP.b - STEP.a)));
  return STEP.dx * (t * t * (3 - 2 * t));
};
/** mouth front (head 0.74 + mouth 0.15 above the hip, face 0.30 ahead), in the stepped position */
/** upright ("idle") for the show + bite: head-box front at z ≈ 0.32 + NIKO z */
export const MOUTH_AT: Vec3 = [NIKO_POS[0] + STEP.dx, (0.91 + 0.89) * SCALE.castNiko, 0.33 + NIKO_POS[2]];

export const SAND = { len: BUN.len, h: BUN.h + 0.035 };
/** pinch point sits this far above an object's centre (fingers on its top, not through the plate) */
export const PINCH_UP = 0.038;
export const BUTTER_PINCH = 0.058;
export const nikoKeys = (): HandKey[] => {
  const K: HandKey[] = [];
  const dogTop = BT + DOG.r * 2;
  const z = DOG0[2];
  // hook + score: knife ready over the dog's left end, two strokes along it (blade diagonal → diagonal scores)
  const s0: Vec3 = [DOG0[0] - 0.1, dogTop + 0.06, z - 0.01];
  K.push(knifeKey(0, s0), knifeKey(T.stroke1[0] - 10, add3(s0, [0, 0, 0])));
  K.push(knifeKey(T.stroke1[0], [DOG0[0] - 0.1, dogTop - 0.004, z + 0.012], 0.38));
  K.push(knifeKey(T.stroke1[1], [DOG0[0] + 0.07, dogTop - 0.004, z + 0.012], 0.38));
  K.push(knifeKey(T.stroke1[1] + 6, [DOG0[0] + 0.07, dogTop + 0.04, z]));
  K.push(knifeKey(T.stroke2[0] - 2, [DOG0[0] - 0.1, dogTop + 0.03, z - 0.01]));
  K.push(knifeKey(T.stroke2[0], [DOG0[0] - 0.1, dogTop - 0.004, z + 0.004], 0.38));
  K.push(knifeKey(T.stroke2[1], [DOG0[0] + 0.07, dogTop - 0.004, z + 0.004], 0.38));
  // flick: blade dips beside the dog (front), sweeps up-left — the dog hops to the griddle
  K.push(knifeKey(T.flick - 4, [DOG0[0] + 0.02, BT + 0.012, z + 0.045], 0.05));
  K.push(knifeKey(T.flick + 4, [DOG0[0] - 0.08, BT + 0.07, z + 0.02], 0.25));
  // knife laid down flat where the dog was (blade on its side), hold, let go
  // let go upright ~6 cm over its rest spot; it tips over and lands flat (build.ts knifeAt)
  const drop: Vec3 = [KNIFE_REST.grip[0] + 0.05, BT + 0.075, DOG0[2] + 0.02];
  K.push(knifeKey(T.knifeDown - 7, add3(drop, [-0.04, 0.03, 0]), 0.1), knifeKey(T.knifeDown, drop, 0.05), knifeKey(T.knifeDown + 3, drop, 0.05), knifeKey(T.knifeDown + 7, add3(drop, [-0.03, 0.04, -0.02]), 0.05, "open"));
  K.push(graterKey(T.knifeDown + 11, add3(GRATER0, [0.1, 0.12, 0.06]), "open"));
  // grate 1: grab the cheese mill, lift it over the bun, twist (shreds fall), put it back
  const overBun: Vec3 = [BUN0[0] + 0.01, BT + BUN.h + 0.07, BUN0[2] + 0.005];
  K.push(graterKey(T.graterGrab1 - 6, add3(GRATER0, [0, 0.03, 0]), "open"), graterKey(T.graterGrab1, GRATER0), graterKey(T.graterGrab1 + 5, add3(GRATER0, [0, 0.004, 0])));
  K.push(graterKey(GRATE_WIN[0][0] - 2, overBun), graterKey(GRATE_WIN[0][1] + 2, overBun));
  K.push(graterKey(T.graterDown1 - 6, add3(GRATER0, [0, 0.03, 0])), graterKey(T.graterDown1, GRATER0), graterKey(T.graterDown1 + 5, GRATER0), graterKey(T.graterDown1 + 9, add3(GRATER0, [0, 0.02, 0]), "open"));
  // add: pinch the dog off the griddle, place it in the bun
  const dogInBun: Vec3 = [BUN0[0], BT + BUN.h * 0.55 + DOG.r, BUN0[2]];
  const up = (p: Vec3): Vec3 => add3(p, [0, PINCH_UP, 0]);
  K.push(pinchKey(T.dogPick - 8, add3(up(DOG_GRIDDLE), [0, 0.06, 0]), "open"), pinchKey(T.dogPick, up(DOG_GRIDDLE)), pinchKey(T.dogPick + 5, up(DOG_GRIDDLE)));
  K.push(pinchKey(T.dogPick + 12, add3(up(DOG_GRIDDLE), [0.12, 0.1, -0.02])), pinchKey(T.dogPlace - 4, add3(up(dogInBun), [0, 0.03, 0])));
  K.push(pinchKey(T.dogPlace, up(dogInBun)), pinchKey(T.dogPlace + 4, up(dogInBun), "open"), pinchKey(T.dogPlace + 8, add3(up(dogInBun), [-0.04, 0.07, 0]), "open"));
  // grate 2 (hand goes over the bun, not through it)
  K.push(graterKey(T.dogPlace + 12, add3(GRATER0, [0.1, 0.12, 0.06]), "open"));
  K.push(graterKey(T.graterGrab2 - 6, add3(GRATER0, [0, 0.03, 0]), "open"), graterKey(T.graterGrab2, GRATER0), graterKey(T.graterGrab2 + 5, add3(GRATER0, [0, 0.004, 0])));
  K.push(graterKey(GRATE_WIN[1][0] - 2, add3(overBun, [0, 0.03, 0])), graterKey(GRATE_WIN[1][1] + 1, add3(overBun, [0, 0.03, 0])));
  K.push(graterKey(T.graterDown2 - 5, add3(GRATER0, [0, 0.03, 0])), graterKey(T.graterDown2, GRATER0), graterKey(T.graterDown2 + 4, GRATER0), graterKey(T.graterDown2 + 7, add3(GRATER0, [0, 0.02, 0]), "open"));
  // pack: flat palm down on top of the bun (fingers forward), press on "tight"
  const top = BT + SAND.h;
  const palm = (dy: number): HandKey => {
    const F: Vec3 = [0.35, -0.12, 1];
    const B: Vec3 = [0, 1, 0.1];
    return { f: 0, W: wristForGrip([BUN0[0] + 0.0, top + 0.005 + dy, BUN0[2] + 0.005], F, B, "palm"), F, B, pose: "flat" };
  };
  K.push({ ...palm(0.05), f: T.press - 9 }, { ...palm(0.0), f: T.press - 3 }, { ...palm(-0.008), f: T.press + 2 }, { ...palm(-0.008), f: T.press + 6 }, { ...palm(0.05), f: T.press + 10 });
  // butter: pinch the pat, toss it onto the griddle (it lands on "butter")
  K.push(pinchKey(T.butterPick - 5, add3(BUTTER0, [0, 0.06, 0]), "open"), pinchKey(T.butterPick - 1, add3(BUTTER0, [0, BUTTER_PINCH, 0])), pinchKey(T.butterPick + 3, add3(BUTTER0, [0, BUTTER_PINCH, 0])));
  K.push(pinchKey(T.butterPick + 7, add3(BUTTER0, [-0.1, 0.12, 0.02]), "open"));
  // flip: grab the whole sandwich from the top, carry it over the griddle, toss — it somersaults cheese side down
  const bunC: Vec3 = [BUN0[0], BT + SAND.h / 2, BUN0[2]];
  K.push(holdKey(T.sandGrab1 - 8, add3(bunC, [0, 0.06, 0]), [1, 0, 0], [0, 1, 0], "open"), holdKey(T.sandGrab1, bunC), holdKey(T.sandGrab1 + 5, bunC));
  K.push(holdKey(T.sandGrab1 + 16, add3(bunC, [-0.04, 0.13, 0])), holdKey(T.toss1 - 6, [FRY[0] + 0.04, GT + 0.15, FRY[2]]), holdKey(T.toss1, [FRY[0] + 0.03, GT + 0.2, FRY[2]]));
  K.push(holdKey(T.toss1 + 4, [FRY[0] + 0.14, GT + 0.2, FRY[2] - 0.06], [1, 0, 0], [0, 1, 0], "open"), free(T.land1 + 2, [FRY[0] + 0.32, GT + 0.27, FRY[2] - 0.12], "open"));
  // spatula: grab it off its rest (blade on the griddle's right edge) and hold it ready while Mira objects
  const rest: Vec3 = [GRIDDLE.c[0] + GRIDDLE.w / 2 - SPAT.blade[0] / 2 - 0.012, GT + 0.003, GRIDDLE.c[1] - 0.06];
  const ready: Vec3 = [FRY[0] + 0.1, GT + 0.05, FRY[2] + 0.04];
  K.push(spatKey(T.spatGrab - 6, add3(rest, [0, 0.05, 0]), SPAT_FLAT, "open"), spatKey(T.spatGrab, rest), spatKey(T.spatGrab + 4, rest));
  K.push(spatKey(T.spatGrab + 14, ready), spatKey(T.scoop2 - 16, ready));
  // turn it over: slide under, lift + flip, golden side up
  K.push(spatKey(T.scoop2 - 6, [FRY[0] + 0.12, GT + 0.003, FRY[2]], SPAT_FLAT - 0.06), spatKey(T.scoop2, [FRY[0] + 0.03, GT + 0.003, FRY[2]], SPAT_FLAT - 0.06));
  K.push(spatKey(T.scoop2 + 4, [FRY[0] + 0.03, GT + 0.1, FRY[2]], SPAT_FLAT - 0.45), spatKey(T.land2 + 4, [FRY[0] + 0.2, GT + 0.05, FRY[2] + 0.03]));
  K.push(spatKey(T.spatDown - 8, add3(rest, [0, 0.05, 0])), spatKey(T.spatDown, rest), spatKey(T.spatDown + 4, add3(rest, [0, 0.03, 0]), SPAT_FLAT, "open"));
  K.push(spatKey(T.spatDown + 9, add3(rest, [0, 0.12, 0]), SPAT_FLAT, "open"));
  // grab the sandwich off the griddle (hold from the top), step left with it, dip the +x end in ketchup
  const fryC: Vec3 = [FRY[0], GT + SAND.h / 2, FRY[2]];
  K.push(holdKey(T.sandGrab - 8, add3(fryC, [0, 0.08, 0]), [1, 0, 0], [0, 1, 0], "open"), holdKey(T.sandGrab, fryC), holdKey(T.sandGrab + 4, fryC));
  const tilt: Vec3 = [0.75, -0.66, 0];
  const dipC: Vec3 = [BOWL[0] - (SAND.len / 2) * 0.75 + 0.01, TOP + 0.04 + (SAND.len / 2) * 0.66, BOWL[2]];
  K.push(holdKey(T.sandGrab + 12, add3(fryC, [0.1, 0.16, 0])), holdKey(T.dipIn - 6, add3(dipC, [0, 0.07, 0]), tilt), holdKey(T.dipIn, dipC, tilt), holdKey(T.dipIn + 5, dipC, tilt));
  // show it on "perfect" (held out in front at chest height, angled to the lens), then the bite: the +x end tilts up
  // into the mouth front while the hand stays low and forward (below the head, clear of the chest)
  const RAISED: Vec3 = [-1, -0.7, -0.1];
  const SHOW_X: Vec3 = [0.2, 0.6, 0.77];
  const SHOW_Y: Vec3 = [-1, 0, 0.15];
  const showC: Vec3 = [NIKO_POS[0] + STEP.dx - 0.12, 1.52, 0.5];
  // out of the bowl, then (away from the body) roll from the top hold to the side hold used for the show + bite
  K.push(holdKey(T.dipIn + 11, add3(dipC, [0, 0.12, 0]), tilt), { ...holdKey(T.dipIn + 18, add3(dipC, [0, 0.15, 0.12]), [0.6, 0.3, 0.75], [-0.4, 0.8, 0.1]), pole: [-1, -0.7, -0.1] }, { ...holdKey(T.show, showC, SHOW_X, SHOW_Y), pole: RAISED }, holdKey(T.bite - 24, showC, SHOW_X, SHOW_Y));
  const BITE_X: Vec3 = [0, 0.62, -0.78];
  const BITE_Y: Vec3 = [-1, 0, 0]; // palm on the sandwich's right side: the hand sits beside it, not in front of the face
  const biteC = (gap: number): Vec3 => add3(MOUTH_AT, [0, -0.62 * (SAND.len / 2 + gap) - 0.01, 0.78 * (SAND.len / 2 + gap)]);
  K.push(holdKey(T.bite - 9, biteC(0.07), BITE_X, BITE_Y), holdKey(T.bite - 1, biteC(0.03), BITE_X, BITE_Y), holdKey(T.bite + 3, biteC(0.03), BITE_X, BITE_Y));
  K.push(holdKey(T.bite + 14, biteC(0.12), BITE_X, BITE_Y), holdKey(T.bite + 34, showC, SHOW_X, SHOW_Y), holdKey(FRAMES - 1, add3(showC, [0.02, 0.03, 0.02]), SHOW_X, SHOW_Y));
  return K;
};

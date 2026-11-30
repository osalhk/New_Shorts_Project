/**
 * 10 grilled-cheese hot dog — character tracks, one continuous camera, Niko's solved right hand, and every prop's
 * pose per frame (held things follow the solved hand). Pure TS (check-collisions.ts imports it).
 */
import * as THREE from "three";
import { sampleCamera, type CameraState } from "../../lib/anim";
import { sampleCharacter, type CharState } from "../../lib/rig";
import type { CameraKey, CharKey, CharacterTrack, Vec3 } from "../../lib/types";
import { armSpheres, bodyBoxes, depthOBB, envBoxes, type OBB } from "./collide";
import { plantFeet, type Feet } from "./gait";
import {
  armWorld, buildHand, BOWL, BT, BUN0, BUTTER0, clampReach, DOG0, DOG_GRIDDLE, DOG, ev, FPS, FRAMES, FRY, GRATE_WIN, GRATER0,
  GRATER, GRATER_X, GRIDDLE, GT, heldPose, KNIFE_REST, PINCH_UP, BUTTER_PINCH, SPAT_FLAT, spatDir, MIRA_FACE, MIRA_POS, NIKO_FACE, NIKO_POS, nikoKeys, SAND, SCALE, SPAT, STEP, T, TOP,
  type HandFrame, type GripId,
} from "./layout";

export { FPS, FRAMES };
const k = (name: string, d = 0) => ev(name) + d;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const V = (a: Vec3) => new THREE.Vector3(...a);

/* ---------------- characters ---------------- */
const BOARDV: Vec3 = [-0.2, BT, 0.5];
const GRILLV: Vec3 = [-0.62, GT, 0.5];
const NH: Vec3 = [0, 2.05, 0];
const MH: Vec3 = [MIRA_POS[0], 1.95, MIRA_POS[2]];
const nikoK: CharKey[] = [
  { f: 0, x: NIKO_POS[0], z: NIKO_POS[2], face: NIKO_FACE, pose: "reachIn", expr: "happy", gaze: "camera" },
  { f: k("crispy", 4), expr: "smug", gaze: "camera" },
  { f: k("score1", -14), expr: "intrigued", gaze: BOARDV, blend: 10 },
  { f: k("throw", -2), gaze: GRILLV },
  { f: k("grate", -10), expr: "happy", gaze: [BUN0[0], BT + 0.1, BUN0[2]] },
  { f: k("add", -8), expr: "intrigued", gaze: GRILLV },
  { f: k("plop", -6), gaze: BOARDV },
  { f: k("pack", -4), expr: "smug", gaze: BOARDV },
  { f: k("butter", -6), expr: "happy", gaze: GRILLV },
  { f: k("flip", -16), expr: "intrigued", gaze: BOARDV },
  { f: k("down", -18), gaze: GRILLV },
  { f: k("down", 4), expr: "smug", gaze: "camera", blend: 8 },
  { f: k("wait", 4), expr: "smug", gaze: MH, blend: 8 },
  { f: k("trust", -2), expr: "smug", gaze: MH },
  { f: k("golden", -6), expr: "intrigued", gaze: GRILLV },
  { f: k("reveal", 2), expr: "amazed", gaze: GRILLV, blend: 5 },
  { f: k("toast", 12), expr: "happy", gaze: "camera", blend: 8 },
  { f: k("dip", -12), expr: "intrigued", gaze: GRILLV },
  { f: STEP.a, x: NIKO_POS[0], pose: "reachIn" },
  { f: STEP.b, x: NIKO_POS[0] + STEP.dx },
  { f: k("ketchup", -4), gaze: [BOWL[0], TOP + 0.05, BOWL[2]] },
  { f: k("perfect", -4), expr: "happy", gaze: "camera", blend: 8, pose: "idle" },
  { f: k("bite", -16), expr: "amazed", gaze: [STEP.dx, 1.8, 0.8] },
  { f: k("bite", 6), expr: "happy", gaze: MH },
  { f: k("cta", -6), expr: "happy", gaze: "camera", blend: 8 },
];
const miraK: CharKey[] = [
  { f: 0, x: MIRA_POS[0], z: MIRA_POS[2], face: MIRA_FACE, pose: "idle", expr: "happy", gaze: "camera" },
  { f: k("score1", -10), expr: "curious", gaze: BOARDV },
  { f: k("throw"), gaze: GRILLV },
  { f: k("grate", -4), expr: "intrigued", gaze: BOARDV },
  { f: k("butter", -4), expr: "curious", gaze: GRILLV },
  { f: k("flip", -6), gaze: BOARDV },
  { f: k("down", -16), expr: "surprised", gaze: GRILLV, blend: 6 },
  { f: k("wait", -4), expr: "confused", gaze: "camera", pose: "shrug", blend: 8 },
  { f: k("trust", 4), expr: "skeptical", gaze: NH, pose: "idle", blend: 12 },
  { f: k("golden", -4), gaze: GRILLV },
  { f: k("reveal", 1), expr: "amazed", gaze: GRILLV, blend: 5 },
  { f: k("dip", -4), expr: "happy", gaze: [BOWL[0], TOP, BOWL[2]] },
  { f: k("perfect"), expr: "amazed", gaze: [STEP.dx - 0.2, 1.6, 0.55] },
  { f: k("bite", -6), expr: "intrigued", gaze: NH },
  { f: k("mmm", -4), expr: "amazed", gaze: "camera", blend: 8 },
  { f: k("cta", 10), expr: "happy", gaze: [STEP.dx - 0.2, 1.6, 0.55] },
];
const merge = (ks: CharKey[]) => {
  const out: CharKey[] = [];
  for (const x of [...ks].sort((a, b) => a.f - b.f)) { const l = out[out.length - 1]; if (l && l.f === x.f) Object.assign(l, x); else out.push({ ...x }); }
  return out;
};
export const TRACKS: CharacterTrack[] = [
  { id: "castNiko", keys: merge(nikoK), plantedFeet: true },
  { id: "castMira", keys: merge(miraK), plantedFeet: true },
];
const RAW_STATES: Record<string, CharState[]> = Object.fromEntries(
  TRACKS.map((t) => [t.id, Array.from({ length: FRAMES }, (_, g) => sampleCharacter(t, g, FPS, "hotdog"))]),
);
/** v2: the torso turns a little toward where the working hand is (people lead with the body, not just the arm) */
const RAW_HAND = buildHand(nikoKeys(), -1);
{
  const tw = RAW_HAND.map((h, g) => {
    const st = RAW_STATES.castNiko[g];
    const a = Math.atan2(h.W[0] - st.pos[0], h.W[2] - st.pos[2]) - st.face;
    return Math.max(-0.1, Math.min(0.1, 0.18 * a));
  });
  const S = 9, R = S * 3;
  RAW_STATES.castNiko = RAW_STATES.castNiko.map((st, g) => {
    let acc = 0, ws = 0;
    for (let i = -R; i <= R; i++) { const w = Math.exp(-(i * i) / (2 * S * S)); acc += tw[Math.min(FRAMES - 1, Math.max(0, g + i))] * w; ws += w; }
    return { ...st, pose: { ...st.pose, twist: st.pose.twist + acc / ws } };
  });
}
const GAIT = {
  castNiko: plantFeet(RAW_STATES.castNiko, SCALE.castNiko, FPS, 0.4),
  castMira: plantFeet(RAW_STATES.castMira, SCALE.castMira, FPS, 2.6),
};
const STATES: Record<string, CharState[]> = { castNiko: GAIT.castNiko.states, castMira: GAIT.castMira.states };
export const feetAt = (id: "castNiko" | "castMira", g: number): Feet => GAIT[id].feet[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];
export const stateAt = (id: "castNiko" | "castMira", g: number) => STATES[id][Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];

/* ---------------- camera: one continuous eased path, Gaussian-smoothed (19b) ---------------- */
type K = { f: number; pos: Vec3; target: Vec3; fov: number };
const WIDE: Omit<K, "f"> = { pos: [0.15, 2.05, 4.1], target: [0.1, 1.45, 0.4], fov: 38 };
const BOARD_HI: Omit<K, "f"> = { pos: [-0.12, 1.8, 1.62], target: [-0.2, 1.06, 0.5], fov: 38 };
const KEYS: K[] = [
  // hook: the finished hot dog close-up, then glide out to the kitchen
  { f: 0, pos: [0.76, 1.46, 1.6], target: [0.64, 1.06, 0.78], fov: 34 },
  { f: k("crispy", 6), pos: [0.73, 1.4, 1.46], target: [0.64, 1.06, 0.78], fov: 34 },
  { f: k("score1", -26), ...WIDE },
  // score: high over the board
  { f: k("score1", -4), ...BOARD_HI },
  { f: k("score2", 14), pos: [-0.16, 1.68, 1.36], target: [-0.22, 1.06, 0.52], fov: 38 },
  // throw: follow the dog to the griddle
  { f: k("griddle1", 8), pos: [-0.38, 1.66, 1.45], target: [-0.5, 1.07, 0.5], fov: 40 },
  // grate: on the bun, a little lower so the falling shreds read
  { f: k("grate", 8), pos: [-0.12, 1.55, 1.32], target: [-0.2, 1.12, 0.45], fov: 38 },
  { f: k("bun", 8), pos: [-0.14, 1.52, 1.22], target: [-0.21, 1.1, 0.45], fov: 38 },
  // add: griddle → bun
  { f: k("add", 2), pos: [-0.4, 1.66, 1.5], target: [-0.45, 1.08, 0.5], fov: 40 },
  { f: k("plop", 6), ...BOARD_HI },
  // layer + pack
  { f: k("cheese2", 6), pos: [-0.14, 1.58, 1.3], target: [-0.21, 1.1, 0.46], fov: 38 },
  { f: k("tight", 4), pos: [-0.16, 1.62, 1.28], target: [-0.21, 1.08, 0.46], fov: 38 },
  // butter on the griddle
  { f: k("butter", 8), pos: [-0.5, 1.6, 1.42], target: [-0.55, 1.08, 0.5], fov: 40 },
  // flip: low, griddle-level side angle (the money mechanism)
  { f: k("flip", 4), pos: [-0.12, 1.34, 1.42], target: [-0.42, 1.12, 0.48], fov: 40 },
  { f: k("down", 6), pos: [-0.3, 1.2, 1.25], target: [-0.6, 1.1, 0.5], fov: 38 },
  // Mira: "upside down?!" (face + shrug)
  { f: k("wait", 6), pos: [0.75, 1.95, 2.55], target: [1.15, 1.85, 0.42], fov: 38 },
  { f: k("trust", 8), pos: [0.2, 1.95, 3.2], target: [0.2, 1.55, 0.4], fov: 38 },
  // reveal: push in low on the griddle, slow orbit round the golden crust
  { f: k("turn", -10), pos: [-0.36, 1.32, 1.22], target: [-0.62, 1.1, 0.5], fov: 38 },
  { f: k("reveal", 8), pos: [-0.42, 1.36, 1.1], target: [-0.64, 1.1, 0.5], fov: 38 },
  { f: k("toast", 34), pos: [-0.78, 1.42, 1.12], target: [-0.64, 1.1, 0.5], fov: 38 },
  // dip: follow to the bowl
  { f: k("dip", -2), pos: [0.0, 1.7, 1.75], target: [-0.1, 1.15, 0.5], fov: 40 },
  { f: k("ketchup", 2), pos: [0.34, 1.86, 1.72], target: [0.28, 1.12, 0.56], fov: 40 },
  // show + bite: Niko's face
  { f: k("perfect", 6), pos: [0.42, 1.78, 2.45], target: [0.38, 1.66, 0.4], fov: 40 },
  { f: k("bite", -14), pos: [0.46, 1.88, 2.05], target: [0.42, 1.8, 0.35], fov: 40 },
  { f: k("bite", 8), pos: [0.46, 1.9, 1.95], target: [0.42, 1.8, 0.35], fov: 40 },
  // end: two-shot with Mira for the question
  { f: k("mmm", 4), pos: [0.74, 1.92, 3.55], target: [0.74, 1.62, 0.35], fov: 42 },
  { f: FRAMES - 1, pos: [0.72, 1.92, 3.35], target: [0.72, 1.64, 0.35], fov: 42 },
];
const camKeys: CameraKey[] = KEYS.map((x, i) => ({ ...x, move: i ? "smooth" : undefined }));
const RAW: CameraState[] = Array.from({ length: FRAMES }, (_, g) => sampleCamera(camKeys, g));
const SIGMA = 7;
const GW = Array.from({ length: SIGMA * 6 + 1 }, (_, i) => Math.exp(-((i - SIGMA * 3) ** 2) / (2 * SIGMA * SIGMA)));
const CAM: CameraState[] = RAW.map((_, g) => {
  const acc = { pos: [0, 0, 0], target: [0, 0, 0], fov: 0 };
  let ws = 0;
  GW.forEach((w, i) => {
    const c = RAW[Math.min(FRAMES - 1, Math.max(0, g + i - SIGMA * 3))];
    for (let a = 0; a < 3; a++) { acc.pos[a] += c.pos[a] * w; acc.target[a] += c.target[a] * w; }
    acc.fov += c.fov * w;
    ws += w;
  });
  return { pos: acc.pos.map((x) => x / ws) as Vec3, target: acc.target.map((x) => x / ws) as Vec3, fov: acc.fov / ws, shot: "one" };
});
/** small impact shakes on the big moments (after smoothing so they stay crisp) */
const SHAKES: [number, number][] = [[ev("crispy"), 0.004], [T.land1, 0.008], [T.land2, 0.012], [T.bite, 0.006]];
export const camAt = (g: number): CameraState => {
  const c = CAM[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];
  let s = 0;
  for (const [w, a] of SHAKES) { const t = g - w; if (t >= 0 && t < 10) s += a * Math.sin(t * 2.4) * (1 - t / 10); }
  return { ...c, pos: [c.pos[0] + s, c.pos[1] + s * 0.6, c.pos[2]] };
};

/* ---------------- Niko's right hand: reach clamp + elbow swivel clearance (09 solver) ---------------- */
export type SolvedHand = HandFrame & { ratio: number; S: Vec3; E: Vec3; swivel: number };
const SWIVELS = Array.from({ length: 37 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 18));
const ENV = envBoxes();
const armHit = (a: { S: Vec3; E: Vec3; W: Vec3 }, sc: number, own: OBB[]) => {
  let worst = 0;
  for (const s of armSpheres({ ...a, F: [1, 0, 0], B: [0, 1, 0], pose: undefined as never }, sc, "x")) {
    for (const b of own) {
      if (s.name.endsWith(".root") && /torso|neck/.test(b.name)) continue;
      if (/upper/.test(s.name) && /farUpper/.test(b.name)) continue;
      worst = Math.max(worst, depthOBB(s, b));
    }
    for (const b of ENV) worst = Math.max(worst, depthOBB(s, b));
  }
  return worst;
};
const solve = (frames: HandFrame[]): SolvedHand[] => {
  const sc = SCALE.castNiko, side = -1 as const;
  const raw = frames.map((h, g) => {
    const st = stateAt("castNiko", g);
    const c = clampReach(st, side, sc, h.W);
    const own = bodyBoxes(st, sc, "niko", camAt(g).pos, side);
    let best = 0, bestHit = Infinity;
    for (const th of SWIVELS) {
      const hit = armHit(armWorld(st, side, sc, c.w, h.pole, th), sc, own);
      if (hit < 0.002) { best = th; bestHit = hit; break; }
      if (hit < bestHit - 1e-4) { best = th; bestHit = hit; }
    }
    return { st, c, own, th: best };
  });
  const SIG = 4, R = SIG * 3;
  const sm = raw.map((_, g) => {
    let x = 0, y = 0;
    for (let i = -R; i <= R; i++) { const r = raw[Math.min(raw.length - 1, Math.max(0, g + i))]; const w = Math.exp(-(i * i) / (2 * SIG * SIG)); x += Math.cos(r.th) * w; y += Math.sin(r.th) * w; }
    return Math.atan2(y, x);
  });
  return frames.map((h, g) => {
    const { st, c, own, th } = raw[g];
    let use = sm[g];
    let a = armWorld(st, side, sc, c.w, h.pole, use);
    if (armHit(a, sc, own) > 0.002) {
      const d = Math.atan2(Math.sin(th - use), Math.cos(th - use));
      for (let t = 0.1; t <= 1.0001; t += 0.1) {
        use = sm[g] + d * t;
        a = armWorld(st, side, sc, c.w, h.pole, use);
        if (armHit(a, sc, own) <= 0.002) break;
      }
    }
    return { ...h, W: a.W, ratio: c.ratio, S: a.S, E: a.E, pole: a.pole, swivel: use };
  });
};
export const NIKO_HAND = solve(RAW_HAND);
export const handAt = (g: number) => NIKO_HAND[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];

/* ---------------- props ---------------- */
export type Pose = { p: Vec3; q: THREE.Quaternion };
const qFrom = (X: Vec3, Y: Vec3) => {
  const x = V(X).normalize();
  const y = V(Y).sub(x.clone().multiplyScalar(V(Y).dot(x))).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
};
const held = (g: number, grip: GripId): Pose => { const h = handAt(g); return heldPose(h.W, h.F, h.B, grip); };
const blend = (a: Pose, b: Pose, t: number): Pose => ({ p: V(a.p).lerp(V(b.p), t).toArray() as Vec3, q: a.q.clone().slerp(b.q, t) });
/** a thing resting at `rest` that the hand holds during [a, b]: eases rest→hand over `e` frames at a, hand→rest at b */
const grabbed = (g: number, rest: Pose, wins: [number, number][], grip: GripId, e = 4): Pose => {
  for (const [a, b] of wins) {
    if (g < a - e || g > b + e) continue;
    const hp = held(g, grip);
    const t = g < a ? smooth((g - (a - e)) / e) : g > b ? 1 - smooth((g - b) / e) : 1;
    return blend(rest, hp, t);
  }
  return rest;
};

/* knife: held from frame 0; laid flat where the dog was */
const KNIFE_REST_POSE: Pose = { p: KNIFE_REST.grip, q: qFrom(KNIFE_REST.X, KNIFE_REST.Y) };
export const knifeAt = (g: number): Pose => {
  // held until let go KNIFE_DROP above the board; then it drops (≈ 3 frames) and lies there
  const rel = T.knifeDown + 2;
  if (g <= rel) return held(g, "fist");
  const a = held(rel, "fist");
  const t = Math.min(1, (g - rel) / 5);
  return { p: V(a.p).lerp(V(KNIFE_REST_POSE.p), t * t).toArray() as Vec3, q: a.q.clone().slerp(KNIFE_REST_POSE.q, t) };
};
/* grater (cheese mill) */
const GRATER_REST: Pose = { p: [GRATER0[0], GRATER0[1] + GRATER.grip, GRATER0[2]], q: qFrom(GRATER_X, [0, 1, 0]) };
export const graterAt = (g: number): Pose => grabbed(g, GRATER_REST, [[T.graterGrab1, T.graterDown1], [T.graterGrab2, T.graterDown2]], "side");
/* spatula */
const SPAT_REST_BLADE: Vec3 = [GRIDDLE.c[0] + GRIDDLE.w / 2 - SPAT.blade[0] / 2 - 0.012, GT + 0.003, GRIDDLE.c[1] - 0.06];
const SPAT_REST: Pose = (() => {
  const d = V(spatDir(SPAT_FLAT)).normalize();
  return { p: V(SPAT_REST_BLADE).sub(d.multiplyScalar(SPAT.handle * 0.5 + SPAT.neck + SPAT.blade[0] / 2)).toArray() as Vec3, q: qFrom(spatDir(SPAT_FLAT), [0, 1, 0]) };
})();
export const spatAt = (g: number): Pose => grabbed(g, SPAT_REST, [[T.spatGrab, T.spatDown]], "fist");
/** blade centre + its up vector, from a spatula pose */
export const bladeOf = (s: Pose) => {
  const x = new THREE.Vector3(1, 0, 0).applyQuaternion(s.q);
  const c = V(s.p).add(x.multiplyScalar(SPAT.handle * 0.5 + SPAT.neck + SPAT.blade[0] / 2));
  const qb = s.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), SPAT_FLAT));
  return { c: c.toArray() as Vec3, up: new THREE.Vector3(0, 1, 0).applyQuaternion(qb).toArray() as Vec3 };
};

/* hot dog */
const arc = (a: Vec3, b: Vec3, t: number, h: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
const QX = qFrom([1, 0, 0], [0, 1, 0]);
export type DogState = { p: Vec3; q: THREE.Quaternion; inBun: boolean };
const DOG_IN_BUN_Y = BUN0[1] + 0.07 * 0.55 + DOG.r; // centre height in the bun (same as layout's dogInBun)
export const dogAt = (g: number): DogState => {
  if (g <= T.flick) return { p: DOG0, q: QX, inBun: false };
  if (g < T.dogLand) {
    const t = (g - T.flick) / (T.dogLand - T.flick);
    return { p: arc(DOG0, DOG_GRIDDLE, t, 0.16), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI * 2 * smooth(t)).multiply(QX), inBun: false };
  }
  // on the griddle: a tiny settle roll, then pinched, carried, placed (pinch axis = object x)
  const griddle: Pose = { p: DOG_GRIDDLE, q: QX };
  if (g < T.dogPick - 4) return { ...griddle, inBun: false };
  const inBun: Pose = { p: [BUN0[0], DOG_IN_BUN_Y, BUN0[2]], q: QX };
  if (g <= T.dogPlace + 3) {
    const hp0 = held(g, "pinch");
    const hp = { p: [hp0.p[0], hp0.p[1] - PINCH_UP, hp0.p[2]] as Vec3, q: hp0.q };
    const tIn = smooth((g - (T.dogPick - 4)) / 4), tOut = smooth((g - (T.dogPlace - 1)) / 4);
    const p = blend(blend(griddle, hp, tIn), inBun, tOut);
    return { ...p, inBun: g > T.dogPlace };
  }
  return { ...inBun, inBun: true };
};
/** dog sear 0..1 (pink → browned with grill marks) */
export const searAt = (g: number) => clamp01((g - T.dogLand) / 70);
/** score marks: 0..5 cuts each stroke, revealed as the blade passes */
export const scoresAt = (g: number) => [clamp01((g - T.stroke1[0]) / (T.stroke1[1] - T.stroke1[0])), clamp01((g - T.stroke2[0]) / (T.stroke2[1] - T.stroke2[0]))];

/* cheese */
export const cheeseAt = (g: number) => [clamp01((g - GRATE_WIN[0][0] - 4) / (GRATE_WIN[0][1] - GRATE_WIN[0][0])), clamp01((g - GRATE_WIN[1][0] - 3) / (GRATE_WIN[1][1] - GRATE_WIN[1][0]))];
export const grating = (g: number) => GRATE_WIN.some(([a, b]) => g >= a && g <= b + 6);
/** crust: 0 raw → 1 golden-brown (frying cheese-side down), skirt = melted lace spreading on the plate */
export const crustAt = (g: number) => clamp01((g - T.land1) / (T.scoop2 - T.land1));
export const skirtAt = (g: number) => clamp01((g - T.land1 + 4) / 40);
export const pressAt = (g: number) => { const t = g - T.press; return t < -3 ? 0 : t < 2 ? smooth((t + 3) / 5) : 1; };

/**
 * sandwich: centre pose. Upright = cheese up; flipped = rotated π about its long axis (x). Board → spatula → toss
 * (flip) → griddle (cheese down) → spatula → toss (flip back, golden up) → hand (hold grip) → dip → bite.
 */
const SAND_C = (base: Vec3): Vec3 => [base[0], base[1] + SAND.h / 2, base[2]];
const ON_BOARD: Pose = { p: SAND_C(BUN0), q: QX };
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI);
const FRY_DOWN: Pose = { p: SAND_C(FRY), q: FLIP.clone() };
const FRY_UP: Pose = { p: SAND_C(FRY), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -2 * Math.PI) };
const onBlade = (g: number, q: THREE.Quaternion): Pose => {
  const b = bladeOf(spatAt(g));
  return { p: V(b.c).add(V(b.up).multiplyScalar(SAND.h / 2 + 0.004)).toArray() as Vec3, q };
};
export const sandAt = (g: number): Pose => {
  if (g < T.sandGrab1 - 4) return ON_BOARD;
  if (g < T.toss1) return blend(ON_BOARD, held(g, "hold"), smooth((g - (T.sandGrab1 - 4)) / 4));
  if (g < T.land1) {
    const t = (g - T.toss1) / (T.land1 - T.toss1);
    const a = held(T.toss1, "hold");
    return { p: arc(a.p, FRY_DOWN.p, t, 0.14), q: a.q.clone().slerp(FLIP, smooth(t)) };
  }
  if (g < T.scoop2 + 2) {
    // on the blade for the scoop
    if (g >= T.scoop2 - 2) return blend(FRY_DOWN, onBlade(g, FLIP), smooth((g - (T.scoop2 - 2)) / 4));
    return FRY_DOWN;
  }
  if (g < T.land2) {
    const t = (g - (T.scoop2 + 2)) / (T.land2 - (T.scoop2 + 2));
    const a = onBlade(T.scoop2 + 2, FLIP);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI - Math.PI * smooth(t));
    return { p: arc(a.p, FRY_UP.p, t, 0.14), q };
  }
  if (g < T.sandGrab - 4) return FRY_UP;
  return blend(FRY_UP, held(g, "hold"), smooth((g - (T.sandGrab - 4)) / 4));
};
export const ketchupAt = (g: number) => smooth((g - (T.dipIn - 3)) / 5);
export const bittenAt = (g: number) => g >= T.bite;

/* butter: pinched, tossed onto the griddle beside the sandwich spot, melts into a glossy puddle */
export const BUTTER_LAND: Vec3 = [FRY[0] + 0.04, GT, FRY[2] + 0.02];
export const butterAt = (g: number): { p: Vec3; q: THREE.Quaternion; melt: number } => {
  const rest = { p: BUTTER0, q: QX };
  if (g < T.butterPick - 3) return { ...rest, melt: 0 };
  const rel = T.butterPick + 4;
  if (g <= rel) { const hp = held(g, "pinch"); const b = blend(rest, { p: [hp.p[0], hp.p[1] - BUTTER_PINCH, hp.p[2]], q: QX }, smooth((g - (T.butterPick - 3)) / 4)); return { ...b, melt: 0 }; }
  if (g < T.butterLand) {
    const a = held(rel, "pinch");
    const t = (g - rel) / (T.butterLand - rel);
    return { p: arc([a.p[0], a.p[1] - BUTTER_PINCH, a.p[2]], BUTTER_LAND, t, 0.1), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0.3).normalize(), 5 * t), melt: 0 };
  }
  return { p: BUTTER_LAND, q: QX, melt: clamp01((g - T.butterLand) / 24) };
};

/** steam / sizzle intensity over the griddle (0..1) and where */
export const steamAt = (g: number): { at: Vec3; k: number }[] => {
  const out: { at: Vec3; k: number }[] = [];
  const dogOn = g >= T.dogLand && g < T.dogPick;
  if (dogOn) out.push({ at: DOG_GRIDDLE, k: 0.6 });
  if (g >= T.butterLand && g < T.land1) out.push({ at: BUTTER_LAND, k: 0.5 });
  if (g >= T.land1 && g < T.sandGrab + 10) out.push({ at: [FRY[0], GT, FRY[2]], k: g < T.land1 + 30 ? 1 : 0.7 });
  return out;
};
export { DOG, GRATER, BOWL };
export const env = { ENV };

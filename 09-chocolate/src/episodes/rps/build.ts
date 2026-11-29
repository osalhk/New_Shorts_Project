/**
 * 09 chocolate RPS — one continuous camera + one track per character + solved hands, all keyed to timeline events.
 * Camera: eased keys → Gaussian over the sampled path (σ 7, learning 19b). Pure TS (check-hands.ts imports it).
 */
import { sampleCamera, type CameraState } from "../../lib/anim";
import { sampleCharacter, type CharState } from "../../lib/rig";
import { toWorld } from "../../fable/kit";
import type { CameraKey, CharKey, CharacterTrack, Vec3 } from "../../lib/types";
import { armSpheres, bodyBoxes, depthOBB, depthTable, handSpheres as _hs, type OBB } from "./collide";
import {
  armWorld, buildHand, clampReach, ev, FRAMES, FPS, HAND_LANDS, MIRA_FACE, MIRA_LEANS, MIRA_POS, miraKeys, NIKO_FACE, NIKO_LEANS,
  NIKO_POS, nikoKeys, ROUNDS, SCALE, TOP, BAR, BAR_AT, SLAM, SLIDE, type HandFrame,
} from "./layout";

export { FPS, FRAMES };

/* ---------------- characters ---------------- */
const NH: Vec3 = [NIKO_POS[0], 2.05, NIKO_POS[2]];
const MH: Vec3 = [MIRA_POS[0], 1.95, MIRA_POS[2]];
const HANDS: Vec3 = [0, 1.35, 0.2];
const BARV: Vec3 = [-0.13, TOP, 0.1];
const k = (name: string, d = 0) => ev(name) + d;

const nikoK: CharKey[] = [
  { f: 0, x: NIKO_POS[0], z: NIKO_POS[2], face: NIKO_FACE, pose: "idle", expr: "happy", gaze: BARV },
  { f: k("rpsTitle"), expr: "smug", gaze: MH, blend: 8 },
  { f: k("youreOn"), expr: "happy", gaze: MH },
  { f: k("flash", -10), expr: "smug", gaze: HANDS },
  { f: k("mind", -6), gaze: "camera", expr: "smug", blend: 8 },
  { f: k("likely"), gaze: MH },
  { f: k("pump1", -8), expr: "thinking", gaze: HANDS },
  { f: ROUNDS.win1 + 4, expr: "happy", gaze: MH, blend: 6 },
  { f: k("arm", -10), expr: "curious", gaze: HANDS },
  { f: ROUNDS.win2 + 4, expr: "smug", gaze: "camera", blend: 6 },
  { f: k("drop"), expr: "intrigued", gaze: HANDS },
  { f: ROUNDS.win3 + 3, expr: "amazed", gaze: HANDS, blend: 5 },
  { f: ROUNDS.win3 + 18, expr: "happy", gaze: MH },
  { f: k("hands", -14), expr: "smug", gaze: [-0.3, TOP, 0.26] },
  { f: k("hands", 2), expr: "happy", gaze: "camera", blend: 8 },
  { f: k("crunch", -6), expr: "happy", gaze: "camera", blend: 8 },
];
const miraK: CharKey[] = [
  { f: 0, x: MIRA_POS[0], z: MIRA_POS[2], face: MIRA_FACE, pose: "idle", expr: "curious", gaze: BARV },
  { f: k("rpsTitle"), gaze: NH, expr: "skeptical" },
  { f: k("youreOn"), expr: "smug", gaze: NH, blend: 8 },
  { f: k("flash", -6), expr: "curious", gaze: HANDS },
  { f: k("mind", -8), expr: "thinking", gaze: [MIRA_POS[0] + 0.05, 2.9, 0.1] },
  { f: k("likely", 10), expr: "smug", gaze: NH },
  { f: k("pump1", -8), expr: "skeptical", gaze: HANDS },
  { f: ROUNDS.win1 + 3, expr: "surprised", gaze: HANDS, blend: 5 },
  { f: k("hey", -6), expr: "frustrated", gaze: NH, blend: 5 },
  { f: k("arm", -10), expr: "skeptical", gaze: NH },
  { f: ROUNDS.win2 + 3, expr: "confused", gaze: HANDS, blend: 5 },
  { f: k("drop"), expr: "frustrated", gaze: NH },
  { f: k("tightens"), expr: "skeptical", gaze: NH },
  { f: ROUNDS.win3 + 3, expr: "surprised", gaze: HANDS, blend: 5 },
  { f: k("how", -4), expr: "frustrated", gaze: NH, blend: 6 },
  { f: k("hands", 6), expr: "embarrassed", gaze: NH },
];
/** lean in for table actions only (pose "lean", 8-frame blends) */
const leanKeys = (ws: [number, number][]): CharKey[] =>
  ws.flatMap(([a, b]) => [{ f: Math.max(0, a - 8), pose: "reachIn" as const, blend: a === 0 ? 1 : 10 }, { f: b, pose: "idle" as const, blend: 12 }]);
const merge = (ks: CharKey[]) => {
  const out: CharKey[] = [];
  for (const k of [...ks].sort((a, b) => a.f - b.f)) { const l = out[out.length - 1]; if (l && l.f === k.f) Object.assign(l, k); else out.push({ ...k }); }
  return out;
};
export const TRACKS: CharacterTrack[] = [
  { id: "castNiko", keys: merge([...nikoK, ...leanKeys(NIKO_LEANS)]) },
  { id: "castMira", keys: merge([...miraK, ...leanKeys(MIRA_LEANS)]) },
];
const STATES: Record<string, CharState[]> = Object.fromEntries(
  TRACKS.map((t) => [t.id, Array.from({ length: FRAMES }, (_, g) => sampleCharacter(t, g, FPS, "rps"))]),
);
export const stateAt = (id: "castNiko" | "castMira", g: number) => STATES[id][Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];

/* ---------------- camera ---------------- */
type K = { f: number; pos: Vec3; target: Vec3; fov: number };
const TWO: Omit<K, "f"> = { pos: [0, 1.95, 5.3], target: [0, 1.72, 0], fov: 38 };
const BETWEEN: Omit<K, "f"> = { pos: [0.02, 1.45, 1.95], target: [0, 1.36, 0.3], fov: 44 };
const KEYS: K[] = [
  // hook: Niko's face + the bar slapped down, pull out to the two-shot, push toward Mira on "you're on"
  { f: 0, pos: [0.35, 1.78, 2.95], target: [-0.22, 1.5, 0.15], fov: 40 },
  { f: k("slamBar", 6), pos: [0.3, 1.68, 2.75], target: [-0.2, 1.42, 0.18], fov: 40 },
  { f: k("rpsTitle", 22), ...TWO },
  { f: k("youreOn", 18), pos: [0.4, 1.8, 3.7], target: [0.45, 1.68, 0], fov: 38 },
  // flash: close on Niko's hand from Mira's side
  { f: k("flash", -14), pos: [0.22, 1.52, 2.1], target: [-0.3, 1.42, 0.32], fov: 40 },
  { f: k("flash", 28), pos: [0.18, 1.52, 1.95], target: [-0.3, 1.42, 0.32], fov: 40 },
  // mind: Mira's face + thought cloud
  { f: k("mind", -4), pos: [0.05, 2.4, 3.15], target: [0.62, 2.42, 0.05], fov: 40 },
  { f: k("pump1", -26), pos: [0.05, 2.35, 2.95], target: [0.62, 2.38, 0.05], fov: 40 },
  // round 1: low between the hands
  { f: k("pump1", 2), ...BETWEEN },
  { f: ROUNDS.win1 + 10, pos: [0.02, 1.45, 1.85], target: [0, 1.36, 0.3], fov: 44 },
  { f: k("hey", 4), pos: [0.1, 1.75, 3.9], target: [0.1, 1.5, 0.1], fov: 38 },
  // paper tell: on Mira's arm from the front-left, a little high so the elbow moving out reads
  { f: k("arm", 2), pos: [-0.05, 1.68, 1.8], target: [0.42, 1.38, 0.32], fov: 40 },
  { f: k("elbowOut", 20), pos: [-0.1, 1.8, 1.75], target: [0.42, 1.42, 0.32], fov: 40 },
  { f: k("spread", 14), pos: [0.0, 1.6, 1.55], target: [0.32, 1.38, 0.32], fov: 40 },
  { f: k("pump2", 2), ...BETWEEN },
  { f: ROUNDS.win2 + 12, pos: [0.02, 1.45, 1.85], target: [0, 1.36, 0.3], fov: 44 },
  // rock tell: slow push on Mira's fist, following it up
  { f: k("drop", 8), pos: [-0.05, 1.52, 1.8], target: [0.32, 1.38, 0.33], fov: 40 },
  { f: k("rises", 22), pos: [-0.05, 1.62, 1.55], target: [0.27, 1.47, 0.34], fov: 40 },
  // round 3: from above so the flat paper over the fist reads
  { f: k("pump3", -2), pos: [0.05, 1.88, 1.9], target: [0.05, 1.47, 0.32], fov: 42 },
  { f: ROUNDS.win3 + 14, pos: [0.04, 1.92, 2.1], target: [0.05, 1.48, 0.32], fov: 42 },
  // end: two-shot, then push in on Niko's bite
  { f: k("how", 8), pos: [0, 1.8, 4.3], target: [0, 1.6, 0.05], fov: 38 },
  { f: k("hands", -14), pos: [-0.05, 1.62, 2.8], target: [-0.3, 1.32, 0.18], fov: 38 },
  { f: k("hands", 10), pos: [-0.05, 1.62, 2.75], target: [-0.3, 1.34, 0.18], fov: 38 },
  { f: FRAMES - 1, pos: [-0.05, 1.88, 3.0], target: [-0.38, 1.8, 0.05], fov: 38 },
];
const camKeys: CameraKey[] = KEYS.map((x, i) => ({ ...x, move: i ? "smooth" : undefined }));
const RAW: CameraState[] = Array.from({ length: FRAMES }, (_, g) => sampleCamera(camKeys, g));
const SIGMA = 7;
const W = Array.from({ length: SIGMA * 6 + 1 }, (_, i) => Math.exp(-((i - SIGMA * 3) ** 2) / (2 * SIGMA * SIGMA)));
const CAM: CameraState[] = RAW.map((_, g) => {
  const acc = { pos: [0, 0, 0], target: [0, 0, 0], fov: 0 };
  let ws = 0;
  W.forEach((w, i) => {
    const c = RAW[Math.min(FRAMES - 1, Math.max(0, g + i - SIGMA * 3))];
    for (let a = 0; a < 3; a++) { acc.pos[a] += c.pos[a] * w; acc.target[a] += c.target[a] * w; }
    acc.fov += c.fov * w;
    ws += w;
  });
  return { pos: acc.pos.map((x) => x / ws) as Vec3, target: acc.target.map((x) => x / ws) as Vec3, fov: acc.fov / ws, shot: "one" };
});
/** a small impact shake on each reveal (after smoothing so it stays crisp) */
const SHAKES = [ROUNDS.win1, ROUNDS.win2, ROUNDS.win3];
export const camAt = (g: number): CameraState => {
  const c = CAM[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];
  let s = 0;
  for (const w of SHAKES) { const t = g - w; if (t >= 0 && t < 10) s += (w === ROUNDS.win3 ? 0.012 : 0.006) * Math.sin(t * 2.4) * (1 - t / 10); }
  return { ...c, pos: [c.pos[0] + s, c.pos[1] + s * 0.6, c.pos[2]] };
};

/* ---------------- hands: Niko plays with his right (−1), Mira with her left (+1): both on the camera side ---------------- */
export type SolvedHand = HandFrame & { ratio: number; S: Vec3; E: Vec3; swivel: number };
/**
 * Elbow clearance (character-hands skill, 05): per frame, swivel the elbow about the shoulder→wrist axis by the smallest
 * angle that keeps the upper arm + forearm out of both bodies and the table; then a CIRCULAR Gaussian over time, and a
 * graded fallback toward the frame's own solution wherever the smoothed angle would collide.
 */
const SWIVELS = Array.from({ length: 37 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 18));
const armHit = (a: { S: Vec3; E: Vec3; W: Vec3 }, sc: number, own: OBB[], other: OBB[]) => {
  let worst = 0;
  for (const s of armSpheres({ ...a, F: [1, 0, 0], B: [0, 1, 0], pose: undefined as never }, sc, "x")) {
    for (const b of own) {
      if (s.name.endsWith(".root") && /torso|neck/.test(b.name)) continue;
      if (/upper/.test(s.name) && /farUpper/.test(b.name)) continue;
      worst = Math.max(worst, depthOBB(s, b));
    }
    for (const b of other) worst = Math.max(worst, depthOBB(s, b));
    worst = Math.max(worst, depthTable(s));
  }
  return worst;
};
const solve = (id: "castNiko" | "castMira", side: 1 | -1, frames: HandFrame[]): SolvedHand[] => {
  const sc = SCALE[id];
  const otherId = id === "castNiko" ? "castMira" : "castNiko";
  const raw = frames.map((h, g) => {
    const st = stateAt(id, g);
    const c = clampReach(st, side, sc, h.W);
    const cp = camAt(g).pos;
    const own = bodyBoxes(st, sc, id === "castNiko" ? "niko" : "mira", cp, side);
    const other = bodyBoxes(stateAt(otherId, g), SCALE[otherId], "o", cp, (-side) as 1 | -1);
    let best = 0, bestHit = Infinity;
    for (const th of SWIVELS) {
      const hit = armHit(armWorld(st, side, sc, c.w, h.pole, th), sc, own, other);
      if (hit < 0.002) { best = th; bestHit = hit; break; }
      if (hit < bestHit - 1e-4) { best = th; bestHit = hit; }
    }
    return { st, c, own, other, th: best };
  });
  // circular Gaussian over the swivel angle
  const SIG = 4, R = SIG * 3;
  const sm = raw.map((_, g) => {
    let x = 0, y = 0;
    for (let i = -R; i <= R; i++) { const r = raw[Math.min(raw.length - 1, Math.max(0, g + i))]; const w = Math.exp(-(i * i) / (2 * SIG * SIG)); x += Math.cos(r.th) * w; y += Math.sin(r.th) * w; }
    return Math.atan2(y, x);
  });
  return frames.map((h, g) => {
    const { st, c, own, other, th } = raw[g];
    let use = sm[g];
    let a = armWorld(st, side, sc, c.w, h.pole, use);
    if (armHit(a, sc, own, other) > 0.002) {
      // graded fallback: walk from the smoothed angle toward the frame's own solution only as far as needed
      const d = Math.atan2(Math.sin(th - use), Math.cos(th - use));
      for (let t = 0.1; t <= 1.0001; t += 0.1) {
        use = sm[g] + d * t;
        a = armWorld(st, side, sc, c.w, h.pole, use);
        if (armHit(a, sc, own, other) <= 0.002) break;
      }
    }
    return { ...h, W: a.W, ratio: c.ratio, S: a.S, E: a.E, pole: a.pole, swivel: use };
  });
};
const miraRest = (() => {
  // relaxed hang: from the shoulder, down 0.5 m, 6 cm out to the side and 8 cm forward (clear of hip and thigh)
  const st = stateAt("castMira", 0);
  const a = armWorld(st, 1, SCALE.castMira, [0, 0, 0], [0.4, -0.5, -1]);
  const out = toWorld([0.06, 0, 0.08], [0, 0, 0], MIRA_FACE);
  return [a.S[0] + out[0], a.S[1] - 0.5, a.S[2] + out[2]] as Vec3;
})();
export const NIKO_HAND = solve("castNiko", -1, buildHand(nikoKeys(), -1, HAND_LANDS));
export const MIRA_HAND = solve("castMira", 1, buildHand(miraKeys({ rest: miraRest }), 1, HAND_LANDS));
/**
 * The bar is carried by Niko's palm (no lag between hand and bar): before the slam it rides under the palm's lowest
 * sphere; during the drag its x follows the palm; otherwise it rests at BAR_AT (+ the drag offset).
 */
const BAR_P: Vec3[] = (() => {
  const low = (g: number) => Math.min(..._hs(NIKO_HAND[g], SCALE.castNiko, false, "n").map((s) => s.p.y - s.r));
  const ox = (g: number) => NIKO_HAND[g].W[0];
  const out: Vec3[] = [];
  for (let g = 0; g < FRAMES; g++) {
    let y = TOP, dx = 0;
    if (g < SLAM) y = Math.max(TOP, low(g) - BAR.h - 0.003);
    if (g >= SLIDE.a) dx = Math.max(SLIDE.dx, Math.min(0, ox(Math.min(g, SLIDE.b + 8)) - ox(SLIDE.a)));
    out.push([BAR_AT[0] + dx, y, BAR_AT[2]]);
  }
  return out;
})();
export const barAt = (g: number) => BAR_P[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];
export const handAt = (who: "niko" | "mira", g: number) => (who === "niko" ? NIKO_HAND : MIRA_HAND)[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];


/**
 * 09 chocolate RPS — one continuous camera + one track per character + solved hands, all keyed to timeline events.
 * Camera: eased keys → Gaussian over the sampled path (σ 7, learning 19b). Pure TS (check-hands.ts imports it).
 */
import { sampleCamera, type CameraState } from "../../lib/anim";
import { sampleCharacter, type CharState } from "../../lib/rig";
import type { CameraKey, CharKey, CharacterTrack, Vec3 } from "../../lib/types";
import {
  armWorld, buildHand, clampReach, ev, FRAMES, FPS, HAND_LANDS, MIRA_FACE, MIRA_POS, miraKeys, NIKO_FACE, NIKO_POS, nikoKeys,
  ROUNDS, SCALE, shoulderLocal, TOP, type HandFrame,
} from "./layout";

export { FPS, FRAMES };

/* ---------------- characters ---------------- */
const NH: Vec3 = [NIKO_POS[0], 2.05, NIKO_POS[2]];
const MH: Vec3 = [MIRA_POS[0], 1.95, MIRA_POS[2]];
const HANDS: Vec3 = [0, 1.35, 0.2];
const BARV: Vec3 = [-0.09, TOP, 0.06];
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
  { f: k("hands", -14), expr: "smug", gaze: [-0.25, TOP, 0.06] },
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
export const TRACKS: CharacterTrack[] = [
  { id: "castNiko", keys: nikoK },
  { id: "castMira", keys: miraK },
];
const STATES: Record<string, CharState[]> = Object.fromEntries(
  TRACKS.map((t) => [t.id, Array.from({ length: FRAMES }, (_, g) => sampleCharacter(t, g, FPS, "rps"))]),
);
export const stateAt = (id: "castNiko" | "castMira", g: number) => STATES[id][Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];

/* ---------------- hands: Niko plays with his right (−1), Mira with her left (+1): both on the camera side ---------------- */
export type SolvedHand = HandFrame & { ratio: number; S: Vec3; E: Vec3 };
const solve = (id: "castNiko" | "castMira", side: 1 | -1, frames: HandFrame[]): SolvedHand[] =>
  frames.map((h, g) => {
    const st = stateAt(id, g);
    const sc = SCALE[id];
    const c = clampReach(st, side, sc, h.W);
    const a = armWorld(st, side, sc, c.w, h.pole);
    return { ...h, W: a.W, ratio: c.ratio, S: a.S, E: a.E };
  });
const miraRest = (() => {
  const st = stateAt("castMira", 0);
  const s = shoulderLocal(st, 1);
  // relaxed hang: straight down from the shoulder, a little forward
  const a = armWorld(st, 1, SCALE.castMira, [0, 0, 0], [0.4, -0.5, -1]);
  return [a.S[0] - 0.04, a.S[1] - 0.52, a.S[2] + 0.08 + s[2] * 0] as Vec3;
})();
export const NIKO_HAND = solve("castNiko", -1, buildHand(nikoKeys(), -1, HAND_LANDS));
export const MIRA_HAND = solve("castMira", 1, buildHand(miraKeys({ rest: miraRest }), 1, HAND_LANDS));
export const handAt = (who: "niko" | "mira", g: number) => (who === "niko" ? NIKO_HAND : MIRA_HAND)[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];

/* ---------------- camera ---------------- */
type K = { f: number; pos: Vec3; target: Vec3; fov: number };
const TWO: Omit<K, "f"> = { pos: [0, 1.95, 5.3], target: [0, 1.72, 0], fov: 38 };
const BETWEEN: Omit<K, "f"> = { pos: [0.02, 1.4, 1.65], target: [0, 1.33, 0.18], fov: 42 };
const KEYS: K[] = [
  // hook: low and close on the slap, then pull out to the two-shot, push toward Mira on "you're on"
  { f: 0, pos: [0.3, 1.7, 2.5], target: [-0.18, 1.5, 0.05], fov: 40 },
  { f: k("slamBar", 6), pos: [0.25, 1.62, 2.3], target: [-0.15, 1.42, 0.05], fov: 40 },
  { f: k("rpsTitle", 22), ...TWO },
  { f: k("youreOn", 18), pos: [0.3, 1.8, 3.6], target: [0.35, 1.68, 0], fov: 38 },
  // flash: close on Niko's hand from Mira's side
  { f: k("flash", -14), pos: [0.2, 1.5, 1.95], target: [-0.26, 1.4, 0.2], fov: 40 },
  { f: k("flash", 28), pos: [0.15, 1.5, 1.8], target: [-0.26, 1.4, 0.2], fov: 40 },
  // mind: Mira's face + thought cloud
  { f: k("mind", -4), pos: [0.0, 2.4, 3.1], target: [0.5, 2.42, 0.05], fov: 40 },
  { f: k("pump1", -26), pos: [0.0, 2.35, 2.9], target: [0.5, 2.38, 0.05], fov: 40 },
  // round 1: low between the hands
  { f: k("pump1", 2), ...BETWEEN },
  { f: ROUNDS.win1 + 10, pos: [0.02, 1.4, 1.55], target: [0, 1.33, 0.18], fov: 42 },
  { f: k("hey", 4), pos: [0.1, 1.75, 3.8], target: [0.1, 1.55, 0], fov: 38 },
  // paper tell: on Mira's arm, a little high so the elbow moving out reads
  { f: k("arm", 2), pos: [-0.05, 1.65, 1.6], target: [0.32, 1.36, 0.2], fov: 40 },
  { f: k("elbowOut", 20), pos: [-0.1, 1.78, 1.55], target: [0.32, 1.4, 0.2], fov: 40 },
  { f: k("spread", 14), pos: [0.0, 1.58, 1.35], target: [0.26, 1.36, 0.2], fov: 40 },
  { f: k("pump2", 2), ...BETWEEN },
  { f: ROUNDS.win2 + 12, pos: [0.02, 1.4, 1.55], target: [0, 1.33, 0.18], fov: 42 },
  // rock tell: slow push on Mira's fist, following it up
  { f: k("drop", 8), pos: [-0.05, 1.5, 1.6], target: [0.3, 1.38, 0.22], fov: 40 },
  { f: k("rises", 22), pos: [-0.05, 1.6, 1.35], target: [0.3, 1.47, 0.22], fov: 40 },
  { f: k("pump3", -2), pos: [0.05, 1.85, 1.7], target: [0.04, 1.45, 0.18], fov: 42 },
  { f: ROUNDS.win3 + 14, pos: [0.04, 1.9, 1.9], target: [0.04, 1.46, 0.18], fov: 42 },
  // end: two-shot, then push in on Niko's bite
  { f: k("how", 8), pos: [0, 1.8, 4.2], target: [0, 1.6, 0], fov: 38 },
  { f: k("hands", -4), pos: [-0.05, 1.85, 3.4], target: [-0.2, 1.7, 0], fov: 38 },
  { f: FRAMES - 1, pos: [0.0, 1.9, 2.9], target: [-0.22, 1.82, 0], fov: 38 },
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

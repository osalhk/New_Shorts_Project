import { seeded } from "../../lib/anim";
import { sampleCharacter, type CharState } from "../../lib/rig";
import type { CharKey, Vec3 } from "../../lib/types";
import { nikoHands, theoHands, topMatch } from "./beats";
import { solveArm, type SolvedHand } from "./hands";
import { CS, F, FPS, NIKO, THEO, TOP } from "./layout";

/**
 * Acting: expression/pose keys, gaze, a "life" layer (breathing, head drift, eye saccades) and the
 * solved arms+hands. Pure function of the frame — shared by the picture and scripts/check-hands.ts.
 */
/* ---------------- cast ---------------- */
const look = (g: number): Vec3 => [0, TOP + 0.02, g < F("look") ? -0.04 : 0];
export const THEO_KEYS: CharKey[] = [
  { f: 0, x: THEO.pos[0], z: THEO.pos[2], face: THEO.face, pose: "sit", expr: "curious" },
  { f: F("one") + 4, expr: "intrigued", blend: 10 },
  { f: F("plus") + 10, expr: "thinking", blend: 12 },
  { f: F("square1") + 6, expr: "skeptical", blend: 10, nod: 14 },
  { f: F("grab") - 18, pose: "sitPinch", expr: "curious", blend: 12 },
  { f: F("corner") - 2, expr: "happy", blend: 8 },
  { f: F("corner") + 6, pose: "sit", expr: "smug", blend: 10 },
  { f: F("still") - 2, expr: "surprised", blend: 5 },
  { f: F("still") + 8, expr: "frustrated", blend: 10 },
  { f: F("back0") - 10, pose: "sitPinch", expr: "embarrassed", blend: 10 },
  { f: F("back") + 10, pose: "sit", expr: "thinking", blend: 12 },
  { f: F("look"), expr: "curious", blend: 14 },
  { f: F("slide") + 20, expr: "skeptical", blend: 16 },
  { f: F("gap") - 2, expr: "surprised", blend: 6 },
  { f: F("meet"), expr: "realization", blend: 10 },
  { f: F("yours") + 4, expr: "amazed", blend: 8 },
  { f: F("nobody") + 18, expr: "happy", blend: 12, nod: 22 },
  { f: F("big") + 10, expr: "embarrassed", blend: 14 },
];
export const NIKO_KEYS: CharKey[] = [
  { f: 0, x: NIKO.pos[0], z: NIKO.pos[2], face: NIKO.face, pose: "sitPinch", expr: "intrigued" },
  { f: F("one") + 18, pose: "sit", blend: 14 },
  { f: F("plus") - 4, expr: "explaining", blend: 10 },
  { f: F("plus") + 6, pose: "sitPresent", blend: 12 },
  { f: F("square1") + 4, expr: "intrigued", blend: 10 },
  { f: F("grab") - 10, pose: "sit", expr: "smug", blend: 12 },
  { f: F("corner") + 4, expr: "skeptical", blend: 10 },
  { f: F("still"), expr: "smug", blend: 8, nod: 16 },
  { f: F("back") + 6, expr: "intrigued", blend: 12 },
  { f: F("look") - 6, pose: "sitPinch", expr: "curious", blend: 18 },
  { f: F("slide"), expr: "thinking", blend: 12 },
  { f: F("settle") + 10, expr: "intrigued", blend: 12 },
  { f: F("yours") + 10, pose: "sit", expr: "happy", blend: 12 },
  { f: F("nobody") - 2, expr: "smug", blend: 10 },
  { f: F("big") + 2, expr: "intrigued", blend: 10, nod: 18 },
];
const NIKO_HEAD: Vec3 = [NIKO.pos[0] - 0.05, 1.12, NIKO.pos[2]];
const THEO_HEAD: Vec3 = [THEO.pos[0] + 0.03, 1.12, THEO.pos[2] + 0.05];
const theoGaze = (g: number): Vec3 => {
  if ((g > F("still") + 6 && g < F("back0") - 8) || (g > F("yours") + 14 && g < F("big") + 6)) return NIKO_HEAD; // "really?" / "no way"
  if (g > F("plus") + 12 && g < F("grab") - 22) return [0.05, TOP + 0.22, -0.05]; // thinking: eyes up over the puzzle
  if (g >= F("grab") - 16 && g < F("back") + 8) return topMatch(g).pos;
  return look(g);
};
const nikoGaze = (g: number, cam: Vec3): Vec3 => {
  if (g > F("one") + 14 && g < F("plus") - 2) return cam; // "just one"
  if (g > F("still") - 2 && g < F("back0")) return THEO_HEAD; // watches him fail
  if (g > F("yours") + 14 && g < F("nobody") + 4) return THEO_HEAD;
  if (g > F("nobody") + 4 && g < F("big") + 6) return cam; // delivers the punchline
  if (g >= F("grab") - 16 && g < F("back") + 8) return topMatch(g).pos;
  return look(g);
};


/* ---------------- life layer ---------------- */
/** small fixations that change every 0.6–1.6 s (eyes never lock dead-still on one point) */
const saccade = (seed: string, g: number): Vec3 => {
  const r = seeded(seed);
  let t = 0, prev: Vec3 = [0, 0, 0], cur: Vec3 = [0, 0, 0];
  while (t <= g) {
    prev = cur;
    cur = [(r() - 0.5) * 0.06, (r() - 0.5) * 0.035, (r() - 0.5) * 0.04];
    const next = t + 18 + Math.floor(r() * 30);
    if (g < next) {
      const u = Math.min(1, (g - t) / 3); // a saccade takes ~3 frames
      return [prev[0] + (cur[0] - prev[0]) * u, prev[1] + (cur[1] - prev[1]) * u, prev[2] + (cur[2] - prev[2]) * u];
    }
    t = next;
  }
  return cur;
};
const alive = (st: CharState, g: number, seed: number) => {
  const t = g / FPS;
  const breath = Math.sin(t * ((2 * Math.PI) / 3.6) + seed); // ~17 breaths/min
  st.pose = {
    ...st.pose,
    lean: st.pose.lean + 0.014 * breath,
    headPitch: st.pose.headPitch + 0.025 * Math.sin(t * 0.9 + seed * 2) + 0.008 * breath,
    headRoll: st.pose.headRoll + 0.03 * Math.sin(t * 0.55 + seed * 3),
    twist: st.pose.twist + 0.02 * Math.sin(t * 0.37 + seed),
  };
  st.expr = { ...st.expr, shrug: st.expr.shrug + 0.12 * (breath * 0.5 + 0.5) };
};
const offs = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export type Actor = { st: CharState; L: SolvedHand; R: SolvedHand };
export const actors = (g: number, camPos: Vec3): { theo: Actor; niko: Actor } => {
  const theo = sampleCharacter({ id: "theo", keys: THEO_KEYS }, g, FPS, "match");
  alive(theo, g, 0.7);
  theo.gaze = offs(theoGaze(g), saccade("theo-eyes", g));
  const niko = sampleCharacter({ id: "castNiko", keys: NIKO_KEYS }, g, FPS, "match");
  alive(niko, g, 2.1);
  niko.gaze = offs(nikoGaze(g, camPos), saccade("niko-eyes", g));
  const th = theoHands(g), nh = nikoHands(g);
  return {
    theo: { st: theo, L: solveArm(theo, CS, 1, th.L, true), R: solveArm(theo, CS, -1, th.R, false) },
    niko: { st: niko, L: solveArm(niko, CS, 1, nh.L, true), R: solveArm(niko, CS, -1, nh.R, false) },
  };
};

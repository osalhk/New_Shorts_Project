import { seeded } from "../../lib/anim";
import { sampleCharacter, type CharState } from "../../lib/rig";
import type { CharKey, Vec3 } from "../../lib/types";
import { leftHand, rightHand } from "./beats";
import { grip } from "./cloth";
import { keepAboveTable, solveArm, type HandXf, type SolvedHand } from "./hands";
import { AIR, CS, F, FA, FOLDER, FPS, SH, TOP } from "./layout";

/**
 * Acting: pose/expression keys, gaze, life layer (breathing, head drift, eye saccades) and the solved
 * arms + hands. Pure function of the frame — shared by the picture and scripts/check-hands.ts.
 * Reference face beats: focused while laying it down; curious on "imagine"; concentration on the grips;
 * surprise → amazed on the fold in the air (to camera); proud on the rectangle; "two" to camera.
 */
export const KEYS: CharKey[] = [
  { f: -40, x: FOLDER.pos[0], z: FOLDER.pos[2], face: FOLDER.face, pose: "sitPinch", expr: "thinking" },
  { f: F("land") - 6, pose: "sit", expr: "happy", blend: 10 },
  { f: F("imagine") + 2, expr: "curious", blend: 10 },
  { f: F("line1") - 14, pose: "sitReach", blend: 14 },
  { f: F("middle") + 6, expr: "intrigued", blend: 10 },
  { f: F("then") + 4, pose: "sit", blend: 14 },
  { f: F("line2") - 16, pose: "sitReach", expr: "thinking", blend: 14 },
  { f: F("edge1") + 4, expr: "explaining", blend: 10 },
  // "hmm?" — puzzled by the second line
  { f: F("hmm") - 3, expr: "confused", blend: 5 },
  { f: FA("pinch"), pose: "sitPinch", expr: "curious", blend: 12 },
  { f: F("pinchOn") + 2, expr: "thinking", blend: 10 },
  { f: F("gripOn") + 4, expr: "intrigued", blend: 10 },
  // "huh?" — which hand now?
  { f: F("huh") - 3, expr: "confused", blend: 5 },
  // the long reach over to the hem: lean in, concentrate
  { f: F("without") + 2, pose: "sitReach", expr: "thinking", blend: 14 },
  { f: F("grabOn") + 2, expr: "smug", blend: 10 },
  // uncross: sit up, lift
  // "wait… what?" — arms crossed, totally lost (peak confusion right before the magic)
  { f: F("wait") - 3, expr: "confused", blend: 5 },
  { f: F("wait") + 14, expr: "worried", blend: 8 },
  // v5: stay in the reach until the shirt actually rises (sitting up early pulled the hem hand out of reach, f787–807)
  { f: FA("uncross") - 2, expr: "curious", blend: 14 },
  { f: F("uncross") + 24, pose: "sit", blend: 20 },
  { f: F("folds") - 2, expr: "surprised", blend: 6 },
  { f: F("air") - 4, expr: "amazed", blend: 8 },
  { f: F("whoa") - 2, expr: "amazed", blend: 3, nod: 12 },
  // v3: keep the posture while the shirt is lowered (a pose blend during the lowering flipped the near-singular elbow, f938);
  // the face changes, the body settles once the sleeve is down
  { f: F("lay2") + 4, expr: "happy", blend: 14 },
  { f: F("sleeveDown") + 12, pose: "sitPinch", blend: 22 },
  { f: F("set") + 4, pose: "sitPinch", expr: "thinking", blend: 12 },
  { f: F("setDown") + 6, expr: "relieved", blend: 10 },
  { f: F("forms") + 10, pose: "sit", blend: 14 },
  { f: F("rectangle") + 2, expr: "smug", blend: 10, nod: 18 },
  { f: F("two") - 6, expr: "happy", blend: 8 },
  { f: F("seconds") + 4, nod: 20 },
];

const HEAD = (st: CharState): Vec3 => [st.pos[0], 1.0 * CS + 0.62 * CS + 0.1, st.pos[2]];
const shirtMid = (g: number): Vec3 => {
  const b = grip("B", g), c = grip("C", g);
  return [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2 - 0.08 * (g > F("uncross") && g < F("lay2") ? 1 : 0), (b[2] + c[2]) / 2];
};
const gaze = (g: number, cam: Vec3, hands: { L: Vec3; R: Vec3 }): Vec3 => {
  if (g < F("land")) return [0, TOP + 0.05, SH.Z0 + 0.18];
  if (g > F("air") - 2 && g < F("whoa") + 24) return cam; // "…in the air!" + "whoa!" — to the viewer
  if ((g > F("huh") - 2 && g < F("huh") + 16) || (g > F("wait") - 2 && g < F("wait") + 24)) return cam; // confused look to the viewer
  if (g > F("seconds") - 30) return cam; // "in two seconds" — to the viewer
  if (g > F("rectangle") - 4) return [0, TOP, AIR.Z + 0.06];
  if (g >= F("line1") - 8 && g < F("middle") + 4) return hands.R; // follows the tracing finger
  if (g >= F("line2") - 8 && g < F("edge1") + 4) return hands.L;
  if (g >= FA("crossOver") && g < F("grabOn") + 6) return hands.R;
  if (g >= FA("uncross") && g < F("setDown") + 6) return shirtMid(g);
  if (g >= FA("pinch") && g < F("pinchOn") + 10) return grip("B", g);
  if (g >= FA("grip") && g < F("gripOn") + 10) return grip("A", g);
  return [0, TOP + 0.02, SH.Z0 + SH.L / 2];
};

/* ---------------- life layer ---------------- */
const saccade = (seed: string, g: number): Vec3 => {
  const r = seeded(seed);
  let t = 0, prev: Vec3 = [0, 0, 0], cur: Vec3 = [0, 0, 0];
  while (t <= g) {
    prev = cur;
    cur = [(r() - 0.5) * 0.05, (r() - 0.5) * 0.03, (r() - 0.5) * 0.035];
    const next = t + 18 + Math.floor(r() * 30);
    if (g < next) {
      const u = Math.min(1, (g - t) / 3);
      return [prev[0] + (cur[0] - prev[0]) * u, prev[1] + (cur[1] - prev[1]) * u, prev[2] + (cur[2] - prev[2]) * u];
    }
    t = next;
  }
  return cur;
};
const alive = (st: CharState, g: number, seed: number) => {
  const t = g / FPS;
  const breath = Math.sin(t * ((2 * Math.PI) / 3.6) + seed);
  st.pose = {
    ...st.pose,
    lean: st.pose.lean + 0.014 * breath,
    headPitch: st.pose.headPitch + 0.025 * Math.sin(t * 0.9 + seed * 2) + 0.008 * breath,
    headRoll: st.pose.headRoll + 0.03 * Math.sin(t * 0.55 + seed * 3),
    twist: st.pose.twist + 0.02 * Math.sin(t * 0.37 + seed),
  };
  st.expr = { ...st.expr, shrug: st.expr.shrug + 0.12 * (breath * 0.5 + 0.5) };
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const offs = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** aim the payoff V-sign at the lens: yaw/pitch toward the camera from the hand */
const aimAt = (x: HandXf, cam: Vec3, w: number): HandXf => {
  if (w <= 0) return x;
  const d = [cam[0] - x.pos[0], cam[1] - x.pos[1], cam[2] - x.pos[2]];
  const yaw = Math.atan2(d[0], d[2]) + Math.PI; // fingers −z → point the BACK of the hand away from the lens, palm to camera
  const pitch = 1.25;
  return { ...x, yaw: x.yaw + (yaw - x.yaw) * w * 0.6, pitch: x.pitch + (pitch - x.pitch) * w };
};

export type Actor = { st: CharState; L: SolvedHand; R: SolvedHand };
export const actor = (g: number, camPos: Vec3): Actor => {
  const st = sampleCharacter({ id: "theo", keys: KEYS }, g, FPS, "shirt");
  alive(st, g, 0.7);
  // keep the big cartoon head out of the workspace: cap the forward lean (03 lesson; 04 hair covered the shirt at 0.3)
  st.pose = { ...st.pose, lean: Math.min(st.pose.lean, 0.17), headPitch: Math.min(st.pose.headPitch, 0.14) };
  // v3: while both hands hold the shirt up, surprise/amazement shows in the face, not as a torso recoil — a 0.14 recoil pulled
  // the shoulders back 5 cm and the front hand out of reach (f856–871 detach)
  const holding = clamp01((g - (F("uncross") + 20)) / 12) * clamp01((F("sleeveDown") + 40 - g) / 30);
  st.expr = { ...st.expr, recoil: st.expr.recoil * (1 - 0.85 * holding) };
  // v5: reaching across to the far hem, the torso turns toward it (right shoulder forward ~4 cm) — natural, and it keeps
  // the hem hand within reach after the table was lowered
  const reachC = clamp01((g - (F("grabOn") - 40)) / 24) * clamp01((F("uncross") + 40 - g) / 24);
  st.pose = { ...st.pose, twist: st.pose.twist + 0.16 * reachC * reachC * (3 - 2 * reachC) };
  const lh = aimAt(leftHand(g), camPos, Math.min(1, Math.max(0, (g - F("two") + 10) / 10)));
  const rh = rightHand(g);
  st.gaze = offs(gaze(g, camPos, { L: lh.pos, R: rh.pos }), saccade("theo-eyes-shirt", g));
  void HEAD;
  // v5: hands never sink into the table/shirt (fingertips stay on the surface)
  return { st, L: keepAboveTable(solveArm(st, CS, 1, lh, true), true), R: keepAboveTable(solveArm(st, CS, -1, rh, false), false) };
};

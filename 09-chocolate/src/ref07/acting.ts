/** Cast acting tracks (pure, no React → scripts/check-grip.ts can sample them). */
import { sampleCharacter } from "../../lib/rig";
import type { CharKey, CharacterId, Vec3 } from "../../lib/types";
import { bw, F, FPS, JO_SPOT, RAFI_BACK, RAFI_SPOT } from "./layout";

export const RAFI_HEAD: Vec3 = [RAFI_SPOT[0], 1.95, RAFI_SPOT[2]];
/* ---------------- cast acting ---------------- */
export const BAR_LOOK: Vec3 = bw(2, 3.5, 0.03);
const joKeys = (): CharKey[] => [
  { f: 0, x: JO_SPOT[0], z: JO_SPOT[2], face: -Math.PI / 2, pose: "idle", expr: "happy", gaze: "camera" },
  { f: F("cut") - 30, z: JO_SPOT[2] },
  { f: F("cut") - 4, z: JO_SPOT[2] + 0.24 },
  { f: F("again2") + 14, z: JO_SPOT[2] + 0.24 },
  { f: F("infinite") + 20, z: JO_SPOT[2] },
  { f: F("cut") - 14, pose: "cut", expr: "thinking", gaze: BAR_LOOK, blend: 10 },
  { f: F("extra") + 6, expr: "happy", gaze: "camera" },
  { f: F("again1") - 4, expr: "thinking", gaze: BAR_LOOK },
  { f: F("again2") + 8, pose: "idle", blend: 10 },
  { f: F("infinite"), expr: "smug", gaze: RAFI_HEAD },
  { f: F("notquite") - 2, expr: "explaining", gaze: "camera" },
  { f: F("shorter"), gaze: BAR_LOOK },
  { f: F("reveal"), expr: "smug", gaze: "camera" },
  // the ending strokes walk down the bar toward the camera: lean in and take a small step along the table (reach)
  { f: F("keep") - 16, z: JO_SPOT[2] },
  { f: F("keep") - 6, pose: "cut", expr: "thinking", gaze: BAR_LOOK, blend: 10 },
  { f: F("keep") + 30, z: JO_SPOT[2] + 0.24 },
  { f: F("nobar") + 2, z: JO_SPOT[2] + 0.24, pose: "idle", blend: 10 },
  { f: F("nobar") + 24, z: JO_SPOT[2] - 0.1 },
  { f: F("pile") - 10, expr: "happy", gaze: RAFI_HEAD },
  { f: F("end") - 8, gaze: "camera" },
];
const rafiKeys = (): CharKey[] => [
  { f: 0, x: RAFI_SPOT[0], z: RAFI_SPOT[2], face: 0, pose: "idle", expr: "intrigued", gaze: BAR_LOOK },
  { f: F("hook") + 30, gaze: "camera" },
  { f: F("watch") - 26, z: RAFI_SPOT[2] },
  { f: F("watch"), z: RAFI_BACK, expr: "curious", gaze: BAR_LOOK },
  { f: F("extra") - 2, expr: "surprised", blend: 4 },
  { f: F("extra") + 14, expr: "amazed" },
  { f: F("another"), expr: "happy" },
  { f: F("infinite") - 6, z: RAFI_BACK },
  { f: F("infinite") - 4, expr: "amazed", gaze: "camera" },
  { f: F("infinite") + 16, z: RAFI_SPOT[2] },
  { f: F("ooh") - 3, pose: "celebrate", expr: "amazed", blend: 6 },
  { f: F("notquite") - 4, pose: "idle", expr: "confused", gaze: [0.6, 1.95, 0.02], blend: 8 },
  { f: F("notquite") + 2, z: RAFI_SPOT[2] },
  { f: F("notquite") + 22, z: RAFI_BACK },
  { f: F("shorter") - 6, expr: "skeptical", gaze: BAR_LOOK },
  { f: F("reveal") - 2, expr: "realization", blend: 4 },
  { f: F("aww") - 2, expr: "worried", gaze: "camera", blend: 5 },
  { f: F("keep"), expr: "frustrated", gaze: BAR_LOOK },
  { f: F("pile") - 16, z: RAFI_BACK },
  { f: F("pile") + 6, z: RAFI_SPOT[2] },
  { f: F("pile") - 4, pose: "shrug", expr: "embarrassed", gaze: "camera", blend: 10 },
];
export const JK = joKeys(), RK = rafiKeys();
export const track = (id: CharacterId, keys: CharKey[], g: number) => sampleCharacter({ id, keys }, g, FPS, "chocolate");


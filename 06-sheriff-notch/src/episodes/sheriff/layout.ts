import type { Vec3 } from "../../lib/types";
import TL from "./timeline.json";

/**
 * World layout + timing. Units: metres, y up. Each location is its own set at a different world origin
 * (far apart, fog hides the others); the camera glides inside a location and a 2D wipe covers each jump.
 * Every frame comes from timeline.json (measured words → cues), shared with the audio mix.
 */
export const FPS = 30;
export const FRAMES = TL.durationInFrames as number;
const EV = TL.events as Record<string, { contact: number; anticip: number }>;
export const F = (k: string) => {
  const e = EV[k];
  if (!e) throw new Error(`missing cue ${k}`);
  return e.contact;
};
const WORDS = TL.words as { n: string; startFrame: number; endFrame: number }[];
/** start frame of the occ-th spoken word n */
export const Wd = (n: string, occ = 1) => {
  let k = 0;
  const w = WORDS.find((x) => x.n === n && ++k === occ);
  if (!w) throw new Error(`missing word ${n}#${occ}`);
  return w.startFrame;
};
export const WdEnd = (n: string, occ = 1) => {
  let k = 0;
  const w = WORDS.find((x) => x.n === n && ++k === occ);
  if (!w) throw new Error(`missing word ${n}#${occ}`);
  return w.endFrame;
};

/* ---- locations (world origins) ---- */
export const FARM: Vec3 = [0, 0, 0];
export const COURT: Vec3 = [60, 0, 0];
export const VAULT: Vec3 = [120, 0, 0];
export const CELLAR: Vec3 = [180, 0, 0];
export const RIVER: Vec3 = [240, 0, 0];

/** scene windows [start, end) in frames; a wipe is centred on each boundary */
export const SCENES = {
  farm: [0, Wd("so", 1) - 4],
  court: [Wd("so", 1) - 4, F("england") - 6],
  vault: [F("england") - 6, Wd("then") - 6],
  cellar: [Wd("then") - 6, Wd("by") - 6],
  river: [Wd("by") - 6, FRAMES],
} as const;
export type SceneId = keyof typeof SCENES;
export const sceneAt = (g: number): SceneId => {
  for (const k of Object.keys(SCENES) as SceneId[]) if (g >= SCENES[k][0] && g < SCENES[k][1]) return k;
  return "river";
};
export const WIPE = 9; // half-length of a wipe in frames

/* ---- the tally stick (stands upright along local y; split plane ≈ x = zig(y)) ---- */
export const STICK = { len: 0.46, w: 0.075, d: 0.05 };
/** jagged split line: x offset of the crack at height y (local, y ∈ [-len/2, len/2]) */
export const zig = (y: number, seed = 0) => {
  const u = y / STICK.len;
  return 0.011 * Math.sin(u * 37 + seed) + 0.007 * Math.sin(u * 83 + 1.3 + seed * 2) + 0.004 * Math.sign(Math.sin(u * 61 + seed));
};
/** heights of the 12 real notches (local y) and the 3 fake ones the sheriff added (on his half only) */
export const NOTCH_Y = Array.from({ length: 12 }, (_, i) => -0.17 + i * 0.026);
export const FAKE_Y = [0.152, 0.175, 0.198];

/* ---- farm staging ---- */
export const STUMP: Vec3 = [-0.55, 0, 0.6];
export const STUMP_TOP = 0.85;
export const FIRE: Vec3 = [0.55, 0, 0.9];
export const HORSE_SPOT: Vec3 = [1.45, 0, -0.1];

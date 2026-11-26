import type { Vec3 } from "../../lib/types";
import TL from "./timeline.json";

/**
 * World layout + timing. Units: metres, y up. One continuous kitchen scene; every frame comes from
 * timeline.json (measured words → cues), shared with the audio mix.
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

/* ---- table + bar ---- */
/** standing cast is ~2.3 m tall → workbench-height table (06 learning: 0.85 m) */
export const TABLE = { top: 0.85, x0: -0.45, x1: 0.42, z0: -0.55, z1: 0.45 };
/** one chocolate square = 7 cm (bar 4 × 6 = 28 × 42 cm, a toy-sized bar the cast can handle) */
export const CELL = 0.07;
export const SLAB = 0.014; // base slab height
export const PILLOW = 0.014; // raised square height on top of the slab
/** bar-space (u right, v up the screen) → world. u = 0..4 columns, v = 0..6 rows; v up = world −z */
export const BAR0: Vec3 = [-0.1, TABLE.top, 3 * CELL];
export const bw = (u: number, v: number, y = 0): Vec3 => [BAR0[0] + u * CELL, TABLE.top + y, BAR0[2] - v * CELL];

/* ---- cast spots ---- */
export const JO_SPOT: Vec3 = [0.6, 0, 0.02];
export const RAFI_SPOT: Vec3 = [-0.2, 0, -0.95]
/** Rafi steps back while the camera is top-down so he never pokes into the top of the frame */
export const RAFI_BACK = -1.35;;

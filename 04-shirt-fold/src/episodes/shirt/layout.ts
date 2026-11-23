import type { Vec3 } from "../../lib/types";
import TL from "./timeline.json";

/**
 * Shared world layout + timing. Units: metres, y up. The camera's home side is +z; the folder sits behind
 * the table at −z facing +z (its LEFT hand is on world +x). Kept free of React so node checks can load it.
 */
export const FPS = 30;
export const FRAMES = TL.durationInFrames as number;
const EV = TL.events as Record<string, { contact: number; anticip: number }>;
/** contact frame of a cue (from timeline.json — never typed by hand) */
export const F = (k: string) => {
  const e = EV[k];
  if (!e) throw new Error(`missing cue ${k}`);
  return e.contact;
};
/** anticipation frame of a cue (contact − lead) */
export const FA = (k: string) => EV[k].anticip;

/* ---- set (reference: sky-blue backdrop, light oak table) ---- */
export const SKY = "#2fb4ea";
export const SKY_TOP = "#1d9fe0";
export const TOP = 0.72; // table top height (high enough that the seated folder reaches the hem)
export const TABLE = { x0: -0.75, x1: 0.75, z0: -0.28, z1: 0.62 };

/* ---- cast: one folder, seated (cast scale sized so every grip point is within arm reach) ---- */
export const CS = 0.8;
export const FOLDER = { pos: [0, 0, -0.4] as Vec3, face: 0 };

/* ---- shirt (flat-lay coordinates: u across = world x, v from the shoulder line toward the hem = world +z) ---- */
export const SH = {
  W: 0.34, // body width
  L: 0.4, // shoulder line → hem
  S: 0.11, // sleeve length past the body
  /** where the flat shirt lies: shoulder line at z = Z0, centred on x = X0 */
  X0: 0,
  Z0: -0.24,
};
/** the imaginary vertical line "down from the shoulder" (character's left side, +x) */
export const UA = SH.W / 6;
/** the three grip points, flat-lay coords [u, v] */
export const PT = {
  A: [UA, 0.02] as [number, number], // shoulder
  B: [UA, SH.L / 2] as [number, number], // where the two lines cross
  C: [UA, SH.L - 0.01] as [number, number], // bottom edge
};
/** in the air: the held edge (B→C) runs along x at this height in the plane z = AIR_Z, centred on AIR_X */
export const AIR = { X: 0.02, Y: TOP + 0.44, Z: 0.0 };
/** hanging length below the held edge (from the line u = UA to the far sleeve tip) */
export const HANG = UA + SH.W / 2 + SH.S;

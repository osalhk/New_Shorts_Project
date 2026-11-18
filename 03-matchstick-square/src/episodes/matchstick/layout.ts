import type { Vec3 } from "../../lib/types";
import TL from "./timeline.json";

/** Shared world layout + timing. Units: metres, y up; the camera looks toward −z ("top" of the puzzle = −z). */
export const FPS = 30;
export const FRAMES = TL.durationInFrames as number;
const EV = TL.events as Record<string, { contact: number; anticip: number }>;
/** contact frame of a cue (from timeline.json — never typed by hand) */
export const F = (k: string) => {
  const e = EV[k];
  if (!e) throw new Error(`missing cue ${k}`);
  return e.contact;
};

/* ---- set ---- */
export const BG = "#0e1a20";
export const TOP = 0.62; // table top height (cast is scaled to CS)
export const TABLE = { x0: -0.55, x1: 0.55, z0: -0.5, z1: 0.48 };

/* ---- matches (chunky cartoon proportions so a one-width square reads at 9:16) ---- */
export const W = 0.024; // match width = height = side of the tiny square
export const LM = 0.28; // match length
export const MY = TOP + W / 2; // centre height of a match lying on the table
/** match pose: centre on the table plane + yaw (local +x = head end) */
export type MatchPose = { pos: Vec3; yaw: number };
export const LEFT0: MatchPose = { pos: [-W / 2 - LM / 2, MY, 0], yaw: Math.PI };
export const RIGHT0: MatchPose = { pos: [W / 2 + LM / 2, MY, 0], yaw: 0 };
export const TOP0: MatchPose = { pos: [0, MY, -W / 2 - LM / 2], yaw: Math.PI / 2 };
/** the bottom match starts pushed UP into the centre cell, so the plus looks solid */
export const BOTTOM0: MatchPose = { pos: [0, MY, -W / 2 + LM / 2], yaw: -Math.PI / 2 };
/** after the move: slid down by exactly one width → the centre cell is an empty W×W square */
export const BOTTOM1: MatchPose = { pos: [0, MY, W / 2 + LM / 2], yaw: -Math.PI / 2 };
/** the wrong try: top match laid against the LEFT arm's outer end (Theo's side, within his reach) → an "L" */
export const CORNER: MatchPose = { pos: [-(W / 2 + LM + W / 2), MY, -W / 2 - LM / 2], yaw: Math.PI / 2 };

/* ---- cast (seated, scaled so heads don't dwarf the puzzle) ---- */
export const CS = 0.7;
/** Theo (solver): behind the table, left of centre; faces the puzzle */
export const THEO = { pos: [-0.26, 0, -0.5] as Vec3, face: Math.atan2(0.26, 0.42) };
/** Niko (explainer): at the right end of the table facing across it — to the side of every front camera (LEARNINGS 13b) */
export const NIKO = { pos: [0.52, 0, 0.06] as Vec3, face: Math.atan2(-0.52, 0.02) };

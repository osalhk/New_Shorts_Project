/** 05 voxel shirt fold — world layout (metres; +y up; folder behind the table faces +z toward the camera). */
import TL from "./timeline.json";
export const FPS = 30;
export const FRAMES: number = TL.durationInFrames;
export const F = (k: string): number => {
  const e = (TL.events as Record<string, { contact: number }>)[k];
  if (!e) throw new Error(`cue ${k}`);
  return e.contact;
};
/** one pixel of every voxel texture (16 px per block → BLOCK 0.32 m) */
export const PX = 0.02;
export const BLOCK = 16 * PX;
export const TOP = 0.86; // table top
export const TABLE = { x0: -0.64, x1: 0.64, z0: -0.56, z1: 0.4 };
/** shirt: NU texels along hem→collar (world +x), NV across sleeve→sleeve (world +z) */
export const TEX = PX;
export const NU = 24, NV = 28;
export const T = 0.007; // cloth thickness
export const X0 = -12 * TEX + 0.04; // world x of the hem (u = 0); line A (u = 12) sits at x = 0.04
export const Z0 = -0.46; // world z of the near sleeve edge (v = 0)
export const UA = 12, VB = 8.5, VC = 19.5; // fold lines: A across the middle, B shoulder→hem (near), C (far)
export const RA = 0.0085, RB = 0.03; // crease radii (> stack thickness ⇒ layers can't cross)
export const BG = "#8fd3ff";
/**
 * Real-speed replay after the last line: real frames [r0, r1] replay picture frames [p0, p1] (pinch → laid flat).
 * Shared by the picture (Shirt.tsx) and the mix (scripts/audio/mix.ts): replayReal(pf) = real frame showing picture frame pf.
 */
export const REPLAY = { r0: F("end") + 8, r1: F("end") + 8 + 66, p0: F("pinch") - 8, p1: F("lay") + 6 };
export const replayPicture = (g: number) => REPLAY.p0 + ((g - REPLAY.r0) / (REPLAY.r1 - REPLAY.r0)) * (REPLAY.p1 - REPLAY.p0);
export const replayReal = (pf: number) => REPLAY.r0 + ((pf - REPLAY.p0) / (REPLAY.p1 - REPLAY.p0)) * (REPLAY.r1 - REPLAY.r0);

import { clamp, easeInOut, easeOut, lerp3 } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { BOTTOM0, BOTTOM1, CORNER, F, MY, TOP0, W, type MatchPose } from "./layout";

/** eased progress of frame g through [a,b] (clamped) */
export const p = (g: number, a: number, b: number, ease = easeInOut) => ease((g - a) / Math.max(1, b - a));
/** blend weight for a job over [a,b] with r frames of ease in/out */
export const win = (g: number, a: number, b: number, r = 8) => easeInOut(clamp((g - a) / r)) * easeInOut(clamp((b - g) / r));
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ------------------------------------------------------------------ */
/* Top match: lifted on "grab", set down at the corner on "corner",     */
/* slid back on "put it back".                                          */
/* ------------------------------------------------------------------ */
const G0 = F("grab"), G1 = F("grab") + 10; // pinch → lift
const C1 = F("corner"); // touch-down (place sfx)
const R0 = F("back0") + 2, R1 = F("back"); // slide back (slideBack sfx at the end)
export const topMatch = (g: number): MatchPose => {
  if (g < G0) return TOP0;
  if (g < G1) return { pos: add(TOP0.pos, [0, 0.09 * p(g, G0, G1, easeOut), 0]), yaw: TOP0.yaw };
  if (g < C1) {
    const u = p(g, G1, C1);
    const pos = lerp3(add(TOP0.pos, [0, 0.09, 0]), CORNER.pos, u);
    pos[1] = MY + 0.09 * (1 - u * u) + Math.sin(u * Math.PI) * 0.03;
    return { pos, yaw: TOP0.yaw };
  }
  if (g < R0) return CORNER;
  return { pos: lerp3(CORNER.pos, TOP0.pos, p(g, R0, R1)), yaw: TOP0.yaw };
};

/* ------------------------------------------------------------------ */
/* Bottom match: the one real move — slow slide down by one width       */
/* ------------------------------------------------------------------ */
const S0 = F("slide") - 3, S1 = F("settle");
export const bottomSlide = (g: number) => p(g, S0, S1, (x) => { const c = clamp(x); return c * c * (3 - 2 * c); });
export const bottomMatch = (g: number): MatchPose => ({ pos: lerp3(BOTTOM0.pos, BOTTOM1.pos, bottomSlide(g)), yaw: BOTTOM0.yaw });

/* ------------------------------------------------------------------ */
/* Hands (world IK targets)                                             */
/* ------------------------------------------------------------------ */
export type Hand = { a: Vec3 | null; b: Vec3 | null; u: number };
const REST: Hand = { a: null, b: null, u: 0 };
const job = (pt: Vec3, w: number): Hand => (w > 0.001 ? { a: null, b: pt, u: w } : REST);
const HAND_UP = 0.055; // box hand centre above the touch point

/** Theo: grabs the top match, carries it, lets go; later slides it back */
export const theoHand = (g: number): Hand => {
  const carry = win(g, G0 - 14, C1 + 10, 10);
  if (carry > 0) return job(add(topMatch(g).pos, [0, HAND_UP, 0.02]), carry);
  const back = win(g, R0 - 12, R1 + 8, 10);
  if (back > 0) return job(add(topMatch(g).pos, [0, HAND_UP, 0.02]), back);
  return REST;
};

/** Niko: taps the table beside the crossing on "one"; pinches the bottom match near its head and pulls it down */
const TAP: Vec3 = [0.17, MY, 0.08];
export const nikoHand = (g: number): Hand => {
  const t = F("one");
  const tap = win(g, t - 16, t + 16, 10);
  if (tap > 0) {
    const bob = g < t ? 0.035 * (1 - p(g, t - 8, t, (x) => clamp(x) * clamp(x))) : 0.035 * p(g, t, t + 8, easeOut);
    return job(add(TAP, [0, HAND_UP - W / 2 + bob, 0]), tap);
  }
  const slide = win(g, S0 - 16, S1 + 14, 12);
  if (slide > 0) {
    const m = bottomMatch(g);
    // pinch near the head end (out of the macro frame, which looks at the centre)
    return job(add(m.pos, [0.012, HAND_UP, 0.03]), slide);
  }
  return REST;
};

/* ------------------------------------------------------------------ */
/* Overlay opacities / draw progress                                    */
/* ------------------------------------------------------------------ */
/** cyan trace of the plus on "plus" */
export const plusDraw = (g: number) => p(g, F("plus") - 2, F("plus") + 10, easeOut);
export const plusO = (g: number) => clamp((g - (F("plus") - 2)) / 4) * (1 - clamp((g - (F("grab") - 20)) / 10));
/** the big square most people imagine (dashed gold) on "square" */
export const targetO = (g: number) => clamp((g - F("square1")) / 8) * (1 - clamp((g - (F("grab") - 10)) / 10)) * 0.8;
/** the two missing sides of the corner attempt on "still" */
export const missingO = (g: number) => clamp((g - F("still")) / 6) * (1 - clamp((g - (F("back0") + 4)) / 8));
export const missingDraw = (g: number) => p(g, F("still"), F("still") + 12, easeOut);
/** the tiny square: edges draw one after another on "gap", inner ends glow; holds to the end */
export const tinyEdge = (g: number, k: number) => p(g, F("gap") + k * 4, F("gap") + k * 4 + 8, easeOut);
export const tinyO = (g: number) => clamp((g - F("gap")) / 4);
export const innerGlow = (g: number) => clamp((g - (F("gap") + 18)) / 8) * (0.55 + 0.45 * Math.sin(Math.max(0, g - F("gap")) * 0.18) ** 2);

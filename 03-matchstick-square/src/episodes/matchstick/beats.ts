import { clamp, easeInOut, easeOut, lerp3 } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { HK, local, mixPose, P, placeTip, track, yawTo, type HandXf } from "./hands";
import { BOTTOM0, BOTTOM1, CORNER, F, MY, NIKO, THEO, TOP0, W, type MatchPose } from "./layout";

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
/* Hands: detailed MacroHands (coin-toss rig), keyed to the cues        */
/* ------------------------------------------------------------------ */
const TOPY = MY + W / 2; // top face of a match
const TABLE_Y = MY - W / 2 + 0.27 * HK * 0.5 + 0.002; // palm resting on the table
const rest = (c: typeof THEO, side: 1 | -1, inward = 0.35): HandXf => local(c, [0.24 * side, TABLE_Y, 0.24], { yawOff: -side * inward, pitch: -0.04, pose: P.relaxed });
const TAP: Vec3 = [0.095, MY - W / 2, 0.06];

/** Theo — right hand does the wrong try, both hands shrug / react */
const tR_REST = rest(THEO, -1), tL_REST = rest(THEO, 1);
/** fingertips on the table, hand arched, ready to drum */
const tL_DRUM = local(THEO, [0.2, MY - W / 2 + 0.035, 0.3], { yawOff: -0.4, pitch: -0.35, pose: P.drum });
const theoPinch = (g: number, closed: number, lift = 0): HandXf =>
  placeTip(add(topMatch(g).pos, [0.0, W / 2 + 0.003 + lift, 0.004]), { yaw: yawTo(THEO.pos, TOP0.pos) - 0.25, pitch: -0.85, roll: -0.15, pose: mixPose(P.pinch, P.pinchClosed, closed) }, false);
const theoSlideBack = (g: number, lift = 0): HandXf =>
  placeTip(add(topMatch(g).pos, [0.02, W / 2 + 0.004 + lift, 0.03]), { yaw: yawTo(THEO.pos, CORNER.pos) - 0.15, pitch: -0.7, pose: P.touch }, false);
const CHIN = local(THEO, [-0.04, 0.99, 0.3], { yawOff: 0.35, pitch: 1.05, roll: -0.3, pose: P.chin });
const SHRUG = (side: 1 | -1) => local(THEO, [0.3 * side, 0.83, 0.32], { yawOff: -side * 0.75, pitch: 0.12, roll: Math.PI, pose: P.open });
const WHOA = (side: 1 | -1) => local(THEO, [0.22 * side, 0.93, 0.36], { yawOff: -side * 0.25, pitch: 1.25, roll: 0, pose: P.open });
export const theoHands = (g: number): { L: HandXf; R: HandXf } => {
  const R = track(
    [
      [F("plus") + 6, tR_REST],
      [F("plus") + 22, CHIN],
      [F("grab") - 22, CHIN],
      [F("grab") - 6, (f) => theoPinch(f, 0, 0.03)],
      [F("grab"), (f) => theoPinch(f, 1)],
      [F("corner"), (f) => theoPinch(f, 1)],
      [F("corner") + 8, (f) => theoPinch(f, 0, 0.035)],
      [F("still") + 4, SHRUG(-1)],
      [F("back0") - 14, SHRUG(-1)],
      [F("back0") - 2, (f) => theoSlideBack(f)],
      [F("back"), (f) => theoSlideBack(f)],
      [F("back") + 10, (f) => theoSlideBack(f, 0.04)],
      [F("back") + 26, tR_REST],
      [F("yours") + 4, tR_REST],
      [F("yours") + 14, WHOA(-1)],
      [F("nobody") + 20, WHOA(-1)],
      [F("nobody") + 36, tR_REST],
    ],
    g,
  );
  const L = track(
    [
      [F("plus") + 14, tL_REST],
      [F("plus") + 26, tL_DRUM],
      [F("grab") - 16, tL_DRUM],
      [F("still"), tL_REST],
      [F("still") + 8, SHRUG(1)],
      [F("back0") - 12, SHRUG(1)],
      [F("back0") + 6, tL_REST],
      [F("yours") + 6, tL_REST],
      [F("yours") + 16, WHOA(1)],
      [F("nobody") + 18, WHOA(1)],
      [F("nobody") + 34, tL_REST],
    ],
    g,
  );
  // finger drum roll (pinky → index, ~3.3 Hz) while he's stuck thinking — layered on after smoothing
  const dw = clamp((g - (F("plus") + 26)) / 8) * clamp((F("grab") - 16 - g) / 8);
  if (dw > 0) {
    const ph = (g / 9) * Math.PI * 2;
    const lift = (o: number) => 0.45 * Math.max(0, Math.sin(ph - o)) ** 2 * dw;
    L.pose = { ...L.pose, pinky: L.pose.pinky - lift(0), ring: L.pose.ring - lift(0.7), middle: L.pose.middle - lift(1.4), index: L.pose.index - lift(2.1) };
  }
  return { L, R };
};

/** Niko — left hand (camera side) taps, counts "one", presents, points, and pulls the bottom match */
const nL_REST = rest(NIKO, 1), nR_REST = rest(NIKO, -1);
const nikoTap = (lift: number): HandXf => placeTip(add(TAP, [0, lift, 0]), { yaw: yawTo(NIKO.pos, TAP) + 0.2, pitch: -0.75, pose: P.point }, true);
/** "one" raised over the table edge, palm toward the camera so the finger reads */
const ONE: HandXf = { pos: [0.13, 0.7, 0.1], yaw: 0.15, pitch: 0.85, roll: 0.1, pose: P.one }; // index aligned with screen-up for the el≈48° hook camera
const PRESENT = local(NIKO, [0.1, 0.69, 0.48], { yawOff: -0.35, pitch: -0.1, roll: Math.PI, pose: P.open });
const AIM: Vec3 = [0.07, TOPY + 0.05, 0.07];
const POINT_C = placeTip(AIM, { yaw: yawTo(NIKO.pos, [0, 0, 0]) + 0.25, pitch: -0.55, pose: P.point }, true);
const nikoTouch = (g: number, lift = 0): HandXf =>
  placeTip(add(bottomMatch(g).pos, [0, W / 2 + 0.003 + lift, 0.035]), { yaw: yawTo(NIKO.pos, BOTTOM0.pos) + 0.35, pitch: -0.62, pose: P.touch }, true);
const TINY = local(NIKO, [0.12, 0.92, 0.45], { yawOff: 1.3, pitch: 1.0, roll: 0.3, pose: P.tiny });
/** fingertip traces the plus a few cm above it, in step with the cyan line (right arm end → past the centre) */
const traceAt = (u: number): HandXf => {
  const x = 0.22 - 0.3 * u; // from his side toward the centre (the far arm is out of his reach)
  return placeTip([x, TOPY + 0.045, 0.02], { yaw: yawTo(NIKO.pos, [x, 0, 0]) + 0.2, pitch: -0.5, pose: P.point }, true);
};
/** palm-up offering toward Theo: "go on, try it" */
const OFFER = local(NIKO, [0.02, 0.72, 0.5], { yawOff: -0.7, pitch: 0.05, roll: Math.PI, pose: P.offer });
/** hover beside the tiny square, pointing at it without covering it */
const POINT_SQ = placeTip([0.045, TOPY + 0.03, 0.04], { yaw: yawTo(NIKO.pos, [0, 0, 0]) + 0.35, pitch: -0.35, pose: P.point }, true);
/** crisp tap bob added after smoothing (a smoothed tap turns into mush): two quick taps on "one" */
const tapBob = (g: number) => {
  const t = F("one");
  const bump = (c: number, w: number) => Math.max(0, 1 - Math.abs(g - c) / w);
  return 0.028 * (1 - bump(t, 3)) * bump(t + 1, 9) + 0.022 * (1 - bump(t + 8, 3)) * bump(t + 8, 7);
};
export const nikoHands = (g: number): { L: HandXf; R: HandXf } => {
  const t = F("one"), pl = F("plus");
  const L = track(
    [
      [t - 20, nL_REST],
      [t - 6, nikoTap(0.03)],
      [t, nikoTap(0)],
      [t + 12, nikoTap(0)],
      [t + 30, ONE],
      [pl - 12, ONE],
      [pl - 2, traceAt(0)],
      [pl + 14, traceAt(1)],
      [pl + 26, PRESENT],
      [F("square1") + 26, PRESENT],
      [F("grab") - 18, OFFER],
      [F("grab") + 14, OFFER],
      [F("corner0") + 6, nL_REST],
      [F("look") - 10, nL_REST],
      [F("look") + 10, POINT_C],
      [F("center") - 16, POINT_C],
      [F("center") - 2, (f) => nikoTouch(f, 0.03)],
      [F("slide") - 4, (f) => nikoTouch(f)],
      [F("settle") + 4, (f) => nikoTouch(f)],
      [F("settle") + 14, (f) => nikoTouch(f, 0.035)],
      [F("gap") + 6, nL_REST],
      [F("yours") - 14, nL_REST],
      [F("yours") - 2, POINT_SQ],
      [F("yours") + 16, POINT_SQ],
      [F("nobody") - 2, nL_REST],
      [F("nobody") + 12, TINY],
      [F("big") + 8, TINY],
      [F("big") + 26, nL_REST],
    ],
    g,
  );
  const b = tapBob(g);
  if (b > 0) { L.pos = [L.pos[0], L.pos[1] + b, L.pos[2]]; if (L.tip) L.tip = [L.tip[0], L.tip[1] + b, L.tip[2]]; }
  return { L, R: track([[0, nR_REST]], g) };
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

/**
 * The infinite-chocolate trick as honest geometry (docs/plan.md):
 * bar W = 4 × H; diagonal D(u) = y0 − u/4 across the full width; vertical cut at u = 3 above D.
 *   A = {0 ≤ u ≤ 3, v ≥ D}  slides +1 right and −¼ down along D
 *   B = {3 ≤ u ≤ 4, v ≥ D}  moves −3 left and +¾ up (arcs above A)
 *   C = {v ≤ D}             stays
 * → the left column sticks up exactly 1 square above the new top H − ¼; it is snapped off as the "free" square.
 * Every frame is a pure function of g.
 */
import { clamp, easeInOut, easeOut, lerp } from "../../lib/anim";
import * as THREE from "three";
import { BAR0, CELL, F, FRAMES, TABLE } from "./layout";

export type P2 = [number, number];
export type Piece = {
  key: string;
  /** convex polygon (CCW) in piece-local bar units */
  poly: P2[];
  /** grid row height (1 = the original squares; < 1 after a round: the "same" grid, each row a bit shorter) */
  rh: number;
  /** offset in bar units + lift (m) */
  du: number;
  dv: number;
  lift: number;
  /** highlight 0..1 (rim glow) */
  glow?: number;
  /** 0..1 opacity (ghost) */
  op?: number;
  /** grid origin (v) for the rows; default 0 */
  v0?: number;
};

const W = 4;
export const D = (H: number) => {
  const y0 = H * 0.58;
  return (u: number) => y0 - u / 4;
};
export const piecesOf = (H: number, rh: number, tag: string) => {
  const d = D(H);
  const A: P2[] = [[0, d(0)], [3, d(3)], [3, H], [0, H]];
  const Bp: P2[] = [[3, d(3)], [4, d(4)], [4, H], [3, H]];
  const C: P2[] = [[0, 0], [W, 0], [W, d(4)], [0, d(0)]];
  // B splits at the new bar top (H − ¼ in bar space = H − 1 in B-local space after its +¾ lift)
  const Blow: P2[] = [[3, d(3)], [4, d(4)], [4, H - 1], [3, H - 1]];
  const Btop: P2[] = [[3, H - 1], [4, H - 1], [4, H], [3, H]];
  return { A: { key: `${tag}A`, poly: A, rh }, B: { key: `${tag}B`, poly: Bp, rh }, Blow: { key: `${tag}Bl`, poly: Blow, rh }, Btop: { key: `${tag}Bt`, poly: Btop, rh: 1, v0: H - 1 }, C: { key: `${tag}C`, poly: C, rh } };
};

/** extra-square slots above the bar (bar units: lower-left corner) */
export const SLOT = (k: number): P2 => [0.15 + k * 1.3, 6.45];

/** one round of the trick, progress clocks given in frames */
type Round = { H: number; rh: number; cut1: number; cut2: number; swapA: number; swapB: number; close: number; snap: number; fly: number; slot: number };

export const ROUNDS = (): Round[] => {
  const r1: Round = {
    H: 6, rh: 1, cut1: F("cutDiag"), cut2: F("cutVert"), swapA: F("swap") - 2, swapB: F("push") - 6, close: F("together"),
    snap: F("extra"), fly: F("extra") + 18, slot: 0,
  };
  const a1 = F("again1"), s2 = F("another"), a2 = F("again2") - 10, s3 = F("again2") + 4;
  const fast = (st: number, sn: number, H: number, slot: number): Round => ({
    H, rh: H / 6, cut1: st + 2, cut2: st + 5, swapA: st + 6, swapB: sn - 7, close: sn - 4, snap: sn, fly: sn + 12, slot,
  });
  return [r1, fast(a1 - 2, s2, 5.75, 1), fast(a2, s3, 5.5, 2)];
};

export type KnifeState = { tip: P2; heel: P2; y: number; show: number } | null;

export type TrickState = {
  pieces: Piece[];
  knife: KnifeState;
  cutLines: { a: P2; b: P2; o: number }[];
  /** bar height now (the visible bar, without the snapped squares) */
  H: number;
  ghost: number; // ghost outline of the original 6-row bar
  ghostDu: number; // ghost slides beside the bar for the comparison
  gapGlow: number;
  rowFlash: number; // 0..6 row index being flashed (grid beat), −1 none
  pile: number; // squares in the pile (ending)
  slivers: number; // 0..1 slivers fly into the gap
  sliverCut: number; // 0..1 lines splitting the extras into slivers
  extrasOnBar: number; // number of extra squares sitting in their slots
  round: number;
  snapGlow: number;
};

const ease = (g: number, a: number, b: number) => easeInOut(clamp((g - a) / Math.max(1, b - a)));

export const trickAt = (g: number): TrickState => {
  const R = ROUNDS();
  const st: TrickState = {
    pieces: [], knife: null, cutLines: [], H: 6, ghost: 0, ghostDu: 0, gapGlow: 0, rowFlash: -1, pile: 0, slivers: 0, sliverCut: 0,
    extrasOnBar: 0, round: 0, snapGlow: 0,
  };
  // which round are we in: a round owns [its cut1 − 12, next round's cut1 − 12)
  let ri = -1;
  for (let i = 0; i < R.length; i++) if (g >= R[i].cut1 - 14) ri = i;
  const extras: Piece[] = [];
  const doneRounds = ri < 0 ? 0 : ri; // rounds fully finished before the current one
  for (let k = 0; k < doneRounds; k++) {
    const r = R[k];
    const p = piecesOf(r.H, r.rh, `x${k}`).Btop;
    const [su, sv] = SLOT(r.slot);
    extras.push({ ...p, key: `extra${k}`, du: su - 3, dv: sv - (r.H - 1), lift: 0 });
  }
  if (ri < 0) {
    // the whole bar
    st.pieces.push({ key: "whole", poly: [[0, 0], [4, 0], [4, 6], [0, 6]], rh: 1, du: 0, dv: 0, lift: 0 });
  } else {
    const r = R[ri];
    const P = piecesOf(r.H, r.rh, `r${ri}`);
    const d = D(r.H);
    // knife strokes (diagonal, then vertical), each: in → down (contact) → up
    const stroke = (c: number, len = 10) => clamp(1 - Math.abs(g - c) / len);
    const k1 = stroke(r.cut1, ri ? 3 : 10), k2 = stroke(r.cut2, ri ? 3 : 10);
    const cut1 = g >= r.cut1 ? 1 : 0, cut2 = g >= r.cut2 ? 1 : 0;
    if (k1 > 0 && g <= r.cut1 + 10) st.knife = { tip: [-0.5, d(-0.5)], heel: [4.4, d(4.4)], y: 0.09 * (1 - easeOut(k1)), show: 1 };
    else if (k2 > 0) st.knife = { tip: [3, d(3) - 0.4], heel: [3, r.H + 0.5], y: 0.09 * (1 - easeOut(k2)), show: 1 };
    if (cut1 && g < r.close) st.cutLines.push({ a: [0, d(0)], b: [4, d(4)], o: 1 });
    if (cut2 && g < r.close) st.cutLines.push({ a: [3, d(3)], b: [3, r.H], o: 1 });
    // separate a little after the cuts (shows 3 pieces), close on "together"
    const sep = cut2 ? ease(g, r.cut2 + 2, r.cut2 + (ri ? 4 : 14)) * (1 - ease(g, r.close - (ri ? 3 : 14), r.close)) : 0;
    // A slides along the diagonal: +1 right, −¼ down; B lifts, arcs over A to the left column, +¾ up
    const uA = ease(g, r.swapA + (ri ? 1 : 6), r.swapB - (ri ? 0 : 4));
    const uB = ease(g, r.swapA, r.swapB);
    const liftB = 0.05 * Math.sin(Math.PI * clamp((g - r.swapA) / Math.max(1, r.swapB - r.swapA)));
    const sx = 0.18 * sep; // separation in bar units
    st.pieces.push({ ...P.C, du: 0, dv: -sx, lift: 0 });
    st.pieces.push({ ...P.A, du: 1 * uA - sx * 0.3, dv: -0.25 * uA + sx, lift: 0.004 * uA * (1 - uA) * 4 });
    const bdu = -3 * uB + sx, bdv = 0.75 * uB + sx;
    // after the snap the top square of B flies to its slot
    const snapped = g >= r.snap;
    st.snapGlow = g >= r.close && g < r.snap + 4 ? clamp((g - r.close) / 8) * clamp((r.snap + 4 - g) / 4) : 0;
    if (!snapped && g < r.close) {
      st.pieces.push({ ...P.B, du: bdu, dv: bdv, lift: liftB });
    } else if (!snapped) {
      // settled: the square that sticks up glows before the snap
      st.pieces.push({ ...P.Blow, du: bdu, dv: bdv, lift: 0 });
      st.pieces.push({ ...P.Btop, du: bdu, dv: bdv, lift: 0, glow: st.snapGlow });
    } else {
      st.pieces.push({ ...P.Blow, du: bdu, dv: bdv, lift: 0 });
      const fu = ease(g, r.snap + 1, r.fly);
      const [su, sv] = SLOT(r.slot);
      const from: P2 = [bdu, bdv + 0.0], to: P2 = [su - 3, sv - (r.H - 1)];
      extras.push({ ...P.Btop, key: `extra${ri}`, du: lerp(from[0], to[0], fu), dv: lerp(from[1], to[1], fu), lift: 0.06 * Math.sin(Math.PI * fu) });
    }
    // snap: a short knife stroke along the new top line
    const ks = stroke(r.snap, ri ? 3 : 8);
    if (ks > 0 && g <= r.snap + (ri ? 3 : 8)) st.knife = { tip: [-0.6, r.H - 0.25 + 0.04], heel: [4.3, r.H - 0.25 + 0.04], y: 0.08 * (1 - easeOut(ks)), show: 1 };
    st.round = ri + 1;
    st.H = g >= r.close ? r.H - 0.25 : r.H;
  }
  // the next round starts from a fresh grid (each row a bit shorter): a quick sheen hides the regrid
  for (let i = 1; i < R.length; i++) {
    const sw = R[i].cut1 - 14;
    const gl = clamp(1 - Math.abs(g - sw) / 3) * 0.3;
    if (gl > 0) st.pieces.forEach((p) => { p.glow = Math.max(p.glow ?? 0, gl); });
  }
  st.extrasOnBar = extras.length;
  st.pieces.push(...extras);
  return st;
};

/** after the third round the bar is a plain 4 × 5.25 rectangle (same 6-row grid, shorter rows) */
export const H_FINAL = 5.25;

/* ---------------- reveal + ending (after the last round) ---------------- */
export const revealAt = (g: number) => {
  const nq = F("notquite"), sh = F("shorter"), grid = F("grid"), same = F("same"), miss = F("missing"), ex = F("exactly");
  const rev = F("reveal"), keep = F("keep"), nobar = F("nobar"), pile = F("pile");
  const ghost = clamp((g - (nq + 14)) / 10) * (1 - clamp((g - (keep + 6)) / 8));
  // ghost slides beside the bar for "the grid fools your eyes" and back for "missing"
  const ghostDu = -4.5 * ease(g, grid - 6, grid + 12) * (1 - ease(g, miss - 14, miss + 4));
  const gapGlow = clamp((g - (sh - 4)) / 6) * (1 - ease(g, grid - 6, grid + 4)) + clamp((g - miss) / 8) * (1 - clamp((g - (rev + 2)) / 4));
  const rowFlash = g >= grid + 12 && g < same + 22 ? Math.floor(((g - (grid + 12)) / (same + 22 - (grid + 12))) * 6) : -1;
  const sliverCut = ease(g, ex - 4, ex + 10);
  const slivers = ease(g, rev - 16, rev);
  // ending: the bar shrinks to nothing while the squares pile up (24 in total)
  const shrink = ease(g, keep + 2, nobar);
  const H = lerp(H_FINAL, 0, shrink);
  const pileN = g < keep ? 0 : Math.min(24, Math.round(3 + (H_FINAL - H) * 4));
  void pile;
  return { ghost, ghostDu, gapGlow, rowFlash, sliverCut, slivers, H, pileN, shrink };
};
export const LAST_ROUND_END = () => F("again2") + 20;
export const ENDING = () => F("keep");
void FRAMES;

/* ---------------- the knife: eased keys between a rest pose and every stroke ---------------- */
export type KnifePose = { tip: P2; heel: P2; y: number };
const REST: KnifePose = { tip: [4.4, 3.5], heel: [6.4, 3.5], y: 0.12 };
/** stroke contact frames of the ending (bar loses ¾ row = 3 squares per stroke) */
export const endStrokes = () => {
  const a = F("keep") + 8, b = F("nobar");
  const n = Math.round(H_FINAL / 0.75); // 7
  return Array.from({ length: n }, (_, i) => Math.round(a + ((b - a) * i) / (n - 1)));
};
export const endH = (g: number) => {
  const st = endStrokes();
  const done = st.filter((f) => g >= f).length;
  return Math.max(0, H_FINAL - 0.75 * done);
};
const knifeKeys = (): [number, KnifePose][] => {
  const R = ROUNDS();
  type S = { c: number; lead: number; tail: number; down: KnifePose };
  const strokes: S[] = [];
  R.forEach((r, i) => {
    const d = D(r.H);
    const lead = i ? 4 : 11, tail = i ? 3 : 4;
    strokes.push({ c: r.cut1, lead, tail, down: { tip: [-0.5, d(-0.5)], heel: [4.4, d(4.4)], y: 0 } });
    // handle toward the camera (+z): the hand only shifts ~10 cm between cuts. Fast rounds skip the knife on the
    // vertical cut (fast-forward): turning the knife 100° in 3 frames whipped the wrist 25 cm/frame.
    if (!i) strokes.push({ c: r.cut2, lead, tail, down: { tip: [3, r.H + 0.45], heel: [3, d(3) - 0.35], y: 0 } });
    strokes.push({ c: r.snap, lead, tail, down: { tip: [-0.6, r.H - 0.25 + 0.04], heel: [4.3, r.H - 0.25 + 0.04], y: 0 } });
  });
  endStrokes().forEach((c, i) => {
    const h = H_FINAL - 0.75 * (i + 1);
    strokes.push({ c, lead: 3, tail: 3, down: { tip: [-0.6, h + 0.04], heel: [4.3, h + 0.04], y: 0 } });
  });
  strokes.sort((a, b) => a.c - b.c);
  const up = (p: KnifePose): KnifePose => ({ ...p, y: 0.07 });
  const keys: [number, KnifePose][] = [[0, REST]];
  let last = 0;
  strokes.forEach((s, i) => {
    const prevEnd = last;
    if (s.c - s.lead - prevEnd > 26) {
      keys.push([prevEnd + 20, REST], [s.c - s.lead - 18, REST]);
    }
    // the travel/turn to the next stroke uses all the free time; only the last few frames are the descent
    const descent = Math.max(2, Math.min(s.lead > 5 ? 5 : 3, s.c - prevEnd - 3));
    keys.push([s.c - descent, up(s.down)], [s.c, s.down], [s.c + s.tail, up(s.down)]);
    last = s.c + s.tail;
    void i;
  });
  keys.push([last + 12, REST], [FRAMES + 10, REST]);
  return keys;
};
let KK: [number, KnifePose][] | null = null;
export const knifeAt = (g: number): KnifePose => {
  KK = KK ?? knifeKeys();
  const ks = KK;
  if (g <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    const [fa, a] = ks[i], [fb, b] = ks[i + 1];
    if (g < fb) {
      // interpolate heel position + blade angle (shortest way) + length, so the knife turns about the hand
      // instead of its endpoints cross-fading (that spun the handle and made a 52 cm wrist jump)
      const t = easeInOut((g - fa) / Math.max(1, fb - fa));
      const angA = Math.atan2(a.heel[1] - a.tip[1], a.heel[0] - a.tip[0]);
      let angB = Math.atan2(b.heel[1] - b.tip[1], b.heel[0] - b.tip[0]);
      while (angB - angA > Math.PI) angB -= Math.PI * 2;
      while (angB - angA < -Math.PI) angB += Math.PI * 2;
      const lenA = Math.hypot(a.heel[0] - a.tip[0], a.heel[1] - a.tip[1]), lenB = Math.hypot(b.heel[0] - b.tip[0], b.heel[1] - b.tip[1]);
      // pivot = the hand on the handle (1 bar unit beyond the heel): the wrist turns, the blade swings
      const pa: P2 = [a.heel[0] + Math.cos(angA), a.heel[1] + Math.sin(angA)];
      const pb: P2 = [b.heel[0] + Math.cos(angB), b.heel[1] + Math.sin(angB)];
      const ang = lerp(angA, angB, t), len = lerp(lenA, lenB, t);
      const piv: P2 = [lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t)];
      const heel: P2 = [piv[0] - Math.cos(ang), piv[1] - Math.sin(ang)];
      return { tip: [heel[0] - len * Math.cos(ang), heel[1] - len * Math.sin(ang)], heel, y: lerp(a.y, b.y, t) };
    }
  }
  return ks[ks.length - 1][1];
};

/* ---------------- Jo's knife grip (pure; shared by the renderer and scripts/check-grip.ts) ---------------- */
export const BLADE_H = 0.038;
/** rocking chop: the heel/handle end rides 5 cm higher than the tip, so the gripping fingers clear the table */
export const HEEL_UP = 0.05;
/** MacroHand scale: 1 hand unit = 0.14 m at character scale 1 (character-hands skill) */
export const HK = 0.14;
export const knifeFrame = (tip: P2, heel: P2, y: number) => {
  const T = new THREE.Vector3(BAR0[0] + tip[0] * CELL, TABLE.top + 0.006 + y, BAR0[2] - tip[1] * CELL);
  const H = new THREE.Vector3(BAR0[0] + heel[0] * CELL, TABLE.top + 0.006 + y + HEEL_UP, BAR0[2] - heel[1] * CELL);
  const dir = H.clone().sub(T).normalize();
  const handle = H.clone().add(dir.clone().multiplyScalar(0.07)).add(new THREE.Vector3(0, BLADE_H * 1.15, 0));
  return { T, H, dir, handle };
};
/**
 * Chef's grip: the handle lies under the palm along the hand's z, the index finger rests straight on the spine,
 * the other fingers wrap the handle; the wrist sits behind the butt, raised toward the shoulder.
 */
export const gripAt = (k: KnifePose) => {
  const { dir, handle } = knifeFrame(k.tip, k.heel, k.y);
  const up = new THREE.Vector3(0, 1, 0);
  const Z = dir.clone().add(new THREE.Vector3(0, 0.55, 0)).normalize();
  const Y = up.clone().sub(Z.clone().multiplyScalar(up.dot(Z))).normalize();
  const X = Y.clone().cross(Z).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const HANDLE_LOCAL = new THREE.Vector3(0.05, -0.3, 0.1);
  const origin = handle.clone().sub(HANDLE_LOCAL.clone().multiplyScalar(HK).applyQuaternion(q));
  const wrist = origin.clone().add(new THREE.Vector3(0, 0, 0.85).multiplyScalar(HK).applyQuaternion(q));
  return { pos: origin.toArray() as [number, number, number], quat: q.toArray() as [number, number, number, number], wrist: wrist.toArray() as [number, number, number] };
};

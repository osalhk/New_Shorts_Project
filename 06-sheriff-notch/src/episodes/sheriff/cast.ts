/**
 * Staging: every actor, held prop and hand target as a pure function of the frame g (keys from timeline cues).
 * Hands = the Character's IK arms (reach targets in world space, always inside arm reach 0.67·scale).
 */
import * as THREE from "three";
import { clamp, easeInOut, lerp } from "../../lib/anim";
import { sampleCharacter, type CharState } from "../../lib/rig";
import type { CharKey, CharacterId, Vec3 } from "../../lib/types";
import { CELLAR, COURT, F, FPS, HORSE_SPOT, RIVER, STICK, STUMP, STUMP_TOP, VAULT, Wd } from "./layout";
import { HORSE_BACK } from "./Props";
import { COURT_BENCH_TOP } from "./Sets";

/* ---------------- helpers ---------------- */
/** eased keyframes by frame: [[f, v], …] */
export const kf = (g: number, ks: [number, number][]) => {
  if (g <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    const [fa, a] = ks[i], [fb, b] = ks[i + 1];
    if (g < fb) return lerp(a, b, easeInOut((g - fa) / Math.max(1, fb - fa)));
  }
  return ks[ks.length - 1][1];
};
export const kv = (g: number, ks: [number, Vec3][]): Vec3 => [0, 1, 2].map((i) => kf(g, ks.map(([f, v]) => [f, v[i]]))) as Vec3;
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** character-local (x = its left, y up, z = forward) → world */
export const toW = (pos: Vec3, face: number, l: Vec3): Vec3 => [
  pos[0] + l[0] * Math.cos(face) + l[2] * Math.sin(face),
  pos[1] + l[1],
  pos[2] - l[0] * Math.sin(face) + l[2] * Math.cos(face),
];
export const faceTo = (from: Vec3, to: Vec3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

export type Hand = Vec3 | null;
export type Actor = { id: CharacterId; st: CharState; L: Hand; R: Hand; scale?: number };
/** held stick half: world centre + yaw (+ optional lying flat) */
export type HeldHalf = { side: -1 | 1; pos: Vec3; yaw: number; flat?: boolean; notches: number; fakes: number; gap?: number; glowReal?: number; glowFake?: number; realColor?: string };

const track = (id: CharacterId, keys: CharKey[], g: number, ground = 0) => sampleCharacter({ id, keys, ground }, g, FPS, "sheriff");
/** a half gripped near its bottom end, standing up in front of the hand */
const inHand = (hand: Vec3, yaw: number): { pos: Vec3; yaw: number } => ({ pos: [hand[0], hand[1] + STICK.len / 2 - 0.08, hand[2]], yaw });
const O = (o: Vec3, p: Vec3) => add(o, p);

/* ======================= FARM ======================= */
export const farm = (g: number, camPos: Vec3) => {
  const split = F("split"), offer = F("offer"), give = Wd("my") - 10, laugh = F("laugh"), k1 = F("kindling1");
  const carveA = F("carve"), notch12 = F("notches12"), year = F("year"), fifteen = F("fifteen"), huh = F("huh");
  const paid = F("paid12"), three = F("three1"), refused = F("refused"), night = Wd("and", 2), snowF = F("snow");
  const RAFI_HEAD: Vec3 = add(HORSE_SPOT, [0, 2.5, 0.0]);

  /* ---- horse + Rafi (rider pose; position driven here, not by walk keys) ---- */
  const hx = kf(g, [[0, HORSE_SPOT[0]], [k1 + 6, HORSE_SPOT[0]], [k1 + 70, 7.5], [year - 30, 7.5], [year + 40, HORSE_SPOT[0]]]);
  const hFace = kf(g, [[0, -Math.PI / 2], [k1 + 4, -Math.PI / 2], [k1 + 22, Math.PI / 2], [year - 40, Math.PI / 2], [year - 30, -Math.PI / 2]]);
  const moving = clamp(Math.abs(kf(g + 1, [[0, HORSE_SPOT[0]], [k1 + 6, HORSE_SPOT[0]], [k1 + 70, 7.5], [year - 30, 7.5], [year + 40, HORSE_SPOT[0]]]) - hx) / 0.02);
  const horse = { pos: [hx, 0, HORSE_SPOT[2]] as Vec3, face: hFace, walk: g * 0.35, amp: moving, headUp: g > laugh && g < k1 ? Math.sin((g - laugh) * 0.25) * 0.8 : 0 };
  const rafiPos: Vec3 = toW(horse.pos, horse.face, [0, HORSE_BACK + 0.08 - 0.5, -0.02]);
  const rafiSt = track("sheriff", [
    { f: 0, pose: "ride", expr: "smug", gaze: [-0.2, 1.6, 0.6] },
    { f: split, expr: "skeptical" },
    { f: give + 6, expr: "intrigued" },
    { f: laugh, expr: "happy", blend: 6 },
    { f: k1 - 4, expr: "smug" },
    { f: year + 20, expr: "smug", gaze: "camera" },
    { f: huh - 4, gaze: [0.2, 1.7, 0.4] },
    { f: three - 8, expr: "smug", pose: "ride" },
    { f: refused + 10, expr: "intrigued" },
  ], g);
  rafiSt.pos = rafiPos;
  rafiSt.face = horse.face;
  // laugh: lean back and shake
  if (g > laugh && g < k1) rafiSt.pose = { ...rafiSt.pose, lean: -0.22 + 0.06 * Math.sin((g - laugh) * 0.9), headPitch: -0.2 };

  /* ---- Jo ---- */
  const JO_A: Vec3 = [-0.2, 0, 0.3], JO_GIVE: Vec3 = [0.42, 0, 0.32], JO_CARVE: Vec3 = [-0.4, 0, 0.18], JO_B: Vec3 = [0.15, 0, 0.45], FAM: Vec3 = [-1.7, 0, 1.25];
  const joSt = track("farmer", [
    { f: 0, x: JO_A[0], z: JO_A[2], face: 0.35, pose: "idle", expr: "intrigued", gaze: "camera" },
    { f: split - 6, gaze: [-0.1, 1.55, 0.75] },
    { f: split + 10, expr: "happy", gaze: "camera" },
    { f: offer - 14, x: JO_A[0], z: JO_A[2], face: 0.35 },
    { f: offer + 8, x: JO_GIVE[0], z: JO_GIVE[2], face: Math.PI / 2, expr: "explaining", gaze: RAFI_HEAD },
    { f: laugh + 6, expr: "worried" },
    { f: k1 + 4, expr: "frustrated" },
    { f: carveA - 50, x: JO_GIVE[0], z: JO_GIVE[2], face: Math.PI / 2 },
    { f: carveA - 22, x: JO_CARVE[0], z: JO_CARVE[2], face: 0, pose: "lean", expr: "thinking", gaze: add(STUMP, [0.05, STUMP_TOP, 0]) },
    { f: notch12 + 6, expr: "happy" },
    { f: year - 14, x: JO_CARVE[0], z: JO_CARVE[2], face: 0, pose: "lean" },
    { f: year + 18, x: JO_B[0], z: JO_B[2], face: Math.PI / 2 - 0.25, pose: "idle", expr: "neutral", gaze: RAFI_HEAD },
    { f: fifteen - 4, expr: "skeptical" },
    { f: huh - 2, expr: "surprised", gaze: "camera", blend: 5 },
    { f: paid - 22, expr: "frustrated", gaze: RAFI_HEAD },
    { f: three, expr: "worried" },
    { f: refused - 4, expr: "frustrated" },
    { f: night - 6, x: JO_B[0], z: JO_B[2], face: Math.PI / 2 - 0.25 },
    { f: snowF - 16, x: FAM[0] + 0.62, z: FAM[2] - 0.05, face: -0.15, expr: "worried", gaze: "camera" },
    { f: snowF - 10, pose: "huddle", blend: 16 },
  ], g);

  /* ---- the stick: whole → split → farmer keeps left (side −1), sheriff gets right (+1) ---- */
  const halves: HeldHalf[] = [];
  let joL: Hand = null, joR: Hand = null, rafiL: Hand = null, rafiR: Hand = null;
  const jp = joSt.pos, jf = joSt.face;
  const sp = clamp((g - split) / 10);
  const sEase = easeInOut(sp);
  if (g < carveA - 30) {
    // both hands up at chest; split pulls them apart sideways
    const spread = 0.03 + 0.16 * sEase;
    const lift = 1.38 + 0.06 * sEase;
    joL = toW(jp, jf, [spread, lift, 0.4]);
    joR = toW(jp, jf, [-spread, lift, 0.4]);
    // after "my farm…": the right half travels to Rafi's near (left) hand
    const reachOut = clamp((g - (offer + 6)) / 24) * (1 - clamp((g - (give + 14)) / 14));
    const H: Vec3 = [1.0, 1.62, 0.36];
    if (reachOut > 0) joR = kv(reachOut, [[0, joR], [1, H]]);
    const rafiRest: Vec3 = toW(rafiSt.pos, rafiSt.face, [0.26, 1.08, 0.3]);
    const rafiGrab = clamp((g - (give - 10)) / 14);
    const rafiBack = clamp((g - (give + 4)) / 18);
    const rafiUp: Vec3 = toW(rafiSt.pos, rafiSt.face, [0.22, 1.32, 0.34]);
    rafiL = rafiBack > 0 ? kv(rafiBack, [[0, H], [1, rafiUp]]) : kv(rafiGrab, [[0, rafiRest], [1, H]]);
    if (g > laugh && g < k1 + 10) rafiL = add(rafiUp, [0, 0.12 * Math.sin((g - laugh) * 0.5), 0]);
    const owner = g < give + 4 ? joR : rafiL;
    if (g < split) {
      const mid: Vec3 = [(joL[0] + joR[0]) / 2, (joL[1] + joR[1]) / 2, (joL[2] + joR[2]) / 2];
      halves.push({ side: -1, ...inHand(mid, jf), notches: 0, fakes: 0 }, { side: 1, ...inHand(mid, jf), notches: 0, fakes: 0 });
    } else {
      halves.push({ side: -1, ...inHand(joL, jf), notches: 0, fakes: 0 });
      halves.push({ side: 1, ...inHand(owner, g < give + 4 ? jf : rafiSt.face), notches: 0, fakes: 0 });
    }
  }
  // carving montage on the chopping block
  const nCut = g < carveA ? 0 : Math.min(12, 1 + Math.floor(((g - carveA) / (notch12 - carveA)) * 11.999));
  const stumpC: Vec3 = [STUMP[0], STUMP_TOP + 0.035, STUMP[2]];
  const flatYaw = -Math.PI / 2; // local y → world +x
  const notchX = (i: number) => stumpC[0] + (-0.17 + i * 0.026);
  if (g >= carveA - 30 && g < year + 4) {
    halves.push({ side: -1, pos: stumpC, yaw: flatYaw, flat: true, notches: nCut, fakes: 0 });
    if (g < year - 2) halves.push({ side: 1, pos: stumpC, yaw: flatYaw, flat: true, notches: nCut, fakes: 0 });
    if (g >= carveA - 22) {
      // left hand pins the far end; right hand strokes the knife across the current notch
      joL = [stumpC[0] + 0.2, stumpC[1] + 0.06, stumpC[2] - 0.02];
      const ci = Math.max(0, nCut - 1);
      const ph = g < carveA ? 0 : ((g - carveA) / ((notch12 - carveA) / 11.999)) % 1;
      const stroke = Math.sin(Math.min(1, ph * 1.6) * Math.PI);
      joR = g < notch12 + 12 ? [notchX(ci) - 0.01, stumpC[1] + 0.1 - 0.035 * stroke, stumpC[2] + 0.1 - 0.12 * stroke] : [stumpC[0] - 0.16, stumpC[1] + 0.12, stumpC[2]];
    }
  }
  // a year later: Jo holds his half (right hand, camera side); Rafi raises his — now with 15
  const knife = g >= carveA - 22 && g < notch12 + 12 && joR ? joR : null;
  if (g >= year + 4) {
    const up = clamp((g - (paid - 16)) / 12) * (1 - clamp((g - (refused + 4)) / 14));
    joR = toW(jp, jf, [-0.22, lerp(1.12, 1.62, easeInOut(up)), lerp(0.28, 0.4, up)]);
    if (g < snowF - 20) halves.push({ side: -1, ...inHand(joR, jf), notches: 12, fakes: 0 });
    else joR = null;
    const raise = clamp((g - (fifteen - 18)) / 14);
    rafiL = toW(rafiSt.pos, rafiSt.face, [0.24, lerp(1.1, 1.52, easeInOut(raise)), lerp(0.3, 0.36, raise)]);
    halves.push({ side: 1, ...inHand(rafiL, rafiSt.face), notches: 12, fakes: 3 });
    if (g > three - 6 && g < refused) {
      rafiSt.pose = { ...rafiSt.pose, rShX: -1.45, rShZ: 0.25, rEl: 0.1 };
    }
  }
  if (g >= year - 2 && g < year + 4) joR = null;
  // fold arms on "refused" (no stick in the right hand then)
  if (g > refused && g < night - 6) joSt.pose = { ...joSt.pose, headYaw: 0.35 * Math.sin((g - refused) * 0.45) };

  /* ---- family: wife + kid huddled under the quilt from "that night" (hidden before; off camera) ---- */
  const famOn = g >= night - 20;
  const wife = track("wife", [{ f: 0, x: FAM[0] - 0.6, z: FAM[2] - 0.05, face: 0.15, pose: "huddle", expr: "worried", gaze: "camera" }], g);
  const kid = track("kid", [{ f: 0, x: FAM[0] + 0.02, z: FAM[2] + 0.1, face: 0.1, pose: "huddle", expr: "worried", gaze: [FAM[0] - 0.3, 1.0, FAM[2]] }], g);

  const actors: Actor[] = [
    { id: "farmer", st: joSt, L: joL, R: joR },
    { id: "sheriff", st: rafiSt, L: rafiL, R: rafiR },
    ...(famOn ? ([{ id: "wife", st: wife, L: null, R: null }, { id: "kid", st: kid, L: null, R: null, scale: 0.65 }] as Actor[]) : []),
  ];
  const coins = g < carveA ? 0 : nCut;
  void camPos;
  return { actors, halves, horse, knife, coins, stumpC, famOn, FAM, quilt: g >= snowF - 6 ? clamp((g - (snowF - 6)) / 10) : 0 };
};

/* ======================= COURT ======================= */
export const STICK_UP: Vec3 = O(COURT, [0, 2.5, -1.95]);
export const court = (g: number) => {
  const C = COURT;
  const s0 = Wd("so", 1), gavel = F("gavel"), press = F("press"), together = F("together"), clicked = F("clicked");
  const three = F("three2"), nothing = F("nothing"), gasp = F("gasp"), back = F("back"), cheer = F("cheer"), wood = F("wood"), twin = F("twin");
  const JUDGE: Vec3 = O(C, [0, 0.3, -2.25]);
  const JO_IN: Vec3 = O(C, [-0.35, 0, 2.6]), JO_AT: Vec3 = O(C, [-0.36, 0, -1.12]);
  const RA_IN: Vec3 = O(C, [0.4, 0, 2.9]), RA_AT: Vec3 = O(C, [0.36, 0, -1.12]);
  const handUp = gavel + 8, take = gavel + 24, raised = press;
  const judge = track("judge", [
    { f: 0, x: JUDGE[0], z: JUDGE[2], face: 0, pose: "idle", expr: "skeptical", gaze: O(C, [0, 1.4, 0]) },
    { f: handUp, pose: "lean", expr: "thinking", gaze: O(C, [0, 1.5, -1.5]) },
    { f: take + 6, pose: "idle", gaze: STICK_UP },
    { f: three - 6, expr: "frustrated" },
    { f: nothing + 2, expr: "surprised", blend: 5 },
    { f: gasp + 10, expr: "skeptical", gaze: O(C, [0.36, 1.7, -1.1]) },
    { f: wood - 4, expr: "explaining", gaze: STICK_UP },
  ], g, 0.3);
  const jo = track("farmer", [
    { f: s0, x: JO_IN[0], z: JO_IN[2], face: Math.PI, pose: "idle", expr: "frustrated", gaze: O(C, [0, 2, -2.2]) },
    { f: gavel - 12, x: JO_AT[0], z: JO_AT[2], face: Math.PI },
    { f: take, x: JO_AT[0], z: JO_AT[2] },
    { f: take + 14, x: C[0] - 0.95, z: C[2] - 0.75, face: Math.PI - 0.5, gaze: STICK_UP },
    { f: nothing + 4, expr: "realization", gaze: O(C, [0.95, 1.7, -0.75]) },
    { f: back - 20, face: Math.PI - 1.3, expr: "happy" },
    { f: cheer, pose: "celebrate", expr: "happy", gaze: "camera" },
    { f: wood + 10, pose: "idle", face: Math.PI - 0.5, gaze: STICK_UP },
  ], g);
  const rafi = track("sheriff", [
    { f: s0, x: RA_IN[0], z: RA_IN[2], face: Math.PI, pose: "idle", expr: "smug", gaze: O(C, [0, 2, -2.2]) },
    { f: gavel - 8, x: RA_AT[0], z: RA_AT[2], face: Math.PI },
    { f: take, x: RA_AT[0], z: RA_AT[2] },
    { f: take + 14, x: C[0] + 0.95, z: C[2] - 0.75, face: Math.PI + 0.5, gaze: STICK_UP },
    { f: three, expr: "worried" },
    { f: gasp - 2, expr: "embarrassed", blend: 6 },
    { f: back - 26, face: Math.PI + 1.3, gaze: O(C, [-0.95, 1.6, -0.75]) },
    { f: cheer, expr: "frustrated", gaze: "camera" },
  ], g);
  // hands: walk in holding the halves low, lift them onto the bench, the judge takes them up to the window
  const gap = kf(g, [[0, 0.09], [press, 0.09], [together, 0.008], [clicked - 4, 0.008], [clicked, 0], [wood + 4, 0], [wood + 18, 0.022], [twin + 30, 0.022]]);
  const hoverJ: Vec3 = O(C, [-0.08, COURT_BENCH_TOP + 0.2, -1.58]), hoverR: Vec3 = O(C, [0.08, COURT_BENCH_TOP + 0.2, -1.58]);
  const judgeUpL: Vec3 = add(STICK_UP, [0.03 + gap, -0.16, 0]), judgeUpR: Vec3 = add(STICK_UP, [-0.03 - gap, -0.16, 0]);
  const lower = clamp((g - (gasp + 4)) / 16) * (1 - clamp((g - (wood - 10)) / 14));
  const jLow = (h: Vec3): Vec3 => kv(lower, [[0, h], [1, add(h, [0, -0.55, 0.12])]]);
  let joR: Hand = toW(jo.pos, jo.face, [-0.2, 1.05, 0.3]);
  let raL: Hand = toW(rafi.pos, rafi.face, [0.2, 1.05, 0.3]);
  let juL: Hand = null, juR: Hand = null;
  const toBench = clamp((g - (gavel + 2)) / 12);
  if (toBench > 0) {
    joR = kv(toBench, [[0, joR], [1, hoverJ]]);
    raL = kv(toBench, [[0, raL], [1, hoverR]]);
  }
  const handed = g >= take;
  const judgeReach = clamp((g - (handUp)) / 14);
  const up = clamp((g - take) / (raised - take));
  if (judgeReach > 0) {
    const restL = toW(judge.pos, judge.face, [0.28, 1.0, 0.25]), restR = toW(judge.pos, judge.face, [-0.28, 1.0, 0.25]);
    juL = handed ? jLow(kv(up, [[0, hoverR], [1, judgeUpL]])) : kv(judgeReach, [[0, restL], [1, hoverR]]);
    juR = handed ? jLow(kv(up, [[0, hoverJ], [1, judgeUpR]])) : kv(judgeReach, [[0, restR], [1, hoverJ]]);
  }
  if (handed) {
    joR = kv(clamp((g - take) / 14), [[0, hoverJ], [1, toW(jo.pos, jo.face, [-0.2, 0.9, 0.18])]]);
    raL = kv(clamp((g - take) / 14), [[0, hoverR], [1, toW(rafi.pos, rafi.face, [0.2, 0.9, 0.18])]]);
  }
  // the sheriff hands over the coin bag ("gave the farm back, double")
  const bagT = clamp((g - (back - 24)) / 18);
  const bagHand: Vec3 = kv(bagT, [[0, toW(rafi.pos, rafi.face, [0.2, 0.9, 0.18])], [1, O(C, [0, 1.25, -0.75])]]);
  const bagToJo = g > back + 4;
  const bag = g > back - 30 ? (bagToJo ? toW(jo.pos, jo.face, [-0.18, 1.0, 0.36]) : bagHand) : null;
  if (g > back - 30 && g < cheer) raL = bagToJo ? toW(rafi.pos, rafi.face, [0.2, 0.9, 0.18]) : bagHand;
  if (g > back - 8 && g < cheer) joR = bagToJo ? (bag as Vec3) : O(C, [-0.06, 1.25, -0.75]);
  if (g >= cheer && g < wood + 10) joR = null;
  const halves: HeldHalf[] = [];
  const glowReal = clamp((g - (three - 20)) / 8);
  const glowFake = clamp((g - (three + 4)) / 6) * (0.75 + 0.25 * Math.sin(g * 0.5));
  const mkHalf = (side: -1 | 1, hand: Vec3, yaw: number): HeldHalf => ({ side, ...inHand(hand, yaw), notches: 12, fakes: side > 0 ? 3 : 0, glowReal, glowFake, realColor: "#ffd23f" });
  if (!handed) {
    halves.push(mkHalf(-1, joR!, 0), mkHalf(1, raL!, 0));
  } else {
    // in the judge's hands: half centres follow his grips (right hand = farmer's half, left = sheriff's)
    halves.push({ ...mkHalf(-1, juR!, 0), pos: add(juR!, [0.03 + 0.0 * gap, STICK.len / 2 - 0.08, 0]) }, { ...mkHalf(1, juL!, 0), pos: add(juL!, [-0.03, STICK.len / 2 - 0.08, 0]) });
  }
  if (g > gavel - 6 && g < gavel + 6) juR = O(C, [0.75, COURT_BENCH_TOP + 0.24 + 0.2 * Math.abs(Math.sin((g - gavel) * 0.5)), -1.65]);

  /* ---- crowd (seated on the benches, watching the judge) ---- */
  const seat = (id: CharacterId, x: number, z: number, react: number) => {
    const p: Vec3 = O(C, [x, 0, z]);
    const f = faceTo(p, O(C, [0, 0, -1.2]));
    return track(id, [
      { f: 0, x: p[0], z: p[2], face: f, pose: "sit", expr: "curious", gaze: STICK_UP },
      { f: gasp - 4 + react, expr: "surprised", blend: 5 },
      { f: cheer + react, pose: "sitRaise", expr: "happy", gaze: "camera" },
      { f: wood + 6, pose: "sit", expr: "curious", gaze: STICK_UP },
    ], g);
  };
  const crowd: Actor[] = [
    { id: "vil1", st: seat("vil1", -3.1, -0.38, 0), L: null, R: null },
    { id: "vil2", st: seat("vil2", -2.3, -0.38, 2), L: null, R: null },
    { id: "wife", st: seat("wife", -2.9, 0.92, 1), L: null, R: null },
    { id: "kid", st: seat("kid", -2.3, 0.92, 3), L: null, R: null, scale: 0.65 },
    { id: "vil3", st: seat("vil3", 2.3, -0.38, 1), L: null, R: null },
    { id: "vil4", st: seat("vil4", 3.1, -0.38, 3), L: null, R: null },
    { id: "clerk", st: seat("clerk", 2.7, 0.92, 2), L: null, R: null },
  ];
  return {
    actors: [
      { id: "judge", st: judge, L: juL, R: juR } as Actor,
      { id: "farmer", st: jo, L: null, R: joR } as Actor,
      { id: "sheriff", st: rafi, L: raL, R: null } as Actor,
      ...crowd,
    ],
    halves,
    gavel: g < gavel + 10 ? (juR ?? toW(judge.pos, 0, [-0.28, 1.0, 0.25])) : null,
    bag,
    gap,
    seamGlow: clamp((g - wood) / 20) * (1 - clamp((g - twin - 20) / 10)),
  };
};

/* ======================= VAULT ======================= */
export const vault = (g: number) => {
  const C = VAULT;
  const e = F("england"), years = F("years");
  const clerk = track("clerk", [
    { f: e - 10, x: C[0] - 0.62, z: C[2] - 0.2, face: Math.PI / 2 - 0.3, pose: "idle", expr: "curious", gaze: O(C, [0, 0.5, -0.3]) },
    { f: years - 10, expr: "happy", gaze: "camera" },
  ], g);
  const drop = clamp((g - (years - 30)) / 24);
  const hand: Vec3 = kv(drop, [[0, toW(clerk.pos, clerk.face, [-0.18, 1.35, 0.38])], [1, O(C, [-0.15, 0.85, -0.3])]]);
  return { actors: [{ id: "clerk", st: clerk, L: null, R: hand } as Actor], half: g < years ? { side: 1 as const, ...inHand(hand, clerk.face), notches: 9, fakes: 0 } : null };
};

/* ======================= CELLAR ======================= */
export const cellar = (g: number) => {
  const C = CELLAR;
  const then = Wd("then"), fed = F("fed"), stoves = F("stoves");
  const P: Vec3 = O(C, [0.1, 0, -1.05]);
  const clerk = track("clerk", [
    { f: then - 10, x: P[0], z: P[2], face: Math.PI - 0.2, pose: "idle", expr: "neutral", gaze: O(C, [0.75, 0.6, -2.0]) },
    { f: fed - 40, face: Math.PI / 2 + 0.4, gaze: O(C, [0.9, 0.2, -0.5]) },
    { f: fed - 8, face: Math.PI - 0.15, expr: "happy", gaze: O(C, [0.75, 0.6, -2.0]) },
    { f: stoves + 2, expr: "surprised", pose: "startled", gaze: "camera", blend: 6 },
  ], g);
  // shovel: yaw follows the body; pitch scoops low then swings up toward the stove door
  const swing = kf(g, [[0, 0], [fed - 30, 1], [fed - 10, 1], [fed + 2, 0], [fed + 16, 0]]);
  const throwT = clamp((g - (fed - 8)) / 10);
  const loaded = g > fed - 30 && g < fed + 2;
  const grip: Vec3 = toW(clerk.pos, clerk.face, [0, 1.05 - 0.25 * swing, 0.32]);
  const pitch = lerp(1.0, 1.55, swing) - 0.3 * Math.sin(throwT * Math.PI);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, clerk.face, 0, "YXZ"));
  const pt = (y: number): Vec3 => { const v = new THREE.Vector3(0, y, 0).applyQuaternion(q); return add(grip, [v.x, v.y, v.z]); };
  const R = pt(0.3), L = pt(-0.05);
  return {
    actors: [{ id: "clerk", st: clerk, L, R } as Actor],
    shovel: { pos: grip, quat: q, load: loaded ? 1 : 0 },
    roar: clamp((g - stoves) / 18),
    flying: g >= fed - 2 && g < fed + 12 ? clamp((g - (fed - 2)) / 14) : -1,
  };
};

/* ======================= RIVER ======================= */
export const river = (g: number) => {
  const C = RIVER;
  const by = Wd("by"), fire = F("fire"), guess = F("guess"), k2 = F("kindling2");
  const back = (id: CharacterId, x: number, z: number, d = 0): Actor => ({
    id,
    st: track(id, [
      { f: by, x: C[0] + x, z: C[2] + z, face: Math.PI + x * 0.04, pose: "idle", expr: "worried", gaze: O(C, [x * 0.5, 3, -9]) },
      { f: fire + d, expr: "surprised", pose: "startled", blend: 6 },
      { f: fire + 30 + d, pose: "idle" },
    ], g),
    L: null,
    R: null,
  });
  const jo = track("farmer", [
    { f: by, x: C[0] - 0.42, z: C[2] + 1.55, face: Math.PI, pose: "idle", expr: "worried", gaze: O(C, [0, 3, -9]) },
    { f: fire, expr: "amazed", blend: 5 },
    { f: guess + 8, face: Math.PI + 0.9, expr: "skeptical", gaze: O(C, [0.42, 1.9, 1.55]) },
    { f: k2 - 16, expr: "embarrassed" },
  ], g);
  const rafi = track("sheriff", [
    { f: by, x: C[0] + 0.42, z: C[2] + 1.55, face: Math.PI, pose: "idle", expr: "worried", gaze: O(C, [0, 3, -9]) },
    { f: fire, expr: "amazed", blend: 5 },
    { f: guess - 6, face: 0.2, pose: "shrug", expr: "smug", gaze: "camera" },
    { f: k2 - 10, expr: "intrigued" },
  ], g);
  // Jo's face-palm on "It was kindling."
  const palm = clamp((g - (k2 - 22)) / 10);
  const joR: Hand = palm > 0 ? kv(palm, [[0, toW(jo.pos, jo.face, [-0.2, 1.0, 0.2])], [1, toW(jo.pos, jo.face, [-0.06, 1.98, 0.36])]]) : null;
  return {
    actors: [
      back("vil1", -2.2, 2.2), back("vil3", -1.3, 2.6, 2), back("judge", 1.4, 2.3, 1), back("vil4", 2.3, 2.7, 3),
      back("clerk", -3.0, 2.9, 2), back("wife", -1.0, 1.4, 1), { ...back("kid", 1.0, 1.25, 2), scale: 0.65 },
      { id: "farmer", st: jo, L: null, R: joR } as Actor,
      { id: "sheriff", st: rafi, L: null, R: null } as Actor,
    ],
    blaze: kf(g, [[0, 0.25], [fire - 4, 0.3], [fire + 6, 1], [FPS * 999, 1]]),
  };
};

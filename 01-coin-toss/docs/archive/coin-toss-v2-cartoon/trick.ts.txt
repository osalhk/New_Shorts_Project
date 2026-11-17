/**
 * Coin-toss v2 choreography: pure functions of scene time t (seconds), driven by timeline.json.
 * One trick clock τ (seconds since the pop) per toss; hand pose, coin and ghost are functions of τ,
 * so real speed, rewind and slow-mo all stay physically consistent.
 */
import * as THREE from "three";
import { HAND_POSES, mixPose, type FingerPose } from "../../huhly/MacroHand";
import { clamp, easeInOut, easeOut, lerp } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { FLIGHT } from "./script";
import TL from "./timeline.json";

export const FPS = TL.fps;
export const FRAMES = TL.durationInFrames;
export const DUR = FRAMES / FPS;
const EVT = TL.events as Record<string, { t: number; contact: number; anticip: number }>;
/** contact time in seconds (frame-quantised, identical to the audio placement) */
export const E = (k: string) => EVT[k].contact / FPS;

/* ---------------- set & scale ---------------- */
export const HK = 0.14; // macro-hand units → world
export const RAFI = { pos: [-0.5, 0, 0] as Vec3, face: 1.05 };
export const JO = { pos: [0.5, 0, 0] as Vec3, face: -1.05, scale: 0.97 };
const PALM0: Vec3 = [-0.235, 1.24, 0.55]; // palm centre (world)
const G = 12.6;

/** hand-native points (MacroHand units, palm side = -y) */
const REST_N: Vec3 = [-0.11, -0.12, -0.78]; // on the middle finger, rim under the thumb tip // coin centre lying on the middle finger
const PALM_N: Vec3 = [0, -0.16, -0.12]; // coin centre lying in the palm
const WRIST_N: Vec3 = [0, 0, 0.85];

export type HandXf = { pos: Vec3; pitch: number; roll: number; yawOff: number };
const handQuat = (h: HandXf, palmUp = true) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(h.pitch, RAFI.face + Math.PI + h.yawOff, h.roll + (palmUp ? Math.PI : 0), "YXZ"));
export const handMatrix = (h: HandXf) => new THREE.Matrix4().compose(new THREE.Vector3(...h.pos), handQuat(h), new THREE.Vector3(HK, HK, HK));
const xf = (h: HandXf, n: Vec3): Vec3 => {
  const v = new THREE.Vector3(...n).applyMatrix4(handMatrix(h));
  return [v.x, v.y, v.z];
};
/** coin orientation when lying on the hand: coin +y (gold) = palm normal */
const lyingQuat = (h: HandXf) => handQuat(h, false);

/* ---------------- poses ---------------- */
const GRIP_OPEN: FingerPose = { index: 0.3, middle: 0.06, ring: 0.75, pinky: 0.8, thumb: 0.6, thumbLift: 0.05 };
const GRIP_PIN: FingerPose = { index: 0.3, middle: 0.06, ring: 0.75, pinky: 0.8, thumb: 2.1, thumbLift: -1.65 };
const PRELOAD: FingerPose = { index: 0.32, middle: 0.14, ring: 0.78, pinky: 0.82, thumb: 2.15, thumbLift: -1.75 };
const POPPED: FingerPose = { index: 0.2, middle: 0.1, ring: 0.6, pinky: 0.65, thumb: 0.5, thumbLift: 0.45 };
const SNAPPED: FingerPose = { index: 0.25, middle: 0.95, ring: 0.6, pinky: 0.65, thumb: 0.6, thumbLift: 0.3 };
const FLAT = HAND_POSES.flat;
const CUP: FingerPose = { index: 0.2, middle: 0.2, ring: 0.22, pinky: 0.25, thumb: 0.25, thumbLift: -0.05 };

const BASE: HandXf = { pos: PALM0, pitch: 0, roll: 0, yawOff: 0 };

/* ---------------- flight ---------------- */
const restW = (h: HandXf) => xf(h, REST_N);
const palmW = (h: HandXf) => xf(h, PALM_N);
const S0 = restW(BASE);
const L0 = palmW(BASE);
/** launch speed chosen so the coin lands in the palm exactly at τ = tauL */
const V0 = (L0[1] - S0[1] + 0.5 * G * FLIGHT.tauL ** 2) / FLIGHT.tauL;
export const APEX_Y = S0[1] + (V0 * V0) / (2 * G);
const flightPos = (tau: number, lateral = 0): Vec3 => {
  const u = clamp(tau / FLIGHT.tauL);
  const lat: Vec3 = [Math.cos(RAFI.face + Math.PI) * lateral, 0, -Math.sin(RAFI.face + Math.PI) * lateral];
  return [lerp(S0[0], L0[0], u) + lat[0] * u, S0[1] + V0 * tau - 0.5 * G * tau * tau, lerp(S0[2], L0[2], u) + lat[2] * u];
};

/** fake flip: constant tilt, fast precession, torque-free body spin — gold never faces down */
const WOBBLE_HZ = 11;
/** 20° precession cone: big enough to shimmer, small enough that gold always faces a camera ≥30° above */
const WOBBLE_TILT = 0.35;
export const wobbleQuat = (tau: number) => {
  const tilt = tau < FLIGHT.tauL ? WOBBLE_TILT * easeOut(tau / 0.04) : WOBBLE_TILT * Math.exp(-12 * (tau - FLIGHT.tauL)) * Math.cos(40 * (tau - FLIGHT.tauL));
  const phi = 2 * Math.PI * WOBBLE_HZ * Math.min(tau, FLIGHT.tauL + 0.15);
  const psi = -0.5 * Math.cos(tilt) * phi;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, RAFI.face + phi, 0));
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt));
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), psi));
  return q;
};
/** real flip: end-over-end about Rafi's lateral axis, 3.5 turns → lands silver up */
export const flipQuat = (tau: number) => {
  const ang = (7 * Math.PI * clamp(tau / FLIGHT.tauL));
  const axis = new THREE.Vector3(Math.cos(RAFI.face), 0, -Math.sin(RAFI.face));
  return new THREE.Quaternion().setFromAxisAngle(axis, ang).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, RAFI.face, 0)));
};

/** hand state during one toss, as a function of τ (negative = before the pop) */
const tossHand = (tau: number): { pose: FingerPose; h: HandXf } => {
  let pose = GRIP_PIN;
  let pitch = 0, dy = 0;
  if (tau > -0.3 && tau <= 0) {
    const u = easeInOut((tau + 0.3) / 0.3);
    pose = mixPose(GRIP_PIN, PRELOAD, u);
    pitch = -0.12 * u;
  } else if (tau > 0) {
    const pop = easeOut(tau / 0.04);
    pose = mixPose(PRELOAD, POPPED, pop);
    pitch = -0.12 + 0.3 * pop;
    dy = 0.02 * pop;
    if (tau > 0.03) pose = mixPose(pose, SNAPPED, easeOut((tau - 0.03) / 0.05));
    if (tau > 0.12) {
      const o = easeInOut((tau - 0.12) / 0.18);
      pose = mixPose(pose, FLAT, o);
      pitch = lerp(0.18, 0, o);
      dy = lerp(0.02, 0, o);
    }
    if (tau > FLIGHT.tauL - 0.05) {
      const c = clamp((tau - (FLIGHT.tauL - 0.05)) / 0.05);
      const settle = tau > FLIGHT.tauL ? Math.exp(-14 * (tau - FLIGHT.tauL)) : c;
      pose = mixPose(FLAT, CUP, settle * 0.8);
      dy = -0.012 * (tau > FLIGHT.tauL ? Math.exp(-10 * (tau - FLIGHT.tauL)) * Math.cos(25 * (tau - FLIGHT.tauL)) : c);
    }
  }
  return { pose, h: { ...BASE, pos: [BASE.pos[0], BASE.pos[1] + dy, BASE.pos[2]], pitch } };
};

export type CoinState = { pos: Vec3; quat: THREE.Quaternion; airborne: boolean; tau: number | null; kind: "wobble" | "rest" };
export type GhostState = { pos: Vec3; quat: THREE.Quaternion; o: number; tau: number };
export type SceneState = {
  hand: HandXf;
  pose: FingerPose;
  wrist: Vec3;
  coin: CoinState;
  ghost: GhostState | null;
  hl: { middle: number; thumb: number };
  /** τ-rate on screen (1 = real speed); used for motion-blur ghosts and labels */
  rate: number;
  rewinding: number;
  slowmo: number;
};

/** one toss evaluated at τ: hand + coin */
const toss = (tau: number) => {
  const { pose, h } = tossHand(tau);
  if (tau <= 0) return { pose, h, coin: { pos: restW(h), quat: lyingQuat(h), airborne: false, tau, kind: "rest" as const } };
  if (tau < FLIGHT.tauL) return { pose, h, coin: { pos: flightPos(tau), quat: wobbleQuat(tau), airborne: true, tau, kind: "wobble" as const } };
  const q = lyingQuat(h).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), wobbleSettle(tau)));
  return { pose, h, coin: { pos: palmW(h), quat: q, airborne: false, tau, kind: "rest" as const } };
};
const wobbleSettle = (tau: number) => 0.25 * Math.exp(-12 * (tau - FLIGHT.tauL)) * Math.cos(40 * (tau - FLIGHT.tauL));

/** palm-up hand holding the coin in the palm, tilted to show it (roll toward `toward`) */
const showing = (show: number, rollDir = 1) => {
  const h: HandXf = { ...BASE, roll: -0.42 * show * rollDir, pitch: 0.12 * show, pos: [BASE.pos[0], BASE.pos[1] + 0.03 * show, BASE.pos[2]] };
  return { h, pose: mixPose(FLAT, CUP, 0.4 * show), coin: { pos: palmW(h), quat: lyingQuat(h), airborne: false, tau: null, kind: "rest" as const } };
};
/** palm → finger hop (no rotation), hand flat → grip */
const hop = (u: number, pinned: number) => {
  const h = BASE;
  const k = easeInOut(u);
  const n: Vec3 = [lerp(PALM_N[0], REST_N[0], k), lerp(PALM_N[1], REST_N[1], k) - 0.55 * Math.sin(Math.PI * k), lerp(PALM_N[2], REST_N[2], k)];
  const pose = mixPose(mixPose(FLAT, GRIP_OPEN, easeInOut(u * 1.4)), GRIP_PIN, pinned);
  return { h, pose, coin: { pos: xf(h, n), quat: lyingQuat(h), airborne: k > 0.05 && k < 0.95, tau: null, kind: "rest" as const } };
};
const held = (pinned: number, tension = 0) => {
  const h: HandXf = { ...BASE, pitch: -0.05 * tension };
  const pose = mixPose(GRIP_OPEN, GRIP_PIN, pinned);
  return { h, pose, coin: { pos: restW(h), quat: lyingQuat(h), airborne: false, tau: null, kind: "rest" as const } };
};

/** slow-mo replay clock: lands exactly on the `catch` cue, ramping back toward real speed */
const slowTau = (t: number) => {
  const a = E("wobblePop"), b = E("catch");
  const u = clamp((t - a) / (b - a));
  return FLIGHT.tauL * (0.55 * u + 0.45 * Math.pow(u, 12));
};
const ghostTau = (t: number) => FLIGHT.tauL * clamp((t - E("ghostPop")) / (E("ghostLand") - E("ghostPop")));

export const sceneAt = (t: number): SceneState => {
  let r: { h: HandXf; pose: FingerPose; coin: CoinState };
  let rate = 0, rewinding = 0, slowmo = 0;
  let ghost: GhostState | null = null;

  if (t < E("hop1")) {
    // hook: airborne at frame 0 → lands → shown to camera
    const tau = t + FLIGHT.tau0;
    if (tau < FLIGHT.tauL + 0.35) { r = toss(tau); rate = 1; }
    else {
      const s = clamp((t - (E("hookReveal") - 0.35)) / 0.35) * (1 - clamp((t - (E("hop1") - 0.4)) / 0.4));
      r = showing(easeInOut(s));
    }
  } else if (t < E("hop1Land")) {
    r = hop((t - E("hop1")) / (E("hop1Land") - E("hop1")), 0);
  } else if (t < E("snap")) {
    const pinned = easeInOut((t - (E("pin") - 0.3)) / 0.45);
    if (t > E("snap") - 0.3) r = toss(t - E("snap"));
    else r = held(pinned, clamp((t - E("preload")) / 0.4) * (1 - clamp((t - (E("snap") - 0.45)) / 0.15)) * (0.5 + 0.5 * Math.sin(t * 22)));
  } else if (t < E("slow")) {
    const tau = t - E("snap");
    rate = tau < FLIGHT.tauL ? 1 : 0;
    if (tau < FLIGHT.tauL + 0.4) r = toss(tau);
    else r = showing(easeInOut(clamp((tau - FLIGHT.tauL - 0.4) / 0.4)) * (1 - easeInOut(clamp((t - (E("slow") - 0.45)) / 0.4))), -1); // show to Jo, settle before the rewind
  } else if (t < E("rewindEnd")) {
    // rewind: τ runs backwards from "in palm" to "on the finger"
    const u = easeInOut((t - E("slow")) / (E("rewindEnd") - E("slow")));
    const tau = lerp(FLIGHT.tauL + 0.3, -0.3, u);
    r = toss(tau);
    rewinding = 1;
    rate = -1;
  } else if (t < E("wobblePop")) {
    // hold on the finger; load the thumb in the last 0.5 s so the slow-mo pop starts from PRELOAD
    r = toss(-0.3 + 0.3 * easeInOut(clamp((t - (E("wobblePop") - 0.5)) / 0.5)));
    slowmo = 1;
    const gt = ghostTau(t);
    if (t >= E("ghostPop")) {
      const fade = 1 - clamp((t - (E("ghostLand") + 0.45)) / 0.35);
      const pos = gt < FLIGHT.tauL ? flightPos(gt, 0.22) : flightPos(FLIGHT.tauL, 0.22);
      ghost = { pos, quat: flipQuat(gt), o: fade * clamp((t - E("ghostPop")) / 0.12), tau: gt };
      rate = gt < FLIGHT.tauL ? 0.26 : 0;
    }
  } else if (t < E("catch") + 0.6) {
    const tau = slowTau(t) + (t > E("catch") ? t - E("catch") : 0);
    r = toss(tau);
    slowmo = 1 - clamp((t - (E("catch") - 0.25)) / 0.35);
    rate = tau < FLIGHT.tauL ? 0.06 : 0;
  } else if (t < E("hop2")) {
    const s = clamp((t - (E("reveal") - 0.25)) / 0.4) * (1 - clamp((t - (E("hop2") - 0.4)) / 0.4));
    r = showing(easeInOut(s));
  } else if (t < E("hop2Land")) {
    r = hop((t - E("hop2")) / (E("hop2Land") - E("hop2")), clamp((t - (E("hop2Land") - 0.2)) / 0.2));
  } else {
    // loop: grip, preload, pop so the last frame equals frame 0
    const tau = t - E("loopPop");
    r = tau > -0.3 ? toss(tau) : held(1);
    rate = tau > 0 ? 1 : 0;
  }

  const hlMid = easeInOut(clamp((t - E("middle") + 0.1) / 0.2)) * (1 - easeInOut(clamp((t - E("gold") + 0.1) / 0.3)));
  const hlThumb = easeInOut(clamp((t - E("pin") + 0.3) / 0.2)) * (1 - easeInOut(clamp((t - E("pin") - 1.0) / 0.3)));
  return {
    hand: r.h,
    pose: r.pose,
    wrist: xf(r.h, WRIST_N),
    coin: r.coin,
    ghost,
    hl: { middle: hlMid * (0.8 + 0.2 * Math.sin(t * 9)), thumb: hlThumb * (0.8 + 0.2 * Math.sin(t * 9)) },
    rate,
    rewinding,
    slowmo,
  };
};

/** gold-face normal tip path over one period ending at τ (for the "your side" trails) */
export const normalTrail = (kind: "wobble" | "flip", tau: number, pos: (tau: number) => Vec3, n = 28): Vec3[] => {
  const span = kind === "wobble" ? 1 / WOBBLE_HZ : (2 * FLIGHT.tauL) / 7;
  const out: Vec3[] = [];
  for (let i = 0; i <= n; i++) {
    const tt = Math.max(0.001, tau - span * (1 - i / n));
    const q = kind === "wobble" ? wobbleQuat(tt) : flipQuat(tt);
    const v = new THREE.Vector3(0, 0.66 * HK, 0).applyQuaternion(q);
    const p = pos(tau);
    out.push([p[0] + v.x, p[1] + v.y, p[2] + v.z]);
  }
  return out;
};
export const wobblePosAt = (tau: number) => flightPos(tau);
export const ghostPosAt = (tau: number) => flightPos(tau, 0.22);
export const REST_WORLD = S0;
export const PALM_WORLD = L0;

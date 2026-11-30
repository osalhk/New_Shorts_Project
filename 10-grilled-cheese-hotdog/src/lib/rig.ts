import { clamp, easeInOut, lerp, seeded } from "./anim";
import type {
  CharKey,
  CharacterTrack,
  ExpressionName,
  PoseName,
  PropName,
  Vec3,
} from "./types";

/* ------------------------------------------------------------------ */
/* Pose parameters (radians). Character faces +z; its right side is -x. */
/* Shoulder/hip X: negative swings the limb forward. Abduction: + outward. */
/* Elbow / knee: + bends (forearm forward, shin backward).               */
/* ------------------------------------------------------------------ */
export type PoseParams = {
  lean: number;
  twist: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  lShX: number;
  lShZ: number;
  lEl: number;
  rShX: number;
  rShZ: number;
  rEl: number;
  lHipX: number;
  lKnee: number;
  rHipX: number;
  rKnee: number;
  /** >0: hips are supported at this height (sitting) instead of standing on feet */
  seat: number;
  /** legs swung outward (radians): straddling a horse */
  hipSpread?: number;
  /** 10 v2: forearm supination for FK hands (0 = palm toward the thigh, 1 = palm up, e.g. a shrug) */
  palmUp?: number;
};

const P0: PoseParams = {
  lean: 0,
  twist: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  lShX: 0.04,
  lShZ: 0.1,
  lEl: 0.18,
  rShX: 0.04,
  rShZ: 0.1,
  rEl: 0.18,
  lHipX: 0,
  lKnee: 0.02,
  rHipX: 0,
  rKnee: 0.02,
  seat: 0,
};

export const POSES: Record<PoseName, PoseParams> = {
  idle: P0,
  walk: P0,
  point: { ...P0, lean: 0.05, twist: -0.12, rShX: -1.5, rShZ: 0.12, rEl: 0.06, lEl: 0.3, headPitch: 0.05 },
  explain: { ...P0, lean: 0.05, lShX: -0.55, lShZ: 0.3, lEl: 1.25, rShX: -0.5, rShZ: 0.3, rEl: 1.2 },
  lean: { ...P0, lean: 0.38, headPitch: -0.2, lShX: 0.25, rShX: 0.25, lEl: 0.5, rEl: 0.5 },
  /** 09: gentle lean toward the table (torso 0.2 rad, head kept up so it never meets the working arm) */
  reachIn: { ...P0, lean: 0.2, headPitch: 0.12, lShX: 0.15, rShX: 0.15, lEl: 0.35, rEl: 0.35 },
  inspect: {
    ...P0,
    lean: 0.62,
    headPitch: 0.35,
    lHipX: -1.25,
    lKnee: 2.05,
    rHipX: -0.2,
    rKnee: 1.75,
    rShX: -1.1,
    rShZ: 0.05,
    rEl: 0.55,
    lShX: -0.4,
    lEl: 1.1,
  },
  startled: {
    ...P0,
    lean: -0.16,
    headPitch: -0.12,
    lShX: -0.9,
    lShZ: 0.65,
    lEl: 1.5,
    rShX: -0.9,
    rShZ: 0.65,
    rEl: 1.5,
  },
  celebrate: { ...P0, headPitch: -0.2, lShX: -0.3, lShZ: 2.55, lEl: 0.25, rShX: -0.3, rShZ: 2.55, rEl: 0.25 },
  sit: { ...P0, seat: 0.62, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.45, lEl: 0.7, rShX: -0.45, rEl: 0.7 },
  hold: { ...P0, rShX: -0.35, rShZ: 0.12, rEl: 1.45 },
  crouch: { ...P0, lean: 0.42, headPitch: -0.3, lHipX: -1.0, lKnee: 1.7, rHipX: -0.95, rKnee: 1.65, lShX: 0.75, lShZ: 0.2, lEl: 0.3, rShX: 0.75, rShZ: 0.2, rEl: 0.3 },
  airborne: { ...P0, lean: -0.05, headPitch: -0.15, lHipX: -0.35, lKnee: 0.7, rHipX: 0.05, rKnee: 0.45, lShX: -0.35, lShZ: 2.45, lEl: 0.35, rShX: -0.35, rShZ: 2.45, rEl: 0.35 },
  land: { ...P0, lean: 0.25, headPitch: -0.1, lHipX: -0.75, lKnee: 1.25, rHipX: -0.7, rKnee: 1.2, lShX: -0.3, lShZ: 0.55, lEl: 0.4, rShX: -0.3, rShZ: 0.55, rEl: 0.4 },
  shrug: { ...P0, headRoll: 0.12, lShX: -0.25, lShZ: 0.45, lEl: 1.7, rShX: -0.25, rShZ: 0.45, rEl: 1.7, palmUp: 1 },
  pinch: { ...P0, lean: 0.05, rShX: -1.0, rShZ: 0.05, rEl: 1.0, headPitch: 0.05 },
  palms: { ...P0, lean: 0.05, lShX: -1.05, lShZ: -0.35, lEl: 0.75, rShX: -1.05, rShZ: -0.35, rEl: 0.75 },
  present: { ...P0, twist: -0.15, rShX: -0.8, rShZ: 0.55, rEl: 0.45, lEl: 0.3 },
  raiseHand: { ...P0, lShX: -0.4, lShZ: 2.3, lEl: 0.6, rEl: 0.3, headRoll: 0.08 },
  sitHold: { ...P0, seat: 0.62, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.45, lEl: 0.7, rShX: -0.5, rShZ: 0.12, rEl: 1.35 },
  sitPress: { ...P0, seat: 0.62, lean: 0.12, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.45, lEl: 0.7, rShX: -0.7, rShZ: 0.1, rEl: 1.0, headPitch: 0.15 },
  sitExplain: { ...P0, seat: 0.62, lean: 0.1, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.65, lShZ: 0.3, lEl: 1.1, rShX: -0.6, rShZ: 0.3, rEl: 1.1 },
  sitPinch: { ...P0, seat: 0.62, lean: 0.12, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.45, lEl: 0.7, rShX: -1.05, rShZ: 0.05, rEl: 0.95 },
  press: { ...P0, lean: 0.15, rShX: -1.15, rShZ: 0.1, rEl: 0.35, headPitch: 0.0 },
  sitRaise: { ...P0, seat: 0.62, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.4, lShZ: 2.3, lEl: 0.6, rShX: -0.45, rEl: 0.7, headRoll: 0.06 },
  /** seated, torso leaning well over the table so a hand reaches its centre */
  sitReach: { ...P0, seat: 0.62, lean: 0.3, headPitch: 0.25, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.45, lEl: 0.7, rShX: -0.45, rEl: 0.7 },
  /** 06: riding a horse — seated, thighs spread around the barrel, shins down */
  ride: { ...P0, seat: 0.5, hipSpread: 0.42, lHipX: -0.85, lKnee: 1.15, rHipX: -0.85, rKnee: 1.15, lShX: -0.5, lEl: 0.9, rShX: -0.5, rEl: 0.9 },
  /** 06: arms folded across the chest (refusal) */
  fold: { ...P0, lShX: -0.55, lShZ: -0.25, lEl: 2.1, rShX: -0.5, rShZ: -0.25, rEl: 2.05, headPitch: -0.08 },
  /** 06: huddled under a blanket, sitting on the ground, knees up */
  huddle: { ...P0, seat: 0.22, lean: 0.2, lHipX: -1.9, lKnee: 2.3, rHipX: -1.9, rKnee: 2.3, lShX: -0.9, lShZ: -0.2, lEl: 1.6, rShX: -0.9, rShZ: -0.2, rEl: 1.6, headPitch: 0.1 },
  /** 07: a gentle lean over the table for knife work (keeps the head clear of the top-down camera) */
  cut: { ...P0, lean: 0.17, headPitch: 0.15, lShX: 0.2, rShX: 0.2, lEl: 0.4, rEl: 0.4 },
  sitPresent: { ...P0, seat: 0.62, lean: 0.08, lHipX: -1.5, lKnee: 1.45, rHipX: -1.5, rKnee: 1.5, lShX: -0.45, lEl: 0.7, rShX: -1.1, rShZ: 0.25, rEl: 0.3 },
};

const blendPose = (a: PoseParams, b: PoseParams, t: number): PoseParams => {
  const out = { ...a };
  (Object.keys({ ...a, ...b }) as (keyof PoseParams)[]).forEach((k) => {
    out[k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
  });
  return out;
};

/* ------------------------------------------------------------------ */
/* Expressions                                                          */
/* ------------------------------------------------------------------ */
export type ExprParams = {
  browL: number;
  browR: number;
  /** + inner ends up (worried), - inner ends down (cross/skeptical) */
  browTilt: number;
  lid: number;
  eyeScale: number;
  mouthOpen: number;
  mouthWide: number;
  smile: number;
  mouthX: number;
  headRoll: number;
  lean: number;
  recoil: number;
  shrug: number;
  cheeks: number;
};

const E0: ExprParams = {
  browL: 0,
  browR: 0,
  browTilt: 0,
  lid: 0.05,
  eyeScale: 1,
  mouthOpen: 0.02,
  mouthWide: 0.25,
  smile: 0.1,
  mouthX: 0,
  headRoll: 0,
  lean: 0,
  recoil: 0,
  shrug: 0,
  cheeks: 0,
};

export const EXPRESSIONS: Record<ExpressionName, ExprParams> = {
  neutral: E0,
  curious: { ...E0, browL: 0.75, browR: 0.1, mouthOpen: 0.28, mouthWide: 0.1, smile: 0.05, lean: 0.08, headRoll: 0.09 },
  confused: { ...E0, browL: 0.45, browR: -0.35, browTilt: 0.35, mouthX: 0.7, smile: -0.25, headRoll: 0.2, mouthWide: 0.3 },
  surprised: { ...E0, browL: 1, browR: 1, eyeScale: 1.28, lid: 0, mouthOpen: 0.85, mouthWide: 0.1, smile: 0, recoil: 0.14 },
  worried: { ...E0, browL: 0.35, browR: 0.35, browTilt: 0.85, lid: 0.18, mouthOpen: 0.22, mouthWide: 0.5, smile: -0.55, shrug: 0.7 },
  skeptical: { ...E0, browL: -0.55, browR: 0.6, browTilt: -0.2, lid: 0.45, mouthX: -0.65, smile: -0.15, headRoll: -0.1 },
  explaining: { ...E0, browL: 0.25, browR: 0.25, mouthOpen: 0.18, mouthWide: 0.4, smile: 0.35, lean: 0.05 },
  realization: { ...E0, browL: 0.85, browR: 0.85, eyeScale: 1.18, lid: 0, mouthOpen: 0.5, mouthWide: 0.35, smile: 0.45, recoil: 0.05 },
  relieved: { ...E0, browL: -0.05, browR: -0.05, browTilt: 0.15, lid: 0.38, mouthOpen: 0.06, smile: 0.65, shrug: -0.3 },
  happy: { ...E0, browL: 0.35, browR: 0.35, lid: 0.12, mouthOpen: 0.32, mouthWide: 0.6, smile: 1, cheeks: 1 },
  smug: { ...E0, browL: 0.45, browR: -0.15, browTilt: -0.15, lid: 0.4, mouthX: 0.55, smile: 0.75, headRoll: -0.08, lean: -0.06 },
  /** puzzling it out: one brow down, lips pressed to the side, eyes narrowed */
  thinking: { ...E0, browL: 0.55, browR: -0.4, browTilt: 0.15, lid: 0.32, mouthOpen: 0.0, mouthWide: 0.15, mouthX: -0.75, smile: -0.1, headRoll: 0.16, lean: 0.04 },
  /** jaw-drop wonder */
  amazed: { ...E0, browL: 1.1, browR: 1.1, eyeScale: 1.38, lid: 0, mouthOpen: 0.75, mouthWide: 0.4, smile: 0.55, recoil: 0.1, cheeks: 0.5 },
  /** knowing half-smile, one brow up — the presenter's "watch this" */
  intrigued: { ...E0, browL: 0.95, browR: 0.05, browTilt: -0.1, lid: 0.22, mouthOpen: 0.05, mouthWide: 0.3, mouthX: 0.35, smile: 0.55, headRoll: -0.12, lean: 0.05 },
  /** stuck: brows knitted down, frown */
  frustrated: { ...E0, browL: -0.45, browR: -0.45, browTilt: -0.55, lid: 0.25, mouthOpen: 0.08, mouthWide: 0.55, mouthX: 0.3, smile: -0.6, headRoll: -0.06, shrug: 0.5 },
  embarrassed: { ...E0, browL: 0.3, browR: 0.3, browTilt: 0.7, lid: 0.3, mouthX: -0.35, smile: 0.25, mouthWide: 0.55, cheeks: 1, shrug: 0.6, headRoll: 0.1 },
};

const blendExpr = (a: ExprParams, b: ExprParams, t: number): ExprParams => {
  const out = { ...a };
  (Object.keys(a) as (keyof ExprParams)[]).forEach((k) => {
    out[k] = lerp(a[k], b[k], t);
  });
  return out;
};

/* ------------------------------------------------------------------ */
/* Speech: approximate mouth shapes (no phoneme alignment available).   */
/* ------------------------------------------------------------------ */
export type MouthShape = "rest" | "A" | "E" | "O" | "M";
export const MOUTH_SHAPES: Record<MouthShape, { open: number; wide: number }> = {
  rest: { open: 0.04, wide: 0.3 },
  A: { open: 0.95, wide: 0.45 },
  E: { open: 0.45, wide: 0.95 },
  O: { open: 0.8, wide: 0.0 },
  M: { open: 0.0, wide: 0.35 },
};

/* ------------------------------------------------------------------ */
/* Sampling                                                             */
/* ------------------------------------------------------------------ */
export type CharState = {
  pos: Vec3;
  face: number;
  pose: PoseParams;
  expr: ExprParams;
  gaze: Vec3 | "camera";
  prop: PropName;
  blink: number;
  speech: { open: number; wide: number; weight: number };
  walkPhase: number;
  walkWeight: number;
};

const keysWith = <K extends keyof CharKey>(keys: CharKey[], k: K) =>
  keys.filter((x) => x[k] !== undefined).sort((a, b) => a.f - b.f);

const numAt = (keys: CharKey[], k: "x" | "z" | "face" | "lift", frame: number, fallback: number) => {
  const ks = keysWith(keys, k);
  if (ks.length === 0) return fallback;
  if (frame <= ks[0].f) return ks[0][k] as number;
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i];
    const b = ks[i + 1];
    if (frame >= a.f && frame < b.f) {
      if (b.jump) return a[k] as number;
      return lerp(a[k] as number, b[k] as number, easeInOut((frame - a.f) / (b.f - a.f)));
    }
  }
  return ks[ks.length - 1][k] as number;
};

/** Distance travelled on the ground plane up to `frame` (analytic over eased segments). */
const travelled = (keys: CharKey[], frame: number) => {
  // sample in 2-frame steps; deterministic and cheap enough
  let d = 0;
  let px = numAt(keys, "x", 0, 0);
  let pz = numAt(keys, "z", 0, 0);
  for (let f = 2; f <= frame; f += 2) {
    const x = numAt(keys, "x", f, 0);
    const z = numAt(keys, "z", f, 0);
    const step = Math.hypot(x - px, z - pz);
    if (step < 0.3) d += step; // ignore snaps (jump keys)
    px = x;
    pz = z;
  }
  return d;
};

const discreteBlend = <T>(
  keys: CharKey[],
  field: "pose" | "expr",
  frame: number,
  table: Record<string, T>,
  blendFn: (a: T, b: T, t: number) => T,
  def: string,
): T => {
  const ks = keysWith(keys, field);
  let cur = def;
  let prev = def;
  let start = -1e9;
  let len = 12;
  for (const k of ks) {
    if (k.f <= frame) {
      prev = cur;
      cur = k[field] as string;
      start = k.f;
      len = k.blend ?? (field === "expr" ? 12 : 14);
    }
  }
  const t = easeInOut((frame - start) / len);
  return blendFn(table[prev], table[cur], t);
};

const gazeAt = (keys: CharKey[], frame: number): Vec3 | "camera" => {
  const ks = keysWith(keys, "gaze");
  let cur: Vec3 | "camera" = "camera";
  let prev: Vec3 | "camera" = "camera";
  let start = -1e9;
  for (const k of ks) {
    if (k.f <= frame) {
      prev = cur;
      cur = k.gaze!;
      start = k.f;
    }
  }
  const t = easeInOut((frame - start) / 7);
  if (t >= 1 || cur === "camera" || prev === "camera") return t < 0.5 ? prev : cur;
  return [lerp(prev[0], cur[0], t), lerp(prev[1], cur[1], t), lerp(prev[2], cur[2], t)];
};

/** Deterministic blinks every ~2.5–6 s, 6–7 frames long. */
export const blinkAmount = (seed: string, frame: number, fps: number, suppress: [number, number][] = []) => {
  for (const [a, b] of suppress) if (frame >= a && frame < b) return 0;
  const rnd = seeded(seed);
  let t = Math.floor(rnd() * 2 * fps);
  while (t <= frame + 8) {
    const len = 6 + Math.floor(rnd() * 2);
    if (frame >= t && frame < t + len) {
      const p = (frame - t) / len;
      return Math.sin(Math.PI * p);
    }
    t += Math.floor((2.5 + rnd() * 3.5) * fps);
  }
  return 0;
};

const SHAPE_SEQ: MouthShape[] = ["A", "M", "E", "rest", "O", "A", "E", "M", "O", "rest", "A", "E"];

const speechAt = (keys: CharKey[], frame: number, seed: string) => {
  const ks = keysWith(keys, "talk");
  for (const k of ks) {
    const len = k.talk!;
    if (frame >= k.f && frame < k.f + len) {
      const local = frame - k.f;
      const rnd = seeded(`${seed}-${k.f}`);
      // walk through syllables of 5–8 frames each
      let t = 0;
      let idx = Math.floor(rnd() * SHAPE_SEQ.length);
      let shape: MouthShape = "rest";
      let next: MouthShape = "rest";
      let segStart = 0;
      let segLen = 6;
      while (t <= local) {
        segLen = 5 + Math.floor(rnd() * 4);
        shape = SHAPE_SEQ[idx % SHAPE_SEQ.length];
        next = SHAPE_SEQ[(idx + 1) % SHAPE_SEQ.length];
        segStart = t;
        t += segLen;
        idx++;
      }
      const p = clamp((local - segStart) / segLen);
      const a = MOUTH_SHAPES[shape];
      const b = MOUTH_SHAPES[next];
      const mix = easeInOut(clamp((p - 0.6) / 0.4));
      const weight = clamp(local / 4) * clamp((len - local) / 4);
      return { open: lerp(a.open, b.open, mix), wide: lerp(a.wide, b.wide, mix), weight };
    }
  }
  return { open: 0, wide: 0, weight: 0 };
};

export const sampleCharacter = (
  track: CharacterTrack,
  frame: number,
  fps: number,
  sceneId: string,
): CharState => {
  const { keys } = track;
  const x = numAt(keys, "x", frame, 0);
  const z = numAt(keys, "z", frame, 0);
  const face = numAt(keys, "face", frame, 0);
  const x1 = numAt(keys, "x", frame - 1, 0);
  const z1 = numAt(keys, "z", frame - 1, 0);
  const speed = Math.hypot(x - x1, z - z1); // units / frame
  const walkWeight = clamp(speed / 0.012);
  const dist = travelled(keys, frame);
  const stride = 1.1; // one full cycle per 1.1 units -> feet don't slide noticeably
  const walkPhase = (dist / stride) * Math.PI * 2;

  let pose = discreteBlend(keys, "pose", frame, POSES, blendPose, "idle");
  if (walkWeight > 0 && !track.plantedFeet) {
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const walk: PoseParams = {
      ...pose,
      lHipX: pose.lHipX + -0.48 * s,
      rHipX: pose.rHipX + 0.48 * s,
      lKnee: pose.lKnee + Math.max(0, 0.9 * -c) * 0.8 + 0.05,
      rKnee: pose.rKnee + Math.max(0, 0.9 * c) * 0.8 + 0.05,
      lShX: pose.lShX + 0.38 * s,
      rShX: pose.rShX + -0.38 * s,
      twist: pose.twist + 0.06 * s,
      lean: pose.lean + 0.05,
    };
    // never swing an arm that is holding a pose-specific gesture too much
    pose = blendPose(pose, walk, walkWeight);
  }

  // gentle double nod
  for (const k of keysWith(keys, "nod")) {
    const local = frame - k.f;
    if (local >= 0 && local < k.nod!) {
      pose = { ...pose, headPitch: pose.headPitch + 0.2 * Math.sin((local / k.nod!) * Math.PI * 4) * Math.sin((local / k.nod!) * Math.PI) };
    }
  }
  const lift = numAt(keys, "lift", frame, 0);
  const expr = discreteBlend(keys, "expr", frame, EXPRESSIONS, blendExpr, "neutral");
  const propKeys = keysWith(keys, "prop").filter((k) => k.f <= frame);
  const prop = propKeys.length ? propKeys[propKeys.length - 1].prop! : "none";

  return {
    pos: [x, (track.ground ?? 0) + lift, z],
    face,
    pose,
    expr,
    gaze: gazeAt(keys, frame),
    prop,
    blink: blinkAmount(`${track.id}-${sceneId}`, frame, fps),
    speech: speechAt(keys, frame, `${track.id}-${sceneId}`),
    walkPhase,
    walkWeight,
  };
};

/** Leg geometry shared with the renderer for auto-grounding. */
export const LEG = { thigh: 0.42, shin: 0.4, foot: 0.09 };
export const hipHeight = (p: PoseParams) => {
  if (p.seat > 0) return p.seat;
  const drop = (hip: number, knee: number) =>
    LEG.thigh * Math.cos(hip) + LEG.shin * Math.cos(hip + knee);
  return Math.max(drop(p.lHipX, p.lKnee), drop(p.rHipX, p.rKnee)) + LEG.foot;
};

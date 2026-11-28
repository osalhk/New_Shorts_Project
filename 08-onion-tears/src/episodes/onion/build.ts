/**
 * Source scenes (50 fps, 5 s each) → one continuous 30 fps timeline driven by timeline.json:
 *  - each scene's keys are time-scaled onto its new span (a key with `ev` lands on that spoken word instead);
 *  - camera: ONE path — at each scene change it glides (eased, GLIDE frames) from where it was to the new framing
 *    (standing rule: no hard cuts), then a Gaussian over the sampled path keeps the motion flowing (learning 19b);
 *  - characters: ONE track each — same-frame keys merged, position/turn changes eased over TURN frames after a hold.
 */
import { sampleCamera, type CameraState } from "../../lib/anim";
import type { CameraKey, CharKey, CharacterTrack } from "../../lib/types";
import { SRC, type SrcKey } from "./data";
import TL from "./timeline.json";

export const FPS = TL.fps;
export const FRAMES = TL.durationInFrames;
export const GLIDE = 20;
const TURN = 10;
const SRC_LEN = 250;

export type SceneSpan = (typeof SRC)[number] & { startFrame: number; endFrame: number; len: number };
export const SCENES: SceneSpan[] = SRC.map((s) => {
  const t = TL.scenes.find((x) => x.id === s.id);
  if (!t) throw new Error(`scene ${s.id} not in timeline`);
  return { ...s, startFrame: t.startFrame, endFrame: t.endFrame, len: t.endFrame - t.startFrame };
});

export const ev = (name: string): number => {
  const e = (TL.events as Record<string, { contact: number }>)[name];
  if (!e) throw new Error(`event ${name}`);
  return e.contact;
};
export const sceneAt = (g: number) => {
  let k = 0;
  while (k + 1 < SCENES.length && SCENES[k + 1].startFrame <= g) k++;
  return k;
};
/** global frame → the source scene's local 50 fps frame (0..250) */
export const toLocal = (k: number, g: number) => ((g - SCENES[k].startFrame) * SRC_LEN) / SCENES[k].len;
/** source local frame of scene k → global frame */
export const toGlobal = (k: number, f50: number) => SCENES[k].startFrame + (f50 * SCENES[k].len) / SRC_LEN;
/** a timeline event expressed in scene k's local 50 fps frames (for diagrams/props authored in source frames) */
export const evLocal = (k: number, name: string) => toLocal(k, ev(name));

/* ---------------- camera ---------------- */
const camKeys: CameraKey[] = [];
SCENES.forEach((s, k) => {
  s.cam.forEach((c, j) => {
    // scene 0 maps straight; later scenes: the first key lands after the glide, the rest scale into what's left
    const f = k === 0 ? toGlobal(k, c.f) : s.startFrame + GLIDE + (c.f * (s.len - GLIDE)) / SRC_LEN;
    camKeys.push({ ...c, f: Math.round(j === 0 && k === 0 ? 0 : f), move: "smooth", shot: undefined });
  });
  // hold at the boundary so the glide starts exactly on the scene change
  if (k + 1 < SCENES.length) {
    const at = SCENES[k + 1].startFrame;
    const held = sampleCamera(camKeys, at);
    camKeys.push({ f: at, pos: held.pos, target: held.target, fov: held.fov, move: "smooth" });
  }
});
const RAW: CameraState[] = Array.from({ length: FRAMES }, (_, g) => sampleCamera(camKeys, g));
const SIGMA = 4;
const W = Array.from({ length: SIGMA * 3 * 2 + 1 }, (_, i) => Math.exp(-((i - SIGMA * 3) ** 2) / (2 * SIGMA * SIGMA)));
const smooth = (g: number): CameraState => {
  const acc = { pos: [0, 0, 0], target: [0, 0, 0], fov: 0 };
  let ws = 0;
  W.forEach((w, i) => {
    const c = RAW[Math.min(FRAMES - 1, Math.max(0, g + i - SIGMA * 3))];
    for (let a = 0; a < 3; a++) { acc.pos[a] += c.pos[a] * w; acc.target[a] += c.target[a] * w; }
    acc.fov += c.fov * w;
    ws += w;
  });
  return { pos: acc.pos.map((x) => x / ws) as never, target: acc.target.map((x) => x / ws) as never, fov: acc.fov / ws, shot: "one" };
};
const CAM: CameraState[] = Array.from({ length: FRAMES }, (_, g) => smooth(g));
export const camAt = (g: number) => CAM[Math.min(FRAMES - 1, Math.max(0, Math.round(g)))];

/* ---------------- characters ---------------- */
const NUM = ["x", "z", "face"] as const;
const buildTrack = (id: "castNiko" | "castMira", pick: (s: SceneSpan) => SrcKey[]): CharacterTrack => {
  let keys: CharKey[] = [];
  const valAt = (field: (typeof NUM)[number], g: number) => {
    const ks = keys.filter((x) => x[field] !== undefined && x.f <= g).sort((a, b) => a.f - b.f);
    return ks.length ? (ks[ks.length - 1][field] as number) : undefined;
  };
  SCENES.forEach((s, k) => {
    const local = pick(s).map(({ ev: e, ...key }) => ({ ...key, f: Math.round(e ? ev(e) : toGlobal(k, key.f)) }));
    if (k > 0) {
      // turns/steps of the new scene: hold the old value at the cut, ease to the new one over TURN frames
      const hold: CharKey = { f: s.startFrame };
      const moved: CharKey = { f: s.startFrame + TURN };
      for (const fld of NUM) {
        const v0 = valAt(fld, s.startFrame);
        const first = local.find((x) => x.f === s.startFrame && x[fld] !== undefined);
        if (first && v0 !== undefined && Math.abs((first[fld] as number) - v0) > 1e-4) {
          hold[fld] = v0;
          moved[fld] = first[fld] as number;
          for (const x of local) if (x.f === s.startFrame) delete x[fld];
        }
      }
      if (Object.keys(moved).length > 1) local.push(hold, moved);
    }
    keys.push(...local);
  });
  // merge same-frame keys (later wins) so discrete blends start from the real previous pose
  keys.sort((a, b) => a.f - b.f);
  const merged: CharKey[] = [];
  for (const key of keys) {
    const last = merged[merged.length - 1];
    if (last && last.f === key.f) Object.assign(last, key);
    else merged.push({ ...key });
  }
  keys = merged;
  return { id, keys };
};
export const TRACKS = [buildTrack("castNiko", (s) => s.niko), buildTrack("castMira", (s) => s.mira)];

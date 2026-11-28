/**
 * Staging ported from ~/cartoon-explainer/src/episodes/04_onion_interrogation/data.ts (the 7 kept scenes).
 * Keys are in the SOURCE time base: 50 fps, 250-frame (5 s) scenes. build.ts time-scales each scene onto its new
 * span from timeline.json and merges everything into one continuous camera + one track per character.
 */
import type { CameraKey, CharKey, Vec3 } from "../../lib/types";

export const NIKO: Vec3 = [-0.45, 0, -0.6];
export const MIRA: Vec3 = [0.85, 0, -0.65];
export const TOP = 1.0;
export const BOARD: Vec3 = [-0.05, TOP, 0.25];
export const ONION_WHOLE: Vec3 = [0.55, TOP, 0.3];
export const CHOPPED: Vec3 = [-0.12, TOP + 0.02, 0.25];
export const PLATE: Vec3 = [0.75, TOP, 0.35];
const NH: Vec3 = [NIKO[0], 2.06, NIKO[2]];
const MH: Vec3 = [MIRA[0], 1.92, MIRA[2]];

const nikoBase: CharKey = { f: 0, x: NIKO[0], z: NIKO[2], face: 0.15, pose: "idle", expr: "neutral", gaze: CHOPPED };
const miraBase: CharKey = { f: 0, x: MIRA[0], z: MIRA[2], face: -0.2, pose: "idle", expr: "neutral", gaze: NH };
const niko = (keys: SrcKey[]): SrcKey[] => [nikoBase, ...keys];
const mira = (keys: SrcKey[]): SrcKey[] => [miraBase, ...keys];

const twoShot = (push = 0.4): CameraKey[] => [
  { f: 0, pos: [0.2, 1.85, 5.6], target: [0.2, 1.45, -0.2], fov: 38 },
  { f: 249, pos: [0.2, 1.85, 5.6 - push], target: [0.2, 1.45, -0.2], fov: 38, move: "smooth" },
];
const lowerTwoShot = (from: number, to: number): CameraKey[] => [
  { f: 0, pos: [0.2, 1.55, from], target: [0.2, 2.5, -0.3], fov: 40 },
  { f: 249, pos: [0.2, 1.55, to], target: [0.2, 2.5, -0.3], fov: 40, move: "smooth" },
];

/** `ev`: place the key on a timeline event (a spoken word) instead of a source frame. */
export type SrcKey = CharKey & { ev?: string };
export type SceneSrc = { id: string; orig: number; diagram?: boolean; niko: SrcKey[]; mira: SrcKey[]; cam: CameraKey[] };

export const SRC: SceneSrc[] = [
  {
    id: "s01-personal", orig: 0,
    niko: niko([{ f: 0, pose: "idle", expr: "worried", gaze: CHOPPED }, { f: 0, ev: "hook", pose: "explain", expr: "confused", gaze: "camera", blend: 12 }, { f: 0, ev: "personal", expr: "worried", gaze: CHOPPED }, { f: 225, pose: "idle" }]),
    mira: mira([{ f: 0, gaze: CHOPPED, expr: "curious" }]),
    cam: [
      { f: 0, pos: [-0.2, 1.72, 3.75], target: [-0.2, 1.32, -0.1], fov: 36 },
      { f: 249, pos: [-0.2, 1.72, 3.45], target: [-0.2, 1.32, -0.1], fov: 36, move: "smooth" },
    ],
  },
  {
    id: "s03-before-cut", orig: 2,
    niko: niko([{ f: 0, expr: "neutral", gaze: MH }, { f: 0, ev: "cut", expr: "surprised", gaze: MH }, { f: 0, ev: "no", pose: "press", expr: "frustrated", gaze: "camera", blend: 6 }]),
    mira: mira([{ f: 0, pose: "point", face: -0.55, gaze: ONION_WHOLE, expr: "explaining" }, { f: 70, gaze: CHOPPED, face: -0.75 }, { f: 150, pose: "idle", gaze: NH, face: -0.2, expr: "skeptical" }]),
    cam: [
      { f: 0, pos: [0.75, 1.85, 3.9], target: [0.8, 1.55, MIRA[2]], fov: 36 },
      { f: 90, pos: [0.75, 1.85, 3.8], target: [0.8, 1.55, MIRA[2]], fov: 36, move: "smooth" },
      { f: 150, pos: [0.2, 1.85, 4.6], target: [0.2, 1.35, -0.2], fov: 38, move: "smooth" },
      { f: 249, pos: [0.2, 1.85, 4.45], target: [0.2, 1.35, -0.2], fov: 38, move: "smooth" },
    ],
  },
  {
    id: "s05-cells", orig: 4, diagram: true,
    niko: niko([{ f: 0, expr: "curious", gaze: [0, 3.0, 0] }]),
    mira: mira([{ f: 0, expr: "neutral", gaze: [0, 3.0, 0] }]),
    cam: lowerTwoShot(6.1, 5.95),
  },
  {
    id: "s06-irritant", orig: 5, diagram: true,
    niko: niko([{ f: 0, expr: "curious", gaze: [0, 3.0, 0] }, { f: 190, expr: "worried" }]),
    mira: mira([{ f: 0, expr: "neutral", gaze: [0, 3.0, 0] }]),
    cam: lowerTwoShot(5.95, 5.8),
  },
  {
    id: "s07-tears", orig: 6, diagram: true,
    niko: niko([{ f: 0, expr: "curious", gaze: [0, 3.0, 0] }, { f: 200, expr: "realization", gaze: MH }]),
    mira: mira([{ f: 0, pose: "explain", expr: "explaining", gaze: NH }, { f: 0, ev: "reveal", gaze: "camera", expr: "smug" }]),
    cam: lowerTwoShot(5.8, 5.65),
  },
  {
    id: "s08-not-a-review", orig: 7,
    niko: niko([{ f: 0, pose: "hold", expr: "smug", gaze: MH }, { f: 0, ev: "review", pose: "idle", expr: "embarrassed", gaze: "camera", blend: 10 }]),
    mira: mira([{ f: 0, expr: "happy", gaze: NH }]),
    cam: twoShot(),
  },
  {
    id: "s12-dessert", orig: 11,
    niko: niko([{ f: 0, pose: "press", expr: "skeptical", gaze: ONION_WHOLE }, { f: 0, ev: "dessert", pose: "idle", expr: "smug", gaze: "camera", blend: 10 }]),
    mira: mira([{ f: 0, expr: "neutral", gaze: NH }, { f: 0, ev: "dessert", expr: "happy", blend: 12 }]),
    cam: [
      { f: 0, pos: [0.25, 1.85, 4.9], target: [0.25, 1.4, -0.2], fov: 38 },
      { f: 249, pos: [0.25, 1.85, 4.6], target: [0.25, 1.4, -0.2], fov: 38, move: "smooth" },
    ],
  },
];

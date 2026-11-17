import type { CameraKey, CharacterTrack, Label, SoundCue, Vec3 } from "../lib/types";

export type Speaker = "niko" | "mira" | "narrator";
export type ShortLine = { id: string; speaker: Speaker; text: string; at: number; speed?: number };

export type ShortScene = {
  id: string;
  title: string;
  startFrame: number;
  endFrame: number;
  lines: ShortLine[];
  emphasis: string[];
  /** editable on-screen label (null = none) */
  label: string | null;
  /** scene shows a diagram panel in the upper area (captions move up) */
  diagram: boolean;
  set: string;
  characterTracks: CharacterTrack[];
  cameraTrack: CameraKey[];
  labels: Label[];
  soundCues: SoundCue[];
  keysABC: { A: string; B: string; C: string };
  sourceClaimIds: string[];
};

export type MusicPlan = {
  /** scene indices with reduced music density */
  sparse: number[];
  /** [sceneIndex, fromLocalSec, toLocalSec] music silenced */
  silence: [number, number, number][];
  /** global second by which the final resolve chord plays */
  resolveAt: number;
};

export type Cam = { pos: Vec3; target: Vec3; fov: number };

/** Build 12 contiguous 5-second scenes at 50 fps from compact definitions. */
export type SceneDef = Omit<ShortScene, "startFrame" | "endFrame" | "labels" | "sourceClaimIds" | "diagram"> & {
  labels?: Label[];
  claims?: string[];
  diagram?: boolean;
};
export const buildScenes = (defs: SceneDef[], len = 250): ShortScene[] =>
  defs.map((d, i) => ({
    ...d,
    startFrame: i * len,
    endFrame: (i + 1) * len,
    labels: d.labels ?? [],
    sourceClaimIds: d.claims ?? [],
    diagram: d.diagram ?? false,
  }));

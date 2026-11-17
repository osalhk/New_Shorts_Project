import * as THREE from "three";
import type { Vec3 } from "../../lib/types";
import TL from "./timeline.json";

/** Shared world layout + timing for the pizza-box short. Units: metres, y up, camera looks toward −z. */
export const FPS = 30;
export const FRAMES = TL.durationInFrames as number;
const EV = TL.events as Record<string, { contact: number; anticip: number }>;
/** contact frame of a cue (from timeline.json — never typed by hand) */
export const F = (k: string) => {
  const e = EV[k];
  if (!e) throw new Error(`missing cue ${k}`);
  return e.contact;
};

/* ---- set ---- */
export const COUNTER = { x0: -0.8, x1: 0.32, z0: -0.36, z1: 0.74, top: 0.95 };
export const BG = "#1d2a36";
/** fridge: front faces (−0.707, 0, 0.707) so its interior reads from the front camera */
export const FRIDGE = { pos: [1.48, 0, -0.52] as Vec3, yaw: -Math.PI / 4, w: 0.76, h: 1.86, d: 0.62 };
/** the middle shelf (fridge-local y of its top surface) and the open gap on it (local x range) */
export const SHELF_Y = 1.0;
export const GAP = 0.32;
export const fridgeToWorld = (p: Vec3): Vec3 => {
  const v = new THREE.Vector3(...p).applyAxisAngle(new THREE.Vector3(0, 1, 0), FRIDGE.yaw);
  return [v.x + FRIDGE.pos[0], v.y + FRIDGE.pos[1], v.z + FRIDGE.pos[2]];
};
/** where the wedge ends up: centred in the gap, set back on the shelf */
export const SLOT = fridgeToWorld([0, SHELF_Y, 0.02]);
export const FRIDGE_FACE = Math.atan2(-0.707, 0.707) + Math.PI; // a person facing INTO the fridge

/* ---- box ---- */
export const BOX = 0.4; // 16" pizza box
export const WALL_H = 0.045;
export const THICK = 0.006;
export const BASE_SPOT: Vec3 = [0, COUNTER.top, -0.08];
export const LID_SPOT: Vec3 = [0, COUNTER.top, 0.43];

/* ---- Rafi ---- */
/** close enough to reach the base's folds (counter back edge z −0.36) */
export const RAFI_COUNTER: Vec3 = [0, 0, -0.62];
/** at the fridge Rafi stands beside the opening (left of it, door hinges right) so cameras see past him */
export const RAFI_FRIDGE: Vec3 = fridgeToWorld([-0.52, 0, 0.6]);
export const RAFI_FRIDGE_FACE = Math.atan2(SLOT[0] - RAFI_FRIDGE[0], SLOT[2] - RAFI_FRIDGE[2]);

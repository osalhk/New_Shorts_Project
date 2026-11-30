export type Vec3 = [number, number, number];

export type ExpressionName =
  | "neutral"
  | "curious"
  | "confused"
  | "surprised"
  | "worried"
  | "skeptical"
  | "explaining"
  | "realization"
  | "relieved"
  | "happy"
  | "smug"
  | "embarrassed"
  | "thinking"
  | "amazed"
  | "intrigued"
  | "frustrated";

export type PoseName =
  | "idle"
  | "walk"
  | "point"
  | "explain"
  | "lean"
  | "reachIn"
  | "inspect"
  | "startled"
  | "celebrate"
  | "sit"
  | "hold"
  | "crouch"
  | "airborne"
  | "land"
  | "shrug"
  | "pinch"
  | "palms"
  | "present"
  | "raiseHand"
  | "press"
  | "sitHold"
  | "sitPress"
  | "sitExplain"
  | "sitPinch"
  | "sitRaise"
  | "sitPresent"
  | "sitReach"
  | "ride"
  | "fold"
  | "huddle"
  | "cut";

export type PropName =
  | "none"
  | "thermometer"
  | "tablet"
  | "suitcase"
  | "toolbox"
  | "remote"
  | "phone"
  | "mug"
  | "roller"
  | "clipboard"
  | "receipt"
  | "sandwich"
  | "sandwichHat"
  | "card"
  | "bowl"
  | "bread"
  | "trophy"
  | "pitcher";

export type CharacterId = "mira" | "theo" | "niko" | "mira2" | "castNiko" | "castMira" | "rafi" | "jo" | "coach"
  | "farmer" | "sheriff" | "judge" | "wife" | "kid" | "clerk" | "vil1" | "vil2" | "vil3" | "vil4";

/**
 * One keyframe on a character track. Every field except `f` is optional and
 * carries forward until changed. Frames are scene-local.
 * - x/z/face: position interpolates (eased) between consecutive keys that set it.
 * - pose/expr: blend over `blend` frames starting at `f`.
 * - gaze: world-space target or "camera"; eyes move over ~8 frames.
 * - talk: number of frames of approximate (text-free) speech mouth motion starting at f.
 */
export type CharKey = {
  f: number;
  x?: number;
  z?: number;
  face?: number;
  pose?: PoseName;
  expr?: ExpressionName;
  gaze?: Vec3 | "camera";
  prop?: PropName;
  talk?: number;
  blend?: number;
  /** vertical lift above ground (jumps); eases between keys like x/z */
  lift?: number;
  /** number of frames of a gentle double nod starting at f */
  nod?: number;
  /** position snaps to this key's x/z/face (hidden behind a camera cut) instead of easing */
  jump?: boolean;
};

export type CharacterTrack = {
  id: CharacterId;
  /** ground height the character stands on (e.g. platform top) */
  ground?: number;
  /** 10 v2: legs are solved to planted feet (gait.ts) — skip the walk-cycle hip swing */
  plantedFeet?: boolean;
  keys: CharKey[];
};

/** Camera key. `cut` jumps at f; `smooth` eases from the previous key to this one. */
export type CameraKey = {
  f: number;
  pos: Vec3;
  target: Vec3;
  fov?: number;
  move?: "cut" | "smooth" | "linear";
  shot?: string;
};

export type TransitionType = "cut" | "dip-black" | "dip-white" | "train-wipe" | "weld-flash";

export type LabelKind = "title" | "badge" | "card" | "bubble" | "end";

export type Label = {
  id: string;
  from: number;
  to: number;
  text: string;
  sub?: string;
  kind: LabelKind;
  /** 0..1 screen position (top-left of 1080x1920) for card/bubble/badge */
  x?: number;
  y?: number;
};

export type SoundCue = { f: number; id: string; note: string };

export type SceneData = {
  id: string;
  title: string;
  startFrame: number;
  endFrame: number;
  narration: string;
  /** scene-local [start,end) window in which the narration is expected to be spoken */
  narrationWindow: [number, number];
  backgroundId: string;
  characterTracks: CharacterTrack[];
  propTracks: string[];
  cameraTrack: CameraKey[];
  transitionIn: { type: TransitionType; frames: number };
  soundCues: SoundCue[];
  captionIds: string[];
  sourceClaimIds: string[];
  labels: Label[];
};

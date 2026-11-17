/**
 * Coin-toss v2: the single authored source for words, cues, captions and music markers.
 * Times are NEVER typed here: every cue points at a spoken word; build-timeline.ts resolves
 * it from the ElevenLabs character alignment into frames (timeline.json).
 */
export const TAKE = "take4-callum";
/** seconds of music outro after the last spoken word */
export const OUTRO = 1.6;

/** coin flight constants shared by picture (trick.ts) and timeline: airborne time at frame 0, landing τ */
export const FLIGHT = { tau0: 0.12, tauL: 0.51 };

export type SfxId =
  | "catch" | "ding" | "place" | "press" | "glint" | "flick" | "snap" | "ring" | "swish"
  | "ooh" | "rewind" | "slowmo" | "flipWhoosh" | "bonk" | "shimmer" | "sting" | "laugh" | "riser";

export type Cue = {
  name: string;
  /** normalised script word (lowercase letters only) */
  word: string;
  occ?: number;
  at?: "start" | "end";
  /** seconds added after resolving the word */
  offset?: number;
  /** frames of visual anticipation before contact */
  lead?: number;
  sfx?: SfxId;
};

export const CUES: Cue[] = [
  // B1 hook (coin already airborne at frame 0 — loop seam)
  { name: "hookCatch", word: "lost", offset: -0.06, sfx: "catch" },
  { name: "hookReveal", word: "three", sfx: "ding" },
  // B2 gap
  { name: "wideOut", word: "times", at: "end", offset: 0.05 },
  { name: "hop1", word: "coin", occ: 1 },
  { name: "hop1Land", word: "coin", occ: 1, at: "end", offset: 0.1, sfx: "place" },
  { name: "never", word: "never" },
  // B3 grip
  { name: "middle", word: "middle" },
  { name: "gold", word: "gold", occ: 1, sfx: "glint" },
  { name: "pin", word: "pins", lead: 4, sfx: "press" },
  // B4 launch
  { name: "preload", word: "pop", lead: 3 },
  { name: "povGlide", word: "up", occ: 2 },
  { name: "snap", word: "snap", offset: 0.04, lead: 4, sfx: "snap" },
  // B5 illusion
  { name: "illusion", word: "real", occ: 1 },
  // B6 slow-mo replay
  { name: "slow", word: "slow", offset: -0.1, sfx: "rewind" },
  { name: "rewindEnd", word: "down", at: "end", offset: -0.1, sfx: "slowmo" },
  { name: "ghostPop", word: "a", occ: 2, offset: -0.15 },
  { name: "ghostLand", word: "over", offset: 0.12, sfx: "bonk" },
  { name: "wobblePop", word: "yours", offset: -0.25 },
  { name: "wobbleLabel", word: "wobbles" },
  { name: "goldHold", word: "whole" },
  { name: "musicCut", word: "time", occ: 1, at: "end" },
  // B7 payoff
  { name: "catch", word: "catch", offset: 0.08, lead: 5, sfx: "catch" },
  { name: "reveal", word: "still", sfx: "sting" },
  // B8 loop
  { name: "joReact", word: "gold", occ: 3, at: "end", offset: 0.15 },
  { name: "joPoint", word: "calls" },
  { name: "hop2", word: "again" },
  { name: "hop2Land", word: "again", at: "end", offset: -0.1, sfx: "place" },
  { name: "loses", word: "loses" },
  { name: "loopGlide", word: "every", occ: 1 },
  { name: "finalHit", word: "time", occ: 2, at: "end", offset: 0.12 },
];

/** Caption pages: one phrase per sentence, held across pauses. `em` = gold keywords. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Jo's lost this toss… three times.", from: "jos" },
  { text: "Because this coin… never actually flips.", from: "because", em: ["never", "flips"] },
  { text: "Coin on your middle finger.", from: "coin", occ: 2 },
  { text: "Gold side up.", from: "gold", occ: 1, em: ["gold", "side", "up"] },
  { text: "Thumb pins it.", from: "thumb" },
  { text: "Pop it up… and snap.", from: "pop" },
  { text: "To Jo, that's a real flip.", from: "to" },
  { text: "Slow it down.", from: "slow" },
  { text: "A real flip turns over.", from: "a", occ: 2 },
  { text: "Yours only wobbles… gold side up, the whole time.", from: "yours", em: ["wobbles"] },
  { text: "Catch it… still gold.", from: "catch", em: ["still", "gold"] },
  { text: "Jo calls tails again… and loses.", from: "jo", occ: 2, em: ["loses"] },
  { text: "Every single time.", from: "every", occ: 1, em: ["every", "single", "time"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");

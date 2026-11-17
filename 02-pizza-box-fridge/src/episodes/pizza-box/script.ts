/**
 * 02 pizza-box fridge hack — the single authored source for narration, cues, captions.
 * Times are NEVER typed here: every cue points at a spoken word; scripts/audio/build-timeline.ts
 * resolves it from the ElevenLabs character alignment into frames (timeline.json).
 */
export const EP = "pizza-box";
/** chosen voice take (public/pizza-box/takes/<TAKE>.wav + .align.json) */
export const TAKE = "take-liam-1";
/** seconds of music outro after the last spoken word */
export const OUTRO = 1.5;
/** friendly creator voices suit a kitchen hack (Callum = mysterious, used for 01) */
export const VOICES: Record<string, string> = {
  liam: "TX3LPaxmHKxFdv7VOQHJ", will: "bIHbv24MWmeRgasZH58o", chris: "iP95p4xoKVk53GoZ742B", matilda: "XrExE9yKIg1WjnnlVkGX", callum: "N2lVS1w4EtoT3dr4eOWO",
};
export const VOICE = VOICES.liam;

/** v3 audio tags set delivery; ellipses give breathing room for the action */
export const NARRATION = `[casual] Pizza box won't fit in your fridge?

[excited] Make it shrink.

Tear the lid off along the crease.

Fold it into quarters... and rip.

[cheerful] Four plates. Zero dishes.

Stack the slices in one corner.

Fold the sides in... to make walls.

Tuck the top flap over...

[satisfied] and it slides right in.

[warmly] Same pizza. A quarter of the space.`;

export type SfxId =
  | "bump" | "whoosh" | "rustle" | "tear" | "crease" | "fold" | "rip" | "plate" | "slice" | "tuck"
  | "slide" | "fridgeClose" | "pop" | "sting";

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
  // B1 hook: box pushed at a full fridge, it hits the shelf
  { name: "bump", word: "fit", offset: -0.05, lead: 4, sfx: "bump" },
  // B2 promise: glide from fridge to the counter
  { name: "glide", word: "make", occ: 1, offset: -0.3, sfx: "rustle" },
  { name: "shrink", word: "shrink", sfx: "whoosh" },
  // B3 tear lid
  { name: "tear", word: "tear", lead: 3, sfx: "tear" },
  { name: "lidOff", word: "crease", at: "end", offset: -0.05, sfx: "crease" },
  // B4 quarters
  { name: "fold", word: "fold", occ: 1, lead: 3, sfx: "fold" },
  { name: "fold2", word: "quarters", lead: 3, sfx: "fold" },
  { name: "rip", word: "rip", lead: 3, sfx: "rip" },
  // B5 plates
  { name: "plates", word: "four", sfx: "plate" },
  { name: "zero", word: "zero", sfx: "pop" },
  // B6 stack
  { name: "stack", word: "stack", lead: 3, sfx: "slice" },
  { name: "corner", word: "corner", sfx: "slice" },
  // B7 walls
  { name: "sides", word: "sides", lead: 3, sfx: "fold" },
  { name: "walls", word: "walls", sfx: "crease" },
  // B8 tuck
  { name: "tuck", word: "tuck", lead: 3 },
  // the click lands when the tab actually tucks in (end of "over"), not when the word starts
  { name: "tucked", word: "over", at: "end", offset: -0.1, sfx: "tuck" },
  // B9 fridge payoff
  // fridge stays open from the hook: Rafi turns back to it
  { name: "open", word: "and", occ: 2, offset: -0.2, sfx: "whoosh" },
  { name: "slide", word: "slides", lead: 4 },
  // slide sound when the wedge actually enters the shelf gap
  { name: "slideIn", word: "in", occ: 4, lead: 4, sfx: "slide" },
  { name: "inside", word: "in", occ: 4, at: "end", offset: 0.05 },
  // B10 resolve + loop
  { name: "same", word: "same" },
  { name: "space", word: "space", at: "end", offset: 0.15, sfx: "fridgeClose" },
];

/** Caption pages: one phrase per sentence. `em` = gold keywords. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Pizza box won't fit in your fridge?", from: "pizza", occ: 1, em: ["fit"] },
  { text: "Make it shrink.", from: "make", occ: 1, em: ["shrink"] },
  { text: "Tear the lid off along the crease.", from: "tear", em: ["tear"] },
  { text: "Fold it into quarters… and rip.", from: "fold", occ: 1, em: ["quarters"] },
  { text: "Four plates. Zero dishes.", from: "four", em: ["four", "plates"] },
  { text: "Stack the slices in one corner.", from: "stack", em: ["corner"] },
  { text: "Fold the sides in… to make walls.", from: "fold", occ: 2, em: ["walls"] },
  { text: "Tuck the top flap over…", from: "tuck" },
  { text: "and it slides right in.", from: "and", occ: 2, em: ["slides"] },
  { text: "Same pizza. A quarter of the space.", from: "same", em: ["quarter", "space"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");

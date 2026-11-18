/**
 * 03 matchstick square — the single authored source for narration, cues, captions.
 * Times are NEVER typed here: every cue points at a spoken word; scripts/audio/build-timeline.ts
 * resolves it from the ElevenLabs character alignment into frames (timeline.json).
 *
 * Puzzle: four matches form a plus (bottom match pushed up into the centre cell). Move one match to make
 * a square. Answer: slide the bottom match down by one match-width → the four inner ends frame a tiny square.
 */
export const EP = "matchstick";
/** chosen voice take (public/matchstick/takes/<TAKE>.wav + .align.json) */
export const TAKE = "take-callum-1";
/** seconds of music outro after the last spoken word */
export const OUTRO = 1.8;
export const VOICES: Record<string, string> = {
  callum: "N2lVS1w4EtoT3dr4eOWO", liam: "TX3LPaxmHKxFdv7VOQHJ", will: "bIHbv24MWmeRgasZH58o", chris: "iP95p4xoKVk53GoZ742B",
};
/** puzzle/trick → Callum (husky, curious) per the standing voice rule */
export const VOICE = VOICES.callum;

export const NARRATION = `[curious] Move just one match... and turn this plus into a square.

[thoughtful] Most people grab the top one... and try to build a corner.

Still no square. Put it back.

[whispers] Now look closely at the center.

Slide the bottom match down... just a little.

[curious] See the tiny gap where the four ends meet?

[intrigued] That's your square. Nobody said it had to be big.`;

export type SfxId =
  | "tap" | "glint" | "lift" | "place" | "deny" | "slideBack" | "riser" | "scrape" | "settle" | "shimmer" | "hit" | "sting";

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
  // B1 hook: macro on the crossing, explainer's finger taps beside it on "one"
  { name: "one", word: "one", occ: 1, lead: 4, sfx: "tap" },
  // the plus is traced in cyan on "plus", the target square ghost on "square"
  { name: "plus", word: "plus", sfx: "glint" },
  { name: "square1", word: "square", occ: 1 },
  // B2 wrong attempt: solver lifts the top match (motion starts on "grab", click when it leaves the table)
  { name: "grab", word: "grab", lead: 4, sfx: "lift" },
  { name: "corner0", word: "build" },
  // the click lands when the match touches down at the corner (end of "corner")
  { name: "corner", word: "corner", at: "end", offset: -0.08, sfx: "place" },
  // B3 fail + reset
  { name: "still", word: "still", sfx: "deny" },
  { name: "back0", word: "put" },
  { name: "back", word: "back", at: "end", offset: -0.05, sfx: "slideBack" },
  // B4 push in to the centre
  // riser is placed by mix.ts so its swell ENDS on "center" (onset-placement would start it there)
  { name: "look", word: "look" },
  { name: "center", word: "center", at: "end" },
  // B5 the move: motion on "slide", scrape over "down", settles on "little"
  { name: "slide", word: "slide", lead: 3, sfx: "scrape" },
  { name: "settle", word: "little", at: "end", offset: -0.06, sfx: "settle" },
  // B6 reveal: gold outline of the tiny square
  { name: "gap", word: "gap", sfx: "shimmer" },
  { name: "meet", word: "meet" },
  // B7 payoff + loop
  { name: "yours", word: "square", occ: 3, sfx: "hit" },
  { name: "nobody", word: "nobody" },
  { name: "big", word: "big", at: "end", offset: 0.1, sfx: "sting" },
];

/** Caption pages: one phrase per sentence. `em` = gold keywords. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Move just one match…", from: "move", em: ["one"] },
  { text: "and turn this plus into a square.", from: "and", occ: 1, em: ["plus", "square"] },
  { text: "Most people grab the top one…", from: "most" },
  { text: "and try to build a corner.", from: "and", occ: 2, em: ["corner"] },
  { text: "Still no square. Put it back.", from: "still", em: ["no"] },
  { text: "Now look closely at the center.", from: "now", em: ["center"] },
  { text: "Slide the bottom match down… just a little.", from: "slide", em: ["little"] },
  { text: "See the tiny gap where the four ends meet?", from: "see", em: ["tiny", "gap"] },
  { text: "That's your square.", from: "thats", em: ["square"] },
  { text: "Nobody said it had to be big.", from: "nobody", em: ["big"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");

/**
 * 04 shirt fold — the single authored source for narration, cues, captions.
 * Times are NEVER typed here: every cue points at a spoken word; scripts/audio/build-timeline.ts
 * resolves it from the ElevenLabs character alignment into frames (timeline.json).
 *
 * Story = the reference "How To Fold A Shirt In 2 Seconds" (docs/reference-analysis.md), word for word:
 * two imaginary lines → pinch the crossing (B), grip the shoulder (A), cross over and grab the hem (C),
 * uncross → the shirt folds itself in the air → sleeve down, set over → neat rectangle.
 */
export const EP = "shirt";
/** chosen voice take (public/shirt/takes/<TAKE>.wav + .align.json) */
export const TAKE = "take-liam-2h";
/** seconds of music outro after the last spoken word */
export const OUTRO = 1.6;
export const VOICES: Record<string, string> = {
  callum: "N2lVS1w4EtoT3dr4eOWO", liam: "TX3LPaxmHKxFdv7VOQHJ", will: "bIHbv24MWmeRgasZH58o", chris: "iP95p4xoKVk53GoZ742B",
};
/** life hack → Liam (energetic creator) per the standing voice rule */
export const VOICE = VOICES.liam;

/** hook line prepended to the approved take (scripts/audio/splice-hook.ts) — user: "add hooks to engage" */
export const HOOK = `[excited] Stop folding shirts the slow way! [whispers] Watch this...`;
/** the approved body take (take-liam-2), word for word */
export const BODY = `[casual] Lay your shirt flat... and imagine a line across the middle.

Then imagine another line down from the shoulder to the bottom edge.

Now pinch where the two lines cross with one hand, and grip the shoulder with the other.

Without letting go, cross the same hand over and grab the bottom edge on the same line.

[excited] Now uncross your arms... and the shirt folds over itself in the air!

Lay the loose sleeve down first, and set the shirt over the sleeve...

[satisfied] so it forms a neat rectangle. In two seconds.`;
export const NARRATION = `${HOOK}

${BODY}`;

export type SfxId =
  | "drop" | "outline" | "lineDraw" | "dot" | "pinch" | "grip" | "grab" | "cross"
  | "whoosh" | "flap" | "ooh" | "sleeveDown" | "flop" | "pat" | "frame" | "digital" | "ding"
  /** the folder's own reaction vocals (user: "confusion expression sounds" for engagement), in narration pauses */
  | "hmm" | "huh" | "wait" | "whoa"
  /** excitement layer (user: "sound … boring vibe") */
  | "hookHit" | "tick" | "rewind" | "riser" | "boom" | "swish" | "sparkle";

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
  // B0 hook: flash-forward teaser of the in-air fold → rewind whip into the tutorial
  { name: "stop", word: "stop", lead: 2, sfx: "hookHit" },
  { name: "watch", word: "watch", sfx: "tick" },
  { name: "rewind", word: "lay", occ: 1, offset: -0.42, sfx: "rewind" },
  // B1 lay it flat: shirt lowered onto the table, lands at the end of "flat"; outline glow traces it
  { name: "lay", word: "lay", occ: 1 },
  { name: "land", word: "flat", at: "end", offset: -0.12, sfx: "drop" },
  { name: "outline", word: "flat", at: "end", offset: 0.05, sfx: "outline" },
  // B2 line across the middle (draws on "line" → done on "middle")
  { name: "imagine", word: "imagine", occ: 1 },
  { name: "line1", word: "line", occ: 1, sfx: "lineDraw" },
  { name: "middle", word: "middle", at: "end" },
  // B3 line down from the shoulder (draws on "line" #2 → done on "edge"), dot pops at the crossing
  { name: "then", word: "then" },
  { name: "line2", word: "line", occ: 2, sfx: "lineDraw" },
  { name: "shoulder1", word: "shoulder", occ: 1 },
  { name: "edge1", word: "edge", occ: 1, at: "end", sfx: "dot" },
  // reactions in the narration pauses (the face goes confused on the same frame — acting.ts)
  { name: "hmm", word: "edge", occ: 1, at: "end", offset: 0.03, sfx: "hmm" },
  { name: "huh", word: "other", at: "end", offset: 0.04, sfx: "huh" },
  { name: "wait", word: "line", occ: 3, at: "end", offset: 0.06, sfx: "wait" },
  { name: "whoa", word: "air", at: "end", offset: 0.03, sfx: "whoa" },
  // B4 pinch the crossing with the right hand (contact on "cross"), grip the shoulder with the left
  { name: "pinch", word: "pinch", lead: 6 },
  { name: "pinchOn", word: "cross", occ: 1, offset: 0.05, sfx: "pinch" },
  { name: "grip", word: "grip", lead: 6 },
  { name: "gripOn", word: "shoulder", occ: 2, at: "end", offset: -0.05, sfx: "grip" },
  // B5 cross the pinching hand over and grab the hem on the same line
  { name: "without", word: "without" },
  { name: "crossOver", word: "cross", occ: 2, lead: 4, sfx: "cross" },
  { name: "grab", word: "grab", lead: 4 },
  { name: "grabOn", word: "edge", occ: 2, at: "end", offset: -0.05, sfx: "grab" },
  { name: "sameLine", word: "line", occ: 3 },
  // B6 uncross → lift; the shirt flips about the pinch line and hangs folded
  { name: "now2", word: "now", occ: 2 },
  { name: "uncross", word: "uncross", lead: 4, sfx: "whoosh" },
  { name: "folds", word: "folds", sfx: "flap" },
  { name: "boom", word: "folds", offset: -0.04, sfx: "boom" },
  { name: "sparkle", word: "air", sfx: "sparkle" },
  { name: "air", word: "air", offset: -0.05 },
  { name: "ooh", word: "air", at: "end", offset: 0.4, sfx: "ooh" },
  // B7 lay the loose sleeve down, set the shirt over it
  { name: "lay2", word: "lay", occ: 2 },
  { name: "sleeveDown", word: "first", at: "end", offset: -0.1, sfx: "sleeveDown" },
  { name: "set", word: "set", lead: 3 },
  { name: "setDown", word: "sleeve", occ: 2, at: "end", offset: -0.05, sfx: "flop" },
  // B8 payoff: neat rectangle glows, then "2 SECONDS"
  { name: "forms", word: "forms", sfx: "pat" },
  { name: "rectangle", word: "rectangle", sfx: "frame" },
  { name: "two", word: "two", occ: 2, sfx: "digital" },
  { name: "seconds", word: "seconds", at: "end", offset: 0.05, sfx: "ding" },
];

/** Caption pages: short readable phrases (reference style: lower third, white bold). `em` = accent keywords. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Stop folding shirts the slow way!", from: "stop", em: ["stop", "slow"] },
  { text: "Watch this…", from: "watch", em: ["watch"] },
  { text: "Lay your shirt flat…", from: "lay", occ: 1, em: ["flat"] },
  { text: "and imagine a line across the middle.", from: "and", occ: 1, em: ["line", "middle"] },
  { text: "Then imagine another line", from: "then", em: ["line"] },
  { text: "down from the shoulder to the bottom edge.", from: "down", occ: 1, em: ["shoulder"] },
  { text: "Now pinch where the two lines cross", from: "now", occ: 1, em: ["pinch", "cross"] },
  { text: "with one hand,", from: "with", occ: 1 },
  { text: "and grip the shoulder with the other.", from: "and", occ: 2, em: ["grip"] },
  { text: "Without letting go,", from: "without" },
  { text: "cross the same hand over", from: "cross", occ: 2, em: ["cross"] },
  { text: "and grab the bottom edge on the same line.", from: "and", occ: 3, em: ["grab"] },
  { text: "Now uncross your arms…", from: "now", occ: 2, em: ["uncross"] },
  { text: "and the shirt folds over itself in the air!", from: "and", occ: 4, em: ["folds", "air"] },
  { text: "Lay the loose sleeve down first,", from: "lay", occ: 2, em: ["sleeve"] },
  { text: "and set the shirt over the sleeve…", from: "and", occ: 5, em: ["over"] },
  { text: "so it forms a neat rectangle.", from: "so", em: ["rectangle"] },
  { text: "In two seconds.", from: "in", occ: 2, em: ["two", "seconds"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");

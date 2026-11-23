/**
 * 05 voxel shirt fold — single source for narration, cues, captions (times resolved by build-timeline.ts).
 * The 2-second fold: line A across the middle, line B shoulder→hem; pinch A∩B, grip shoulder, cross over to the
 * hem on line B, lift + uncross (folds in mid-air), lay the loose sleeve first, flip over → rectangle.
 */
export const EP = "shirt";
export const TAKE = "take-liam-1";
export const OUTRO = 4.4; // 1.6 s music outro + 2.8 s real-speed replay of the fold
export const VOICES: Record<string, string> = { liam: "TX3LPaxmHKxFdv7VOQHJ", callum: "N2lVS1w4EtoT3dr4eOWO" };
/** life hack → Liam (energetic creator) per the standing voice rule */
export const VOICE = VOICES.liam;

export const NARRATION = `[excited] Fold any T-shirt in two seconds.

[casual] Lay it flat, and picture a line across the middle. Then a second line, from the shoulder down to the hem.

Pinch where the lines cross... and grab the shoulder with your other hand.

Cross over, and grab the hem on the same line.

[excited] Now lift, and uncross your arms... it folds itself in mid-air!

[casual] Lay the loose sleeve down first, then flip the shirt over it.

[satisfied] One neat rectangle. In two seconds.`;

export type SfxId =
  | "whoosh" | "flat" | "lineA" | "lineB" | "pinch" | "grip" | "drag" | "grab" | "lift" | "flap" | "touch" | "lay" | "pat" | "chime" | "tick";

export type Cue = { name: string; word: string; occ?: number; at?: "start" | "end"; offset?: number; lead?: number; sfx?: SfxId };

export const CUES: Cue[] = [
  { name: "hook", word: "fold", occ: 1, sfx: "whoosh" },
  { name: "twoA", word: "two", occ: 1 },
  { name: "flat", word: "flat", lead: 6, sfx: "flat" },
  { name: "lineA", word: "line", occ: 1, sfx: "lineA" },
  { name: "lineB", word: "line", occ: 2, sfx: "lineB" },
  { name: "hem1", word: "hem", occ: 1 },
  // pinch motion starts on "pinch", fingers close where "cross" ends
  { name: "pinch0", word: "pinch" },
  { name: "pinch", word: "cross", occ: 1, offset: 0.15, sfx: "pinch" },
  { name: "grip0", word: "grab", occ: 1 },
  { name: "grip", word: "shoulder", occ: 2, at: "end", offset: -0.05, sfx: "grip" },
  // cross over: drag starts on "cross"#2, the hand lands on the hem at "hem"#2
  { name: "cross0", word: "cross", occ: 2, lead: 3, sfx: "drag" },
  { name: "grab", word: "hem", occ: 2, at: "end", offset: -0.05, sfx: "grab" },
  { name: "lift", word: "lift", lead: 3, sfx: "lift" },
  { name: "uncross", word: "uncross" },
  { name: "air", word: "midair", at: "end", offset: -0.1, sfx: "flap" },
  { name: "sleeve0", word: "loose" },
  { name: "touch", word: "down", occ: 2, sfx: "touch" },
  { name: "flip0", word: "flip" },
  { name: "lay", word: "it", occ: 3, at: "end", offset: -0.03, sfx: "lay" },
  { name: "rect", word: "rectangle", sfx: "pat" },
  { name: "rectEnd", word: "rectangle", at: "end", sfx: "chime" },
  { name: "twoB", word: "two", occ: 2, sfx: "tick" },
  { name: "end", word: "seconds", occ: 2, at: "end" },
];

export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Fold any T-shirt in two seconds.", from: "fold", em: ["two", "seconds"] },
  { text: "Lay it flat, and picture a line across the middle.", from: "lay", occ: 1, em: ["middle"] },
  { text: "Then a second line, from the shoulder down to the hem.", from: "then", em: ["shoulder", "hem"] },
  { text: "Pinch where the lines cross…", from: "pinch", em: ["pinch"] },
  { text: "and grab the shoulder with your other hand.", from: "and", occ: 2, em: ["shoulder"] },
  { text: "Cross over, and grab the hem on the same line.", from: "cross", occ: 2, em: ["hem"] },
  { text: "Now lift, and uncross your arms…", from: "now", em: ["uncross"] },
  { text: "it folds itself in mid-air!", from: "it", occ: 2, em: ["midair"] },
  { text: "Lay the loose sleeve down first,", from: "lay", occ: 2, em: ["sleeve"] },
  { text: "then flip the shirt over it.", from: "then", occ: 2, em: ["flip"] },
  { text: "One neat rectangle. In two seconds.", from: "one", em: ["rectangle", "two", "seconds"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");

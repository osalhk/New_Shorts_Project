/**
 * 08 onion tears — the single authored source for dialogue, cues and captions.
 * Re-cut of ~/cartoon-explainer episode 04 "Onion Interrogation" (60 s → ~35 s), user-chosen "joke arc":
 * original lines 1, 3, 5, 6, 7, 8, 12 (dropped 2, 4, 9, 10, 11). Added Niko's "No!" so Mira's question is answered,
 * and cut "I was making dinner." so the short opens on the hook.
 * Times are never typed: cues point at spoken words; build-timeline.ts resolves them → timeline.json.
 */
export const EP = "onion";
export const FPS = 30;
/** seconds before the first line, and after the last word (music outro) */
export const INTRO = 0.35;
export const OUTRO = 1.9;

export const VOICES = {
  callum: "N2lVS1w4EtoT3dr4eOWO", // narrator — mystery/detective read (standing rule)
  liam: "TX3LPaxmHKxFdv7VOQHJ", // Niko — young, energetic, dramatic
  sarah: "EXAVITQu4vr4xnSDxMaL", // Mira — young, confident, calm skeptic
} as const;
export type Speaker = "niko" | "mira" | "narrator";
export const SPEAKER_VOICE: Record<Speaker, keyof typeof VOICES> = { niko: "liam", mira: "sarah", narrator: "callum" };

export type Line = {
  id: string;
  /** which original scene (cartoon-explainer data.ts) this line's picture comes from */
  scene: string;
  speaker: Speaker;
  /** v3 text incl. [audio tags] */
  tts: string;
  /** caption text (no tags) */
  text: string;
  /** silence before this line, seconds */
  gap: number;
  stability?: number;
};

export const LINES: Line[] = [
  { id: "l01", scene: "s01-personal", speaker: "niko", tts: "[crying] Why is this onion making it... personal?!", text: "Why is this onion making it personal?", gap: INTRO },
  { id: "l03", scene: "s03-before-cut", speaker: "mira", tts: "[skeptical] Were you crying before you cut it?", text: "Were you crying before you cut it?", gap: 0.45 },
  { id: "l03b", scene: "s03-before-cut", speaker: "niko", tts: "[indignant] No!", text: "No!", gap: 0.25, stability: 0 },
  { id: "l05", scene: "s05-cells", speaker: "narrator", tts: "[curious] Cutting damages the onion's cells, bringing chemicals and enzymes together.", text: "Cutting damages the onion's cells, bringing chemicals and enzymes together.", gap: 0.5 },
  { id: "l06", scene: "s06-irritant", speaker: "narrator", tts: "[intrigued] Those reactions make a volatile chemical that drifts up... and irritates your eyes.", text: "Those reactions make a volatile chemical that drifts up and irritates your eyes.", gap: 0.4 },
  { id: "l07", scene: "s07-tears", speaker: "mira", tts: "[matter-of-fact] Your eyes respond the only way they can. They make tears.", text: "Your eyes respond the only way they can. They make tears.", gap: 0.5 },
  { id: "l08", scene: "s08-not-a-review", speaker: "narrator", tts: "[dry] So the tears are a reflex... not a restaurant review.", text: "So the tears are a reflex, not a restaurant review.", gap: 0.55 },
  { id: "l12", scene: "s12-dessert", speaker: "niko", tts: "[sulking] Fine. But it's definitely not invited to dessert.", text: "Fine. But it's definitely not invited to dessert.", gap: 0.5 },
];

export type Cue = {
  name: string;
  /** normalised word (lowercase letters/digits only), searched across the whole dialogue */
  word: string;
  occ?: number;
  at?: "start" | "end";
  offset?: number;
  sfx?: string;
};

/**
 * Energy arc (sound-design skill): hook hit → light detective groove → glide whooshes on scene changes →
 * music DROP on "irritates your eyes" while a riser builds → BOOM on "tears" → sparkle → ding → comic tap at the end.
 */
export const CUES: Cue[] = [
  { name: "hook", word: "why" }, // hookHit is placed on the first sound (the sob), in mix.ts
  { name: "personal", word: "personal" },
  { name: "cut", word: "cut", at: "end", offset: -0.05, sfx: "knifeTap" },
  { name: "no", word: "no", occ: 1, sfx: "thump" },
  { name: "cells", word: "cutting", sfx: "panelIn" },
  { name: "damage", word: "cells", offset: -0.05, sfx: "squish" },
  { name: "together", word: "together", offset: -0.05, sfx: "bubble" },
  { name: "reactions", word: "reactions", sfx: "panelIn" },
  { name: "drifts", word: "drifts", sfx: "waft" },
  { name: "drop", word: "your", occ: 2 }, // music drops as Mira starts; riser ENDS on "tears"
  { name: "eyes1", word: "eyes", occ: 1 },
  { name: "respond", word: "respond", sfx: "panelIn" },
  { name: "reveal", word: "tears", occ: 1, offset: -0.03, sfx: "boom" },
  { name: "tearDrop", word: "tears", occ: 1, at: "end", offset: 0.05, sfx: "drip" },
  { name: "reflex", word: "reflex", sfx: "ding" },
  { name: "review", word: "review", offset: -0.05, sfx: "paperFlip" },
  { name: "fine", word: "fine", sfx: "slideAway" },
  { name: "dessert", word: "dessert", at: "end", offset: -0.02, sfx: "comicTap" },
];

/** Caption pages: one phrase per sentence (≥ 1 s), speaker label from the line; `em` = gold keyword. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Why is this onion making it personal?", from: "why", em: ["onion"] },
  { text: "Were you crying before you cut it?", from: "were", em: ["cut"] },
  { text: "No!", from: "no", occ: 1, em: ["no"] },
  { text: "Cutting damages the onion's cells,", from: "cutting", em: ["cells"] },
  { text: "bringing chemicals and enzymes together.", from: "bringing", em: ["enzymes"] },
  { text: "Those reactions make a volatile chemical", from: "those", em: ["volatile"] },
  { text: "that drifts up and irritates your eyes.", from: "that", occ: 1, em: ["irritates"] },
  { text: "Your eyes respond the only way they can.", from: "your", occ: 2, em: ["respond"] },
  { text: "They make tears.", from: "they", occ: 2, em: ["tears"] },
  { text: "So the tears are a reflex,", from: "so", em: ["reflex"] },
  { text: "not a restaurant review.", from: "not", occ: 1, em: ["review"] },
  { text: "Fine. But it's definitely not invited to dessert.", from: "fine", em: ["dessert"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

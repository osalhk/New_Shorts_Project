/**
 * 10 grilled-cheese hot dog — the single authored source for dialogue, cues and captions.
 * Re-creation of the user's reference ("The Crispy Grilled Cheese Hotdog Hack", 28 s, 6 steps) with our cartoon cast:
 * Niko cooks at a kitchen counter with a flat-top griddle, Mira watches and reacts. Life hack → energetic:
 * narrator = Liam (standing rule), Mira = Sarah (reactions in narration pauses), spoken hook, comment-bait CTA.
 * Times are never typed: cues point at spoken words; build-timeline.ts resolves them → timeline.json.
 */
export const EP = "hotdog";
export const FPS = 30;
export const INTRO = 0.25;
export const OUTRO = 1.6;

export const VOICES = {
  liam: "TX3LPaxmHKxFdv7VOQHJ", // narrator — energetic creator (life-hack rule)
  sarah: "EXAVITQu4vr4xnSDxMaL", // Mira — reactions
} as const;
export type Speaker = "narrator" | "mira";
export const SPEAKER_VOICE: Record<Speaker, keyof typeof VOICES> = { narrator: "liam", mira: "sarah" };

export type Line = { id: string; scene: string; speaker: Speaker; tts: string; text: string; gap: number; stability?: number };

export const LINES: Line[] = [
  { id: "n0", scene: "hook", speaker: "narrator", tts: "[excited] A grilled cheese and a hot dog, in one crispy bite!", text: "A grilled cheese and a hot dog in one crispy bite!", gap: INTRO },
  { id: "n1", scene: "score", speaker: "narrator", tts: "[casual] Score the hot dog on both sides, then throw it on the griddle.", text: "Score the hot dog on both sides, then throw it on the griddle.", gap: 0.3 },
  { id: "n2", scene: "grate", speaker: "narrator", tts: "[cheerful] Grate cheese right into a hot dog bun.", text: "Grate cheese right into a hot dog bun.", gap: 0.3 },
  { id: "n3", scene: "add", speaker: "narrator", tts: "[casual] Next, add the hot dog, and another layer of cheese.", text: "Next, add the hot dog, and another layer of cheese.", gap: 0.3 },
  { id: "n4", scene: "pack", speaker: "narrator", tts: "[casual] Pack it down tight, and butter the griddle.", text: "Pack it down tight, and butter the griddle.", gap: 0.3 },
  { id: "n5", scene: "flip", speaker: "narrator", tts: "[excited] Now flip the whole thing, cheese side down!", text: "Now flip the whole thing, cheese side down!", gap: 0.3 },
  { id: "m1", scene: "flip", speaker: "mira", tts: "[surprised] Wait... upside down?!", text: "Wait... upside down?!", gap: 0.35, stability: 0 },
  { id: "n6", scene: "reveal", speaker: "narrator", tts: "[excited] Trust me. Once the cheese is golden brown, turn it over, and toast the back lightly.", text: "Trust me. Once the cheese is golden brown, turn it over, and toast the back lightly.", gap: 0.35 },
  { id: "n7", scene: "dip", speaker: "narrator", tts: "[cheerful] Then dip it in ketchup, for the perfect crispy grilled cheese hot dog!", text: "Then dip it in ketchup, for the perfect crispy grilled cheese hot dog!", gap: 0.3 },
  { id: "m2", scene: "end", speaker: "mira", tts: "[amazed] Mmm! Listen to that crunch!", text: "Mmm! Listen to that crunch!", gap: 0.75, stability: 0 },
  { id: "n8", scene: "end", speaker: "narrator", tts: "[cheerful] Would you try it?", text: "Would you try it?", gap: 0.3 },
];

export type Cue = { name: string; word: string; occ?: number; at?: "start" | "end"; offset?: number; sfx?: string };

/**
 * Energy arc (sound-design skill, life hack): hook hit + sizzle on "crispy" → knife scores (two strokes) → hot dog
 * thrown on the griddle (sizzle burst, griddle sizzle bed from here) → grater rasps + cheese falling → plop → sprinkle
 * → squish pack → butter melt sizzle → flip whoosh + big sizzle on "down" → music DROP under Mira's "upside down?!"
 * while a riser builds and ENDS on "over" (BOOM, golden crust reveal) → toasting sizzle → ketchup dip squelch →
 * ding on "perfect" → CRUNCH bite → outro.
 */
export const CUES: Cue[] = [
  { name: "hook", word: "a", occ: 1 },
  { name: "crispy", word: "crispy", occ: 1, offset: -0.04, sfx: "crunchHook" },
  { name: "score1", word: "score", offset: -0.05, sfx: "knife" },
  { name: "score2", word: "sides", offset: -0.05, sfx: "knife" },
  { name: "throw", word: "throw", offset: -0.05 },
  { name: "griddle1", word: "griddle", occ: 1, offset: -0.1, sfx: "sizzleHit" },
  { name: "grate", word: "grate", offset: -0.05, sfx: "grater" },
  { name: "bun", word: "bun", occ: 1, offset: -0.05, sfx: "sprinkle" },
  { name: "add", word: "add", offset: -0.03 },
  { name: "plop", word: "dog", occ: 4, offset: -0.06, sfx: "plop" },
  { name: "layer", word: "layer", offset: -0.05, sfx: "grater" },
  { name: "cheese2", word: "cheese", occ: 3, offset: -0.04, sfx: "sprinkle" },
  { name: "pack", word: "pack", offset: -0.04 },
  { name: "tight", word: "tight", offset: -0.06, sfx: "squish" },
  { name: "butter", word: "butter", offset: -0.06, sfx: "butterMelt" },
  { name: "flip", word: "flip", offset: -0.05, sfx: "flipWhoosh" },
  { name: "down", word: "down", occ: 2, offset: -0.06, sfx: "sizzleBig" },
  { name: "wait", word: "wait" },
  { name: "drop", word: "wait", offset: -0.25 },
  { name: "trust", word: "trust" },
  { name: "golden", word: "golden" },
  { name: "turn", word: "turn", offset: -0.05, sfx: "spatula" },
  { name: "reveal", word: "over", occ: 1, offset: -0.03, sfx: "boom" },
  { name: "toast", word: "toast", offset: -0.05, sfx: "sizzleSoft" },
  { name: "dip", word: "dip", offset: -0.03 },
  { name: "ketchup", word: "ketchup", offset: -0.05, sfx: "squelch" },
  { name: "perfect", word: "perfect", offset: -0.03, sfx: "ding" },
  { name: "bite", word: "dog", occ: 5, at: "end", offset: 0.18, sfx: "biteCrunch" },
  { name: "mmm", word: "mmm" },
  { name: "cta", word: "would" },
];

/** Caption pages: one phrase per sentence (≥ 1 s); `em` = gold keyword. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "A grilled cheese and a hot dog", from: "a", occ: 1, em: ["cheese", "dog"] },
  { text: "in one crispy bite!", from: "in", occ: 1, em: ["crispy"] },
  { text: "Score the hot dog on both sides,", from: "score", em: ["score"] },
  { text: "then throw it on the griddle.", from: "then", occ: 1, em: ["griddle"] },
  { text: "Grate cheese right into a hot dog bun.", from: "grate", em: ["grate"] },
  { text: "Next, add the hot dog,", from: "next", em: ["hot", "dog"] },
  { text: "and another layer of cheese.", from: "and", occ: 2, em: ["cheese"] },
  { text: "Pack it down tight, and butter the griddle.", from: "pack", em: ["tight", "butter"] },
  { text: "Now flip the whole thing,", from: "now", em: ["flip"] },
  { text: "cheese side down!", from: "cheese", occ: 4, em: ["down"] },
  { text: "Wait... upside down?!", from: "wait", em: ["upside"] },
  { text: "Trust me. Once the cheese is golden brown,", from: "trust", em: ["golden"] },
  { text: "turn it over, and toast the back lightly.", from: "turn", em: ["over"] },
  { text: "Then dip it in ketchup,", from: "then", occ: 2, em: ["ketchup"] },
  { text: "for the perfect crispy grilled cheese hot dog!", from: "for", em: ["crispy"] },
  { text: "Mmm! Listen to that crunch!", from: "mmm", em: ["crunch"] },
  { text: "Would you try it?", from: "would", em: ["try"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

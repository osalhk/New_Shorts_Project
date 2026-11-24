/**
 * 06 sheriff notch — the single authored source for narration, cues, captions.
 * Story = the reference "The Sheriff Tried to Steal the Farm With One Extra Notch" (docs/reference-analysis.md),
 * retold in OUR OWN WORDS (user chose "own retelling"): same beats, same twists (12 vs 15 notches,
 * the judge matches the halves, 1834 Parliament fire, the sheriff was right — it was kindling).
 * Times are never typed: cues point at spoken words; build-timeline.ts resolves them → timeline.json.
 */
export const EP = "sheriff";
export const TAKE = "take-chris-3";
export const OUTRO = 1.8;
export const VOICES: Record<string, string> = {
  callum: "N2lVS1w4EtoT3dr4eOWO", liam: "TX3LPaxmHKxFdv7VOQHJ", will: "bIHbv24MWmeRgasZH58o", chris: "iP95p4xoKVk53GoZ742B",
};
/** brisk history story: Callum read at ~2 w/s (91 s for 182 words), too slow for a ~60 s short → Chris (energetic storyteller) */
export const VOICE = VOICES.chris;

export const BODY = `[curious] This farmer bet his whole farm on a stick. He split it in two and told the sheriff, "The day these halves stop matching, my farm is yours." [amused] The sheriff howled. "That's not a contract. That's kindling." [curious] But for every coin he paid, the farmer carved a notch across both halves. Twelve coins, twelve notches. A year later, the sheriff's half had fifteen. [surprised] Fifteen? He paid twelve! [serious] "Three more coins, or the farm." The farmer refused, and that night his family slept in the snow. So he dragged the sheriff before the king's judge. [curious] The judge pressed the halves together. The jagged crack clicked shut, but three notches matched nothing. [satisfied] The sheriff gave the farm back. Double. [curious] Wood never splits the same way twice, so a fake notch has no twin. England ran its treasury on these sticks for six hundred years. [serious] Then, in 1834, a clerk fed the old sticks to the stoves under Parliament. By nightfall, Parliament was on fire. [amused] Guess the sheriff was right. It was kindling.`;
export const NARRATION = BODY;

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
  sfx?: string;
};

/**
 * Beats (docs/plan.md). Scenes: S1 snowy farm (deal) → S2 farm, a year later (fraud, eviction) → S3 courtroom
 * (the match) → S4 explainer close-up → S5 treasury → S6 stoves under Parliament → Parliament on fire.
 * SFX land on the word that ENDS the action; reactions sit in measured pauses ≥ 0.3 s.
 */
export const CUES: Cue[] = [
  // S1 hook + deal
  { name: "hook", word: "this", occ: 1, sfx: "hookHit" },
  { name: "stick", word: "stick", sfx: "woodKnock" },
  { name: "split", word: "split", lead: 6, offset: 0.08, sfx: "snap" },
  { name: "offer", word: "the", occ: 2 },
  { name: "yours", word: "yours", at: "end" },
  { name: "laugh", word: "yours", at: "end", offset: 0.12, sfx: "laugh" },
  { name: "howled", word: "howled", sfx: "horse" },
  { name: "kindling1", word: "kindling", occ: 1 },
  // notches: carve once per coin (twelve), coins clink
  { name: "carve", word: "carved", lead: 4, sfx: "carve" },
  { name: "both", word: "both", sfx: "carve" },
  { name: "coins12", word: "coins", occ: 1, sfx: "coins" },
  { name: "notches12", word: "notches", occ: 1, offset: -0.05, sfx: "notchTicks" },
  // S2 a year later: hooves, sheriff's half shows 15
  { name: "year", word: "year", offset: -0.25, sfx: "hooves" },
  { name: "fifteen", word: "fifteen", occ: 1, sfx: "sting" },
  { name: "huh", word: "fifteen", occ: 1, at: "end", offset: 0.05, sfx: "huh" },
  { name: "paid12", word: "twelve", occ: 3 },
  { name: "three1", word: "three", occ: 1 },
  { name: "refused", word: "refused" },
  { name: "snow", word: "snow", offset: -0.1, sfx: "wind" },
  // S3 courtroom
  { name: "dragged", word: "dragged" },
  { name: "gavel", word: "judge", occ: 1, at: "end", offset: 0.12, sfx: "gavel" },
  { name: "press", word: "pressed", lead: 6 },
  { name: "together", word: "together", at: "end", offset: -0.08, sfx: "clack" },
  { name: "clicked", word: "clicked", offset: 0.02, sfx: "click" },
  { name: "three2", word: "three", occ: 2 },
  { name: "nothing", word: "nothing", offset: -0.03, sfx: "boom" },
  { name: "gasp", word: "nothing", at: "end", offset: 0.04, sfx: "gasp" },
  { name: "back", word: "back", at: "end", offset: -0.05, sfx: "coinsBig" },
  { name: "double", word: "double", sfx: "ding" },
  { name: "cheer", word: "double", at: "end", offset: 0.05, sfx: "cheer" },
  // S4 explainer
  { name: "wood", word: "wood" },
  { name: "splits", word: "splits", offset: 0.05, sfx: "crack" },
  { name: "fake", word: "fake" },
  { name: "twin", word: "twin", sfx: "buzz" },
  // S5 treasury, six hundred years
  { name: "england", word: "england", sfx: "chest" },
  { name: "years", word: "years", sfx: "pages" },
  // S6 stoves → Parliament fire
  { name: "then", word: "then", sfx: "clock" },
  { name: "clerk", word: "clerk" },
  { name: "fed", word: "fed", lead: 4, sfx: "sticksIn" },
  { name: "stoves", word: "stoves", sfx: "fireWhoosh" },
  { name: "nightfall", word: "nightfall" },
  { name: "fire", word: "fire", offset: -0.03, sfx: "boom" },
  { name: "blaze", word: "fire", sfx: "blaze" },
  { name: "guess", word: "guess" },
  { name: "kindling2", word: "kindling", occ: 2, at: "end", offset: -0.05, sfx: "crackle" },
];

/** Caption pages: one phrase per sentence, held ≥ 1 s; `em` = gold keywords. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "This farmer bet his whole farm on a stick.", from: "this", em: ["farm", "stick"] },
  { text: "He split it in two and told the sheriff,", from: "he", occ: 1, em: ["split"] },
  { text: "\u201cThe day these halves stop matching,", from: "the", occ: 2, em: ["matching"] },
  { text: "my farm is yours.\u201d", from: "my", em: ["farm"] },
  { text: "The sheriff howled.", from: "the", occ: 3, em: ["howled"] },
  { text: "\u201cThat\u2019s not a contract. That\u2019s kindling.\u201d", from: "thats", occ: 1, em: ["kindling"] },
  { text: "But for every coin he paid,", from: "but", occ: 1, em: ["coin"] },
  { text: "the farmer carved a notch across both halves.", from: "the", occ: 4, em: ["notch", "both"] },
  { text: "Twelve coins, twelve notches.", from: "twelve", occ: 1, em: ["twelve"] },
  { text: "A year later, the sheriff\u2019s half had fifteen.", from: "a", occ: 4, em: ["fifteen"] },
  { text: "Fifteen? He paid twelve!", from: "fifteen", occ: 2, em: ["fifteen", "twelve"] },
  { text: "\u201cThree more coins, or the farm.\u201d", from: "three", occ: 1, em: ["three", "farm"] },
  { text: "The farmer refused,", from: "the", occ: 7, em: ["refused"] },
  { text: "and that night his family slept in the snow.", from: "and", occ: 2, em: ["snow"] },
  { text: "So he dragged the sheriff before the king\u2019s judge.", from: "so", occ: 1, em: ["judge"] },
  { text: "The judge pressed the halves together.", from: "the", occ: 11, em: ["together"] },
  { text: "The jagged crack clicked shut,", from: "the", occ: 13, em: ["clicked"] },
  { text: "but three notches matched nothing.", from: "but", occ: 2, em: ["three", "nothing"] },
  { text: "The sheriff gave the farm back. Double.", from: "the", occ: 14, em: ["double"] },
  { text: "Wood never splits the same way twice,", from: "wood", em: ["never", "twice"] },
  { text: "so a fake notch has no twin.", from: "so", occ: 2, em: ["fake", "twin"] },
  { text: "England ran its treasury on these sticks for 600 years.", from: "england", em: ["treasury"] },
  { text: "Then, in 1834,", from: "then", em: ["1834"] },
  { text: "a clerk fed the old sticks to the stoves under Parliament.", from: "a", occ: 6, em: ["stoves"] },
  { text: "By nightfall, Parliament was on fire.", from: "by", em: ["fire"] },
  { text: "Guess the sheriff was right.", from: "guess", em: ["right"] },
  { text: "It was kindling.", from: "it", occ: 2, em: ["kindling"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

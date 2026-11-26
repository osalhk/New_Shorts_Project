/**
 * 07 infinite chocolate — the single authored source for narration, cues, captions.
 * Story = the reference "infinite chocolate bar" short (docs/reference-analysis.md), retold in OUR OWN WORDS
 * (user chose "own-words retelling"): cut into 3 pieces → swap → extra square → again → "infinite?" → the bar
 * gets shorter every time → the missing strip = the free square → you run out.
 * Times are never typed: cues point at spoken words; build-timeline.ts resolves them → timeline.json.
 */
export const EP = "chocolate";
export const TAKE = "take-chris-1";
export const OUTRO = 1.8;
export const VOICES: Record<string, string> = {
  callum: "N2lVS1w4EtoT3dr4eOWO", liam: "TX3LPaxmHKxFdv7VOQHJ", will: "bIHbv24MWmeRgasZH58o", chris: "iP95p4xoKVk53GoZ742B",
};
/** brisk trick reveal at the reference pace (~2.7 w/s): Chris (06 learning — Callum reads ~2 w/s) */
export const VOICE = VOICES.chris;

export const BODY = `[excited] This chocolate bar never runs out. Watch. Cut it into three pieces, swap the top two, and push them back together. A free extra square! Do it again, another one. And again! Infinite chocolate, right? [curious] Not quite. Every swap makes the bar a tiny bit shorter. The grid fools your eyes, so it looks the same size, but the missing strip is exactly as big as your free square. [amused] Keep going, and eventually you're left with no bar at all. Just a pile of squares.`;
export const NARRATION = BODY;

export type Cue = {
  name: string;
  /** normalised script word (lowercase letters/digits only) */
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
 * Beats (docs/plan.md). SFX land on the word that ENDS the action; reactions sit in measured pauses ≥ 0.3 s.
 */
export const CUES: Cue[] = [
  // hook: the bar on the table, push-in
  { name: "hook", word: "this", occ: 1, sfx: "hookHit" },
  { name: "watch", word: "watch", sfx: "foilRip" },
  // round 1: two knife cuts (diagonal, vertical), swap, push together, snap off the extra square
  { name: "cut", word: "cut", lead: 8 },
  { name: "cutDiag", word: "into", offset: -0.05, sfx: "knifeCut" },
  { name: "cutVert", word: "pieces", offset: 0.05, sfx: "knifeCut2" },
  { name: "swap", word: "swap", occ: 1, sfx: "slide" },
  { name: "push", word: "push", sfx: "slide2" },
  { name: "together", word: "together", at: "end", offset: -0.08, sfx: "clack" },
  { name: "free", word: "free", occ: 1 },
  { name: "extra", word: "square", occ: 1, offset: -0.05, sfx: "snap" },
  // fast rounds 2 + 3
  { name: "again1", word: "again", occ: 1, sfx: "zipFast" },
  { name: "another", word: "one", occ: 1, sfx: "pop" },
  { name: "again2", word: "again", occ: 2, sfx: "pop2" },
  // the greedy beat at the cast
  { name: "infinite", word: "infinite", sfx: "sparkle" },
  { name: "right", word: "right", occ: 1 },
  // pause after "right?" = 0.81 s → Rafi's greedy "Ooh, yes!"
  { name: "ooh", word: "right", occ: 1, at: "end", offset: 0.06, sfx: "ooh" },
  // drop → ghost of the original bar → riser → boom on the reveal
  { name: "notquite", word: "not", sfx: "recordStop" },
  { name: "shorter", word: "shorter", offset: -0.03, sfx: "tick" },
  { name: "grid", word: "grid" },
  { name: "same", word: "same" },
  { name: "missing", word: "missing", sfx: "ghost" },
  { name: "exactly", word: "exactly" },
  { name: "reveal", word: "square", occ: 2, offset: -0.03, sfx: "boom" },
  { name: "slivers", word: "square", occ: 2, at: "end", offset: 0.02, sfx: "slots" },
  // pause after the reveal = 1.17 s → Rafi deflates: "Aww, no..."
  { name: "aww", word: "square", occ: 2, at: "end", offset: 0.3, sfx: "aww" },
  // ending: fast-forward until the bar is gone
  { name: "keep", word: "keep", sfx: "zipLong" },
  { name: "nobar", word: "bar", occ: 3, sfx: "poof" },
  { name: "pile", word: "pile", sfx: "clatter" },
  { name: "end", word: "squares", at: "end", offset: -0.05, sfx: "ding" },
];

/** Caption pages: one phrase per sentence, held ≥ 1 s; `em` = gold keywords. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "This chocolate bar never runs out. Watch.", from: "this", em: ["never"] },
  { text: "Cut it into three pieces,", from: "cut", em: ["three"] },
  { text: "swap the top two,", from: "swap", occ: 1, em: ["swap"] },
  { text: "and push them back together.", from: "and", occ: 1 },
  { text: "A free extra square!", from: "a", occ: 1, em: ["extra"] },
  { text: "Do it again, another one. And again!", from: "do", em: ["another", "again"] },
  { text: "Infinite chocolate, right?", from: "infinite", em: ["infinite"] },
  { text: "Not quite.", from: "not", em: ["not"] },
  { text: "Every swap makes the bar a tiny bit shorter.", from: "every", em: ["shorter"] },
  { text: "The grid fools your eyes,", from: "the", occ: 3, em: ["grid"] },
  { text: "so it looks the same size,", from: "so", em: ["same"] },
  { text: "but the missing strip is exactly as big as your free square.", from: "but", em: ["missing", "square"] },
  { text: "Keep going, and eventually", from: "keep", em: ["eventually"] },
  { text: "you’re left with no bar at all.", from: "youre", em: ["no"] },
  { text: "Just a pile of squares.", from: "just", em: ["pile"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

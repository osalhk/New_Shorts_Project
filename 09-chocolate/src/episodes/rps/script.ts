/**
 * 09 chocolate RPS — the single authored source for dialogue, cues and captions.
 * Re-creation of the user's reference (rock-paper-scissors mind trick, 32 s) as a duel for the LAST chocolate bar:
 * Niko uses the three tricks on Mira (flash scissors → rock; elbow-out tell → paper → scissors; tight rising fist
 * → rock → paper) and wins the bar 3–0. Narrator = Callum (trick → curious), Niko = Liam, Mira = Sarah.
 * Times are never typed: cues point at spoken words; build-timeline.ts resolves them → timeline.json.
 */
export const EP = "rps";
export const FPS = 30;
export const INTRO = 0.3;
export const OUTRO = 1.9;

export const VOICES = {
  callum: "N2lVS1w4EtoT3dr4eOWO", // narrator — mystery/trick read (standing rule)
  liam: "TX3LPaxmHKxFdv7VOQHJ", // Niko — young, energetic
  sarah: "EXAVITQu4vr4xnSDxMaL", // Mira — confident, competitive
} as const;
export type Speaker = "niko" | "mira" | "narrator";
export const SPEAKER_VOICE: Record<Speaker, keyof typeof VOICES> = { niko: "liam", mira: "sarah", narrator: "callum" };

export type Line = { id: string; scene: string; speaker: Speaker; tts: string; text: string; gap: number; stability?: number };

export const LINES: Line[] = [
  { id: "l01", scene: "hook", speaker: "niko", tts: "[excited] Last chocolate bar. Rock, paper, scissors for it!", text: "Last chocolate bar. Rock, paper, scissors for it!", gap: INTRO },
  { id: "l02", scene: "hook", speaker: "mira", tts: "[confident] Oh, you're on.", text: "Oh, you're on.", gap: 0.25 },
  { id: "n1", scene: "flash", speaker: "narrator", tts: "[curious] Quickly flash scissors with your hand, and that image sticks in their mind.", text: "Quickly flash scissors with your hand, and that image sticks in their mind.", gap: 0.35 },
  { id: "n2", scene: "round1", speaker: "narrator", tts: "[intrigued] Now they're more likely to throw scissors without realizing it... so you throw rock.", text: "Now they're more likely to throw scissors without realizing it, so you throw rock.", gap: 0.3 },
  { id: "l03", scene: "round1", speaker: "mira", tts: "[annoyed] Hey!", text: "Hey!", gap: 0.35, stability: 0 },
  { id: "n3", scene: "paper", speaker: "narrator", tts: "[curious] Next, watch their arm. If it rotates while the elbow moves out, the hand has room to spread open. That's paper, so throw scissors.", text: "Next, watch their arm. If it rotates while the elbow moves out, the hand has room to spread open. That's paper, so throw scissors.", gap: 0.4 },
  { id: "n4", scene: "rock", speaker: "narrator", tts: "[intrigued] And if their hand tightens and rises, it's almost certainly rock. Throw paper.", text: "And if their hand tightens and rises, it's almost certainly rock. Throw paper.", gap: 0.45 },
  { id: "l04", scene: "end", speaker: "mira", tts: "[frustrated] How do you keep winning?!", text: "How do you keep winning?!", gap: 0.45 },
  { id: "l05", scene: "end", speaker: "niko", tts: "[smug] It's all in the hands.", text: "It's all in the hands.", gap: 0.3 },
];

export type Cue = { name: string; word: string; occ?: number; at?: "start" | "end"; offset?: number; sfx?: string };

/**
 * Energy arc (sound-design skill, curious trick + fun stakes): hook hit + bar slammed on the table → knuckle crack →
 * scissors flash sparkle → thought-bubble pop → three pumps → reveal slam on "rock" + win ding → arrow swooshes on the
 * tells → second round slam → music DROP on the final tell while a riser builds and ENDS on "paper" (BOOM, win 3) →
 * chocolate snap + crunch on "hands".
 */
export const CUES: Cue[] = [
  { name: "hook", word: "last" },
  { name: "slamBar", word: "bar", occ: 1, offset: -0.05, sfx: "wrapperSlap" },
  { name: "rpsTitle", word: "rock", occ: 1 },
  { name: "youreOn", word: "oh", offset: -0.1, sfx: "knuckles" },
  { name: "flash", word: "flash", offset: -0.03, sfx: "flashSparkle" },
  { name: "mind", word: "mind", offset: -0.08, sfx: "bubblePop" },
  { name: "likely", word: "likely" },
  { name: "scissorsThink", word: "scissors", occ: 3, offset: -0.05, sfx: "shimmer" },
  { name: "pump1", word: "so", occ: 1, offset: -0.05 },
  { name: "win1", word: "rock", occ: 2, offset: -0.03, sfx: "slam" },
  { name: "win1b", word: "rock", occ: 2, at: "end", offset: 0.08, sfx: "ding" },
  { name: "hey", word: "hey", sfx: "thump" },
  { name: "arm", word: "arm", sfx: "panelIn" },
  { name: "rotates", word: "rotates", sfx: "twist" },
  { name: "elbowOut", word: "out", occ: 1, sfx: "swoosh" },
  { name: "spread", word: "spread", sfx: "fan" },
  { name: "paperSay", word: "paper", occ: 2 },
  { name: "pump2", word: "so", occ: 2, offset: -0.05 },
  { name: "win2", word: "scissors", occ: 4, offset: -0.03, sfx: "slam" },
  { name: "win2b", word: "scissors", occ: 4, at: "end", offset: 0.05, sfx: "ding" },
  { name: "drop", word: "and", occ: 2 },
  { name: "tightens", word: "tightens", sfx: "squeeze" },
  { name: "rises", word: "rises", sfx: "rise" },
  { name: "rockSay", word: "rock", occ: 3 },
  { name: "pump3", word: "throw", occ: 4, offset: -0.05 },
  { name: "reveal", word: "paper", occ: 3, offset: -0.03, sfx: "boom" },
  { name: "how", word: "how", sfx: "slideAway" },
  { name: "hands", word: "hands", occ: 1, offset: -0.05, sfx: "chocSnap" },
  { name: "crunch", word: "hands", occ: 1, at: "end", offset: 0.35, sfx: "crunch" },
];

/** Caption pages: one phrase per sentence (≥ 1 s), speaker label from the line; `em` = gold keyword. */
export const PAGES: { text: string; from: string; occ?: number; em?: string[] }[] = [
  { text: "Last chocolate bar.", from: "last", em: ["chocolate"] },
  { text: "Rock, paper, scissors for it!", from: "rock", occ: 1, em: ["scissors"] },
  { text: "Oh, you're on.", from: "oh", em: ["on"] },
  { text: "Quickly flash scissors with your hand,", from: "quickly", em: ["flash"] },
  { text: "and that image sticks in their mind.", from: "and", occ: 1, em: ["mind"] },
  { text: "Now they're more likely to throw scissors", from: "now", em: ["scissors"] },
  { text: "without realizing it, so you throw rock.", from: "without", em: ["rock"] },
  { text: "Hey!", from: "hey", em: ["hey"] },
  { text: "Next, watch their arm.", from: "next", em: ["arm"] },
  { text: "If it rotates while the elbow moves out,", from: "if", occ: 1, em: ["elbow"] },
  { text: "the hand has room to spread open.", from: "the", occ: 2, em: ["spread"] },
  { text: "That's paper, so throw scissors.", from: "thats", em: ["paper"] },
  { text: "And if their hand tightens and rises,", from: "and", occ: 2, em: ["tightens"] },
  { text: "it's almost certainly rock. Throw paper.", from: "its", occ: 1, em: ["rock"] },
  { text: "How do you keep winning?!", from: "how", em: ["winning"] },
  { text: "It's all in the hands.", from: "its", occ: 2, em: ["hands"] },
];

export const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Generate the chocolate sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import { ffmpeg } from "./ff";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/chocolate/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** energetic trick short (reference re-creation): chunky chocolate foley, knife, pops, risers, booms. */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambKitchen: { text: "Bright cosy home kitchen ambience in the afternoon: steady warm room tone, a fridge humming softly, faint birds outside the window, continuous, no music, no voices", dur: 20, loop: true, inf: 0.5 },
  hookHit: { text: "Punchy modern trailer impact with a fast whoosh in, deep sub drop and bright snare crack, viral short video intro hit", dur: 1.2, inf: 0.75 },
  foilRip: { text: "Unwrapping a chocolate bar: quick crinkly foil wrapper tear and paper rustle, close up, ASMR", dur: 0.8, inf: 0.8 },
  knifeCut: { text: "A big kitchen knife slicing through a thick solid chocolate bar on a wooden cutting board, crisp crunchy snap and a knife tap on the board, close up, ASMR", dur: 0.8, inf: 0.8 },
  knifeCut2: { text: "A knife pressing down through a chunk of hard chocolate with a sharp clean crack, then tapping a wooden board, close up", dur: 0.7, inf: 0.8 },
  slide: { text: "Chunky pieces of chocolate sliding across a smooth wooden table, short smooth scrape, close up", dur: 0.8, inf: 0.8 },
  slide2: { text: "A piece of chocolate pushed across a wooden board, soft scrape ending in a gentle bump, close up", dur: 0.7, inf: 0.8 },
  clack: { text: "Two thick pieces of chocolate pushed together with a firm satisfying click, close up", dur: 0.5, inf: 0.8 },
  snap: { text: "Snapping one square off a thick chocolate bar with a loud crisp crack, very satisfying, close up, ASMR", dur: 0.6, inf: 0.85 },
  zipFast: { text: "Fast forward tape zip, quick cartoon speed up whoosh, short", dur: 0.6, inf: 0.75 },
  pop: { text: "A satisfying bubbly pop with a little bright chime, reward collect sound, short", dur: 0.5, inf: 0.8 },
  pop2: { text: "A higher pitched satisfying pop with a sparkly bright chime, second reward collect sound, short", dur: 0.5, inf: 0.8 },
  sparkle: { text: "Magical twinkling sparkle shimmer with a rising glissando, wonder and greed, short", dur: 1.2, inf: 0.7 },
  recordStop: { text: "Record scratch and tape stop slowing down to silence, the music stops, comedic sudden halt", dur: 0.8, inf: 0.8 },
  tick: { text: "A single crisp ruler measuring tick and soft clock click, precise, close up", dur: 0.5, inf: 0.8 },
  ghost: { text: "A soft airy magical shimmer whoosh as a translucent outline appears, mysterious reveal hint", dur: 1.0, inf: 0.7 },
  riser: { text: "Exciting rising synth riser with building white noise sweep and accelerating drum roll, tension build up before a drop", dur: 3.0, inf: 0.7 },
  boom: { text: "Big satisfying cinematic boom impact with a whoosh and sparkly shimmer tail, magic reveal moment, energetic", dur: 1.6, inf: 0.7 },
  slots: { text: "Four thin chocolate slices clicking neatly into place one after another, quick satisfying clicks, close up", dur: 0.8, inf: 0.8 },
  zipLong: { text: "Long fast forward time lapse whoosh with a speeding up tape warble, everything accelerating", dur: 2.0, inf: 0.7 },
  poof: { text: "A cartoon poof as something vanishes into thin air, soft puff of air with a tiny sparkle, short", dur: 0.6, inf: 0.8 },
  clatter: { text: "A pile of small chocolate squares tumbling onto a wooden table, little clattering knocks, close up", dur: 0.9, inf: 0.8 },
  ding: { text: "Bright satisfying success ding with a soft sparkle tail, clean and cheerful, short", dur: 1.4, inf: 0.7 },
  swish: { text: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition", dur: 0.6, inf: 0.75 },
};

/** upbeat creator bed with steady energy so the mix can do the arc (drop, riser, boom) */
const MUSIC_PROMPT =
  "Upbeat, energetic and fun instrumental for a viral TikTok food trick video. Punchy drums with claps, funky slap bass, bright plucky synth and marimba hook, playful percussion, confident groove that keeps driving, exciting and catchy, 120 BPM, G major, no vocals, consistent energy all the way through so it can sit under a voice over";

const ff = (src: string, dst: string) => {
  ffmpeg(["-i", src, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", dst]);
};
const post = async (url: string, body: unknown) => {
  const r = await fetch(url, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return Buffer.from(await r.arrayBuffer());
};

(async () => {
  const only = process.argv.slice(2);
  const jobs = Object.entries(SFX).filter(([id]) => (!only.length || only.includes(id)) && !fs.existsSync(path.join(dir, `${id}.wav`)));
  const run = async ([id, s]: (typeof jobs)[number]) => {
    const buf = await post("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
      text: s.text, duration_seconds: s.dur, prompt_influence: s.inf ?? 0.5, loop: !!s.loop, model_id: "eleven_text_to_sound_v2",
    });
    fs.writeFileSync(path.join(dir, `${id}.mp3`), buf);
    ff(path.join(dir, `${id}.mp3`), path.join(dir, `${id}.wav`));
    console.log(`sfx ${id} ok`);
  };
  // account limit: 3 concurrent requests → 2 workers + music
  const music = (async () => {
    if ((only.length && !only.includes("music")) || fs.existsSync(path.join(dir, "music.wav"))) return;
    // music must outlast the picture (~10% longer)
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 38000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

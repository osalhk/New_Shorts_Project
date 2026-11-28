/**
 * Generate the onion sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import fs from "node:fs";
import path from "node:path";
import { ffmpeg } from "./ff";
import { EP } from "../../src/episodes/onion/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** playful kitchen "interrogation": close-up kitchen foley, paper diagram cards, one riser → boom reveal. */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambKitchen: { text: "Cosy home kitchen ambience in the evening: steady warm room tone, a fridge humming, a pot simmering gently on the stove, continuous, no music, no voices", dur: 20, loop: true, inf: 0.5 },
  hookHit: { text: "Punchy modern trailer impact with a fast whoosh in, deep sub drop and bright snare crack, viral short video intro hit", dur: 1.2, inf: 0.75 },
  knifeTap: { text: "A kitchen knife set down on a wooden chopping board with a firm wooden clack, close up, ASMR", dur: 0.5, inf: 0.8 },
  thump: { text: "A flat hand slapping down on a wooden kitchen counter once, firm thump, close up", dur: 0.5, inf: 0.8 },
  panelIn: { text: "A paper card flipping into view with a quick airy swish and a soft papery pop, clean UI transition, short", dur: 0.6, inf: 0.75 },
  squish: { text: "A sharp knife slicing through a crisp raw onion on a wooden board, juicy crunchy cut, close up, ASMR", dur: 0.7, inf: 0.8 },
  bubble: { text: "Gentle fizzy chemical reaction, small bubbles popping and a soft sparkling hiss, curious science sound, short", dur: 1.0, inf: 0.7 },
  waft: { text: "A soft airy rising shimmer, like an invisible vapour drifting upward, light breathy whoosh going up, mysterious", dur: 1.5, inf: 0.7 },
  riser: { text: "Exciting rising synth riser with building white noise sweep and accelerating drum roll, tension build up before a drop", dur: 3.0, inf: 0.7 },
  boom: { text: "Big satisfying cinematic boom impact with a whoosh and sparkly shimmer tail, magic reveal moment, energetic", dur: 1.6, inf: 0.7 },
  drip: { text: "A single clean water droplet falling and plinking, cute and clear, close up", dur: 0.5, inf: 0.8 },
  ding: { text: "Bright satisfying success ding with a soft sparkle tail, clean and cheerful, short", dur: 1.4, inf: 0.7 },
  paperFlip: { text: "A small paper card quickly flipped face down and slid off a wooden table, papery swish, close up", dur: 0.6, inf: 0.8 },
  slideAway: { text: "A round onion pushed across a wooden counter, short smooth rolling scrape ending in a soft bump, close up", dur: 0.7, inf: 0.8 },
  comicTap: { text: "Two soft playful pizzicato notes and a light woodblock tap, cheeky button ending sting, short", dur: 0.8, inf: 0.75 },
  swish: { text: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition", dur: 0.6, inf: 0.75 },
};

/** steady-energy bed so the mix does the arc (drop, riser, boom) */
const MUSIC_PROMPT =
  "Playful, curious detective groove instrumental for a funny science explainer short: walking upright bass, brushed drums with a crisp snare, finger snaps, pizzicato strings and a sly vibraphone hook, bouncy and confident, 112 BPM, D minor, no vocals, consistent energy all the way through so it can sit under dialogue";

const ff = (src: string, dst: string) => ffmpeg(["-i", src, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", dst]);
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
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 40000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

/**
 * Generate the grilled-cheese hot dog sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import fs from "node:fs";
import path from "node:path";
import { ffmpeg } from "./ff";
import { EP } from "../../src/episodes/hotdog/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** grilled-cheese hot dog at a kitchen counter with a flat-top griddle: energetic life hack, ASMR cooking foley, one riser → boom. */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambKitchen: { text: "Busy warm home kitchen ambience: steady room tone, a range hood fan humming softly, faint utensil clinks far away, continuous, no music, no voices", dur: 20, loop: true, inf: 0.5 },
  sizzleBed: { text: "Steady continuous sizzle of food frying on a hot flat-top griddle with butter, crackling oil, close up ASMR cooking, constant, no music", dur: 20, loop: true, inf: 0.6 },
  hookHit: { text: "Punchy modern trailer impact with a fast whoosh in, deep sub drop and bright snare crack, viral short video intro hit", dur: 1.2, inf: 0.75 },
  crunchHook: { text: "One loud crispy crunchy bite into golden toasted bread with a crackly crust, close up ASMR, short", dur: 0.8, inf: 0.8 },
  knife: { text: "A sharp kitchen knife slicing quickly across the skin of a hot dog sausage on a plate, a short wet snick with a tiny ceramic tap, close up ASMR", dur: 0.6, inf: 0.8 },
  sizzleHit: { text: "A hot dog sausage dropped onto a very hot oiled flat-top griddle, instant loud sizzle burst that settles into crackling, close up", dur: 1.6, inf: 0.8 },
  grater: { text: "Grating a block of cheddar cheese on a metal box grater, fast rhythmic raspy scraping strokes, close up ASMR", dur: 1.4, inf: 0.8 },
  sprinkle: { text: "Shredded cheese falling and landing softly into a soft bread bun, light pattering rustle, close up ASMR", dur: 0.8, inf: 0.75 },
  plop: { text: "A cooked hot dog sausage placed into a soft bread bun with a soft squishy plop, close up ASMR", dur: 0.5, inf: 0.8 },
  squish: { text: "A flat hand pressing down firmly on a soft bread bun full of cheese, soft squishy compressing squeeze with a light crackle, close up ASMR", dur: 0.7, inf: 0.8 },
  butterMelt: { text: "A pat of cold butter dropped on a hot griddle, quick hiss and foamy sizzle as it melts and spreads, close up", dur: 1.4, inf: 0.8 },
  flipWhoosh: { text: "A quick airy whoosh of food being flipped in the air with a spatula, short clean swish, close up", dur: 0.6, inf: 0.75 },
  sizzleBig: { text: "Cheese side of a sandwich slapped down onto a very hot buttered griddle, huge loud sizzle and crackle burst, close up, mouthwatering", dur: 2.0, inf: 0.8 },
  spatula: { text: "A metal spatula scraping under crispy fried cheese on a steel griddle and lifting it, short metallic scrape, close up", dur: 0.8, inf: 0.8 },
  riser: { text: "Exciting rising synth riser with building white noise sweep and accelerating drum roll, tension build up before a drop", dur: 3.0, inf: 0.7 },
  boom: { text: "Big satisfying cinematic boom impact with a whoosh and sparkly shimmer tail, delicious food reveal moment, energetic", dur: 1.6, inf: 0.7 },
  sizzleSoft: { text: "Bread toasting gently on a buttered griddle, soft steady sizzle with light crackle, close up", dur: 1.5, inf: 0.75 },
  squelch: { text: "Dipping a crispy sandwich into a small bowl of thick ketchup, a short wet saucy squelch, close up ASMR", dur: 0.6, inf: 0.8 },
  ding: { text: "Bright satisfying success ding with a soft sparkle tail, clean and cheerful, short", dur: 1.4, inf: 0.7 },
  biteCrunch: { text: "Taking a big crunchy bite of a crispy fried cheese crust and toasted bun, loud satisfying crunch followed by a few chews, close up ASMR", dur: 1.5, inf: 0.8 },
  swish: { text: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition", dur: 0.6, inf: 0.75 },
};

/** steady-energy bed so the mix does the arc (drop, riser, boom) */
const MUSIC_PROMPT =
  "Upbeat, energetic and fun instrumental for a viral TikTok cooking life hack video. Punchy drums with claps, funky slap bass, bright plucky synth and funky guitar hook, playful percussion, confident groove that keeps driving, exciting and catchy, 122 BPM, F major, no vocals, consistent energy all the way through so it can sit under a voice over";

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

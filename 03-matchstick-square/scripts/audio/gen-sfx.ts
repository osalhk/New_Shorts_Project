/**
 * Generate the matchstick sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/matchstick/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** puzzle/trick tone (01 rules): close-up wooden match foley + serious cinematic accents — never comedic */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambience: { text: "Quiet late night study room tone, soft distant clock ticking, very faint warm air hum, calm and intimate, no music, no voices", dur: 16, loop: true, inf: 0.5 },
  tap: { text: "Single fingertip tapping once on a wooden tabletop, soft dry close up knock, ASMR", dur: 0.5, inf: 0.8 },
  glint: { text: "Soft delicate glassy shimmer tick, subtle magical highlight, short and clean, mysterious, not cartoonish", dur: 0.7, inf: 0.7 },
  lift: { text: "A single wooden matchstick picked up off a wooden table, tiny dry wooden click and soft scrape, close up, ASMR", dur: 0.5, inf: 0.8 },
  place: { text: "A single wooden matchstick set down onto a wooden table, tiny crisp dry wooden tick, close up, ASMR", dur: 0.5, inf: 0.8 },
  deny: { text: "Low soft muted cinematic bass pulse, short ominous thud, subtle tension, not a buzzer, not comedic", dur: 0.9, inf: 0.7 },
  slideBack: { text: "A wooden matchstick slid quickly across a wooden table and set down, short dry wooden glide ending in a tiny tick, close up", dur: 0.7, inf: 0.8 },
  riser: { text: "Slow soft reverse cymbal swell rising into a whisper quiet suspense, cinematic tension build, subtle", dur: 2.4, inf: 0.65 },
  scrape: { text: "A wooden matchstick pushed very slowly across a wooden tabletop by a fingertip, quiet dry gritty wooden scrape, close up ASMR", dur: 2.4, inf: 0.8 },
  settle: { text: "Tiny precise dry wooden click as a matchstick stops against another, close up, ASMR", dur: 0.5, inf: 0.8 },
  shimmer: { text: "Soft glassy rising shimmer revealing something hidden, mysterious magical sparkle, gentle, cinematic, not cartoonish", dur: 1.4, inf: 0.65 },
  hit: { text: "Deep soft cinematic impact hit with a warm low boom and gentle tail, revelation moment, documentary style", dur: 1.6, inf: 0.65 },
  sting: { text: "Short mysterious resolving piano and string sting, single low note with soft airy tail, curious ending, cinematic", dur: 2.2, inf: 0.6 },
};

/** curious / mysterious underscore (same family as 01), steady texture so the mix can automate it */
const MUSIC_PROMPT =
  "Mysterious, curious and intriguing minimal underscore for a serious short video revealing the clever answer to a matchstick puzzle. Soft pulsing synth arpeggio, low sustained strings, subtle ticking percussion like a clock, sparse felt piano notes, suspenseful but calm, investigation mood, cinematic, no vocals, 88 BPM, D minor, consistent texture, not comedic, not playful";

const ff = (src: string, dst: string) => {
  const FF = path.join(root, "node_modules/@remotion/compositor-linux-x64-gnu");
  execFileSync(path.join(FF, "ffmpeg"), ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", dst], { env: { ...process.env, LD_LIBRARY_PATH: FF } });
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
  // account limit: 4 concurrent requests → 3 workers (music runs alongside as the 4th)
  const music = (async () => {
    if ((only.length && !only.includes("music")) || fs.existsSync(path.join(dir, "music.wav"))) return;
    // music must outlast the picture (~10% longer)
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 38000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

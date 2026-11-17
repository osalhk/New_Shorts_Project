/**
 * Generate the pizza-box sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/pizza-box/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** life-hack foley: close-up ASMR cardboard + clean modern accents — tactile and satisfying, never comedic */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambience: { text: "Quiet modern home kitchen room tone, soft steady open refrigerator hum, calm, no music, no voices", dur: 16, loop: true, inf: 0.5 },
  bump: { text: "Cardboard pizza box bumping into a full refrigerator shelf, blocked, dull hollow cardboard thud with a soft glass jar clink, close up", dur: 0.8, inf: 0.75 },
  whoosh: { text: "Quick bright airy swoosh, clean modern social media video transition, subtle", dur: 0.6, inf: 0.65 },
  rustle: { text: "Hands grabbing and lifting a cardboard pizza box, quick light cardboard rustle, close up, ASMR", dur: 0.7, inf: 0.7 },
  tear: { text: "ASMR close up slow tear of corrugated pizza box cardboard along a fold line, crunchy fibrous ripping, satisfying, dry", dur: 1.6, inf: 0.8 },
  crease: { text: "ASMR crisp firm cardboard crease, pressing a fold flat with a crunchy crack, satisfying, close up, dry", dur: 0.5, inf: 0.8 },
  fold: { text: "ASMR cardboard panel folding over, soft papery flap and flex ending in a light crease, satisfying, close up, dry", dur: 0.8, inf: 0.8 },
  rip: { text: "ASMR quick crunchy rip of corrugated cardboard, short and satisfying, close up, dry", dur: 0.6, inf: 0.8 },
  plate: { text: "Single small square of cardboard dropped flat onto a wooden kitchen counter, soft flat slap, close up, dry", dur: 0.5, inf: 0.8 },
  slice: { text: "A pizza slice set down onto cardboard, soft doughy pat with a tiny crust crunch, close up, dry", dur: 0.5, inf: 0.8 },
  tuck: { text: "ASMR cardboard flap tucked into a slot, papery slide ending in a snug soft click, satisfying, close up", dur: 0.7, inf: 0.8 },
  slide: { text: "Small cardboard box sliding onto a refrigerator glass shelf, smooth short slide and soft settle, close up", dur: 0.9, inf: 0.75 },
  fridgeClose: { text: "Refrigerator door closing firmly, soft solid thump with rubber seal, then quiet", dur: 1.0, inf: 0.75 },
  pop: { text: "Soft bright satisfying bubble pop accent, clean modern highlight sound, subtle, not cartoonish", dur: 0.5, inf: 0.75 },
  sting: { text: "Short bright satisfying success chime with a warm soft swell, modern and clean, not cartoonish, not a game sound", dur: 1.6, inf: 0.65 },
};

/** user: "use the appropriate music" — smart kitchen-hack bed: curious + light, not goofy */
const MUSIC_PROMPT =
  "Clean modern curious underscore for a clever kitchen life-hack short video. Warm muted electric piano chords, soft round sub bass, light crisp lo-fi drums with brushed hi-hats, subtle tape warmth, gently upbeat and satisfying, smart and calm, steady groove, no vocals, 96 BPM, F major, consistent texture, not comedic, not goofy, no pizzicato, no ukulele, no whistling";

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
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 34000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

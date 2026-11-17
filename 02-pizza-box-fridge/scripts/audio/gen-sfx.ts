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

/** tactile, crisp, realistic — never comedic (LEARNINGS: tone) */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambience: { text: "Quiet modern home kitchen room tone at night, soft steady refrigerator hum, very faint distant city, calm, no music, no voices", dur: 16, loop: true, inf: 0.5 },
  bump: { text: "A cardboard pizza box bumping into a full refrigerator shelf and jars, blocked, dull cardboard thud with a soft glass clink, close up", dur: 0.8, inf: 0.7 },
  whoosh: { text: "Soft quick clean air whoosh transition, modern, subtle", dur: 0.8, inf: 0.6 },
  tear: { text: "Long slow tear of corrugated cardboard along a fold, fibrous ripping, close up, dry", dur: 1.8, inf: 0.75 },
  crease: { text: "Firm crease of thick cardboard being folded sharply, single crisp crack of a fold, close up, dry", dur: 0.6, inf: 0.75 },
  fold: { text: "Cardboard sheet being folded over, soft papery flex and swish ending in a crease, close up, dry", dur: 0.9, inf: 0.7 },
  rip: { text: "Quick sharp rip of cardboard into pieces, two fast tears, close up, dry", dur: 0.9, inf: 0.75 },
  place: { text: "Four small cardboard squares set down on a table one after another, soft quick taps, close up, dry", dur: 1.2, inf: 0.7 },
  slice: { text: "A pizza slice set down softly onto cardboard, soft muted pat, close up, dry", dur: 0.5, inf: 0.7 },
  tuck: { text: "Cardboard flap being tucked into a slot, papery slide and soft snug click, close up, dry", dur: 0.8, inf: 0.75 },
  slide: { text: "Small cardboard box sliding onto a refrigerator glass shelf, smooth short slide with a soft settle, close up", dur: 1.0, inf: 0.7 },
  fridgeOpen: { text: "Refrigerator door opening, rubber seal releasing with a soft suction pop, hum gets louder", dur: 1.2, inf: 0.7 },
  fridgeClose: { text: "Refrigerator door closing firmly, soft solid thump with seal, then quiet", dur: 1.0, inf: 0.7 },
  pop: { text: "Satisfying soft subtle click pop, clean and minimal, like a lid snapping shut, close up", dur: 0.5, inf: 0.7 },
  sting: { text: "Soft satisfying cinematic resolve hit, warm low boom with a gentle airy shimmer tail, clever and calm, not cheerful", dur: 2.0, inf: 0.6 },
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

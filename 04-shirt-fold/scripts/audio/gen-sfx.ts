/**
 * Generate the shirt-fold sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import { ffmpeg } from "./ff";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/shirt/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** life-hack tone, following the reference (docs/reference-analysis.md): bright, clean, friendly. Close-up cotton foley,
 *  soft glassy UI accents for the overlays, one playful reaction on the in-air fold (user: match the reference tone). */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambience: { text: "Bright calm daytime room tone, very soft airy hum, faint distant birds outside a window, clean and quiet, no music, no voices", dur: 16, loop: true, inf: 0.5 },
  drop: { text: "A cotton t-shirt dropped flat onto a wooden table, soft fabric flump with a light air puff, close up, ASMR", dur: 0.8, inf: 0.8 },
  outline: { text: "Soft bright glassy shimmer sweep, clean modern UI highlight tracing an outline, gentle sparkle, short", dur: 1.0, inf: 0.7 },
  lineDraw: { text: "Light smooth neon line drawing on, soft rising electric swish with a clean sparkle tail, modern UI sound, gentle", dur: 0.9, inf: 0.7 },
  dot: { text: "Tiny clean bubbly pop click, soft and bright, modern UI tap", dur: 0.5, inf: 0.8 },
  pinch: { text: "Fingers pinching and gripping cotton t-shirt fabric, tiny soft fabric rustle and snap, close up, ASMR", dur: 0.5, inf: 0.8 },
  grip: { text: "A hand firmly grabbing the shoulder of a cotton t-shirt, short soft fabric rustle, close up, ASMR", dur: 0.5, inf: 0.8 },
  grab: { text: "A hand grabbing the bottom hem of a cotton t-shirt, quick soft fabric rustle with a light tug, close up, ASMR", dur: 0.5, inf: 0.8 },
  cross: { text: "An arm reaching across over cotton fabric, soft sleeve brushing swish, close up, gentle", dur: 0.8, inf: 0.75 },
  whoosh: { text: "Quick airy cloth whoosh as a t-shirt is lifted and swung up through the air, smooth fabric swish, clean", dur: 1.0, inf: 0.75 },
  flap: { text: "A cotton t-shirt flipping over in the air and snapping straight, crisp fabric flap and flutter, satisfying", dur: 1.0, inf: 0.75 },
  ooh: { text: "A small impressed group of people going ooh, short delighted reaction, light and friendly, close", dur: 1.2, inf: 0.6 },
  sleeveDown: { text: "The sleeve of a cotton t-shirt softly touching down on a wooden table, gentle fabric brush, close up, ASMR", dur: 0.6, inf: 0.8 },
  flop: { text: "A folded cotton t-shirt laid down onto a wooden table, soft fabric flop and settle, satisfying, close up", dur: 0.8, inf: 0.8 },
  pat: { text: "Two flat hands smoothing and patting a folded cotton t-shirt on a table, soft fabric pats, close up, ASMR", dur: 0.9, inf: 0.8 },
  frame: { text: "Bright clean glowing frame appearing, soft rising glassy shimmer with a gentle bell sparkle, satisfying success highlight", dur: 1.2, inf: 0.7 },
  digital: { text: "Two short clean digital timer beeps, bright modern stopwatch display, crisp", dur: 0.7, inf: 0.8 },
  ding: { text: "Bright satisfying success ding with a soft sparkle tail, clean and cheerful, short", dur: 1.4, inf: 0.7 },
  // excitement layer (user 2026-11-23: "sound enhance excitement, now one is boring vibe")
  hookHit: { text: "Punchy modern trailer impact with a fast whoosh in, deep sub drop and bright snare crack, viral short video intro hit", dur: 1.2, inf: 0.75 },
  tick: { text: "Fast stopwatch ticking, crisp mechanical clicks, tense and exciting", dur: 1.0, inf: 0.8 },
  rewind: { text: "Fast tape rewind effect with a whooshing zip, playful video rewind transition", dur: 0.9, inf: 0.75 },
  riser: { text: "Exciting rising synth riser with building white noise sweep and accelerating drum roll, tension build up before a drop", dur: 3.0, inf: 0.7 },
  boom: { text: "Big satisfying cinematic boom impact with a whoosh and sparkly shimmer tail, magic reveal moment, energetic", dur: 1.6, inf: 0.7 },
  swish: { text: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition", dur: 0.6, inf: 0.75 },
  sparkle: { text: "Magical bright sparkle burst with glittering chimes, wow moment, joyful", dur: 1.3, inf: 0.7 },
};

/** bright, friendly life-hack bed (reference: light airy bed ~17 dB under the VO), steady texture so the mix can automate it */
const MUSIC_PROMPT =
  "Upbeat, energetic and fun instrumental for a viral TikTok life hack video. Punchy drums with claps, funky slap bass, bright plucky synth hook, playful percussion, confident groove that keeps driving, exciting and catchy, 120 BPM, G major, no vocals, consistent energy all the way through so it can sit under a voice over";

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
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 44000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

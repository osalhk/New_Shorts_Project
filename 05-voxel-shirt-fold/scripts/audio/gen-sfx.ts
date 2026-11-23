/**
 * Generate the matchstick sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/shirt/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** life-hack tone (02 rules): realistic close-up cotton/wood foley + clean bright accents, never comedic */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambience: { text: "Cozy wooden cabin room tone on a calm sunny afternoon, birds chirping softly outside an open window, gentle breeze through leaves, very faint distant stream, no music, no voices", dur: 18, loop: true, inf: 0.5 },
  whoosh: { text: "Short soft airy cotton fabric whoosh as a T-shirt is snapped in the air, clean, close up", dur: 0.8, inf: 0.75 },
  flat: { text: "A cotton T-shirt laid down flat onto a wooden table and smoothed with both palms, soft fabric rustle and gentle swipe, close up ASMR", dur: 1.4, inf: 0.8 },
  lineA: { text: "Soft clean glowing laser line drawing across a surface, smooth rising electric hum zip, subtle, modern UI, not cartoonish", dur: 0.9, inf: 0.7 },
  lineB: { text: "Soft clean glowing laser line drawing, smooth electric hum zip slightly higher pitch, subtle, modern UI, not cartoonish", dur: 0.9, inf: 0.7 },
  pinch: { text: "Fingers pinching a fold of cotton T-shirt fabric on a table, tiny crisp fabric scrunch, close up ASMR", dur: 0.6, inf: 0.85 },
  grip: { text: "Hand gripping the shoulder of a cotton T-shirt, soft fabric grab rustle, close up ASMR", dur: 0.6, inf: 0.85 },
  drag: { text: "Cotton T-shirt fabric dragged and folded over itself across a wooden table, smooth continuous soft fabric slide, close up ASMR", dur: 2.2, inf: 0.8 },
  grab: { text: "Hand grabbing the hem of a folded cotton shirt, quick soft fabric pinch and rustle, close up ASMR", dur: 0.6, inf: 0.85 },
  lift: { text: "A cotton T-shirt lifted quickly off a wooden table into the air, fabric rustle rising into a soft swish, close up", dur: 1.0, inf: 0.8 },
  flap: { text: "A cotton T-shirt flipped and snapped in mid air as it folds over itself, satisfying soft fabric flap and fwump, close up", dur: 1.0, inf: 0.85 },
  touch: { text: "Edge of a cotton sleeve touching down softly on a wooden table, very light fabric pat, close up ASMR", dur: 0.5, inf: 0.85 },
  lay: { text: "A folded cotton T-shirt laid flat onto a wooden table, soft dull fabric thump with a gentle air puff, close up ASMR", dur: 0.7, inf: 0.85 },
  pat: { text: "Two hands patting a neatly folded cotton shirt flat on a wooden table twice, soft muffled fabric pats, close up ASMR", dur: 0.9, inf: 0.85 },
  chime: { text: "Clean bright satisfying success chime, soft glassy sparkle, modern, short, not cartoonish", dur: 1.2, inf: 0.7 },
  riser: { text: "Short tense cinematic riser building energy, airy whoosh rising in pitch, modern, clean, ends abruptly", dur: 2.0, inf: 0.7 },
  boom: { text: "Deep punchy cinematic boom impact with a short bright tail, satisfying reveal hit, modern, not comedic", dur: 1.4, inf: 0.7 },
  camWhoosh: { text: "Soft smooth airy camera swoosh, gentle transition whoosh, clean, short", dur: 0.8, inf: 0.7 },
  rewind: { text: "Quick tape rewind zip, fast reverse whoosh rising in pitch, clean modern video transition into an instant replay, short, not cartoonish", dur: 0.7, inf: 0.75 },
  tick: { text: "Single crisp stopwatch click followed by a short soft bright ding, clean, modern", dur: 0.9, inf: 0.75 },
  // --- v2 sound pass (2026-11-24): richer bed, continuous close-up cloth foley, small details, UI pop ---
  room: { text: "Sunny afternoon indoor room ambience recorded near an open window: steady warm room tone, songbirds chirping in the garden outside, a soft breeze moving through tree leaves, faint distant suburban neighbourhood sounds, peaceful, continuous, no music, no voices", dur: 22, loop: true, inf: 0.6 },
  smooth: { text: "Two palms slowly smoothing a cotton T-shirt flat on a wooden table, continuous soft brushing fabric swipes, close up ASMR, gentle", dur: 1.8, inf: 0.8 },
  flutter: { text: "A strip of cotton T-shirt fabric carried through the air in an arc, continuous soft fabric slide and gentle flutter, close up ASMR", dur: 2.4, inf: 0.8 },
  tableDrag: { text: "The end of a cotton T-shirt dragging across a smooth wooden table surface as it is pulled up, soft continuous fabric-on-wood slide, close up ASMR", dur: 1.6, inf: 0.8 },
  hang: { text: "A folded cotton T-shirt hanging in the air and gently swaying, very soft slow fabric flutter and rustle, close up ASMR, quiet", dur: 1.6, inf: 0.8 },
  lower: { text: "A folded cotton T-shirt slowly lowered and flipped over onto a table, long soft fabric swish and rustle, close up ASMR", dur: 3.0, inf: 0.8 },
  tap: { text: "Fingertips lightly touching down on a wooden table, tiny soft muted wood tap, close up ASMR", dur: 0.5, inf: 0.85 },
  creak: { text: "Very subtle soft creak of a sturdy wooden table as someone leans on it, short, quiet, close up", dur: 0.8, inf: 0.8 },
  snap: { text: "Tiny crisp cotton fabric snap as fingers pinch and tighten a fold of a T-shirt, close up ASMR", dur: 0.5, inf: 0.85 },
  pop: { text: "Soft clean bubbly pop with a tiny bright sparkle shimmer, a text sticker appearing on screen, modern UI, short, not cartoonish", dur: 0.6, inf: 0.75 },
};

/** bright creator life-hack bed (02 family), warm and steady so the mix can automate it */
const MUSIC_PROMPT =
  "Warm upbeat lo-fi house groove for a satisfying life hack video, soft felt piano chords, gentle plucked kalimba melody, light shuffled drums, round bass, bright and clean, cozy sunny mood, steady consistent texture, no vocals, 100 BPM, F major, not comedic, not silly";

const ff = (src: string, dst: string) => {
  const FF = path.join(root, "node_modules/@remotion/compositor-linux-x64-gnu");
  execFileSync(path.join(FF, "ffmpeg"), ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", dst], { env: { ...process.env, LD_LIBRARY_PATH: FF } });
};
const post = async (url: string, body: unknown): Promise<Buffer> => {
  for (let tries = 0; ; tries++) {
    const r = await fetch(url, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.status === 429 && tries < 6) { await new Promise((ok) => setTimeout(ok, 30000)); continue; } // concurrency / system_busy
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    return Buffer.from(await r.arrayBuffer());
  }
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
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 37000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

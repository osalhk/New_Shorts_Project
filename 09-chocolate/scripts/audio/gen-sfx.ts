/**
 * Generate the onion sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import fs from "node:fs";
import path from "node:path";
import { ffmpeg } from "./ff";
import { EP } from "../../src/episodes/rps/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** chocolate RPS duel at the kitchen table: curious trick tone + fun stakes (wrapper, snap, crunch), one riser → boom. */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambKitchen: { text: "Cosy home kitchen ambience in the afternoon: steady warm room tone, a fridge humming softly, distant birds outside a window, continuous, no music, no voices", dur: 20, loop: true, inf: 0.5 },
  hookHit: { text: "Punchy modern trailer impact with a fast whoosh in, deep sub drop and bright snare crack, viral short video intro hit", dur: 1.2, inf: 0.75 },
  wrapperSlap: { text: "A chocolate bar in a crinkly foil and paper wrapper slapped down onto a wooden kitchen table, firm tap with a crinkle, close up ASMR", dur: 0.8, inf: 0.8 },
  knuckles: { text: "Someone cracking their knuckles, a quick series of three crisp knuckle pops, close up, dry", dur: 0.9, inf: 0.8 },
  flashSparkle: { text: "A quick magical flash: bright glassy shimmer sparkle with a short airy swish, sleek, clean, short", dur: 0.8, inf: 0.75 },
  bubblePop: { text: "A thought bubble appearing: a soft round bubbly pop with a light airy shimmer, gentle and curious, short", dur: 0.7, inf: 0.75 },
  shimmer: { text: "Soft mysterious rising shimmer with a light hypnotic chime, subtle mind-trick sound, short", dur: 1.2, inf: 0.7 },
  pump: { text: "Three quick fist pumps in the air for rock paper scissors, three rhythmic short whooshing swishes of a hand moving down, close up", dur: 1.0, inf: 0.8 },
  slam: { text: "A hand gesture landing with a punchy cinematic hit: tight thump with a short bright snap, satisfying, game show reveal impact, short", dur: 0.7, inf: 0.75 },
  ding: { text: "Bright satisfying success ding with a soft sparkle tail, clean and cheerful, short", dur: 1.4, inf: 0.7 },
  thump: { text: "A flat hand slapping down on a wooden kitchen table once, firm thump, close up", dur: 0.5, inf: 0.8 },
  panelIn: { text: "A quick airy UI swish with a soft pop as a highlight outline appears, clean modern transition, short", dur: 0.6, inf: 0.75 },
  twist: { text: "A smooth rotating whoosh, like an arrow curling around, short swirling air movement, clean", dur: 0.8, inf: 0.75 },
  swoosh: { text: "A clean sideways swoosh of an arm moving outward, short smooth air whoosh, close up", dur: 0.6, inf: 0.75 },
  fan: { text: "A hand spreading its fingers open with a soft airy whoosh and a tiny sparkle, short, clean", dur: 0.7, inf: 0.75 },
  squeeze: { text: "A tight fist squeezing, a soft creaky skin and knuckle tension creak, close up, short", dur: 0.6, inf: 0.8 },
  rise: { text: "A short upward pitch-rising swish, a hand lifting quickly, airy and clean", dur: 0.6, inf: 0.75 },
  riser: { text: "Exciting rising synth riser with building white noise sweep and accelerating drum roll, tension build up before a drop", dur: 3.0, inf: 0.7 },
  boom: { text: "Big satisfying cinematic boom impact with a whoosh and sparkly shimmer tail, victory reveal moment, energetic", dur: 1.6, inf: 0.7 },
  slideAway: { text: "A chocolate bar in a crinkly wrapper slid across a wooden table, short smooth papery scrape, close up", dur: 0.7, inf: 0.8 },
  chocSnap: { text: "Snapping a thick bar of milk chocolate in half, one crisp loud clean snap, close up ASMR", dur: 0.6, inf: 0.85 },
  crunch: { text: "Taking a big bite of a crunchy chocolate bar and chewing, satisfying crunchy bite, close up ASMR", dur: 1.2, inf: 0.8 },
  swish: { text: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition", dur: 0.6, inf: 0.75 },
};

/** steady-energy bed so the mix does the arc (drop, riser, boom) */
const MUSIC_PROMPT =
  "Curious, playful high-stakes game-show groove instrumental for a mind-trick short: tight punchy drums with crisp claps, plucky muted synth bass, ticking hi-hats, sly marimba and pizzicato hook with a cool confident swagger, light tension, 118 BPM, A minor, no vocals, consistent energy all the way through so it can sit under narration";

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
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 46000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

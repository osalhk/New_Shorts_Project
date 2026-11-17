/**
 * Generate the coin-toss sound library with ElevenLabs (sound-generation + music).
 * Skips files that already exist. Usage: npx tsx scripts/coin/gen-sfx.ts [only-id ...]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, "public/coin-toss/sfx");
fs.mkdirSync(dir, { recursive: true });

const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambience: { text: "Cozy quiet cafe room tone, distant soft indistinct murmur of people chatting, occasional gentle cup and saucer clink, warm and calm, no music", dur: 16, loop: true, inf: 0.5 },
  ooh: { text: "A few people in a quiet cafe softly going ooooh, impressed and amused, small reaction", dur: 1.8, inf: 0.6 },
  laugh: { text: "A few people in a cafe chuckling softly and warmly, light friendly laughter", dur: 2.5, inf: 0.6 },
  catch: { text: "A small coin landing softly in an open palm, soft fleshy pat with a faint metallic tick, close up, dry", dur: 0.6, inf: 0.7 },
  place: { text: "A coin placed gently onto a fingertip, tiny soft metallic tap, close up, dry", dur: 0.5, inf: 0.7 },
  press: { text: "Thumb pressing down on a coin, subtle soft click of skin on metal, close up, dry", dur: 0.5, inf: 0.7 },
  glint: { text: "Subtle soft metallic shimmer glint of light on a gold coin, delicate, cinematic", dur: 0.9, inf: 0.6 },
  flick: { text: "Thumb flicking a coin up into the air, crisp short click, close up, dry", dur: 0.5, inf: 0.7 },
  snap: { text: "Single crisp finger snap, close microphone, dry, no reverb", dur: 0.5, inf: 0.8 },
  ring: { text: "A metal coin wobbling in the air with a bright shimmering ring, fluttering metallic hum", dur: 1.5, inf: 0.6 },
  swish: { text: "Soft quick air swish of a small coin flying up and falling down", dur: 0.7, inf: 0.6 },
  rewind: { text: "Cinematic reverse whoosh, time rewinding, airy reversed reverb swell, subtle and mysterious", dur: 1.3, inf: 0.6 },
  slowmo: { text: "Slow motion transition, deep soft bass whoomp with a long airy tail, time slowing down", dur: 1.6, inf: 0.6 },
  flipWhoosh: { text: "A single slow low pitched whoosh of an object turning in slow motion", dur: 0.6, inf: 0.6 },
  bonk: { text: "Low soft cinematic thud with a muted dissonant tone, subtle and serious, short", dur: 0.9, inf: 0.6 },
  ding: { text: "Single soft deep clock tick with a low muted resonance, subtle, cinematic, serious", dur: 0.8, inf: 0.7 },
  sting: { text: "Cinematic reveal hit, deep soft boom with a bright shimmering metallic tail, mysterious and satisfying, not cheerful", dur: 2.2, inf: 0.6 },
  shimmer: { text: "Slow motion metallic shimmering wobble of a coin, soft ethereal ringing that gently pulses", dur: 4.5, inf: 0.5 },
};

const MUSIC_PROMPT =
  "Mysterious, curious and intriguing minimal underscore for a serious short explainer that reveals how a sleight-of-hand trick really works. Soft pulsing synth arpeggio, low sustained strings, subtle ticking percussion, sparse felt piano notes, suspenseful but calm, documentary investigation mood, cinematic, no vocals, 90 BPM, D minor, consistent texture, not comedic, not playful";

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
  // account limit: 4 concurrent requests → 3 workers
  const queue = [...jobs];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  if ((!only.length || only.includes("music")) && !fs.existsSync(path.join(dir, "music.wav"))) {
    try {
      const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 45000, force_instrumental: true });
      fs.writeFileSync(path.join(dir, "music.mp3"), buf);
      ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
      console.log("music ok");
    } catch (e) {
      console.log(`music API unavailable → synth fallback (${String(e).slice(0, 200)})`);
    }
  }
})();

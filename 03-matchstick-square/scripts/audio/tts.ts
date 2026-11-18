/**
 * Generate a narration take with ElevenLabs v3 (with-timestamps): audio + character alignment.
 * Narration text lives in src/episodes/matchstick/script.ts (NARRATION).
 * Usage: npx tsx scripts/audio/tts.ts <voiceName> <takeName> [stability]   (voiceName: key of VOICES)
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EP, NARRATION, VOICES } from "../../src/episodes/matchstick/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const [voiceName, take, stab] = process.argv.slice(2);
const VOICE = VOICES[voiceName];
if (!VOICE || !take) throw new Error("usage: <voiceName> <takeName> [stability]");

(async () => {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text: NARRATION, model_id: "eleven_v3", voice_settings: { stability: Number(stab ?? 0.5), similarity_boost: 0.75 } }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const j = (await res.json()) as { audio_base64: string; alignment: unknown; normalized_alignment: unknown };
  const dir = path.join(root, `public/${EP}/takes`);
  fs.mkdirSync(dir, { recursive: true });
  const mp3 = path.join(dir, `${take}.mp3`);
  fs.writeFileSync(mp3, Buffer.from(j.audio_base64, "base64"));
  fs.writeFileSync(path.join(dir, `${take}.align.json`), JSON.stringify({ voiceId: VOICE, text: NARRATION, alignment: j.alignment, normalized: j.normalized_alignment }));
  const FF = path.join(root, "node_modules/@remotion/compositor-linux-x64-gnu");
  execFileSync(path.join(FF, "ffmpeg"), ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", path.join(dir, `${take}.wav`)], { env: { ...process.env, LD_LIBRARY_PATH: FF } });
  console.log(`saved ${take}`);
})();

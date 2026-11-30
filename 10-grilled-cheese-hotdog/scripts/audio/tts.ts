/**
 * Generate one v3 take per dialogue line (with-timestamps → audio + character alignment).
 * Lines/voices live in src/episodes/hotdog/script.ts. Skips existing takes (delete to regenerate).
 * Usage: npx tsx scripts/audio/tts.ts [lineId ...]   (sequential: account concurrency is 3)
 */
import fs from "node:fs";
import path from "node:path";
import { ffmpeg } from "./ff";
import { EP, LINES, SPEAKER_VOICE, VOICES } from "../../src/episodes/hotdog/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/takes`);
fs.mkdirSync(dir, { recursive: true });

(async () => {
  const only = process.argv.slice(2);
  for (const l of LINES) {
    if (only.length ? !only.includes(l.id) : fs.existsSync(path.join(dir, `${l.id}.wav`))) continue;
    const voice = VOICES[SPEAKER_VOICE[l.speaker]];
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ text: l.tts, model_id: "eleven_v3", voice_settings: { stability: l.stability ?? 0.5, similarity_boost: 0.75 } }),
    });
    if (!res.ok) { console.log(`${l.id} FAILED ${res.status} ${(await res.text()).slice(0, 200)}`); continue; }
    const j = (await res.json()) as { audio_base64: string; alignment: unknown; normalized_alignment: unknown };
    const mp3 = path.join(dir, `${l.id}.mp3`);
    fs.writeFileSync(mp3, Buffer.from(j.audio_base64, "base64"));
    fs.writeFileSync(path.join(dir, `${l.id}.align.json`), JSON.stringify({ voiceId: voice, text: l.tts, alignment: j.alignment, normalized: j.normalized_alignment }));
    ffmpeg(["-i", mp3, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", path.join(dir, `${l.id}.wav`)]);
    console.log(`${l.id} ok (${l.speaker})`);
  }
})();

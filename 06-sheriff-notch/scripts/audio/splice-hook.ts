/**
 * Prepend a hook line to an approved narration take WITHOUT regenerating it (the user liked take-liam-2).
 * Generates the hook with the same voice/settings (with-timestamps), trims its tail at the last character,
 * concatenates hook + gap + take, and merges the character alignment (take times shifted).
 * Usage: npx tsx scripts/audio/splice-hook.ts <baseTake> <outTake> [stability]
 */
import fs from "node:fs";
import path from "node:path";
import { ffmpeg } from "./ff";
import { readWav, writeWav } from "./wav";
import { EP, HOOK, VOICE } from "../../src/episodes/sheriff/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const [base, out, stab] = process.argv.slice(2);
if (!base || !out) throw new Error("usage: <baseTake> <outTake> [stability]");
const dir = path.join(root, `public/${EP}/takes`);
const GAP = 0.18;
type Al = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };

(async () => {
  const hookMp3 = path.join(dir, `${out}.hook.mp3`), hookWav = path.join(dir, `${out}.hook.wav`), hookAl = path.join(dir, `${out}.hook.align.json`);
  if (!fs.existsSync(hookAl)) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ text: HOOK, model_id: "eleven_v3", voice_settings: { stability: Number(stab ?? 0.4), similarity_boost: 0.75 } }),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const j = (await res.json()) as { audio_base64: string; alignment: Al };
    fs.writeFileSync(hookMp3, Buffer.from(j.audio_base64, "base64"));
    fs.writeFileSync(hookAl, JSON.stringify(j.alignment));
  }
  ffmpeg(["-i", hookMp3, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", hookWav]);
  const hA = JSON.parse(fs.readFileSync(hookAl, "utf8")) as Al;
  const bA = (JSON.parse(fs.readFileSync(path.join(dir, `${base}.align.json`), "utf8")) as { alignment: Al; voiceId: string }).alignment;
  const h = readWav(hookWav), b = readWav(path.join(dir, `${base}.wav`));
  const SR = b.sr;
  // last spoken character end (skip tags/spaces) + a short tail
  let lastEnd = 0;
  hA.characters.forEach((c, i) => { if (/\S/.test(c) && c !== "]") lastEnd = Math.max(lastEnd, hA.character_end_times_seconds[i]); });
  const cut = Math.min(h.data.length, Math.round((lastEnd + 0.12) * SR));
  const off = cut / SR + GAP;
  const outData = new Float32Array(cut + Math.round(GAP * SR) + b.data.length);
  for (let i = 0; i < cut; i++) outData[i] = h.data[i] * (i > cut - 480 ? (cut - i) / 480 : 1);
  outData.set(b.data, cut + Math.round(GAP * SR));
  writeWav(path.join(dir, `${out}.wav`), [outData], SR);
  const al: Al = {
    characters: [...hA.characters, " ", ...bA.characters],
    character_start_times_seconds: [...hA.character_start_times_seconds, lastEnd + 0.01, ...bA.character_start_times_seconds.map((t) => t + off)],
    character_end_times_seconds: [...hA.character_end_times_seconds, lastEnd + 0.02, ...bA.character_end_times_seconds.map((t) => t + off)],
  };
  fs.writeFileSync(path.join(dir, `${out}.align.json`), JSON.stringify({ voiceId: VOICE, text: `${HOOK}\n\n(${base})`, alignment: al, hookOffset: off }));
  // mp3 for the STT check
  ffmpeg(["-i", path.join(dir, `${out}.wav`), "-c:a", "libmp3lame", "-b:a", "160k", path.join(dir, `${out}.mp3`)]);
  console.log(`${out}: hook ${(cut / SR).toFixed(2)} s + gap ${GAP} s → base shifted by ${off.toFixed(3)} s; total ${(outData.length / SR).toFixed(2)} s`);
})();

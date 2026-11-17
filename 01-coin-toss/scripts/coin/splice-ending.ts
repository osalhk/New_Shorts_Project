/**
 * Replace the last narration line of an approved take with a newly generated line (same voice),
 * splicing both the audio and the character alignment. Usage:
 *   npx tsx scripts/coin/splice-ending.ts <baseTake> <outTake>
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readWav, writeWav } from "./wav";

const root = path.resolve(__dirname, "../..");
const dir = path.join(root, "public/coin-toss/takes");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
const [base, out] = process.argv.slice(2);
const CUT_TAG = "[knowingly]";
const NEW_LINE = "[knowingly] Jo calls tails again... and loses. [softly] Every single time.";

type Al = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
const B = JSON.parse(fs.readFileSync(path.join(dir, `${base}.align.json`), "utf8"));
const bal: Al = B.alignment;
const btxt = bal.characters.join("");
const cut = btxt.indexOf(CUT_TAG);
if (cut < 0) throw new Error("cut tag not found");
// first spoken char after the tag = start of the old last line
let first = cut + CUT_TAG.length;
while (/\s/.test(bal.characters[first])) first++;
const cutT = bal.character_start_times_seconds[first] - 0.06;

(async () => {
  // v3 has no previous_text: speak the preceding line as context, then keep only the new line
  const CONTEXT = "Catch it... [softly] still gold.";
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${B.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ text: `${CONTEXT}\n\n${NEW_LINE}`, model_id: "eleven_v3", voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: 0.95 } }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const j = await res.json();
  const mp3 = path.join(dir, `${out}-tail.mp3`), wav = path.join(dir, `${out}-tail.wav`);
  fs.writeFileSync(mp3, Buffer.from(j.audio_base64, "base64"));
  const FF = path.join(root, "node_modules/@remotion/compositor-linux-x64-gnu");
  execFileSync(path.join(FF, "ffmpeg"), ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", wav], { env: { ...process.env, LD_LIBRARY_PATH: FF } });

  const full: Al = j.alignment;
  const k0 = full.characters.join("").indexOf(CUT_TAG);
  const nal: Al = {
    characters: full.characters.slice(k0),
    character_start_times_seconds: full.character_start_times_seconds.slice(k0),
    character_end_times_seconds: full.character_end_times_seconds.slice(k0),
  };
  let nfirst = 0;
  while (nal.characters[nfirst] === "[" || /\s/.test(nal.characters[nfirst]) || nal.character_start_times_seconds[nfirst] === undefined) {
    if (nal.characters[nfirst] === "[") { while (nal.characters[nfirst] !== "]") nfirst++; }
    nfirst++;
  }
  const tailStart = Math.max(0, nal.character_start_times_seconds[nfirst] - 0.06);

  const a = readWav(path.join(dir, `${base}.wav`)), t = readWav(wav);
  const SR = a.sr;
  const head = a.data.subarray(0, Math.round(cutT * SR));
  const tail = t.data.subarray(Math.round(tailStart * SR));
  const outA = new Float32Array(head.length + tail.length);
  outA.set(head);
  outA.set(tail, head.length);
  // 8 ms crossfade-in on the seam to avoid a click
  for (let i = 0; i < 384 && head.length + i < outA.length; i++) outA[head.length + i] *= i / 384;
  writeWav(path.join(dir, `${out}.wav`), [outA], SR);

  const shift = cutT - tailStart;
  const al: Al = {
    characters: [...bal.characters.slice(0, cut), ...nal.characters],
    character_start_times_seconds: [...bal.character_start_times_seconds.slice(0, cut), ...nal.character_start_times_seconds.map((x) => x + shift)],
    character_end_times_seconds: [...bal.character_end_times_seconds.slice(0, cut), ...nal.character_end_times_seconds.map((x) => x + shift)],
  };
  fs.writeFileSync(path.join(dir, `${out}.align.json`), JSON.stringify({ voiceId: B.voiceId, text: al.characters.join(""), alignment: al, splicedFrom: base }));
  console.log(`spliced at ${cutT.toFixed(2)}s; new end ${(al.character_end_times_seconds[al.character_end_times_seconds.length - 1]).toFixed(2)}s`);
})();

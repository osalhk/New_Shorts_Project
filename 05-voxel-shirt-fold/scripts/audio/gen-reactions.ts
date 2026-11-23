/**
 * Character reaction vocals for the folder (second voice: Chris, eleven_v3, stability 0.0), sound-design skill §1/§3.
 * Placed by mix.ts only inside measured narration pauses. Each take is verified with ElevenLabs STT (scribe_v1);
 * a take whose transcript does not contain the expected word is deleted and retried (max 3).
 * Writes public/shirt/sfx/<id>.wav (48 kHz mono); skips existing. Usage: npx tsx scripts/audio/gen-reactions.ts [id ...]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/shirt/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
const CHRIS = "iP95p4xoKVk53GoZ742B";
/** id → [v3 text, regex the STT transcript must match] */
export const REACTIONS: Record<string, [string, RegExp]> = {
  hmm: ["[curious] Hmm?", /h+m+/i],
  whoa: ["[amazed] [excited] Whoa!", /wh?oa|woah|wow/i],
  nice: ["[satisfied] Nice.", /nice/i],
};
const FF = path.join(root, "node_modules/@remotion/compositor-linux-x64-gnu");
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const call = async (url: string, init: RequestInit) => {
  for (let i = 0; ; i++) {
    const r = await fetch(url, init);
    if (r.status === 429 && i < 6) { await wait(30000); continue; }
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
    return r;
  }
};

(async () => {
  const only = process.argv.slice(2);
  for (const [id, [text, want]] of Object.entries(REACTIONS)) {
    if ((only.length && !only.includes(id)) || fs.existsSync(path.join(dir, `${id}.wav`))) continue;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const r = await call(`https://api.elevenlabs.io/v1/text-to-speech/${CHRIS}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ text, model_id: "eleven_v3", voice_settings: { stability: 0.0, similarity_boost: 0.75 } }),
      });
      const buf = Buffer.from(await r.arrayBuffer());
      const fd = new FormData();
      fd.append("model_id", "scribe_v1");
      fd.append("file", new Blob([buf]), `${id}.mp3`);
      const j = (await (await call("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: fd })).json()) as { text: string };
      const ok = want.test(j.text);
      console.log(`${id} take ${attempt}: STT "${j.text.trim()}" ${ok ? "✓" : "✗"}`);
      if (!ok) continue;
      const mp3 = path.join(dir, `${id}.mp3`);
      fs.writeFileSync(mp3, buf);
      execFileSync(path.join(FF, "ffmpeg"), ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", path.join(dir, `${id}.wav`)], { env: { ...process.env, LD_LIBRARY_PATH: FF } });
      break;
    }
  }
})();

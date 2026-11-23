/**
 * Character reaction vocals (the folder's own voice, distinct from the narrator) with ElevenLabs v3 audio tags.
 * User 2026-11-23: "make confusion expression sounds to high engagement audience" → short confused/amazed
 * reactions placed in the narration pauses (cues in script.ts; mix.ts places them; acting.ts syncs the face).
 * Writes public/shirt/sfx/<id>.wav (skips existing). Usage: npx tsx scripts/audio/gen-reactions.ts [id ...]
 */
import fs from "node:fs";
import path from "node:path";
import { ffmpeg } from "./ff";
import { EP, VOICES } from "../../src/episodes/shirt/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
/** Theo's voice: Chris (casual, younger than the narrator) */
const VOICE = VOICES.chris;
export const REACTIONS: Record<string, string> = {
  hmm: "[confused] Hmm?",
  huh: "[confused] [surprised] Huh?",
  wait: "[confused] Wait... what?",
  whoa: "[amazed] [excited] Whoa!",
};

(async () => {
  const only = process.argv.slice(2);
  const jobs = Object.entries(REACTIONS).filter(([id]) => (!only.length || only.includes(id)) && !fs.existsSync(path.join(dir, `${id}.wav`)));
  // sequential: the account allows 3 concurrent requests
  for (const [id, text] of jobs) {
    await (async () => {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ text, model_id: "eleven_v3", voice_settings: { stability: 0.0, similarity_boost: 0.75 } }),
      });
      if (!r.ok) return console.log(`${id} FAILED ${r.status} ${(await r.text()).slice(0, 160)}`);
      const mp3 = path.join(dir, `${id}.mp3`);
      fs.writeFileSync(mp3, Buffer.from(await r.arrayBuffer()));
      // bundled ffmpeg has no silenceremove: mix.ts aligns by the measured onset instead
      ffmpeg(["-i", mp3, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", path.join(dir, `${id}.wav`)]);
      console.log(`${id} ok`);
    })();
  }
})();

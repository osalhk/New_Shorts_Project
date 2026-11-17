/**
 * Generate the coin-toss narration with ElevenLabs (with-timestamps) and save audio + char alignment.
 * Usage: npx tsx scripts/coin/elevenlabs-tts.ts <voiceId> <takeName>
 * Reads ELEVENLABS_API_KEY from .env (gitignored).
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const env = fs.readFileSync(path.join(root, ".env"), "utf8");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(env)?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");

const [voiceId, take, speedArg] = process.argv.slice(2);
if (!voiceId || !take) throw new Error("usage: <voiceId> <takeName>");

export const NARRATION = `[curious] Jo's lost this toss... three times.

[intrigued] Because this coin... never actually flips.

[serious] Coin on your middle finger. Gold side up. Thumb pins it.

Pop it up... and snap.

[mysteriously] To Jo, that's a real flip.

[whispers] Slow it down.

A real flip turns over.

[intrigued] Yours only wobbles... gold side up, the whole time.

Catch it... [softly] still gold.

[knowingly] Jo calls tails again... which is exactly why—`;

(async () => {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: NARRATION,
      model_id: "eleven_v3",
      voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: Number(speedArg ?? 0.95) },
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const j = (await res.json()) as { audio_base64: string; alignment: unknown; normalized_alignment: unknown };
  const dir = path.join(root, "public/coin-toss/takes");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${take}.mp3`), Buffer.from(j.audio_base64, "base64"));
  fs.writeFileSync(path.join(dir, `${take}.align.json`), JSON.stringify({ voiceId, text: NARRATION, alignment: j.alignment, normalized: j.normalized_alignment }));
  console.log(`saved ${take}`);
})();

/**
 * Generate the shirt-fold sound library + music with ElevenLabs (sound-generation, music).
 * Skips files that already exist (delete a file to regenerate). Usage: npx tsx scripts/audio/gen-sfx.ts [only-id ...]
 */
import { ffmpeg } from "./ff";
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/sheriff/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const dir = path.join(root, `public/${EP}/sfx`);
fs.mkdirSync(dir, { recursive: true });

/** storybook tone, energetic like the reference: wooden tally-stick foley, horse, crowd, courtroom, fire. */
const SFX: Record<string, { text: string; dur: number; loop?: boolean; inf?: number }> = {
  ambWinter: { text: "Snowy winter farm at night outdoors: soft steady cold wind, gentle crackling campfire nearby, occasional distant owl, calm continuous, no music, no voices", dur: 20, loop: true, inf: 0.5 },
  ambCourt: { text: "Busy medieval courtroom hall: steady murmur of a village crowd whispering, wooden benches creaking, shuffling feet, continuous, no music", dur: 14, loop: true, inf: 0.5 },
  ambFire: { text: "Large roaring fire in a brick furnace, steady crackling and popping wood, deep rumble of flames, continuous, no music", dur: 14, loop: true, inf: 0.5 },
  hookHit: { text: "Punchy cinematic trailer impact with a deep wooden thump, sub drop and bright snare crack, story intro hit", dur: 1.2, inf: 0.75 },
  woodKnock: { text: "A short wooden stick tapped twice on a wooden table, hollow clean knock, close up", dur: 0.6, inf: 0.8 },
  snap: { text: "A dry hazel wood stick split lengthwise in two with a sharp crack and splintering, close up, satisfying", dur: 0.8, inf: 0.8 },
  horse: { text: "A horse whinnying and snorting, stamping a hoof on frozen ground, short", dur: 1.4, inf: 0.7 },
  carve: { text: "A knife carving a notch into a dry wooden stick, two quick sharp wood scrapes and a chip, close up, ASMR", dur: 0.7, inf: 0.8 },
  coins: { text: "A handful of old silver coins dropped into a palm, bright metallic clinks, close up", dur: 0.8, inf: 0.8 },
  notchTicks: { text: "Rapid series of small knife notches cut into wood, quick crisp wooden clicks, counting rhythm", dur: 1.0, inf: 0.75 },
  hooves: { text: "A single horse trotting closer over crunchy snow, steady hoof steps and jingling harness, approaching", dur: 2.0, inf: 0.7 },
  sting: { text: "Suspicious dramatic orchestral sting, low pizzicato strings and a dark cymbal swell, plot twist moment", dur: 1.2, inf: 0.7 },
  wind: { text: "A cold gust of winter wind howling through snow, shivering bleak moment", dur: 2.0, inf: 0.7 },
  gavel: { text: "A judge's wooden gavel banging twice on a wooden block in a big hall, loud and echoing", dur: 1.0, inf: 0.8 },
  clack: { text: "Two halves of a wooden stick pressed together with a firm hollow wooden clack, close up", dur: 0.6, inf: 0.8 },
  click: { text: "Two jagged wooden pieces locking together perfectly with a crisp satisfying click, close up", dur: 0.6, inf: 0.8 },
  riser: { text: "Tense rising orchestral riser, building strings and timpani roll with a whoosh, suspense before a reveal", dur: 4.0, inf: 0.7 },
  boom: { text: "Big cinematic boom impact with a deep drum hit and shimmering tail, dramatic reveal moment", dur: 1.8, inf: 0.7 },
  gasp: { text: "A crowd of villagers gasping in shock at the same moment, short sharp group gasp", dur: 0.8, inf: 0.7 },
  coinsBig: { text: "A heavy bag of coins dropped on a wooden table, big jingling metallic spill", dur: 1.0, inf: 0.8 },
  ding: { text: "Bright satisfying success ding with a soft sparkle tail, clean and cheerful, short", dur: 1.4, inf: 0.7 },
  cheer: { text: "A small village crowd cheering and clapping happily, short joyful burst", dur: 1.5, inf: 0.7 },
  crack: { text: "Dry wood splitting with a sharp crackle and long splintering tear, close up", dur: 1.0, inf: 0.8 },
  buzz: { text: "Short playful wrong-answer buzzer, cartoon error sound, clean", dur: 0.6, inf: 0.8 },
  chest: { text: "A heavy wooden treasure chest lid creaking open, then wooden sticks rattling inside, medieval treasury", dur: 1.4, inf: 0.7 },
  pages: { text: "Fast flipping pages of an old ledger book with a whoosh, time passing quickly", dur: 1.2, inf: 0.7 },
  clock: { text: "Old grandfather clock ticking three times, then a single deep bell chime, dramatic", dur: 2.0, inf: 0.7 },
  sticksIn: { text: "A shovel full of dry wooden sticks thrown into an iron furnace, clattering wood and a clang of the iron door", dur: 1.2, inf: 0.8 },
  fireWhoosh: { text: "Fire suddenly roaring up in a furnace, big whoosh of flames igniting", dur: 1.5, inf: 0.75 },
  blaze: { text: "A huge building on fire at night, massive roaring blaze, crackling timbers and a distant bell ringing", dur: 3.0, inf: 0.7 },
  crackle: { text: "A small cosy campfire crackle with a couple of wood pops, warm ending", dur: 1.6, inf: 0.8 },
  swish: { text: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition", dur: 0.6, inf: 0.75 },
};

/** energetic storybook folk bed: steady texture so the mix can do the arc (drops, risers, booms) */
const MUSIC_PROMPT =
  "Energetic playful medieval folk storytelling instrumental for a viral animated history short. Driving hand drums and stomps, plucked lute and fiddle melody, tin whistle hook, upright bass, mischievous and adventurous, catchy, 112 BPM, D minor, no vocals, consistent energy all the way through so it can sit under a voice over";

const ff = (src: string, dst: string) => {
  ffmpeg(["-i", src, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", dst]);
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
  // account limit: 3 concurrent requests → 2 workers + music
  const music = (async () => {
    if ((only.length && !only.includes("music")) || fs.existsSync(path.join(dir, "music.wav"))) return;
    // music must outlast the picture (~10% longer)
    const buf = await post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", { prompt: MUSIC_PROMPT, music_length_ms: 72000, force_instrumental: true });
    fs.writeFileSync(path.join(dir, "music.mp3"), buf);
    ff(path.join(dir, "music.mp3"), path.join(dir, "music.wav"));
    console.log("music ok");
  })().catch((e) => console.log(`music FAILED ${String(e).slice(0, 200)}`));
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => { while (queue.length) { const j = queue.shift()!; try { await run(j); } catch (e) { console.log(`sfx ${j[0]} FAILED ${String(e).slice(0, 160)}`); } } }));
  await music;
})();

/** Write an .srt from timeline.json caption pages (one cue per phrase, speaker-prefixed). Usage: npx tsx scripts/audio/srt.ts out/onion-tears.srt */
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/onion/script";

const root = path.resolve(__dirname, "../..");
const TL = JSON.parse(fs.readFileSync(path.join(root, `src/episodes/${EP}/timeline.json`), "utf8"));
const ts = (s: number) => {
  const ms = Math.round(s * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const NAME: Record<string, string> = { niko: "NIKO: ", mira: "MIRA: ", narrator: "" };
const out = (TL.pages as { text: string; speaker: string; start: number; end: number }[])
  .map((pg, i) => `${i + 1}\n${ts(pg.start)} --> ${ts(pg.end)}\n${NAME[pg.speaker] ?? ""}${pg.text}\n`)
  .join("\n");
const file = process.argv[2] ?? "out/onion-tears.srt";
fs.writeFileSync(path.join(root, file), out);
console.log(`wrote ${file} (${TL.pages.length} cues)`);

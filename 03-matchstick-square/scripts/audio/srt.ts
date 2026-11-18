/** Write out/<name>.srt from timeline.json caption pages (one cue per sentence). Usage: npx tsx scripts/audio/srt.ts out/matchstick.srt */
import fs from "node:fs";
import path from "node:path";
import { EP } from "../../src/episodes/matchstick/script";

const root = path.resolve(__dirname, "../..");
const TL = JSON.parse(fs.readFileSync(path.join(root, `src/episodes/${EP}/timeline.json`), "utf8"));
const ts = (f: number) => {
  const ms = Math.round((f / TL.fps) * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const out = (TL.pages as { text: string; startFrame: number; endFrame: number }[])
  .map((pg, i) => `${i + 1}\n${ts(pg.startFrame)} --> ${ts(pg.endFrame)}\n${pg.text}\n`)
  .join("\n");
const file = process.argv[2] ?? "out/matchstick.srt";
fs.writeFileSync(path.join(root, file), out);
console.log(`wrote ${file} (${TL.pages.length} cues)`);

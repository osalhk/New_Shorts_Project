/**
 * Verify each v3 line take word-for-word with ElevenLabs scribe_v1 (v3 can drop/alter words).
 * Usage: npx tsx scripts/audio/stt-check.ts [lineId ...]   (default: all lines)
 */
import fs from "node:fs";
import path from "node:path";
import { EP, LINES, norm } from "../../src/episodes/hotdog/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const words = (s: string) => s.replace(/\[[^\]]*\]/g, " ").split(/\s+/).map(norm).filter(Boolean);

(async () => {
  const only = process.argv.slice(2);
  let bad = 0;
  for (const l of LINES.filter((x) => !only.length || only.includes(x.id))) {
    const want = words(l.text);
    const fd = new FormData();
    fd.append("model_id", "scribe_v1");
    fd.append("language_code", "en");
    fd.append("file", new Blob([fs.readFileSync(path.join(root, `public/${EP}/takes/${l.id}.mp3`))]), `${l.id}.mp3`);
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: fd });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const j = (await r.json()) as { text: string; words: { type: string; start: number; end: number }[] };
    const got = words(j.text);
    const n = want.length, m = got.length;
    const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let k = m - 1; k >= 0; k--) L[i][k] = want[i] === got[k] ? L[i + 1][k + 1] + 1 : Math.max(L[i + 1][k], L[i][k + 1]);
    const diff: string[] = [];
    let i = 0, k = 0;
    while (i < n || k < m) {
      if (i < n && k < m && want[i] === got[k]) { i++; k++; }
      else if (k < m && (i === n || L[i][k + 1] >= L[i + 1][k])) diff.push(`+${got[k++]}`);
      else diff.push(`-${want[i++]}`);
    }
    const ws = j.words.filter((w) => w.type === "word");
    if (diff.length) bad++;
    console.log(`${l.id.padEnd(5)} ${(ws[0]?.start ?? 0).toFixed(2)}–${(ws[ws.length - 1]?.end ?? 0).toFixed(2)} s  ${diff.length ? "DIFF " + diff.join(" ") + `   (heard: "${j.text}")` : "word-perfect ✓"}`);
  }
  console.log(bad ? `⚠ ${bad} line(s) differ` : "all lines word-perfect");
})();

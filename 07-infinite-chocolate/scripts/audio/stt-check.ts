/**
 * Verify a v3 take word-for-word with ElevenLabs scribe_v1 (v3 can drop/alter words).
 * Usage: npx tsx scripts/audio/stt-check.ts take-liam-1 [take-liam-2 ...]
 */
import fs from "node:fs";
import path from "node:path";
import { EP, NARRATION, norm } from "../../src/episodes/chocolate/script";

const root = path.resolve(__dirname, "../..");
const KEY = /ELEVENLABS_API_KEY=(\S+)/.exec(fs.readFileSync(path.join(root, ".env"), "utf8"))?.[1];
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing in .env");
const words = (s: string) => s.replace(/\[[^\]]*\]/g, " ").split(/\s+/).map(norm).filter(Boolean);
const want = words(NARRATION);

(async () => {
  for (const take of process.argv.slice(2)) {
    const fd = new FormData();
    fd.append("model_id", "scribe_v1");
    fd.append("file", new Blob([fs.readFileSync(path.join(root, `public/${EP}/takes/${take}.mp3`))]), `${take}.mp3`);
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: fd });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const j = (await r.json()) as { text: string; words: { type: string; end: number }[] };
    const got = words(j.text);
    // simple LCS diff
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
    const ws = j.words.filter((w) => w.type === "word"); const dur = ws[ws.length - 1]?.end ?? 0;
    console.log(`${take}: ${dur.toFixed(2)} s  ${diff.length ? "DIFF " + diff.join(" ") : "word-perfect ✓"}`);
  }
})();

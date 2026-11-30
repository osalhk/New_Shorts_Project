/**
 * Line takes → one dialogue timeline. Each line's measured sound onset lands `gap` s after the previous line's
 * measured sound end; ElevenLabs char alignment gives word times inside each take. Resolves cues, caption pages
 * and scene spans → src/episodes/hotdog/timeline.json (picture, captions and mix all read it).
 * Usage: npx tsx scripts/audio/build-timeline.ts
 */
import fs from "node:fs";
import path from "node:path";
import { CUES, EP, FPS, LINES, OUTRO, PAGES, norm } from "../../src/episodes/hotdog/script";
import { readWav } from "./wav";

const root = path.resolve(__dirname, "../..");
const fr = (s: number) => Math.round(s * FPS);
const r3 = (x: number) => Math.round(x * 1000) / 1000;

type W = { text: string; n: string; start: number; end: number; line: string; speaker: string };
const words: W[] = [];
const lines: { id: string; speaker: string; scene: string; text: string; at: number; on: number; off: number; start: number; end: number }[] = [];
let cursor = 0;
for (const l of LINES) {
  const al = JSON.parse(fs.readFileSync(path.join(root, `public/${EP}/takes/${l.id}.align.json`), "utf8"));
  const { characters: ch, character_start_times_seconds: cs, character_end_times_seconds: ce } = al.alignment;
  const lw: { text: string; start: number; end: number }[] = [];
  let cur = "", s = 0, e = 0, tag = false;
  const push = () => { if (cur && norm(cur)) lw.push({ text: cur, start: s, end: e }); cur = ""; };
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c === "[") { push(); tag = true; }
    if (tag) { if (c === "]") tag = false; continue; }
    if (/\s/.test(c)) { push(); continue; }
    if (!cur) s = cs[i];
    cur += c; e = ce[i];
  }
  push();
  // measured sound extent of the take (10 ms RMS > -40 dBFS relative to the take's peak RMS)
  const wv = readWav(path.join(root, `public/${EP}/takes/${l.id}.wav`));
  const SR = wv.sr, win = Math.round(0.01 * SR);
  const env: number[] = [];
  for (let i = 0; i + win <= wv.data.length; i += win) { let q = 0; for (let k = 0; k < win; k++) q += wv.data[i + k] ** 2; env.push(Math.sqrt(q / win)); }
  const pk = Math.max(...env), thr = pk * 0.01;
  const on = Math.max(0, env.findIndex((x) => x > thr) * 0.01 - 0.02);
  let offI = env.length - 1; while (offI > 0 && env[offI] <= thr) offI--;
  const off = Math.min(wv.data.length / SR, (offI + 1) * 0.01 + 0.04);
  const at = cursor + l.gap - on; // take time 0 → timeline
  for (const w of lw) words.push({ text: w.text, n: norm(w.text), start: at + w.start, end: at + w.end, line: l.id, speaker: l.speaker });
  lines.push({ id: l.id, speaker: l.speaker, scene: l.scene, text: l.text, at: r3(at), on: r3(on), off: r3(off), start: r3(at + on), end: r3(at + off) });
  cursor = at + off;
}
const durationInFrames = fr(cursor + OUTRO);
const DUR = durationInFrames / FPS;

/* ---- cues ---- */
const findWord = (n: string, occ = 1) => {
  let k = 0;
  const i = words.findIndex((w) => w.n === n && ++k === occ);
  if (i < 0) throw new Error(`word not found: ${n}#${occ}`);
  return i;
};
const events: Record<string, { t: number; contact: number; sfx?: string }> = {};
for (const c of CUES) {
  const w = words[findWord(c.word, c.occ)];
  const t = (c.at === "end" ? w.end : w.start) + (c.offset ?? 0);
  events[c.name] = { t: r3(t), contact: fr(t), sfx: c.sfx };
}

/* ---- scenes: a scene starts 0.3 s before its first line's sound (the first at 0) and runs to the next ---- */
const sceneIds = [...new Set(LINES.map((l) => l.scene))];
const sStart = sceneIds.map((id, k) => (k === 0 ? 0 : fr(lines.find((l) => l.scene === id)!.start - 0.3)));
const scenes = sceneIds.map((id, k) => ({ id, startFrame: sStart[k], endFrame: sStart[k + 1] ?? durationInFrames }));

/* ---- caption pages ---- */
const pStart = PAGES.map((p) => findWord(p.from, p.occ));
const pages = PAGES.map((p, k) => {
  const ws = words.slice(pStart[k], (pStart[k + 1] ?? words.length));
  const start = ws[0].start - 0.06;
  const next = k + 1 < PAGES.length ? words[pStart[k + 1]].start - 0.06 : DUR - 0.4;
  const lastEnd = ws[ws.length - 1].end;
  const end = Math.max(start + 1.0, Math.min(next, lastEnd + 0.7, next - lastEnd < 0.9 ? next : lastEnd + 0.7));
  return { text: p.text, speaker: ws[0].speaker, start: r3(start), end: r3(Math.min(end, next)), em: (p.em ?? []).map(norm) };
});

fs.writeFileSync(path.join(root, `src/episodes/${EP}/timeline.json`), JSON.stringify({
  fps: FPS, durationInFrames, lines, scenes, events, pages,
  words: words.map((w) => ({ ...w, start: r3(w.start), end: r3(w.end) })),
}, null, 1));

/* ---- report ---- */
console.log(`duration ${DUR.toFixed(2)} s (${durationInFrames} f), ${words.length} words`);
for (const l of lines) console.log(`${l.id.padEnd(5)} ${l.speaker.padEnd(8)} ${l.start.toFixed(2)}–${l.end.toFixed(2)}  (${(l.end - l.start).toFixed(2)} s)`);
for (const s of scenes) console.log(`scene ${s.id.padEnd(18)} f${s.startFrame}–${s.endFrame}  (${((s.endFrame - s.startFrame) / FPS).toFixed(2)} s)`);
const gaps: string[] = [];
for (let i = 1; i < words.length; i++) { const g = words[i].start - words[i - 1].end; if (g >= 0.3) gaps.push(`${words[i - 1].text}→${words[i].text} ${g.toFixed(2)}`); }
console.log(`pauses ≥0.3 s: ${gaps.join(" | ")}`);
const ev = Object.entries(events).sort((a, b) => a[1].t - b[1].t);
ev.forEach(([k, v], i) => console.log(`${k.padEnd(10)} t=${v.t.toFixed(2)} f=${v.contact} ${v.sfx ?? ""}${i && v.contact - ev[i - 1][1].contact < 6 ? "  ⚠ <6f after previous" : ""}`));
pages.forEach((p) => { if (p.end - p.start < 1) console.log(`⚠ page ${(p.end - p.start).toFixed(2)} s: ${p.text}`); });

/**
 * ElevenLabs char alignment → words → onset check vs audio → cues/pages/lip → timeline.json.
 * Usage: npx tsx scripts/coin/build-timeline.ts
 */
import fs from "node:fs";
import path from "node:path";
import { CUES, FLIGHT, OUTRO, PAGES, TAKE, norm } from "../../src/episodes/coin-toss/script";
import { readWav } from "./wav";

const root = path.resolve(__dirname, "../..");
const FPS = 30;
const fr = (s: number) => Math.round(s * FPS);

const al = JSON.parse(fs.readFileSync(path.join(root, `public/coin-toss/takes/${TAKE}.align.json`), "utf8"));
const { characters: ch, character_start_times_seconds: cs, character_end_times_seconds: ce } = al.alignment;

/* ---- chars → words (skip [audio tags]) ---- */
type W = { text: string; n: string; start: number; end: number };
const words: W[] = [];
{
  let cur = "", s = 0, e = 0, tag = false;
  const push = () => { if (cur) words.push({ text: cur, n: norm(cur), start: s, end: e }); cur = ""; };
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c === "[") { push(); tag = true; }
    if (tag) { if (c === "]") tag = false; continue; }
    if (/\s/.test(c)) { push(); continue; }
    if (!cur) s = cs[i];
    cur += c;
    e = ce[i];
  }
  push();
}

/* ---- onset check: measure where energy actually rises near each word start ---- */
const voice = readWav(path.join(root, `public/coin-toss/takes/${TAKE}.wav`));
const SR = voice.sr;
const rms = (t: number, win = 0.01) => {
  const a = Math.max(0, Math.round(t * SR)), n = Math.round(win * SR);
  let s = 0;
  for (let i = 0; i < n; i++) s += (voice.data[a + i] ?? 0) ** 2;
  return Math.sqrt(s / n);
};
const deltas: number[] = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  const gapBefore = i === 0 ? 1 : w.start - words[i - 1].end;
  if (gapBefore < 0.12) continue; // onsets only measurable after a pause
  const floor = Math.max(1e-4, rms(w.start - 0.16, 0.04));
  const thr = Math.max(floor * 4, 0.01);
  for (let t = w.start - 0.12; t < w.start + 0.1; t += 0.0025) {
    if (rms(t) > thr) { deltas.push(t - w.start); break; }
  }
}
deltas.sort((a, b) => a - b);
const median = deltas.length ? deltas[Math.floor(deltas.length / 2)] : 0;
// apply a global correction only if the encoder/alignment offset is consistent and meaningful
const iqr = deltas.length >= 6 ? deltas[Math.floor(deltas.length * 0.75)] - deltas[Math.floor(deltas.length * 0.25)] : Infinity;
const SHIFT = iqr < 0.03 && Math.abs(median) > 0.015 ? median : 0;
for (const w of words) { w.start += SHIFT; w.end += SHIFT; }

/* ---- resolve cues ---- */
const findWord = (n: string, occ = 1) => {
  let k = 0;
  const i = words.findIndex((w) => w.n === n && ++k === occ);
  if (i < 0) throw new Error(`cue word not found: ${n}#${occ}`);
  return i;
};
const events: Record<string, { contact: number; anticip: number; t: number; sfx?: string }> = {};
for (const c of CUES) {
  const w = words[findWord(c.word, c.occ)];
  const t = (c.at === "end" ? w.end : w.start) + (c.offset ?? 0);
  events[c.name] = { t: Math.round(t * 1000) / 1000, contact: fr(t), anticip: fr(t) - (c.lead ?? 0), sfx: c.sfx };
}

/* ---- duration + loop seam ---- */
const last = words[words.length - 1];
const durationInFrames = fr(last.end + OUTRO);
const TAU0 = FLIGHT.tau0; // coin flight time already elapsed at frame 0
// the hook coin is airborne at frame 0, so its catch is fixed by physics, not by a word
events.hookCatch = { t: FLIGHT.tauL - TAU0, contact: fr(FLIGHT.tauL - TAU0), anticip: fr(FLIGHT.tauL - TAU0) - 3, sfx: "catch" };
events.loopPop = { t: durationInFrames / FPS - TAU0, contact: durationInFrames - Math.round(TAU0 * FPS), anticip: durationInFrames - Math.round(TAU0 * FPS) - 4, sfx: "flick" };

/* ---- caption pages ---- */
const pageStarts = PAGES.map((p) => findWord(p.from, p.occ));
const pages = PAGES.map((p, k) => {
  const i0 = pageStarts[k];
  const i1 = (pageStarts[k + 1] ?? words.length) - 1;
  const ws = words.slice(i0, i1 + 1);
  const start = ws[0].start - 0.05;
  const nextStart = k + 1 < PAGES.length ? words[pageStarts[k + 1]].start - 0.05 : durationInFrames / FPS;
  const end = nextStart - ws[ws.length - 1].end < 0.9 || k === PAGES.length - 1 ? nextStart : ws[ws.length - 1].end + 0.6;
  return {
    text: p.text,
    startFrame: fr(start),
    endFrame: fr(end),
    words: ws.map((w) => ({ text: w.text, startFrame: fr(w.start), endFrame: fr(w.end), em: (p.em ?? []).includes(w.n) })),
  };
});

/* ---- lip envelope (per frame, 1 frame early) ---- */
const lip: number[] = [];
{
  const raw: number[] = [];
  let peak = 1e-6;
  for (let f = 0; f < durationInFrames; f++) {
    const r = rms((f + 1) / FPS - SHIFT, 1 / FPS);
    raw.push(r);
    peak = Math.max(peak, r);
  }
  for (const r of raw) lip.push(Math.round(Math.min(1, Math.pow(r / (peak * 0.7), 0.7)) * 1000) / 1000);
}

const out = {
  fps: FPS,
  durationInFrames,
  take: TAKE,
  voShift: SHIFT,
  words: words.map((w) => ({ text: w.text, n: w.n, start: +w.start.toFixed(3), end: +w.end.toFixed(3), startFrame: fr(w.start), endFrame: fr(w.end) })),
  events,
  pages,
  lip,
};
fs.writeFileSync(path.join(root, "src/episodes/coin-toss/timeline.json"), JSON.stringify(out));

/* ---- report ---- */
console.log(`words: ${words.length}  duration: ${durationInFrames}f (${(durationInFrames / FPS).toFixed(2)}s)`);
console.log(`onset check: n=${deltas.length} median=${(median * 1000).toFixed(1)}ms range=[${(deltas[0] * 1000).toFixed(0)}, ${(deltas[deltas.length - 1] * 1000).toFixed(0)}]ms → shift ${(SHIFT * 1000).toFixed(1)}ms`);
const evs = Object.entries(events).sort((a, b) => a[1].contact - b[1].contact);
evs.forEach(([k, v], i) => {
  const gap = i ? v.contact - evs[i - 1][1].contact : 99;
  console.log(`${k.padEnd(12)} t=${v.t.toFixed(2)}  f=${String(v.contact).padStart(4)}  ${v.sfx ?? ""}${gap < 6 ? "  ⚠ <6f after previous" : ""}`);
});
pages.forEach((p) => { const d = (p.endFrame - p.startFrame) / FPS; if (d < 1) console.log(`⚠ page held ${d.toFixed(2)}s: ${p.text}`); });

/**
 * Grilled-cheese hot dog mix: narrator + Mira reactions (levelled per line) + kitchen ambience + griddle sizzle bed + arranged music + event SFX, all
 * placed from timeline.json (no hard-coded times). Writes stems, float premix, then masters to -14 LUFS / -1 dBTP.
 * (Adapted from 07-infinite-chocolate/scripts/audio/mix.ts.) Usage: npx tsx scripts/audio/mix.ts
 */
import { ffmpegReport } from "./ff";
import fs from "node:fs";
import path from "node:path";
import { readWav, writeWav } from "./wav";
import { EP } from "../../src/episodes/hotdog/script";

const root = path.resolve(__dirname, "../..");
const pub = path.join(root, `public/${EP}`);
const TL = JSON.parse(fs.readFileSync(path.join(root, `src/episodes/${EP}/timeline.json`), "utf8"));
const SR = 48000;
const DUR = TL.durationInFrames / TL.fps;
const N = Math.round(DUR * SR);
const db = (d: number) => Math.pow(10, d / 20);
const TAU = Math.PI * 2;
const E = (k: string): number => {
  if (!TL.events[k]) throw new Error(`event ${k}`);
  return TL.events[k].contact / TL.fps;
};

/* ---------------- helpers ---------------- */
const load = (id: string) => readWav(path.join(pub, "sfx", `${id}.wav`));
const peak = (a: Float32Array) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
const rmsOf = (a: Float32Array) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
/** first sample whose |x| exceeds 25% of the file peak = perceptual onset */
const onset = (a: Float32Array) => { const p = peak(a) * 0.25; for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > p) return i / SR; return 0; };
const resample = (a: Float32Array, rate: number) => {
  const out = new Float32Array(Math.floor(a.length / rate));
  for (let i = 0; i < out.length; i++) { const x = i * rate, k = Math.floor(x), f = x - k; out[i] = (a[k] ?? 0) * (1 - f) + (a[k + 1] ?? 0) * f; }
  return out;
};
const biquad = (a: Float32Array, type: "hp" | "peak" | "lp", f0: number, q = 0.707, gainDb = 0) => {
  const w = (TAU * f0) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  const out = new Float32Array(a.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < a.length; i++) {
    const y = (b0 * a[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = a[i]; y2 = y1; y1 = y; out[i] = y;
  }
  return out;
};
/** piecewise-linear automation from [time, value] points, sampled per audio sample */
const auto = (pts: [number, number][]) => {
  const g = new Float32Array(N);
  const p = [...pts].sort((a, b) => a[0] - b[0]);
  let k = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    while (k + 1 < p.length && p[k + 1][0] <= t) k++;
    const a = p[k], b = p[k + 1];
    g[i] = !b || t <= a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
  }
  return g;
};

/* ---------------- dialogue: each line levelled to the same speech RMS, placed at its timeline slot ---------------- */
let v = new Float32Array(N);
for (const l of TL.lines as { id: string; at: number; on: number; off: number }[]) {
  const w = readWav(path.join(pub, "takes", `${l.id}.wav`));
  const a = w.data.subarray(Math.round(l.on * w.sr), Math.round(l.off * w.sr));
  // RMS over the louder half of 20 ms windows ≈ speech level (ignores pauses)
  const win = Math.round(0.02 * w.sr), lev: number[] = [];
  for (let i = 0; i + win <= a.length; i += win) { let q = 0; for (let k = 0; k < win; k++) q += a[i + k] ** 2; lev.push(q / win); }
  lev.sort((x, y) => y - x);
  const top = lev.slice(0, Math.max(1, Math.floor(lev.length / 2)));
  const g = db(-20) / Math.sqrt(top.reduce((s2, x) => s2 + x, 0) / top.length);
  const fade = Math.round(0.01 * w.sr);
  for (let i = 0; i < a.length; i++) {
    const j = Math.round((l.at + l.on) * SR) + i;
    if (j < 0 || j >= N) continue;
    const f = Math.min(1, i / fade, (a.length - i) / fade);
    v[j] += a[i] * g * f;
  }
}
v = biquad(v, "hp", 80);
v = biquad(v, "peak", 3200, 1.0, 2.0);
{
  let env = 0;
  const thr = db(-22), atk = Math.exp(-1 / (0.005 * SR)), rel = Math.exp(-1 / (0.09 * SR));
  const pk0 = peak(v);
  for (let i = 0; i < N; i++) {
    const x = Math.abs(v[i]) / pk0;
    env = x > env ? atk * env + (1 - atk) * x : rel * env + (1 - rel) * x;
    const gr = env > thr ? Math.pow(env / thr, 1 / 3 - 1) : 1;
    v[i] *= gr;
  }
}
{
  // tiny room: 4 combs + 2 allpasses, ~0.35s decay, wet -19 dB
  const wet = new Float32Array(N);
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: Math.round((d * SR) / 44100), buf: new Float32Array(Math.round((d * SR) / 44100)), i: 0 }));
  for (let n = 0; n < N; n++) {
    let s = 0;
    for (const c of combs) { const y = c.buf[c.i]; c.buf[c.i] = v[n] + y * 0.62; c.i = (c.i + 1) % c.d; s += y; }
    wet[n] = s / 4;
  }
  for (const d of [225, 556]) {
    const buf = new Float32Array(d); let i = 0;
    for (let n = 0; n < N; n++) { const y = buf[i]; const x = wet[n]; buf[i] = x + y * 0.5; wet[n] = y - x * 0.5; i = (i + 1) % d; }
  }
  for (let n = 0; n < N; n++) v[n] += wet[n] * db(-19);
}
{ const g = db(-3) / peak(v); for (let i = 0; i < N; i++) v[i] *= g; }

/* speech mask (from aligned words) for ducking */
const speech = new Float32Array(N);
for (const w of TL.words as { start: number; end: number }[]) {
  const a = Math.max(0, Math.round((w.start - 0.08) * SR)), b = Math.min(N, Math.round((w.end + 0.12) * SR));
  for (let i = a; i < b; i++) speech[i] = 1;
}

/* ---------------- stereo buses ---------------- */
const L = { amb: new Float32Array(N), mus: new Float32Array(N), sfx: new Float32Array(N) };
const R = { amb: new Float32Array(N), mus: new Float32Array(N), sfx: new Float32Array(N) };

/* ambience: one kitchen room-tone loop (measured RMS −62 → normalised), lifted slightly in the quiet outro */
const bed = (id: string, rmsDb: number, pts: [number, number][]) => {
  const a = load(id);
  const g0 = db(rmsDb) / rmsOf(a.data);
  const gA = auto(pts);
  const len = a.chans[0].length, xf = Math.round(0.5 * SR);
  for (let i = 0; i < N; i++) {
    if (gA[i] <= 0) continue;
    const k = i % (len - xf), fade = k < xf && i >= len - xf ? k / xf : 1;
    const tail = k < xf && i >= len - xf ? 1 - fade : 0;
    for (const [c, bus] of [[0, L.amb], [1, R.amb]] as const) {
      const ch = a.chans[Math.min(c, a.ch - 1)];
      bus[i] += g0 * gA[i] * (ch[k] * fade + (tail ? ch[k + len - xf] * tail : 0));
    }
  }
};
bed("ambKitchen", -44, [[0, 1], [DUR - 0.5, 1], [DUR, 0]]);
// griddle sizzle: in when the hot dog hits the griddle, low under the bun prep, up for butter/flip/fry, gentle under the dip
{
  const g1 = E("griddle1"), bu = E("butter"), dn = E("down"), dp = E("dip");
  bed("sizzleBed", -34, [[0, 0], [g1 - 0.05, 0], [g1 + 0.4, 1], [E("grate") - 0.2, 0.45], [bu - 0.1, 0.45], [bu + 0.4, 1], [dn, 1.1], [dn + 0.6, 1.5],
    [E("reveal"), 1.5], [E("reveal") + 0.4, 1.2], [dp - 0.3, 1.0], [dp + 0.4, 0.45], [DUR - 0.8, 0.35], [DUR, 0]]);
}

/* music: arranged by gain + lowpass automation, ducked from the speech mask */
{
  const m = load("music");
  // measured: steady −21…−23 dB RMS (2 s windows) from 0 s to ~44 s (picture ends ~40.7 s) → no offset needed.
  const OFF = 0;
  const g0 = db(-25.6) / rmsOf(m.data.subarray(OFF, Math.min(m.data.length, OFF + N)));
  // energy arc: full on the hook, a breath under the first trick, lift on each win, DROP (gain 0.22 + lowpass 500 Hz)
  // on the final tell while the riser builds; full + swell on the "paper" BOOM (3–0), then the outro.
  const d = E("drop"), b = E("reveal");
  const gArc = auto([
    [0, 1.15], [E("score1") - 0.3, 1.15], [E("score1"), 0.95], [E("butter"), 0.95], [E("flip"), 1.1], [d - 0.05, 1.1], [d + 0.2, 0.22],
    [b - 0.05, 0.3], [b + 0.02, 1.25], [E("toast"), 1.05], [E("perfect"), 1.15], [E("bite"), 0.9], [E("cta"), 1.2], [DUR - 1.0, 1.3], [DUR - 0.05, 0], [DUR, 0],
  ]);
  const lpHz = auto([[0, 16000], [d - 0.05, 16000], [d + 0.25, 500], [b - 0.05, 900], [b + 0.01, 16000], [DUR, 16000]]);
  let duck = 1;
  const at = Math.exp(-1 / (0.04 * SR)), rl = Math.exp(-1 / (0.35 * SR));
  const lp = [0, 0], lp2 = [0, 0];
  for (let i = 0; i < N; i++) {
    const tgt = speech[i] ? db(-9) : 1;
    duck = tgt < duck ? at * duck + (1 - at) * tgt : rl * duck + (1 - rl) * tgt;
    const a1 = 1 - Math.exp((-TAU * lpHz[i]) / SR);
    for (const c of [0, 1]) {
      const x = (m.chans[Math.min(c, m.ch - 1)][i + OFF] ?? 0) * g0;
      lp[c] += a1 * (x - lp[c]);
      lp2[c] += a1 * (lp[c] - lp2[c]);
      (c ? R.mus : L.mus)[i] = lp2[c] * gArc[i] * duck;
    }
  }
}

/* sfx placement: file onset lands exactly on the cue time */
const place = (id: string, t: number, peakDb: number, opt: { rate?: number; pan?: number; fadeOut?: number; from?: number; until?: number; endAt?: boolean } = {}) => {
  const s = load(id);
  let mono = s.data;
  if (opt.rate) mono = resample(mono, opt.rate);
  // optional hard length (seconds of source after the onset) with a fade
  if (opt.until) mono = mono.subarray(0, Math.min(mono.length, Math.round((onset(mono) + opt.until) * SR)));
  const g = db(peakDb) / peak(mono);
  const off = opt.from ?? 0;
  // endAt: the file's END lands on t (for swells/risers)
  const t0 = opt.endAt ? t - mono.length / SR : t - onset(mono) + off;
  const pan = opt.pan ?? 0, gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
  const startI = Math.round(t0 * SR);
  const fo = opt.fadeOut ? Math.round(opt.fadeOut * SR) : 0;
  const srcOff = Math.round(off * SR);
  for (let i = 0; i < mono.length - srcOff; i++) {
    const j = startI + i;
    if (j < 0 || j >= N) continue;
    let x = mono[i + srcOff] * g * Math.SQRT2;
    if (fo && i > mono.length - srcOff - fo) x *= (mono.length - srcOff - i) / fo;
    L.sfx[j] += x * gl; R.sfx[j] += x * gr;
  }
};
const LEVEL: Record<string, number> = {
  crunchHook: -11, knife: -16, sizzleHit: -11, grater: -15, sprinkle: -17, plop: -14, squish: -14, butterMelt: -13, flipWhoosh: -14,
  sizzleBig: -9, spatula: -14, boom: -7, sizzleSoft: -15, squelch: -13, ding: -14, biteCrunch: -7,
};
const OPT: Record<string, Parameters<typeof place>[3]> = {
  knife: { pan: 0.2, until: 0.45, fadeOut: 0.1 }, grater: { pan: 0.15, until: 1.2, fadeOut: 0.2 }, sprinkle: { fadeOut: 0.2 },
  sizzleHit: { fadeOut: 0.5 }, butterMelt: { fadeOut: 0.4 }, sizzleBig: { fadeOut: 0.6 }, sizzleSoft: { fadeOut: 0.4 },
  spatula: { pan: 0.2, until: 0.6, fadeOut: 0.12 }, biteCrunch: { pan: -0.1, fadeOut: 0.25 }, crunchHook: { until: 0.6, fadeOut: 0.15 },
};
for (const [, ev] of Object.entries(TL.events) as [string, { contact: number; sfx?: string }][]) {
  if (!ev.sfx || !(ev.sfx in LEVEL)) continue;
  place(ev.sfx, ev.contact / TL.fps, LEVEL[ev.sfx], OPT[ev.sfx] ?? {});
}
// hook hit on the first word
place("hookHit", TL.lines[0].start, -7);
// the riser builds through the drop and ENDS on the boom (learning 19c)
place("riser", E("reveal"), -11, { endAt: true, rate: 0.72 }); // slowed to ~4.2 s so it spans the whole drop
// camera whooshes on the glides between scenes (start 0.22 s early, alternate pan)
(TL.scenes as { startFrame: number }[]).slice(1).forEach((sc, i) => place("swish", sc.startFrame / TL.fps - 0.22, -19, { pan: i % 2 ? 0.35 : -0.35, fadeOut: 0.1 }));

/* ---------------- premix + master ---------------- */
const mixL = new Float32Array(N), mixR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  mixL[i] = v[i] + L.amb[i] + L.mus[i] + L.sfx[i];
  mixR[i] = v[i] + R.amb[i] + R.mus[i] + R.sfx[i];
}
writeWav(path.join(pub, "dialog.wav"), [v], SR);
writeWav(path.join(pub, "stem-music.wav"), [L.mus, R.mus], SR);
writeWav(path.join(pub, "stem-sfx.wav"), [L.sfx, R.sfx], SR);
writeWav(path.join(pub, "stem-amb.wav"), [L.amb, R.amb], SR);
writeWav(path.join(pub, "premix.wav"), [mixL, mixR], SR, true);

const lufs = (f: string) => {
  const r = { stderr: ffmpegReport(["-i", f, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"]) };
  const t = r.stderr;
  const j = JSON.parse(t.slice(t.lastIndexOf("{"), t.lastIndexOf("}") + 1));
  return { I: +j.input_i, TP: +j.input_tp, LRA: +j.input_lra };
};
const pre = lufs(path.join(pub, "premix.wav"));
// lookahead limiter, ceiling -1.7 dBFS (4x-oversampled peak estimate), 5 ms lookahead, 60 ms release.
// Transient-heavy foley loses loudness in the limiter → iterate the makeup gain until the master hits -14 LUFS.
const ceil = db(-2.0), LA = Math.round(0.005 * SR), rel = Math.exp(-1 / (0.06 * SR));
const outL = new Float32Array(N), outR = new Float32Array(N);
const need = new Float32Array(N);
const master = (gain: number) => {
  for (let i = 0; i < N; i++) {
    let p = Math.max(Math.abs(mixL[i]), Math.abs(mixR[i]));
    const nx = i + 1 < N ? Math.max(Math.abs(mixL[i + 1]), Math.abs(mixR[i + 1])) : p;
    for (let k = 1; k < 4; k++) p = Math.max(p, Math.abs(p + ((nx - p) * k) / 4)); // crude inter-sample
    p *= gain;
    need[i] = p > ceil ? ceil / p : 1;
  }
  let gcur = 1;
  for (let i = 0; i < N; i++) {
    let gmin = 1;
    for (let k = 0; k <= LA && i + k < N; k += 4) gmin = Math.min(gmin, need[i + k]);
    gcur = gmin < gcur ? gmin : rel * gcur + (1 - rel) * gmin;
    outL[i] = mixL[i] * gain * gcur;
    outR[i] = mixR[i] * gain * gcur;
  }
  writeWav(path.join(pub, "mix.wav"), [outL, outR], SR);
  return lufs(path.join(pub, "mix.wav"));
};
let gainDb = -14 - pre.I;
let fin = master(db(gainDb));
for (let it = 0; it < 3 && Math.abs(fin.I + 14) > 0.3; it++) { gainDb += -14 - fin.I; fin = master(db(gainDb)); }
console.log(`premix I=${pre.I} TP=${pre.TP}  → mix I=${fin.I} LUFS TP=${fin.TP} dBTP LRA=${fin.LRA}`);
if (Math.abs(fin.I + 14) > 0.6 || fin.TP > -1.0) console.log("⚠ master out of spec");

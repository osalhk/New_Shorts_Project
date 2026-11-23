/**
 * Shirt-fold mix: processed voice + room-tone ambience + arranged music + event SFX, all placed from
 * timeline.json (no hard-coded times). Writes stems, float premix, then masters to -14 LUFS / -1 dBTP.
 * (Adapted from 01-coin-toss/scripts/coin/mix.ts.) Usage: npx tsx scripts/audio/mix.ts
 */
import { ffmpegReport } from "./ff";
import fs from "node:fs";
import path from "node:path";
import { readWav, writeWav } from "./wav";
import { EP } from "../../src/episodes/shirt/script";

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

/* ---------------- voice: HPF, presence, 3:1 comp, short room ---------------- */
const vRaw = readWav(path.join(pub, "takes", `${TL.take}.wav`));
let v = new Float32Array(N);
v.set(vRaw.data.subarray(0, Math.min(N, vRaw.data.length)));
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

/* ambience: seamless loop, RMS -44 dBFS (reference: soft airy bed), steady */
{
  const a = load("ambience");
  const g0 = db(-42) / rmsOf(a.data);
  const len = a.chans[0].length, xf = Math.round(0.5 * SR);
  const gA = auto([[0, 0.8], [DUR, 0.8]]);
  for (let i = 0; i < N; i++) {
    const k = i % (len - xf), fade = k < xf && i >= len - xf ? k / xf : 1;
    const tail = k < xf && i >= len - xf ? 1 - fade : 0;
    for (const [c, bus] of [[0, L.amb], [1, R.amb]] as const) {
      const ch = a.chans[Math.min(c, a.ch - 1)];
      bus[i] = g0 * gA[i] * (ch[k] * fade + (tail ? ch[k + len - xf] * tail : 0));
    }
  }
}

/* music: arranged by gain + lowpass automation, ducked from the speech mask */
{
  const m = load("music");
  const g0 = db(-25.5) / rmsOf(m.data.subarray(0, Math.min(m.data.length, N)));
  // bright and steady (the reference keeps an even bed). A small dip while the hands hold the grips (focus),
  // a lift on "uncross" into the in-air fold, a settle under the laying down, a swell on "two seconds", outro fade.
  // energy arc (user: "enhance excitement, now one is boring"): hook hits full, steady drive through the setup,
  // a DROP to a muffled near-silence on "Wait… what?" while the riser builds, then the full track slams back on the
  // flip ("folds" boom), swell on "two seconds", outro.
  const wait = E("wait"), boom = E("boom");
  const gArc = auto([
    [0, 1.15], [E("rewind") - 0.05, 1.15], [E("rewind") + 0.3, 0.95],
    [E("pinchOn"), 0.9], [wait - 0.15, 0.9], [wait + 0.1, 0.22], [boom - 0.05, 0.3], [boom + 0.02, 1.25],
    [E("air") + 1.2, 1.15], [E("lay2") + 0.4, 0.95],
    [E("rectangle"), 1.0], [E("two") - 0.05, 1.05], [E("seconds") + 0.2, 1.3], [DUR - 1.0, 1.15], [DUR - 0.05, 0], [DUR, 0],
  ]);
  const lpHz = auto([[0, 16000], [wait - 0.1, 16000], [wait + 0.25, 500], [boom - 0.05, 900], [boom + 0.01, 16000], [DUR, 16000]]);
  let duck = 1;
  const at = Math.exp(-1 / (0.04 * SR)), rl = Math.exp(-1 / (0.35 * SR));
  const lp = [0, 0], lp2 = [0, 0];
  for (let i = 0; i < N; i++) {
    const tgt = speech[i] ? db(-9) : 1;
    duck = tgt < duck ? at * duck + (1 - at) * tgt : rl * duck + (1 - rl) * tgt;
    const a1 = 1 - Math.exp((-TAU * lpHz[i]) / SR);
    for (const c of [0, 1]) {
      const x = (m.chans[Math.min(c, m.ch - 1)][i] ?? 0) * g0;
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
  drop: -15, outline: -22, lineDraw: -22, dot: -21, pinch: -17, grip: -17, grab: -17, cross: -20,
  whoosh: -15, flap: -14, ooh: -19, sleeveDown: -18, flop: -15, pat: -18, frame: -19, digital: -17, ding: -15,
  // reaction vocals: clearly audible but under the narrator (peak −6 dBFS voice)
  hmm: -10, huh: -9, wait: -9, whoa: -8,
  hookHit: -7, tick: -16, rewind: -11, boom: -7, sparkle: -14,
};
const OPT: Record<string, Parameters<typeof place>[3]> = {
  pinch: { pan: 0.25 }, grip: { pan: -0.25 }, grab: { pan: 0.2 }, cross: { pan: 0.15 },
  // the whoosh swells into the lift; the reaction sits a little wide
  ooh: { pan: -0.1, fadeOut: 0.3 },
  // keep each reaction inside its pause (fade before the narrator returns)
  hmm: { pan: 0.12, until: 0.42, fadeOut: 0.12 }, huh: { pan: 0.12, until: 0.62, fadeOut: 0.12 },
  wait: { pan: 0.12, until: 1.0, fadeOut: 0.15 }, whoa: { pan: 0.12, until: 0.66, fadeOut: 0.15 },
};
for (const [, ev] of Object.entries(TL.events) as [string, { contact: number; sfx?: string }][]) {
  if (!ev.sfx || !(ev.sfx in LEVEL)) continue;
  place(ev.sfx, ev.contact / TL.fps, LEVEL[ev.sfx], OPT[ev.sfx] ?? {});
}
// riser: builds through the "wait… what?" pause and ENDS on the boom (learning 19c: swells end on their word)
place("riser", E("boom"), -11, { endAt: true });
// camera whooshes on the big glides (the reference camera is always moving; sound sells the motion)
const glides = ["line1", "line2", "gripOn", "crossOver", "sleeveDown", "setDown", "two"];
glides.forEach((k, i) => place("swish", E(k) - 0.22, -19, { pan: i % 2 ? 0.35 : -0.35, fadeOut: 0.1 }));
// hand-smoothing pats after the set-down, softer echo of the first pat
place("pat", E("forms") + 0.45, -22, { pan: 0.1 });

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
const ceil = db(-1.7), LA = Math.round(0.005 * SR), rel = Math.exp(-1 / (0.06 * SR));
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

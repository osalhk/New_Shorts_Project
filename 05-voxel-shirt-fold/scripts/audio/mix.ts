/**
 * Matchstick mix: processed voice + room-tone ambience + arranged music + event SFX, all placed from
 * timeline.json (no hard-coded times). Writes stems, float premix, then masters to -14 LUFS / -1 dBTP.
 * (Adapted from 01-coin-toss/scripts/coin/mix.ts.) Usage: npx tsx scripts/audio/mix.ts
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readWav, writeWav } from "./wav";
import { EP } from "../../src/episodes/shirt/script";
import { REPLAY, replayReal } from "../../src/episodes/shirt/layout";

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

/* character reactions (gen-reactions.ts, Chris): only in measured narration pauses ≥ 0.3 s; each capped so it ends
   ≥ 0.15 s before the narrator's next word. Built before the buses so the music/ambience can make room for them. */
const W = TL.words as { text: string; start: number; end: number }[];
const wordEnd = (txt: string, occ = 1) => W.filter((w) => w.text.toLowerCase().replace(/[^a-z]/g, "") === txt)[occ - 1].end;
const nextWord = (t: number) => W.find((w) => w.start > t)?.start ?? DUR;
const REACT: { id: string; t: number; db: number; cap: number }[] = [
  { id: "hmm", t: wordEnd("seconds", 1) + 0.08, db: -10, cap: 0.5 }, // skeptical "Hmm?" after the hook claim (gap 0.77 s)
  { id: "whoa", t: wordEnd("midair") + 0.2, db: -9, cap: 0.8 }, // impressed after the mid-air boom (gap 1.57 s)
  { id: "nice", t: REPLAY.r1 / TL.fps + 0.3, db: -10, cap: 0.75 }, // satisfied, after the real-speed replay lands
].map((r) => ({ ...r, cap: Math.min(r.cap, nextWord(r.t) - r.t - 0.15) }));
for (const r of REACT) {
  console.log(`reaction ${r.id} @ ${r.t.toFixed(2)} s, cap ${r.cap.toFixed(2)} s → ends ${(r.t + r.cap).toFixed(2)}, next word ${nextWord(r.t).toFixed(2)}`);
  if (r.cap < 0.3) throw new Error(`reaction ${r.id}: pause too short (${r.cap.toFixed(2)} s)`);
  const a = Math.round((r.t - 0.05) * SR), b = Math.min(N, Math.round((r.t + r.cap + 0.1) * SR));
  for (let i = a; i < b; i++) speech[i] = Math.max(speech[i], 0.5); // 0.5 = reaction (lighter duck than narration)
}

/* ---------------- stereo buses ---------------- */
const L = { amb: new Float32Array(N), mus: new Float32Array(N), sfx: new Float32Array(N) };
const R = { amb: new Float32Array(N), mus: new Float32Array(N), sfx: new Float32Array(N) };

/* ambience: two seamless loops of different lengths (22 s sunny room tone + 18 s birds/breeze) so the bed never audibly
   repeats; HPF 70 Hz keeps rumble out of the voice; total RMS ≈ −44 dBFS; a gentle 2 dB dip under speech/reactions. */
{
  const amb = (id: string, rmsDb: number) => {
    const a = load(id);
    const g0 = db(rmsDb) / rmsOf(a.data);
    const len = a.chans[0].length, xf = Math.round(0.5 * SR);
    const out = [new Float32Array(N), new Float32Array(N)];
    for (let i = 0; i < N; i++) {
      const k = i % (len - xf), fade = k < xf && i >= len - xf ? k / xf : 1;
      const tail = k < xf && i >= len - xf ? 1 - fade : 0;
      for (const c of [0, 1]) {
        const ch = a.chans[Math.min(c, a.ch - 1)];
        out[c][i] = g0 * (ch[k] * fade + (tail ? ch[k + len - xf] * tail : 0));
      }
    }
    return out.map((x) => biquad(x, "hp", 70));
  };
  const room = amb("room", -45), birds = amb("ambience", -48);
  let d = 1;
  const at = Math.exp(-1 / (0.15 * SR)), rl = Math.exp(-1 / (0.6 * SR));
  for (let i = 0; i < N; i++) {
    const tgt = speech[i] ? db(-2) : 1;
    d = tgt < d ? at * d + (1 - at) * tgt : rl * d + (1 - rl) * tgt;
    L.amb[i] = (room[0][i] + birds[0][i]) * d;
    R.amb[i] = (room[1][i] + birds[1][i]) * d;
  }
  console.log(`ambience RMS ${(20 * Math.log10(rmsOf(L.amb))).toFixed(1)} dBFS (L)`);
}

/* music: arranged by gain + lowpass automation, ducked from the speech mask */
{
  const m = load("music");
  // The generated track fades out by itself from ~31.5 s (RMS −18 → −49 dBFS by 34 s), which killed the bed under the
  // real-speed replay. Re-splice: from SPLICE on, play the track again from a whole number of bars earlier (lag found by
  // onset-envelope autocorrelation, refined at sample level), 0.3 s equal-power crossfade. The mix's own gArc does the outro.
  {
    const SPLICE = 30.6, XF = 0.3;
    const H = Math.round(0.002 * SR), a = m.data, env = new Float32Array(Math.floor(a.length / H));
    for (let k = 0; k < env.length; k++) { let s = 0; for (let i = 0; i < H; i++) s += Math.abs(a[k * H + i]); env[k] = s / H; }
    const on = env.map((x, k) => (k ? Math.max(0, x - env[k - 1]) : 0));
    const k0 = Math.round((SPLICE - 5) / 0.002), k1 = Math.round(SPLICE / 0.002);
    let best = 0, bestC = -1;
    for (let lag = Math.round(8 / 0.002); lag < Math.round(12 / 0.002); lag++) {
      let sxy = 0, sxx = 0, syy = 0;
      for (let k = k0; k < k1; k++) { sxy += on[k] * on[k - lag]; sxx += on[k] ** 2; syy += on[k - lag] ** 2; }
      const c = sxy / Math.sqrt(sxx * syy); if (c > bestC) { bestC = c; best = lag; }
    }
    let lagS = best * H, bestW = -Infinity;
    const i0 = Math.round(SPLICE * SR), W = Math.round(XF * SR);
    for (let d = -H * 2; d <= H * 2; d++) { let c = 0; for (let i = 0; i < W; i += 2) c += a[i0 + i] * a[i0 + i - best * H - d]; if (c > bestW) { bestW = c; lagS = best * H + d; } }
    console.log(`music re-splice at ${SPLICE}s: loop back ${(lagS / SR).toFixed(3)} s (onset corr ${bestC.toFixed(2)})`);
    m.chans = m.chans.map((ch) => {
      const out = new Float32Array(Math.max(ch.length, N));
      for (let i = 0; i < out.length; i++) {
        const t = i - i0, src = i - lagS;
        const B = src < ch.length ? ch[src] : 0;
        if (t < 0) out[i] = ch[i] ?? 0;
        else if (t < W) { const x = t / W; out[i] = (ch[i] ?? 0) * Math.cos((x * Math.PI) / 2) + B * Math.sin((x * Math.PI) / 2); }
        else out[i] = B;
      }
      return out;
    });
    m.data = m.chans[0].map((_, i) => m.chans.reduce((s, c) => s + c[i], 0) / m.chans.length);
  }
  const g0 = db(-25) / rmsOf(m.data.subarray(0, Math.min(m.data.length, N)));
  // bright bed: full under the hook, steady under steps, a breath before the mid-air flip (lift → air),
  // lifts on the payoff, outro fade.
  const lift = E("lift"), air = E("air"), rect = E("rect");
  const gArc = auto([
    [0, 1.0], [lift - 0.1, 0.92], [lift + 0.5, 0.3], [air - 0.03, 0.22], [air, 1.2], [air + 1.2, 1.0],
    [rect - 0.1, 0.95], [rect + 0.3, 1.15],
    // replay: bed keeps going but sits back ~2 dB so the sped-up foley reads, swells again as it lands
    [REPLAY.r0 / TL.fps - 0.1, 1.1], [REPLAY.r0 / TL.fps + 0.15, 0.85], [REPLAY.r1 / TL.fps - 0.05, 0.85], [REPLAY.r1 / TL.fps + 0.25, 1.1],
    [DUR - 1.0, 1.1], [DUR - 0.05, 0], [DUR, 0],
  ]);
  const lpHz = auto([[0, 16000], [lift + 0.2, 16000], [lift + 0.6, 500], [air - 0.02, 500], [air, 16000], [DUR, 16000]]);
  let duck = 1;
  const at = Math.exp(-1 / (0.04 * SR)), rl = Math.exp(-1 / (0.35 * SR));
  const lp = [0, 0], lp2 = [0, 0];
  for (let i = 0; i < N; i++) {
    const tgt = speech[i] === 1 ? db(-9) : speech[i] ? db(-5) : 1;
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
  whoosh: -17, flat: -16, lineA: -22, lineB: -21, pinch: -15, grip: -15, drag: -17, grab: -14, lift: -15, flap: -11, touch: -17, lay: -12, pat: -14, chime: -18, tick: -16,
};
const OPT: Record<string, Parameters<typeof place>[3]> = {
  // the drag runs from the cross-over start until the hand lands on the hem
  drag: { until: E("grab") - E("cross0"), fadeOut: 0.3, pan: 0.15 },
  pinch: { pan: -0.15 }, grip: { pan: 0.2 }, grab: { pan: -0.1 },
};
for (const [, ev] of Object.entries(TL.events) as [string, { contact: number; sfx?: string }][]) {
  if (!ev.sfx || !(ev.sfx in LEVEL)) continue;
  place(ev.sfx, ev.contact / TL.fps, LEVEL[ev.sfx], OPT[ev.sfx] ?? {});
}
const Fs = (f: number) => f / TL.fps;
// --- continuous close-up cloth foley under each motion; `until` + fadeOut stop it when the motion stops ---
place("smooth", Fs(TL.events.flat.anticip - 8), -19, { until: Fs(146) - Fs(TL.events.flat.anticip - 8), fadeOut: 0.25 }); // palms smooth ~f106→146
place("flutter", E("cross0") + 0.12, -21, { until: E("grab") - E("cross0") - 0.15, fadeOut: 0.35, pan: 0.1 }); // carried shoulder strip
place("tableDrag", E("lift") - 0.07, -19, { until: Fs(600) - E("lift"), fadeOut: 0.3, pan: 0.05 }); // far end drags over the wood
place("hang", E("air") + 0.25, -22, { until: Fs(720) - E("air") - 0.25, fadeOut: 0.3 }); // hangs and sways, under the boom tail
place("lower", E("sleeve0") + 0.05, -22, { until: E("lay") - E("sleeve0") - 0.1, fadeOut: 0.4 }); // lowering + flip swish
// --- small details ---
place("tap", E("pinch") - 0.12, -23, { pan: -0.15 }); // fingertips meet the table just before the pinch closes
place("snap", E("pinch") + 0.02, -19, { pan: -0.15 }); // tiny fabric snap as the pinch tightens
place("tap", E("grab") - 0.1, -24, { pan: -0.1 }); // fingertips land at the hem
place("creak", Fs(TL.events.uncross.contact + 18), -24, { pan: 0.1 }); // folder leans in at mid-swap
place("creak", E("rect") + 0.05, -25, { pan: -0.1 }); // palm pats press the table
// --- overlay UI: soft pop/sparkle when the "2 SECONDS" stamp appears (hook f47 = twoA − 4, payoff twoB); line glows above ---
place("pop", Fs(TL.events.twoA.contact - 4), -17, { pan: -0.1 });
place("pop", E("twoB"), -18, { pan: 0.1 });
// --- reactions ---
for (const r of REACT) place(r.id, r.t, r.db, { until: r.cap, fadeOut: 0.12, pan: 0.12 });
// the uncross swish builds INTO the mid-air flap (ends on it)
place("whoosh", E("air") - 0.02, -15, { endAt: true, rate: 0.85 });
// energy arc (sound-design skill): riser builds through "uncross your arms…" and ENDS on a boom as it folds in mid-air
place("riser", E("air") - 0.02, -13, { endAt: true });
place("boom", E("air"), -9);
// a soft whoosh on the 5 biggest camera glides (POV swing f147 — 4 f early so it clears the lineA glow, swing-down f424, rise to front f568, drop to low front
// f760, rise to top-down f860); pan alternates; nudged earlier until no narration word starts within ±0.1 s of it
const camW = (f: number) => { let t = Fs(f); while (W.some((w) => Math.abs(w.start - t) < 0.1)) t -= 0.02; return t; };
[[143, -0.35, -20], [426, 0.35, -21], [568, -0.35, -20], [760, 0.35, -21], [858, -0.35, -21]].forEach(([f, pn, d]) => place("camWhoosh", camW(f), d, { pan: pn }));
// flip swish ends as the shirt lands over the sleeve
place("whoosh", E("lay") - 0.03, -19, { endAt: true });

// real-speed replay after the last line (~7.5x): rewind zip INTO it, stopwatch click at its start,
// sped-up foley on the key replayed moments, success chime as it lands. ≤ 6 sounds, picture frames via replayReal.
{
  const R0 = REPLAY.r0 / TL.fps, RT = (k: string) => replayReal(TL.events[k].contact) / TL.fps;
  place("rewind", R0, -11, { endAt: true, pan: -0.2 });
  place("tick", R0, -14, { until: 0.22, fadeOut: 0.08 });
  place("grab", RT("grab"), -13, { rate: 1.35, pan: -0.1 });
  place("flap", RT("air"), -9, { rate: 1.3 });
  place("lay", RT("lay"), -11, { rate: 1.2 });
  place("chime", RT("lay") + 0.05, -13, { pan: 0.12 });
}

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

const FF = path.join(root, "node_modules/@remotion/compositor-linux-x64-gnu");
const lufs = (f: string) => {
  const r = spawnSync(path.join(FF, "ffmpeg"), ["-hide_banner", "-nostats", "-i", f, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], { env: { ...process.env, LD_LIBRARY_PATH: FF }, encoding: "utf8" });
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

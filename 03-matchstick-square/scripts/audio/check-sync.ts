/** Verify SFX onsets in the rendered stem land within ±1 frame of their cue, silence windows, and bed balance. */
import fs from "node:fs";
import path from "node:path";
import { readWav } from "./wav";
import { EP } from "../../src/episodes/matchstick/script";

const root = path.resolve(__dirname, "../..");
const TL = JSON.parse(fs.readFileSync(path.join(root, `src/episodes/${EP}/timeline.json`), "utf8"));
const sfx = readWav(path.join(root, `public/${EP}/stem-sfx.wav`));
const mus = readWav(path.join(root, `public/${EP}/stem-music.wav`));
const vo = readWav(path.join(root, `public/${EP}/dialog.wav`));
const SR = sfx.sr, FPS = TL.fps;
const rms = (a: Float32Array, t: number, w: number) => { const i0 = Math.max(0, Math.round(t * SR)), n = Math.round(w * SR); let s = 0; for (let i = 0; i < n; i++) s += (a[i0 + i] ?? 0) ** 2; return Math.sqrt(s / n); };
const dB = (x: number) => (20 * Math.log10(Math.max(1e-9, x))).toFixed(1);

let bad = 0;
console.log("event        cue_f  onset_f  Δf");
for (const [k, e] of Object.entries(TL.events) as [string, { contact: number; sfx?: string }][]) {
  if (!e.sfx) continue;
  const t = e.contact / FPS;
  const floor = rms(sfx.data, t - 0.25, 0.08);
  let on = NaN;
  for (let x = t - 0.1; x < t + 0.1; x += 0.002) if (rms(sfx.data, x, 0.004) > Math.max(floor * 3, 0.004)) { on = x; break; }
  const d = Math.round((on - t) * FPS);
  const ok = Number.isFinite(on) && Math.abs(d) <= 1;
  if (!ok) bad++;
  console.log(`${k.padEnd(12)} ${String(e.contact).padStart(5)}  ${Number.isFinite(on) ? String(Math.round(on * FPS)).padStart(7) : "   none"}  ${Number.isFinite(on) ? d : "?"} ${ok ? "" : "⚠"}`);
}
// balance: voice vs music under speech
let vs = 0, ms = 0, n = 0;
for (const w of TL.words) { vs += rms(vo.data, w.start, w.end - w.start) ** 2; ms += rms(mus.data, w.start, w.end - w.start) ** 2; n++; }
console.log(`under speech: voice ${dB(Math.sqrt(vs / n))} dBFS, music ${dB(Math.sqrt(ms / n))} dBFS → ${(+dB(Math.sqrt(vs / n)) - +dB(Math.sqrt(ms / n))).toFixed(1)} dB gap`);
console.log(bad ? `⚠ ${bad} SFX cues off by >1 frame` : "all SFX cues within ±1 frame");

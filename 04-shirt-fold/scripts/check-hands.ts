/**
 * Per-frame hand/arm health check (04 shirt fold; from 03). Flags:
 *  - detach: authored hand pose out of arm reach (solveArm slid it back → fingertip misses its target)
 *  - jump:   wrist moves > 2.5 cm in one frame (pop) or accelerates sharply
 *  - bend:   wrist flexion hit the 50° clamp
 *  - overlap: (04 v4) the two hands, or a hand and the other forearm, interpenetrate by > 5 mm
 * Usage: npx tsx scripts/check-hands.ts [--all]
 */
import { actor } from "../src/episodes/shirt/acting";
import { CS, FRAMES } from "../src/episodes/shirt/layout";
import { handOverlap } from "../src/episodes/shirt/hands";
import TL from "../src/episodes/shirt/timeline.json";

const cam: [number, number, number] = [0, 1.6, 2.2];
const names = ["theo.L", "theo.R"] as const;
type V = [number, number, number];
const prev: Record<string, V[]> = {};
const runs: Record<string, { from: number; to: number; max: number; kind: string }[]> = {};
const flag = (who: string, kind: string, g: number, v: number) => {
  const r = (runs[`${who} ${kind}`] ??= []);
  const last = r[r.length - 1];
  if (last && last.to >= g - 1) { last.to = g; last.max = Math.max(last.max, v); } else r.push({ from: g, to: g, max: v, kind });
};
const word = (g: number) => (TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame - 3 && g <= w.endFrame + 3)?.text ?? "";
for (let g = 0; g < FRAMES; g++) {
  const a = actor(g, cam);
  const hs = { "theo.L": a.L, "theo.R": a.R };
  const ov = handOverlap(a.L, a.R, CS);
  if (ov.hands > 0.005) flag("theo.L+R", "overlap", g, ov.hands);
  if (ov.armR > 0.005) flag("theo.L/Rarm", "overlap", g, ov.armR);
  if (ov.armL > 0.005) flag("theo.R/Larm", "overlap", g, ov.armL);
  for (const n of names) {
    const h = hs[n];
    if (h.detach > 0.004) flag(n, "detach", g, h.detach);
    if (h.bend >= (50 * Math.PI) / 180 - 1e-6) flag(n, "bend", g, 50);
    const p = (prev[n] ??= []);
    p.push(h.wrist as V);
    if (p.length >= 2) {
      const [b, c] = [p[p.length - 2], p[p.length - 1]];
      const v = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
      if (v > 0.025) flag(n, "jump", g, v);
      if (p.length >= 3) {
        const a0 = p[p.length - 3];
        const acc = Math.hypot(c[0] - 2 * b[0] + a0[0], c[1] - 2 * b[1] + a0[1], c[2] - 2 * b[2] + a0[2]);
        if (acc > 0.012) flag(n, "jerk", g, acc);
      }
      if (p.length > 3) p.shift();
    }
  }
}
let n = 0;
for (const [k, rs] of Object.entries(runs))
  for (const r of rs) {
    n++;
    console.log(`${k.padEnd(14)} f${r.from}-${r.to} (${((r.to - r.from + 1) / 30).toFixed(2)}s) max ${r.kind === "bend" ? "50°" : (r.max * 100).toFixed(1) + " cm"}  "${word(r.from)}"`);
  }
console.log(n ? `${n} issue runs` : "hands ok: attached, smooth, within wrist limits");

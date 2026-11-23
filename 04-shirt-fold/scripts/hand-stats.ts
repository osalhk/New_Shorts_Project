/** 04 v3: wrist-bend stats beyond check-hands: frames whose AUTHORED pose asks for > 50° (before the soft limit), solved bends > 45°, max wrist speed. Usage: npx tsx scripts/hand-stats.ts */
import { actor } from "../src/episodes/shirt/acting";
import { FRAMES } from "../src/episodes/shirt/layout";
const cam: [number, number, number] = [0, 1.6, 2.2];
const D = 180 / Math.PI;
const st = { L: { raw50: 0, b45: 0, maxV: 0, maxVf: 0, runs: [] as string[], lifted: 0, maxLift: 0, maxLiftF: 0 }, R: { raw50: 0, b45: 0, maxV: 0, maxVf: 0, runs: [] as string[], lifted: 0, maxLift: 0, maxLiftF: 0 } };
const prev: Record<string, number[]> = {};
let runStart: Record<string, number> = {};
for (let g = 0; g < FRAMES; g++) {
  const a = actor(g, cam);
  for (const k of ["L", "R"] as const) {
    const h = a[k], s = st[k];
    if (h.bendRaw * D > 50) { s.raw50++; runStart[k] ??= g; } else if (runStart[k] !== undefined) { if (g - runStart[k] > 3) s.runs.push(`${runStart[k]}-${g - 1}`); delete runStart[k]; }
    if (h.bend * D > 45) s.b45++;
    const lift = (h as { lift?: number }).lift ?? 0; if (lift > 0.001) s.lifted++; if (lift > s.maxLift) { s.maxLift = lift; s.maxLiftF = g; }
    const p = prev[k]; if (p) { const v = Math.hypot(h.wrist[0] - p[0], h.wrist[1] - p[1], h.wrist[2] - p[2]); if (v > s.maxV) { s.maxV = v; s.maxVf = g; } }
    prev[k] = [...h.wrist];
  }
}
for (const k of ["L", "R"] as const) { const s = st[k]; console.log(`${k}: authored bend >50° ${s.raw50} f, solved bend >45° ${s.b45} f, max wrist speed ${(s.maxV * 100).toFixed(2)} cm/f at f${s.maxVf}; table-floor lift on ${s.lifted} f (max ${(s.maxLift * 100).toFixed(1)} cm at f${s.maxLiftF}); raw>50 runs(>3f): ${s.runs.join(" ")}`); }

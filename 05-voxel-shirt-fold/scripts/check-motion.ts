/** Wrist pops: per-frame wrist travel > 3 cm AND > 2.5× its neighbours' average. Usage: npx tsx scripts/check-motion.ts [from] [to] */
import { solids } from "../src/episodes/shirt/body";
const [a = 0, b = 981] = process.argv.slice(2).map(Number);
const W: Record<string, number[][]> = { L: [], R: [] };
for (let g = a; g <= b; g++) for (const h of solids(g).hands) W[h.side].push(h.arm.W);
let n = 0;
for (const s of ["L", "R"]) {
  const w = W[s], v = w.slice(1).map((p, i) => Math.hypot(p[0] - w[i][0], p[1] - w[i][1], p[2] - w[i][2]));
  const pops = v.slice(1, -1).map((x, i) => ({ g: a + i + 2, x, rel: x / Math.max(1e-4, (v[i] + v[i + 2]) / 2) })).filter((o) => o.x > 0.03 && o.rel > 2.5);
  n += pops.length;
  console.log(s, pops.map((o) => `${o.g}:${(o.x * 100).toFixed(1)}cm×${o.rel.toFixed(1)}`).join(" ") || "smooth");
}
console.log(n ? `⚠ ${n} wrist pops` : "✓ no wrist pops");

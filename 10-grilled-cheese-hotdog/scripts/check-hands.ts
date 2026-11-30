/**
 * 09 RPS hands gate: reach (detach), wrist jumps, hands vs each other, hands vs table top. Run before every render.
 * Usage: npx tsx scripts/check-hands.ts [frames...]   (prints those frames in detail)
 */
import { FRAMES, NIKO_HAND, MIRA_HAND } from "../src/episodes/hotdog/build";
import { TOP, TABLE_R, TABLE_Z, HK, SCALE, handQuat, originFromWrist } from "../src/episodes/hotdog/layout";

const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let bad = 0;
const origin = (h: typeof NIKO_HAND[number], sc: number) => originFromWrist(h.W, handQuat(h.F, h.B), HK(sc));
for (const [name, H] of [["niko", NIKO_HAND], ["mira", MIRA_HAND]] as const) {
  let maxR = 0, maxJ = 0, jf = 0, rf = 0, over = 0;
  for (let g = 0; g < FRAMES; g++) {
    const h = H[g];
    if (h.ratio > maxR) { maxR = h.ratio; rf = g; }
    if (h.ratio > 0.965) over++;
    if (g) { const j = d(h.W, H[g - 1].W); if (j > maxJ) { maxJ = j; jf = g; } }
  }
  console.log(`${name}: max reach ${(maxR * 100).toFixed(0)}% @f${rf} (${over} f clamped), max wrist step ${(maxJ * 100).toFixed(1)} cm @f${jf}`);
  if (over) bad++;
  if (maxJ > 0.06) bad++;
}
// hands vs hands: origin distance (palm proxies ~ 0.11 m radius each) and palm bottom vs table top
let minD = 9, mf = 0, below = 0, bf = 0;
for (let g = 0; g < FRAMES; g++) {
  const a = origin(NIKO_HAND[g], SCALE.castNiko), b = origin(MIRA_HAND[g], SCALE.castMira);
  const dd = d(a, b); if (dd < minD) { minD = dd; mf = g; }
  for (const o of [a, b]) {
    const over = Math.hypot(o[0], o[2] - TABLE_Z) < TABLE_R + 0.05;
    const depth = TOP + 0.015 - o[1];
    if (over && depth > below) { below = depth; bf = g; }
  }
}
console.log(`closest palms ${(minD * 100).toFixed(1)} cm @f${mf}; deepest palm below table+1.5cm: ${(below * 100).toFixed(1)} cm @f${bf}`);
for (const f of process.argv.slice(2).map(Number)) {
  const n = NIKO_HAND[f], m = MIRA_HAND[f];
  console.log(`f${f} niko W ${n.W.map((x) => x.toFixed(2))} r ${n.ratio.toFixed(2)} | mira W ${m.W.map((x) => x.toFixed(2))} r ${m.ratio.toFixed(2)} S ${m.S.map((x) => x.toFixed(2))}`);
}
console.log(bad ? `⚠ ${bad} problem(s)` : "hands ok");

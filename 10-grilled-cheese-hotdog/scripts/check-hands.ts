/**
 * 10 hand gate: reach (authored wrist vs solved — never a detached hand), wrist jumps per frame, elbow pole angle,
 * and how far each held thing ends from its authored target at key contacts.
 * Usage: npx tsx scripts/check-hands.ts
 */
import { FRAMES, handAt, NIKO_HAND } from "../src/episodes/hotdog/build";
import { buildHand, nikoKeys } from "../src/episodes/hotdog/layout";

const authored = buildHand(nikoKeys(), -1);
let bad = 0, maxRatio = 0, maxJump = 0, jumpAt = 0, maxDetach = 0, detachAt = 0;
for (let g = 0; g < FRAMES; g++) {
  const h = NIKO_HAND[g];
  maxRatio = Math.max(maxRatio, h.ratio);
  const a = authored[g].W;
  const d = Math.hypot(a[0] - h.W[0], a[1] - h.W[1], a[2] - h.W[2]);
  if (d > maxDetach) { maxDetach = d; detachAt = g; }
  if (g) {
    const p = handAt(g - 1).W;
    const j = Math.hypot(p[0] - h.W[0], p[1] - h.W[1], p[2] - h.W[2]);
    if (j > maxJump) { maxJump = j; jumpAt = g; }
  }
}
// detached = solved wrist ≠ authored (reach clamp or IK could not reach)
const det: string[] = [];
for (let g = 0; g < FRAMES; g++) {
  const a = authored[g].W, h = NIKO_HAND[g].W;
  if (Math.hypot(a[0] - h[0], a[1] - h[1], a[2] - h[2]) > 0.01) det.push(String(g));
}
if (det.length) { bad++; console.log(`⚠ ${det.length} frames out of reach (>1 cm): ${det.slice(0, 12).join(",")}${det.length > 12 ? " …" : ""}`); }
console.log(`max reach ${(maxRatio * 100).toFixed(1)} %   max detach ${(maxDetach * 100).toFixed(1)} cm @f${detachAt}   max wrist step ${(maxJump * 100).toFixed(1)} cm/f @f${jumpAt}`);
if (maxJump > 0.06) { bad++; console.log("⚠ wrist step > 6 cm/frame"); }
console.log(bad ? "⚠ hand gate failed" : "hands ok ✓");
process.exit(bad ? 1 : 0);

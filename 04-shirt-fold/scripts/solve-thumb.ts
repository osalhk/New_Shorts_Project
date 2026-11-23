/** 04 v3: grid-search the thumb (thumb, thumbLift, opp) so its pad meets the index pad for each grip pose (MacroHand FK in hands.ts). Usage: npx tsx scripts/solve-thumb.ts */
import { indexEndN, thumbTipN } from "../src/episodes/shirt/hands";
import type { FingerPose } from "../src/huhly/MacroHand";
const base = (o: Partial<FingerPose>): FingerPose => ({ index: 0, middle: 0, ring: 0, pinky: 0, thumb: 0, thumbLift: 0, ...o });
const cases: Record<string, Partial<FingerPose>> = {
  pinchB: { index: 1.0, ihook: 0.35 },
  pinchA: { index: 0.85, ihook: 0.55 },
  air: { index: 0.8, ihook: 0.45 },
  claw: { index: 0.85, hook: 0.75 },
};
for (const [n, c] of Object.entries(cases)) {
  let best = { e: 1e9, t: 0, l: 0, o: 0, d: 0 };
  for (let t = 0; t <= 1.8; t += 0.025) for (let l = -0.4; l <= 1.0; l += 0.025) for (let o = 0; o <= 1.2; o += 0.025) {
    const p = base({ ...c, thumb: t, thumbLift: l, opp: o });
    const i = indexEndN(p), h = thumbTipN(p);
    const d = Math.hypot(i[0] - h[0], i[1] - h[1], i[2] - h[2]);
    // pads touching (~0.23 between bone ends: v4 clay fingers, tip radii 0.11 + 0.12), thumb under/ahead of the index (palm side), not crossing through it
    const e = (d - 0.23) ** 2 * 40 + 0.004 * (o * o + l * l + 0.3 * t * t) + (h[1] > i[1] + 0.02 ? (h[1] - i[1]) * 2 : 0);
    if (e < best.e) best = { e, t, l, o, d };
  }
  const p = base({ ...c, thumb: best.t, thumbLift: best.l, opp: best.o });
  console.log(n, `thumb ${best.t.toFixed(3)} thumbLift ${best.l.toFixed(3)} opp ${best.o.toFixed(3)} gap ${best.d.toFixed(3)}`, "index", indexEndN(p).map((v) => v.toFixed(2)).join(","), "thumb", thumbTipN(p).map((v) => v.toFixed(2)).join(","));
}

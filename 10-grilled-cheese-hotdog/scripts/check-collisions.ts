/**
 * 09 every-frame collision gate (user: "objects cannot go through any objects").
 * Hands, fingers, forearms and upper arms of both players vs: both bodies (incl. heads/hair, bag, idle far arms),
 * the other player's hand + arm, the table, the bar. Contacts that are the action (palm on the bar for the slap, Mira's
 * fingertips pushing the bar, her palm slap on the table) may touch ≤ 6 mm; everything else ≤ 2 mm.
 * Usage: npx tsx scripts/check-collisions.ts [--all]     exit code 1 if anything penetrates.
 */
import { barAt, camAt, FRAMES, handAt, stateAt } from "../src/episodes/hotdog/build";
import { armSpheres, barOBB, bodyBoxes, depthOBB, depthTable, handSpheres, type Sph } from "../src/episodes/hotdog/collide";
import { ev, SCALE, SLAM, SLIDE, SNAP } from "../src/episodes/hotdog/layout";

const TOL = 0.002, CONTACT = 0.006;
type Hit = { f: number; a: string; b: string; d: number };
export const hitsAt = (g: number): Hit[] => {
  const cam = camAt(g);
  const n = handAt("niko", g), m = handAt("mira", g);
  const nSt = stateAt("castNiko", g), mSt = stateAt("castMira", g);
  const bodies = { niko: bodyBoxes(nSt, SCALE.castNiko, "niko", cam.pos, -1), mira: bodyBoxes(mSt, SCALE.castMira, "mira", cam.pos, 1) };
  const parts = {
    niko: { hand: handSpheres(n, SCALE.castNiko, false, "niko"), arm: armSpheres(n, SCALE.castNiko, "niko") },
    mira: { hand: handSpheres(m, SCALE.castMira, true, "mira"), arm: armSpheres(m, SCALE.castMira, "mira") },
  };
  const bar = barOBB(barAt(g));
  const hits: Hit[] = [];
  const worst = new Map<string, Hit>();
  const rec = (a: Sph, b: string, d: number, tol: number) => {
    if (d <= tol) return;
    const k = `${a.name.replace(/\d$/, "")}|${b}`;
    const h = worst.get(k);
    if (!h || d > h.d) worst.set(k, { f: g, a: a.name, b, d });
  };
  for (const who of ["niko", "mira"] as const) {
    const other = who === "niko" ? "mira" : "niko";
    const mine = [...parts[who].hand, ...parts[who].arm];
    for (const s of mine) {
      for (const b of bodies[who]) {
        // the shoulder joint sits on the torso edge by construction; the upper-arm root may touch torso/neck only
        if (s.name.endsWith(".root") && /torso|neck/.test(b.name)) continue;
        if (/upper/.test(s.name) && /farUpper/.test(b.name)) continue;
        rec(s, b.name, depthOBB(s, b), TOL);
      }
      for (const b of bodies[other]) rec(s, b.name, depthOBB(s, b), TOL);
      for (const o of [...parts[other].hand, ...parts[other].arm]) rec(s, o.name.replace(/\d$/, ""), s.r + o.r - s.p.distanceTo(o.p), TOL);
      const slap = who === "mira" && Math.abs(g - ev("hey")) <= 14;
      rec(s, "table", depthTable(s), slap ? CONTACT : TOL);
      const barContact = (who === "niko" && g <= SLAM + 10) || (who === "mira" && g >= SLIDE.a - 4 && g <= SLIDE.b + 12) || (who === "niko" && g >= SNAP - 12 && g <= SNAP + 6) || (who === "niko" && g >= SLIDE.a - 10 && g <= SLIDE.b + 12);
      rec(s, "bar", depthOBB(s, bar), barContact ? CONTACT : TOL);
    }
  }
  hits.push(...worst.values());
  return hits;
};

if (require.main === module) {
  const all = process.argv.includes("--all");
  const agg = new Map<string, { frames: number[]; max: number; at: number }>();
  for (let g = 0; g < FRAMES; g++) {
    for (const h of hitsAt(g)) {
      const k = `${h.a.split(".").slice(0, 2).join(".")} → ${h.b}`;
      const e = agg.get(k) ?? { frames: [], max: 0, at: 0 };
      e.frames.push(g);
      if (h.d > e.max) { e.max = h.d; e.at = g; }
      agg.set(k, e);
    }
  }
  const ranges = (fs: number[]) => {
    const r: string[] = [];
    let a = fs[0], p = fs[0];
    for (const f of fs.slice(1).concat([Infinity])) { if (f !== p + 1) { r.push(a === p ? `${a}` : `${a}–${p}`); a = f; } p = f; }
    return r.length > 6 && !all ? r.slice(0, 6).join(", ") + ` … (+${r.length - 6})` : r.join(", ");
  };
  const rows = [...agg.entries()].sort((x, y) => y[1].max - x[1].max);
  for (const [k, e] of rows) console.log(`${k.padEnd(34)} ${String(e.frames.length).padStart(4)} f  max ${(e.max * 100).toFixed(1)} cm @f${e.at}   frames ${ranges(e.frames)}`);
  console.log(rows.length ? `⚠ ${rows.length} collision pair(s)` : "no collisions ✓");
  process.exit(rows.length ? 1 : 0);
}

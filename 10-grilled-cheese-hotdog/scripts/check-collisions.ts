/**
 * 10 every-frame collision gate (user rule: nothing may pass through anything).
 * Niko's working hand + forearm + upper arm vs: his own body (head/hair, torso, far arm), Mira, the counter, board,
 * griddle and the sandwich. Held tools/food vs counter, board, griddle and Niko's head. Both bodies vs the counter.
 * Contacts that ARE the action (knife edge on the dog/board, pinches, the palm press, the sandwich grip, tools on the
 * griddle) may touch ≤ 6 mm; everything else ≤ 2 mm.
 * Usage: npx tsx scripts/check-collisions.ts [--all]     exit code 1 if anything penetrates.
 */
import * as THREE from "three";
import { bladeOf, camAt, FRAMES, graterAt, handAt, knifeAt, sandAt, spatAt, stateAt, type Pose } from "../src/episodes/hotdog/build";
import { armSpheres, bodyBoxes, depthOBB, envBoxes, handSpheres, type OBB, type Sph } from "../src/episodes/hotdog/collide";
import { BUN, GRATER, KNIFE, SAND, SCALE, SPAT, SPAT_FLAT, T } from "../src/episodes/hotdog/layout";
import type { Vec3 } from "../src/lib/types";

const TOL = 0.002, CONTACT = 0.006;
const ENV = envBoxes();
type Hit = { f: number; a: string; b: string; d: number };
const near = (g: number, a: number, b = a, pad = 4) => g >= a - pad && g <= b + pad;

const v3 = (a: Vec3) => new THREE.Vector3(...a);
const along = (p: Pose, x: number, y = 0, z = 0) => v3(p.p).add(new THREE.Vector3(x, y, z).applyQuaternion(p.q));
/** tool proxies */
const knifeSph = (p: Pose): Sph[] => {
  const out: Sph[] = [];
  for (let i = 0; i <= 4; i++) out.push({ name: "knife.handle", p: along(p, -KNIFE.handle / 2 + (KNIFE.handle * i) / 4), r: 0.012 });
  for (let i = 0; i <= 6; i++) out.push({ name: "knife.blade", p: along(p, 0.05 + (KNIFE.blade * i) / 6, -KNIFE.bladeH * 0.45), r: 0.004 });
  return out;
};
const spatSph = (p: Pose): Sph[] => {
  const out: Sph[] = [];
  for (let i = 0; i <= 5; i++) out.push({ name: "spat.handle", p: along(p, -SPAT.handle / 2 + (SPAT.handle * i) / 5), r: 0.013 });
  const b = bladeOf(p);
  const c = v3(b.c);
  const qb = p.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), SPAT_FLAT));
  const x = new THREE.Vector3(1, 0, 0).applyQuaternion(qb);
  const zz = new THREE.Vector3(0, 0, 1).applyQuaternion(qb);
  for (const u of [-0.4, 0, 0.4]) for (const w of [-0.4, 0, 0.4]) out.push({ name: "spat.blade", p: c.clone().add(x.clone().multiplyScalar(u * SPAT.blade[0])).add(zz.clone().multiplyScalar(w * SPAT.blade[2])), r: 0.003 });
  return out;
};
const graterSph = (p: Pose): Sph[] => {
  const out: Sph[] = [];
  for (const t of [0, 0.5, 1]) for (let a = 0; a < 6; a++) out.push({ name: "grater", p: along(p, Math.cos(a) * (GRATER.r - 0.012), -GRATER.grip + 0.012 + t * (GRATER.h - 0.024), Math.sin(a) * (GRATER.r - 0.012)), r: 0.012 });
  return out;
};
/** actual height so far: bun only → + dog → + cheese layer 2 */
const sandOBB = (p: Pose, g = 1e9): OBB => {
  const h = g < T.dogPlace ? BUN.h : SAND.h;
  const off = new THREE.Vector3(0, (h - SAND.h) / 2, 0).applyQuaternion(p.q);
  // once frying, the crust's lace edge sticks out ~2 cm past the bun (Food.tsx lace.rim)
  const lace = g >= T.land1 ? 0.022 : 0;
  return { name: "sandwich", c: v3(p.p).add(off), q: p.q, h: v3([SAND.len / 2 + lace, h / 2, BUN.w / 2 + lace]), rr: 0.02 };
};

export const hitsAt = (g: number): Hit[] => {
  const cam = camAt(g);
  const n = handAt(g);
  const nSt = stateAt("castNiko", g), mSt = stateAt("castMira", g);
  const niko = bodyBoxes(nSt, SCALE.castNiko, "niko", cam.pos, -1);
  const mira = bodyBoxes(mSt, SCALE.castMira, "mira", cam.pos, -1);
  const hand = handSpheres(n, SCALE.castNiko, false, "niko");
  const arm = armSpheres(n, SCALE.castNiko, "niko");
  const sand = sandAt(g);
  const worst = new Map<string, Hit>();
  const rec = (a: { name: string }, b: string, d: number, tol: number) => {
    if (d <= tol) return;
    const key = `${a.name.replace(/\d$/, "")}|${b}`;
    const h = worst.get(key);
    if (!h || d > h.d) worst.set(key, { f: g, a: a.name, b, d });
  };
  // contact windows for the working hand
  const handOnBoard = near(g, T.stroke1[0], T.knifeDown + 8, 6) || near(g, T.graterGrab1, T.graterGrab1) || near(g, T.graterDown1) || near(g, T.graterGrab2) || near(g, T.graterDown2) || near(g, T.butterPick);
  const handOnGriddle = near(g, T.dogPick, T.dogPick + 5) || near(g, T.spatGrab, T.spatGrab + 4) || near(g, T.spatDown, T.spatDown + 4) || near(g, T.spatGrab + 10, T.land2 + 4) || near(g, T.sandGrab, T.sandGrab + 4);
  const handOnSand = near(g, T.press - 9, T.press + 12) || near(g, T.dogPlace, T.dogPlace + 5) || g >= T.sandGrab - 4 || near(g, T.sandGrab1 - 8, T.toss1 + 4);
  for (const s of [...hand, ...arm]) {
    for (const b of niko) {
      if (s.name.endsWith(".root") && /torso|neck/.test(b.name)) continue;
      if (/upper/.test(s.name) && /farUpper/.test(b.name)) continue;
      rec(s, b.name, depthOBB(s, b), TOL);
    }
    for (const b of mira) rec(s, b.name, depthOBB(s, b), TOL);
    const isHand = s.name.includes(".hand.");
    for (const b of ENV) {
      const c = isHand && ((b.name === "board" && handOnBoard) || (b.name === "griddle" && handOnGriddle) || (b.name === "counter" && handOnBoard));
      rec(s, b.name, depthOBB(s, b), c ? CONTACT : TOL);
    }
    // the sandwich is a hand contact while pressed/held/placed into; otherwise nothing may enter it
    if (!(isHand && handOnSand)) rec(s, "sandwich", depthOBB(s, sandOBB(sand, g)), TOL);
  }
  // bodies vs the counter (standing behind it, stepping along it)
  for (const b of [...niko, ...mira]) for (const e of ENV) {
    // OBB–OBB via the body box's corners + centre-face points as spheres (conservative enough for boxes this size)
    const pts: Sph[] = [];
    for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) for (const sz of [-1, 0, 1]) pts.push({ name: b.name, p: new THREE.Vector3(sx * b.h.x * 0.9, sy * b.h.y * 0.9, sz * b.h.z * 0.9).applyQuaternion(b.q).add(b.c), r: Math.min(b.h.x, b.h.y, b.h.z) * 0.1 });
    for (const p of pts) rec(p, e.name, depthOBB(p, e), TOL);
  }
  // tools vs the environment (their working contacts allowed ≤ 6 mm)
  const knife = knifeAt(g);
  for (const s of knifeSph(knife)) for (const e of ENV) rec(s, e.name, depthOBB(s, e), CONTACT);
  for (const s of spatSph(spatAt(g))) for (const e of ENV) rec(s, e.name, depthOBB(s, e), CONTACT);
  for (const s of graterSph(graterAt(g))) for (const e of ENV) rec(s, e.name, depthOBB(s, e), CONTACT);
  // sandwich vs environment + Niko's head (the bite stops at the mouth front)
  const so = sandOBB(sand, g);
  for (const sx of [-1, -0.5, 0, 0.5, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const p: Sph = { name: "sandwich", p: new THREE.Vector3(sx * (so.h.x - 0.012), sy * (so.h.y - 0.012), sz * (so.h.z - 0.012)).applyQuaternion(so.q).add(so.c), r: 0.012 };
    for (const e of ENV) rec(p, e.name, depthOBB(p, e), CONTACT);
    for (const b of niko) if (/head|torso/.test(b.name)) rec(p, b.name, depthOBB(p, b), CONTACT);
  }
  return [...worst.values()];
};

if (require.main === module) {
  const all = process.argv.includes("--all");
  const agg = new Map<string, { frames: number[]; max: number; at: number }>();
  for (let g = 0; g < FRAMES; g++) {
    for (const h of hitsAt(g)) {
      const key = `${h.a.split(".").slice(0, 3).join(".")} → ${h.b}`;
      const e = agg.get(key) ?? { frames: [], max: 0, at: 0 };
      e.frames.push(g);
      if (h.d > e.max) { e.max = h.d; e.at = g; }
      agg.set(key, e);
    }
  }
  const ranges = (fs: number[]) => {
    const r: string[] = [];
    let a = fs[0], p = fs[0];
    for (const f of fs.slice(1).concat([Infinity])) { if (f !== p + 1) { r.push(a === p ? `${a}` : `${a}–${p}`); a = f; } p = f; }
    return r.length > 6 && !all ? r.slice(0, 6).join(", ") + ` … (+${r.length - 6})` : r.join(", ");
  };
  const rows = [...agg.entries()].sort((x, y) => y[1].max - x[1].max);
  for (const [key, e] of rows) console.log(`${key.padEnd(40)} ${String(e.frames.length).padStart(4)} f  max ${(e.max * 100).toFixed(1)} cm @f${e.at}   frames ${ranges(e.frames)}`);
  console.log(rows.length ? `⚠ ${rows.length} collision pair(s)` : "no collisions ✓");
  process.exit(rows.length ? 1 : 0);
}

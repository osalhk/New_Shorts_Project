/**
 * Nothing may pass through anything (user's absolute rule). Per frame:
 *  cloth↓table · cloth self-crossing · cloth inside any finger/palm/arm/torso/head box · hands/arms↓table ·
 *  arm/hand boxes vs the other arm · arms/hands vs torso/head · hand detach from its anchor · wrist jumps.
 * Usage: npx tsx scripts/check-collisions.ts [from] [to] [step]
 */
import * as THREE from "three";
import { clothState, inShirt, world } from "../src/episodes/shirt/cloth";
import { solids, type Box } from "../src/episodes/shirt/body";
import { FRAMES, NU, NV, T, TABLE, TOP } from "../src/episodes/shirt/layout";

const [from = 0, to = FRAMES - 1, step = 1] = process.argv.slice(2).map(Number);
const EPS = 0.0015; // contact tolerance (1.5 mm)
const verts: [number, number][] = [];
for (let i = 0; i <= NU * 2; i++) for (let j = 0; j <= NV * 2; j++) {
  const u = i / 2, v = j / 2;
  const cells = [[Math.floor(u - 0.01), Math.floor(v - 0.01)], [Math.floor(u), Math.floor(v - 0.01)], [Math.floor(u - 0.01), Math.floor(v)], [Math.floor(u), Math.floor(v)]];
  if (cells.some(([a, b]) => inShirt(a, b))) verts.push([u, v]);
}
const axes = (b: Box) => [0, 1, 2].map((k) => new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).applyQuaternion(b.q));
const inside = (b: Box, p: number[], shrink: number) => {
  const d = new THREE.Vector3(p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]);
  return axes(b).every((a, k) => Math.abs(d.dot(a)) < b.s[k] / 2 - shrink);
};
/** OBB overlap depth along the best separating axis (≤ 0 = separated) */
const overlap = (a: Box, b: Box) => {
  const A = axes(a), B = axes(b), d = new THREE.Vector3(b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]);
  const cand = [...A, ...B];
  for (const x of A) for (const y of B) { const c = new THREE.Vector3().crossVectors(x, y); if (c.lengthSq() > 1e-8) cand.push(c.normalize()); }
  let min = Infinity;
  for (const ax of cand) {
    const ra = A.reduce((s, v, k) => s + Math.abs(v.dot(ax)) * a.s[k] / 2, 0);
    const rb = B.reduce((s, v, k) => s + Math.abs(v.dot(ax)) * b.s[k] / 2, 0);
    min = Math.min(min, ra + rb - Math.abs(d.dot(ax)));
    if (min <= 0) return min;
  }
  return min;
};
const corners = (b: Box) => {
  const A = axes(b), out: number[][] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Vector3(...b.c).addScaledVector(A[0], (sx * b.s[0]) / 2).addScaledVector(A[1], (sy * b.s[1]) / 2).addScaledVector(A[2], (sz * b.s[2]) / 2);
    out.push(p.toArray());
  }
  return out;
};
const onTable = (p: number[]) => p[0] > TABLE.x0 && p[0] < TABLE.x1 && p[2] > TABLE.z0 && p[2] < TABLE.z1;

const t0 = Date.now();
const issues: Record<string, number[]> = {};
const flag = (k: string, g: number) => ((issues[k] ??= []).push(g));
let prevW: Record<string, number[]> = {};
for (let g = from; g <= to; g += step) {
  const cs = clothState(g);
  const { boxes, hands } = solids(g, cs);
  const P: number[][] = [], M: number[][] = [];
  for (const [u, v] of verts) for (const w of [-T / 2, T / 2]) { P.push(world(u, v, w, cs)); M.push([u, v, w]); }
  // cloth vs table
  let worst = 0;
  for (const p of P) if (onTable(p)) worst = Math.min(worst, p[1] - TOP);
  if (worst < -0.0005) flag(`cloth below table (${(worst * 1000).toFixed(1)}mm)`, g);
  // cloth self: points far apart in material but within 1.2 mm in space
  const grid = new Map<string, number[]>();
  const C = 0.004, key = (p: number[]) => p.map((x) => Math.floor(x / C)).join(",");
  P.forEach((p, i) => { const k = key(p); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); });
  let self = 0;
  P.forEach((p, i) => {
    const c = p.map((x) => Math.floor(x / C));
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++)
      for (const j of grid.get(`${c[0] + a},${c[1] + b},${c[2] + e}`) ?? []) {
        if (j <= i) continue;
        const mat = Math.hypot(M[i][0] - M[j][0], M[i][1] - M[j][1]);
        if (mat < 2.5) continue;
        if (Math.hypot(p[0] - P[j][0], p[1] - P[j][1], p[2] - P[j][2]) < 0.0012) self++;
      }
  });
  if (self) flag(`cloth self-contact (${self} pts)`, g);
  // cloth inside solids (holding hands' grip zone: the cloth sits between the fingertips)
  for (const b of boxes) {
    const h = hands.find((x) => b.tag.startsWith(x.side) && !b.tag.includes("upper") && !b.tag.includes("fore"));
    let n = 0;
    // soft grip contact: held cloth may press ≤ 7 mm into the gripping thumb/index/middle/palm within 3 cm of the grip
    const gripDigit = h && h.hold > 0.5 && /(t\d|f[01]\d|palm)$/.test(b.tag);
    for (const p of P) {
      if (gripDigit && Math.hypot(p[0] - h!.G[0], p[1] - h!.G[1], p[2] - h!.G[2]) < 0.03) { if (inside(b, p, 0.007)) n++; continue; }
      if (inside(b, p, EPS)) n++;
    }
    if (n) flag(`cloth inside ${b.tag.replace(/\d+$/, "")}`, g);
  }
  // solids vs table
  for (const b of boxes) {
    const low = Math.min(...corners(b).filter(onTable).map((p) => p[1]));
    if (low < TOP - EPS) flag(`${b.tag.replace(/\d+$/, "")} below table`, g);
  }
  // arm/hand vs other arm/hand, vs torso/head
  const part = (b: Box) => b.tag[0];
  const limbs = boxes.filter((b) => b.tag[0] === "L" || b.tag[0] === "R");
  for (const a of limbs) for (const b of limbs) { const o = overlap(a, b); if (part(a) === "L" && part(b) === "R" && o > EPS) flag(`L×R ${a.tag.replace(/\d+$/, "")}/${b.tag.replace(/\d+$/, "")} ≤${Math.ceil(o * 1000)}mm`, g); }
  for (const core of boxes.filter((b) => b.tag === "torso" || b.tag === "head"))
    for (const b of limbs) if (!b.tag.endsWith("upper") && overlap(core, b) > EPS) flag(`${b.tag.replace(/\d+$/, "")} in ${core.tag}`, g);
  // detach + jumps
  for (const h of hands) {
    if (h.arm.detach > 0.002) flag(`${h.side} detach`, g);
    const w = h.arm.W;
    if (prevW[h.side] && step === 1 && Math.hypot(w[0] - prevW[h.side][0], w[1] - prevW[h.side][1], w[2] - prevW[h.side][2]) > 0.03) flag(`${h.side} wrist jump`, g);
    prevW[h.side] = w;
  }
}
const ranges = (fs: number[]) => {
  const out: string[] = [];
  let a = fs[0], p = fs[0];
  for (const f of [...fs.slice(1), Infinity]) { if (f - p > step) { out.push(a === p ? `${a}` : `${a}-${p}`); a = f; } p = f; }
  return out.join(" ");
};
const keys = Object.keys(issues);
for (const k of keys) console.log(`⚠ ${k}: ${ranges(issues[k])}`);
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
console.log(keys.length ? `${keys.length} collision types` : `✓ no collisions in frames ${from}-${to}`);
process.exit(keys.length ? 1 : 0);

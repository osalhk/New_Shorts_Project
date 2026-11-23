/** Per-box penetration depths for given frames: npx tsx scripts/diag.ts 400 520 */
import * as THREE from "three";
import { clothState, inShirt, world } from "../src/episodes/shirt/cloth";
import { solids, type Box } from "../src/episodes/shirt/body";
import { NU, NV, T, TOP } from "../src/episodes/shirt/layout";
const verts: number[][] = [];
for (let i = 0; i <= NU * 2; i++) for (let j = 0; j <= NV * 2; j++) { const u = i / 2, v = j / 2; if ([[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => inShirt(Math.floor(u - 0.01) + (a + 1), Math.floor(v - 0.01) + (b + 1)))) for (const w of [-T / 2, T / 2]) verts.push([u, v, w]); }
const ax = (b: Box) => [0, 1, 2].map((k) => new THREE.Vector3(+(k === 0), +(k === 1), +(k === 2)).applyQuaternion(b.q));
const depth = (b: Box, p: number[]) => { const d = new THREE.Vector3(p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]); return Math.min(...ax(b).map((a, k) => b.s[k] / 2 - Math.abs(d.dot(a)))); };
for (const g of process.argv.slice(2).map(Number)) {
  const cs = clothState(g), { boxes, hands } = solids(g, cs);
  const P = verts.map(([u, v, w]) => ({ p: world(u, v, w, cs), m: [u, v, w] }));
  console.log(`--- f${g}`, hands.map((h) => `${h.side} hold ${h.hold.toFixed(2)} W ${h.W.map((x) => x.toFixed(3))} E ${h.arm.E.map((x) => x.toFixed(3))}`).join(" | "));
  for (const b of boxes) {
    let n = 0, mx = 0, at: number[] = [];
    for (const { p, m } of P) { const d = depth(b, p); if (d > 0.0015) { n++; if (d > mx) { mx = d; at = m; } } }
    const low = Math.min(...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sy) => [-1, 1].map((sz) => { const a = ax(b); return b.c[1] + (a[0].y * sx * b.s[0] + a[1].y * sy * b.s[1] + a[2].y * sz * b.s[2]) / 2; }))));
    if (n || low < TOP - 0.0015) console.log(`${b.tag.padEnd(8)} cloth ${n} max ${(mx * 1000).toFixed(1)}mm @${at.map((x) => x.toFixed(1))}  low ${((low - TOP) * 1000).toFixed(1)}mm`);
  }
}

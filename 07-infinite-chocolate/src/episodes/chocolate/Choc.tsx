/**
 * Chocolate pieces as real geometry: a thin base slab per piece + one bevelled "pillow" per grid square,
 * each square clipped to the piece outline (so cuts slice through squares honestly).
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CELL, PILLOW, SLAB, TABLE, BAR0 } from "./layout";
import type { P2, Piece } from "./trick";

/** keep the part of convex polygon `poly` on the left of directed line a→b, moved inward by d */
const clipHalf = (poly: P2[], a: P2, b: P2, d: number): P2[] => {
  const ex = b[0] - a[0], ey = b[1] - a[1];
  const L = Math.hypot(ex, ey) || 1;
  const nx = -ey / L, ny = ex / L; // left normal
  const side = (p: P2) => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny - d;
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if (sp * sq < 0) {
      const t = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
};
const clipConvex = (poly: P2[], by: P2[], d: number) => {
  let r = poly;
  for (let i = 0; i < by.length && r.length >= 3; i++) r = clipHalf(r, by[i], by[(i + 1) % by.length], d);
  return r;
};
const area = (p: P2[]) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
};
const extrude = (poly: P2[], depth: number, bevel: number, z0: number) => {
  const sh = new THREE.Shape(poly.map(([u, v]) => new THREE.Vector2(u * CELL, v * CELL)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.0005, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 1 });
  g.translate(0, 0, z0 + bevel);
  // shape XY (u, v) → world: x = u, y = up (extrude), z = −v
  g.rotateX(-Math.PI / 2);
  return g;
};
const GAP = 0.075; // groove half-width between squares (bar units)
const BEV = 0.0045; // m
export const pieceGeometry = (poly: P2[], rh: number, v0 = 0) => {
  const parts: THREE.BufferGeometry[] = [];
  const base = clipConvex(poly, poly, 0.012);
  if (base.length >= 3) parts.push(extrude(base, SLAB, 0.0015, 0));
  const vs = poly.map((p) => p[1]), us = poly.map((p) => p[0]);
  const vmin = Math.min(...vs), vmax = Math.max(...vs), umin = Math.min(...us), umax = Math.max(...us);
  const b = BEV / CELL;
  for (let i = Math.floor(umin); i < Math.ceil(umax); i++) {
    for (let j = Math.floor((vmin - v0) / rh) - 1; j <= Math.ceil((vmax - v0) / rh); j++) {
      const y0 = v0 + j * rh, y1 = v0 + (j + 1) * rh;
      const sq: P2[] = [[i + GAP + b, y0 + GAP + b], [i + 1 - GAP - b, y0 + GAP + b], [i + 1 - GAP - b, y1 - GAP - b], [i + GAP + b, y1 - GAP - b]];
      if (sq[2][1] <= sq[0][1]) continue;
      const c = clipConvex(sq, poly, GAP + b);
      if (c.length < 3 || area(c) < 0.004) continue;
      parts.push(extrude(c, PILLOW + BEV, BEV, SLAB - BEV));
    }
  }
  const m = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  parts.forEach((p) => p.dispose());
  m.computeVertexNormals();
  return m;
};

const CHOC = "#5a321e";
export const ChocPiece: React.FC<{ p: Piece; color?: string }> = ({ p, color = CHOC }) => {
  const key = JSON.stringify([p.poly, p.rh, p.v0 ?? 0]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(() => pieceGeometry(p.poly, p.rh, p.v0 ?? 0), [key]);
  const op = p.op ?? 1;
  const glow = p.glow ?? 0;
  return (
    <mesh geometry={geo} position={[BAR0[0] + p.du * CELL, TABLE.top + 0.0055 + p.lift, BAR0[2] - p.dv * CELL]} castShadow={op > 0.9} receiveShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.3}
        metalness={0.05}
        emissive={glow > 0 ? "#ff9b2e" : "#000000"}
        emissiveIntensity={glow * 0.55}
        transparent={op < 1}
        opacity={op}
        depthWrite={op >= 1}
      />
    </mesh>
  );
};

/** flat unlit quad on the table surface in bar units (highlights, gap glow, cut lines, ghost outlines) */
export const Flat: React.FC<{ u0: number; v0: number; u1: number; v1: number; y?: number; c: string; o: number }> = ({ u0, v0, u1, v1, y = 0.03, c, o }) =>
  o <= 0.01 ? null : (
    <mesh position={[BAR0[0] + ((u0 + u1) / 2) * CELL, TABLE.top + y, BAR0[2] - ((v0 + v1) / 2) * CELL]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[Math.abs(u1 - u0) * CELL, Math.abs(v1 - v0) * CELL]} />
      <meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} depthWrite={false} />
    </mesh>
  );
/** a thin glowing line segment on top of the chocolate (bar units) */
export const Line2: React.FC<{ a: P2; b: P2; y?: number; w?: number; c: string; o: number }> = ({ a, b, y = 0.03, w = 0.05, c, o }) => {
  if (o <= 0.01) return null;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return (
    <mesh position={[BAR0[0] + ((a[0] + b[0]) / 2) * CELL, TABLE.top + y, BAR0[2] - ((a[1] + b[1]) / 2) * CELL]} rotation={[-Math.PI / 2, 0, ang]}>
      <planeGeometry args={[L * CELL, w * CELL]} />
      <meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} depthWrite={false} />
    </mesh>
  );
};
export const Outline: React.FC<{ u0: number; v0: number; u1: number; v1: number; y?: number; c: string; o: number; w?: number }> = ({ u0, v0, u1, v1, y, c, o, w = 0.07 }) => (
  <>
    <Line2 a={[u0, v0]} b={[u1, v0]} y={y} c={c} o={o} w={w} />
    <Line2 a={[u1, v0]} b={[u1, v1]} y={y} c={c} o={o} w={w} />
    <Line2 a={[u1, v1]} b={[u0, v1]} y={y} c={c} o={o} w={w} />
    <Line2 a={[u0, v1]} b={[u0, v0]} y={y} c={c} o={o} w={w} />
  </>
);

/** chef's knife: blade from tip to heel (bar units) at height y above the table, handle beyond the heel */
export const BLADE_H = 0.038;
export const knifeFrame = (tip: P2, heel: P2, y: number) => {
  const T = new THREE.Vector3(BAR0[0] + tip[0] * CELL, TABLE.top + 0.006 + y, BAR0[2] - tip[1] * CELL);
  const H = new THREE.Vector3(BAR0[0] + heel[0] * CELL, TABLE.top + 0.006 + y, BAR0[2] - heel[1] * CELL);
  const dir = H.clone().sub(T).normalize();
  const handle = H.clone().add(dir.clone().multiplyScalar(0.06)).add(new THREE.Vector3(0, BLADE_H * 0.8, 0));
  return { T, H, dir, handle };
};
export const Knife: React.FC<{ tip: P2; heel: P2; y: number }> = ({ tip, heel, y }) => {
  const { T, H, dir } = knifeFrame(tip, heel, y);
  const len = T.distanceTo(H);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
  const mid = T.clone().add(H).multiplyScalar(0.5);
  // blade as an extruded profile: straight spine, curved edge up to the tip
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-len / 2, BLADE_H * 0.55);
    s.quadraticCurveTo(-len / 2 + 0.03, 0, -len / 2 + 0.07, 0);
    s.lineTo(len / 2, 0);
    s.lineTo(len / 2, BLADE_H);
    s.lineTo(-len / 2 + 0.02, BLADE_H);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false });
    g.translate(0, 0, -0.0015);
    return g;
  }, [len]);
  return (
    <group position={mid.toArray()} quaternion={q}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={"#dfe5ea"} roughness={0.22} metalness={0.85} />
      </mesh>
      <mesh position={[len / 2 + 0.06, BLADE_H * 0.8, 0]} castShadow>
        <boxGeometry args={[0.12, 0.024, 0.02]} />
        <meshStandardMaterial color={"#2b2b30"} roughness={0.5} />
      </mesh>
      <mesh position={[len / 2 + 0.002, BLADE_H * 0.7, 0]}>
        <boxGeometry args={[0.008, 0.034, 0.026]} />
        <meshStandardMaterial color={"#b9c0c6"} roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  );
};

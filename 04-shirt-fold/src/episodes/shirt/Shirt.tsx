import React, { useMemo } from "react";
import * as THREE from "three";
import { clothFinal, inside, OUTLINE, snap } from "./cloth";
import { SH, UA } from "./layout";

/**
 * The shirt mesh: a flat-lay grid clipped to the T-shirt outline (edge vertices snapped onto it), every
 * vertex placed per frame by cloth.ts (pure function of the frame → deterministic in Remotion).
 */
const U0 = -0.3, U1 = 0.3, V0 = -0.05, V1 = SH.L + 0.012, STEP = 0.0065;

type Topo = { uv: Float32Array; tex: Float32Array; index: number[]; n: number };
const buildTopo = (): Topo => {
  const nu = Math.ceil((U1 - U0) / STEP) + 1, nv = Math.ceil((V1 - V0) / STEP) + 1;
  const ins: boolean[] = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) ins.push(inside(U0 + i * STEP, V0 + j * STEP));
  const id = new Int32Array(nu * nv).fill(-1);
  const uv: number[] = [];
  const near = (i: number, j: number) => {
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj;
      if (a >= 0 && b >= 0 && a < nu && b < nv && ins[b * nu + a]) return true;
    }
    return false;
  };
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      if (!near(i, j)) continue;
      let u = U0 + i * STEP, v = V0 + j * STEP;
      if (!ins[k]) [u, v] = snap(u, v);
      id[k] = uv.length / 2;
      uv.push(u, v);
    }
  const index: number[] = [];
  const ok = (a: number, b: number, c: number) => {
    if (a < 0 || b < 0 || c < 0) return false;
    const cu = (uv[a * 2] + uv[b * 2] + uv[c * 2]) / 3, cv = (uv[a * 2 + 1] + uv[b * 2 + 1] + uv[c * 2 + 1]) / 3;
    const area = Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]));
    return area > 1e-7 && inside(cu, cv);
  };
  for (let j = 0; j < nv - 1; j++)
    for (let i = 0; i < nu - 1; i++) {
      const a = id[j * nu + i], b = id[j * nu + i + 1], c = id[(j + 1) * nu + i], d = id[(j + 1) * nu + i + 1];
      if (ok(a, c, b)) index.push(a, c, b);
      if (ok(b, c, d)) index.push(b, c, d);
    }
  const n = uv.length / 2;
  const tex = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) {
    tex[k * 2] = (uv[k * 2] - U0) / (U1 - U0);
    tex[k * 2 + 1] = 1 - (uv[k * 2 + 1] - V0) / (V1 - V0);
  }
  return { uv: new Float32Array(uv), tex, index, n };
};
let TOPO: Topo | null = null;
export const topo = () => (TOPO ??= buildTopo());

/** navy cotton: knit noise, ribbed collar, hem + sleeve stitching, white chest mark (own design) */
const useFabric = () =>
  useMemo(() => {
    const S = 1024;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const g = c.getContext("2d")!;
    const X = (u: number) => ((u - U0) / (U1 - U0)) * S;
    const Y = (v: number) => ((v - V0) / (V1 - V0)) * S;
    g.fillStyle = "#1d2c4a";
    g.fillRect(0, 0, S, S);
    // knit: fine vertical ribs + noise
    let seed = 5;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let x = 0; x < S; x += 3) {
      g.fillStyle = `rgba(255,255,255,${0.012 + r() * 0.02})`;
      g.fillRect(x, 0, 1, S);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
      g.fillRect(r() * S, r() * S, 2, 2);
    }
    // soft shading toward the edges of the outline (reads as volume)
    g.save();
    g.beginPath();
    OUTLINE.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))));
    g.closePath();
    g.lineWidth = 26;
    g.strokeStyle = "rgba(0,0,0,0.18)";
    g.stroke();
    g.restore();
    // ribbed collar band around the neckline
    g.strokeStyle = "#16233c";
    g.lineWidth = 16;
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI;
      const u = 0.077 * Math.cos(a), v = -0.03 + 0.088 * Math.sin(a);
      if (i) g.lineTo(X(u), Y(v));
      else g.moveTo(X(u), Y(v));
    }
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.08)";
    g.lineWidth = 2;
    g.stroke();
    // stitching: hem and sleeve hems
    g.setLineDash([7, 6]);
    g.strokeStyle = "rgba(190,205,230,0.35)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(X(-SH.W / 2), Y(SH.L - 0.018));
    g.lineTo(X(SH.W / 2), Y(SH.L - 0.018));
    for (const s of [1, -1]) {
      g.moveTo(X(s * (SH.W / 2 + SH.S * 0.87)), Y(0.05));
      g.lineTo(X(s * (SH.W / 2 + SH.S * 0.9)), Y(0.2));
    }
    g.stroke();
    g.setLineDash([]);
    // chest mark: a small white folded-shirt icon in a ring (sits on the "line down from the shoulder", like the reference logo)
    const cx = X(UA + 0.012), cy = Y(0.085), R = 24;
    g.strokeStyle = "#eef3f8";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#eef3f8";
    g.beginPath();
    g.moveTo(cx - 13, cy - 8);
    g.lineTo(cx - 5, cy - 13);
    g.lineTo(cx + 5, cy - 13);
    g.lineTo(cx + 13, cy - 8);
    g.lineTo(cx + 9, cy - 2);
    g.lineTo(cx + 7, cy - 4);
    g.lineTo(cx + 7, cy + 12);
    g.lineTo(cx - 7, cy + 12);
    g.lineTo(cx - 7, cy - 4);
    g.lineTo(cx - 9, cy - 2);
    g.closePath();
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

export const Shirt: React.FC<{ g: number }> = ({ g }) => {
  const T = topo();
  const fabric = useFabric();
  const geom = useMemo(() => {
    const ge = new THREE.BufferGeometry();
    ge.setAttribute("position", new THREE.BufferAttribute(new Float32Array(T.n * 3), 3));
    ge.setAttribute("uv", new THREE.BufferAttribute(T.tex, 2));
    ge.setIndex(T.index);
    return ge;
  }, [T]);
  // per-frame vertex placement
  const pos = geom.getAttribute("position") as THREE.BufferAttribute;
  for (let k = 0; k < T.n; k++) {
    const q = clothFinal(T.uv[k * 2], T.uv[k * 2 + 1], g);
    pos.setXYZ(k, q[0], q[1], q[2]);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  return (
    <mesh geometry={geom} castShadow receiveShadow>
      <meshStandardMaterial map={fabric} roughness={0.93} metalness={0} side={THREE.DoubleSide} shadowSide={THREE.DoubleSide} />
    </mesh>
  );
};

/**
 * Voxel world, shader-lit: procedural 16-px textures (nearest filtered), PBR materials, soft sun shadows.
 * Original designs (oak-like planks, stone bricks, a pixel tee with a gem) — no game assets.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { seeded } from "../../lib/anim";
import { handBoxes, HEAD, type Box, type HandState, body as bodyAt, solids } from "./body";
import { inShirt, world, type ClothState, type V3 } from "./cloth";
import { F, NU, NV, PX, T, TABLE, TOP, UA, VB } from "./layout";

/* ---------------- pixel textures ---------------- */
const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k);
  return `#${c.getHexString()}`;
};

/** smooth painted canvas texture (linear filtered) — the soft toy look, no pixel noise */
const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: string, repeat = false) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!, seeded(seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const wood = (base: string, dark: string, rows: number) => (g: CanvasRenderingContext2D, r: () => number) => {
  const W = g.canvas.width, H = g.canvas.height, rh = H / rows;
  for (let i = 0; i < rows; i++) {
    g.fillStyle = shade(base, (r() - 0.5) * 0.06);
    g.fillRect(0, i * rh, W, rh);
    // soft grain streaks
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = `rgba(90,55,25,${0.05 + r() * 0.07})`;
      g.lineWidth = 1 + r() * 2.5;
      const y = i * rh + r() * rh;
      g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 8, W * 0.7, y + (r() - 0.5) * 8, W, y + (r() - 0.5) * 6);
      g.stroke();
    }
    // rounded seam between planks
    const grd = g.createLinearGradient(0, (i + 1) * rh - 5, 0, (i + 1) * rh);
    grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, dark);
    g.fillStyle = grd; g.fillRect(0, (i + 1) * rh - 5, W, 5);
  }
};
const SHIRT_W = 560, SHIRT_H = 480; // canvas: x = v (across), y = NU − u (collar at the top)
const shirtPath = (g: CanvasRenderingContext2D) => {
  const X = (v: number) => (v / NV) * SHIRT_W, Y = (u: number) => ((NU - u) / NU) * SHIRT_H;
  // smooth tee silhouette drawn INSIDE the voxel footprint (only ever removes material, never adds)
  g.beginPath();
  g.moveTo(X(6.4), Y(0.35));
  g.quadraticCurveTo(X(14), Y(0.1), X(21.6), Y(0.35));
  g.lineTo(X(21.75), Y(14.2));
  g.quadraticCurveTo(X(22.2), Y(16.3), X(27.5), Y(16.6));
  g.quadraticCurveTo(X(27.85), Y(20), X(27.4), Y(23.4));
  g.quadraticCurveTo(X(23), Y(23.9), X(17.4), Y(23.7));
  g.bezierCurveTo(X(16.6), Y(20.2), X(11.4), Y(20.2), X(10.6), Y(23.7));
  g.quadraticCurveTo(X(5), Y(23.9), X(0.6), Y(23.4));
  g.quadraticCurveTo(X(0.15), Y(20), X(0.5), Y(16.6));
  g.quadraticCurveTo(X(5.8), Y(16.3), X(6.25), Y(14.2));
  g.closePath();
  return { X, Y };
};
const shirtTex = (front: boolean) =>
  paint(SHIRT_W, SHIRT_H, (g, r) => {
    const { X, Y } = shirtPath(g);
    g.save(); g.clip();
    const grd = g.createLinearGradient(0, 0, 0, SHIRT_H);
    grd.addColorStop(0, front ? "#2a9d8f" : "#248a7e"); grd.addColorStop(1, front ? "#21867a" : "#1d766c");
    g.fillStyle = grd; g.fillRect(0, 0, SHIRT_W, SHIRT_H);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.035})`; g.fillRect(r() * SHIRT_W, r() * SHIRT_H, 2, 2); } // soft jersey speckle
    g.lineWidth = 9; g.strokeStyle = "#1b6b62";
    g.beginPath(); g.moveTo(X(6.4), Y(0.9)); g.quadraticCurveTo(X(14), Y(0.65), X(21.6), Y(0.9)); g.stroke(); // hem band
    g.beginPath(); g.moveTo(X(0.9), Y(16.9)); g.quadraticCurveTo(X(0.6), Y(20), X(1.0), Y(23)); g.stroke(); // cuffs
    g.beginPath(); g.moveTo(X(27.1), Y(16.9)); g.quadraticCurveTo(X(27.4), Y(20), X(27.0), Y(23)); g.stroke();
    g.lineWidth = 14; g.strokeStyle = "#f3efe4"; // collar rib
    g.beginPath(); g.moveTo(X(10.6), Y(23.7)); g.bezierCurveTo(X(11.4), Y(20.2), X(16.6), Y(20.2), X(17.4), Y(23.7)); g.stroke();
    if (front) {
      // soft rounded gem logo
      const cx = X(14), cy = Y(17.2), R = 38;
      g.fillStyle = "#bff7ef"; g.strokeStyle = "#0f5a52"; g.lineWidth = 6; g.lineJoin = "round";
      g.beginPath(); g.moveTo(cx - R, cy - R * 0.35); g.lineTo(cx - R * 0.5, cy - R * 0.8); g.lineTo(cx + R * 0.5, cy - R * 0.8);
      g.lineTo(cx + R, cy - R * 0.35); g.lineTo(cx, cy + R); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(cx - R * 0.35, cy - R * 0.45, R * 0.22, R * 0.12, -0.4, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }, front ? "front" : "back");

export const useTextures = () =>
  useMemo(() => {
    const planks = paint(512, 512, wood("#c99a62", "rgba(80,45,20,0.35)", 5), "planks", true);
    const floor = paint(512, 512, wood("#8a5a34", "rgba(40,20,8,0.45)", 6), "floor", true);
    const log = paint(128, 128, wood("#7a4f2c", "rgba(40,20,8,0.3)", 1), "log");
    const stone = paint(256, 256, (g, r) => { g.fillStyle = "#f1dfc2"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(150,110,70,${r() * 0.05})`; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 6, 0, 7); g.fill(); } }, "plaster", true);
    const front = shirtTex(true), back = shirtTex(false);
    const sky = paint(256, 384, (g) => {
      const grd = g.createLinearGradient(0, 0, 0, 384); grd.addColorStop(0, "#8fd0ff"); grd.addColorStop(0.75, "#d6f0ff"); grd.addColorStop(0.76, "#8cc56a"); grd.addColorStop(1, "#5c9a45");
      g.fillStyle = grd; g.fillRect(0, 0, 256, 384);
      g.fillStyle = "rgba(255,255,255,0.95)";
      for (const [x, y, k] of [[60, 90, 1], [180, 150, 0.8]]) { for (const [dx, dr] of [[-26, 18], [0, 26], [26, 20]]) { g.beginPath(); g.arc(x + dx * k, y, dr * k, 0, 7); g.fill(); } }
    }, "sky");
    const knit = paint(64, 64, (g, r) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 4) for (let y = 0; y < 64; y += 4) { g.fillStyle = `rgb(${150 + r() * 40},${150 + r() * 40},${150 + r() * 40})`; g.beginPath(); g.ellipse(x + 2, y + 2, 1.4, 2.1, 0, 0, 7); g.fill(); } }, "knit", true);
    knit.repeat.set(48, 40);
    return { knit, planks, floor, log, stone, skin: undefined, tee: undefined, jeans: undefined, hair: undefined, front, back, sky };
  }, []);
export type Tex = ReturnType<typeof useTextures>;

export type Expr = "open" | "blink" | "smile" | "hmm" | "focus" | "wow";
/** toy face: expression + pupil offset (px, py in canvas px) → texture, cached */
const FACE_CACHE = new Map<string, THREE.Texture>();
const faceTex = (mode: Expr, px = 0, py = 0) => {
  const key = `${mode}:${px}:${py}`;
  let t = FACE_CACHE.get(key);
  if (t) return t;
  t = paint(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.translate(0, -14);
    const lid = mode === "focus" ? 0.45 : mode === "hmm" ? 0.2 : 0; // upper lid coverage
    const open = mode === "wow" ? 1.12 : 1;
    const eye = (x: number, side: number) => {
      if (mode === "blink") { g.strokeStyle = "#3a2414"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.arc(x, 120, 20, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); return; }
      g.save(); g.beginPath(); g.ellipse(x, 120, 26 * open, 31 * open, 0, 0, 7); g.clip();
      g.fillStyle = "#ffffff"; g.fillRect(x - 40, 80, 80, 80);
      g.fillStyle = "#5a3418"; g.beginPath(); g.ellipse(x + 3 + px, 125 + py, 17, 20, 0, 0, 7); g.fill();
      g.fillStyle = "#1c0f08"; g.beginPath(); g.ellipse(x + 3 + px, 127 + py, 9, 11, 0, 0, 7); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x - 3 + px, 116 + py, 6, 0, 7); g.fill(); g.beginPath(); g.arc(x + 9 + px, 134 + py, 3, 0, 7); g.fill();
      if (lid > 0) { g.fillStyle = "#d9946c"; g.fillRect(x - 40, 120 - 31 * open - 2, 80, 62 * open * lid + 2); }
      g.restore();
      g.strokeStyle = "#2a160b"; g.lineWidth = 5; g.beginPath();
      if (lid > 0) { const y = 120 - 31 + 62 * lid; g.moveTo(x - 25, y); g.lineTo(x + 25, y - side * 2); } else g.ellipse(x, 120, 26 * open, 31 * open, 0, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    };
    for (const [x, side] of [[80, -1], [176, 1]] as const) { g.save(); g.translate(x, 122); g.scale(1.35, 1.35); g.translate(-x, -122); eye(x, side); g.restore(); }
    // brows: hmm = one raised, wow = both up, focus = knitted
    const brow = (x: number, side: number) => {
      let y = 72, rot = side * 0.12;
      if (mode === "wow") y = 54;
      if (mode === "hmm" && side > 0) { y = 56; rot = -0.18; }
      if (mode === "focus") { y = 80; rot = -side * 0.22; }
      g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#3a2414"; g.beginPath(); g.roundRect(-30, -8, 60, 16, 8); g.fill(); g.restore();
    };
    brow(82, -1); brow(174, 1);
    g.fillStyle = "rgba(190,110,80,0.55)"; g.beginPath(); g.ellipse(128, 162, 12, 8, 0, 0, 7); g.fill();
    g.fillStyle = `rgba(240,120,110,${mode === "smile" || mode === "wow" ? 0.4 : 0.25})`; g.beginPath(); g.ellipse(52, 170, 20, 11, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(204, 170, 20, 11, 0, 0, 7); g.fill();
    g.strokeStyle = "#6a2d1c"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath();
    if (mode === "smile") g.arc(128, 182, 30, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mode === "wow") { g.fillStyle = "#5a1f14"; g.ellipse(128, 196, 13, 17, 0, 0, 7); g.fill(); }
    else if (mode === "hmm") { g.moveTo(110, 196); g.quadraticCurveTo(130, 190, 148, 200); }
    else if (mode === "focus") { g.moveTo(114, 196); g.lineTo(142, 196); }
    else g.arc(128, 172, 22, 0.25 * Math.PI, 0.75 * Math.PI);
    g.stroke();
  }, `face${key}`);
  FACE_CACHE.set(key, t);
  return t;
};

/* ---------------- box with world-scaled UVs (16 px per block) ---------------- */
const geoCache = new Map<string, THREE.BufferGeometry>();
/** bevelled toy box: same footprint as the collision box (rounding only removes material) */
const boxGeo = (s: V3) => {
  const k = s.map((v) => v.toFixed(4)).join(",");
  let g = geoCache.get(k);
  if (!g) {
    const m = Math.min(...s);
    // square blocks with softly bevelled edges (user: "square type but not round… smooth in square")
    const r = m < 0.05 ? m * 0.14 : m < 0.4 ? Math.min(m * 0.1, 0.014) : 0.012;
    g = new RoundedBoxGeometry(s[0], s[1], s[2], 2, r);
    geoCache.set(k, g);
  }
  return g;
};
export const VBox: React.FC<{ c: V3; s: V3; q?: THREE.Quaternion; map?: THREE.Texture; color?: string; rough?: number; cast?: boolean }> = ({ c, s, q, map, color = "#ffffff", rough = 0.85, cast = true }) => (
  <mesh position={c} quaternion={q} geometry={boxGeo(s)} castShadow={cast} receiveShadow>
    <meshStandardMaterial map={map} color={color} roughness={rough} metalness={0} />
  </mesh>
);

/* ---------------- room + table ---------------- */
export const Room: React.FC<{ t: Tex }> = ({ t }) => {
  const legs: V3[] = [[TABLE.x0 + 0.06, 0, TABLE.z0 + 0.06], [TABLE.x1 - 0.06, 0, TABLE.z0 + 0.06], [TABLE.x0 + 0.06, 0, TABLE.z1 - 0.06], [TABLE.x1 - 0.06, 0, TABLE.z1 - 0.06]];
  const W = TABLE.x1 - TABLE.x0, D = TABLE.z1 - TABLE.z0;
  return (
    <>
      <VBox c={[0, -0.05, -0.4]} s={[6.4, 0.1, 6.4]} map={t.floor} rough={0.8} cast={false} />
      {/* table: plank slab on four log legs */}
      <VBox c={[(TABLE.x0 + TABLE.x1) / 2, TOP - 0.04, (TABLE.z0 + TABLE.z1) / 2]} s={[W, 0.08, D]} map={t.planks} rough={0.75} />
      {legs.map((p, i) => <VBox key={i} c={[p[0], (TOP - 0.08) / 2, p[2]]} s={[0.1, TOP - 0.08, 0.1]} map={t.log} />)}
      {/* back wall with a big window */}
      <VBox c={[-1.9, 1.6, -1.7]} s={[2.2, 3.2, 0.32]} map={t.stone} cast={false} />
      <VBox c={[1.9, 1.6, -1.7]} s={[2.2, 3.2, 0.32]} map={t.stone} cast={false} />
      <VBox c={[0, 0.45, -1.7]} s={[1.6, 0.9, 0.32]} map={t.stone} cast={false} />
      <VBox c={[0, 2.85, -1.7]} s={[1.6, 0.7, 0.32]} map={t.stone} cast={false} />
      <VBox c={[0, 1.65, -1.6]} s={[1.6, 0.06, 0.06]} map={t.log} cast={false} />
      <VBox c={[0, 1.65, -1.6]} s={[0.06, 1.6, 0.06]} map={t.log} cast={false} />
      <Plant p={[-1.15, 0, -1.3]} />
      <Plant p={[0.55, 1.33, -1.58]} k={0.45} />
      {/* wall shelf with folded tees */}
      <VBox c={[1.25, 1.3, -1.48]} s={[0.9, 0.05, 0.26]} color="#a8743f" />
      {(["#e05d5d", "#f2c14e", "#4f9dde", "#7cc36b"] as const).map((c, i) => <VBox key={c} c={[0.95 + i * 0.2, 1.355 + (i % 2) * 0.02, -1.48]} s={[0.17, 0.06 + (i % 2) * 0.04, 0.2]} color={c} rough={0.95} />)}
      {/* laundry basket */}
      <VBox c={[1.1, 0.19, -1.05]} s={[0.5, 0.38, 0.4]} color="#c9a46a" rough={0.9} />
      <VBox c={[1.06, 0.4, -1.05]} s={[0.4, 0.08, 0.3]} color="#e8e2d4" rough={0.95} />
      <VBox c={[1.16, 0.43, -1.02]} s={[0.26, 0.07, 0.22]} color="#5aa9a0" rough={0.95} />
      <mesh position={[0, 1.7, -3.2]}>
        <planeGeometry args={[7, 5]} />
        <meshBasicMaterial map={t.sky} toneMapped={false} />
      </mesh>
      {/* side walls (planks) */}
      <VBox c={[-3.1, 1.6, -0.4]} s={[0.32, 3.2, 6.4]} map={t.planks} cast={false} />
      <VBox c={[3.1, 1.6, -0.4]} s={[0.32, 3.2, 6.4]} map={t.planks} cast={false} />
    </>
  );
};

/** chunky toy potted plant (pot + blocky leaves) */
const Plant: React.FC<{ p: V3; k?: number }> = ({ p, k = 1 }) => (
  <group position={p} scale={k}>
    <VBox c={[0, 0.17, 0]} s={[0.3, 0.34, 0.3]} color="#c96b3c" />
    <VBox c={[0, 0.355, 0]} s={[0.34, 0.05, 0.34]} color="#b55e33" />
    {[[0, 0.62, 0, 0, 0.3], [-0.14, 0.52, 0.05, 0.6, 0.22], [0.15, 0.55, -0.04, -0.6, 0.24], [0.03, 0.5, 0.15, 0.3, 0.2], [-0.05, 0.75, -0.08, -0.2, 0.18]].map(([x, y, z, r, w], i) => (
      <VBox key={i} c={[x, y, z]} s={[w, w * 1.4, 0.05]} q={new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, r, r * 0.6))} color={i % 2 ? "#4f9d4a" : "#62b35a"} rough={0.7} />
    ))}
  </group>
);

/* ---------------- the shirt mesh: top + bottom layers + rim ---------------- */
const SUB = 4;
type Topo = { n: number; uv: Float32Array; mat: [number, number, number][]; top: number[]; bot: number[]; rim: number[] };
const topo = (() => {
  let cache: Topo | null = null;
  return () => {
    if (cache) return cache;
    const NI = NU * SUB + 1, NJ = NV * SUB + 1;
    const id = (i: number, j: number) => i * NJ + j;
    const cell = (i: number, j: number) => inShirt(Math.floor(i / SUB), Math.floor(j / SUB));
    const mat: [number, number, number][] = [];
    const uv: number[] = [];
    for (const w of [T / 2, -T / 2]) for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { mat.push([i / SUB, j / SUB, w]); uv.push(j / SUB / NV, i / SUB / NU); }
    const off = NI * NJ;
    const top: number[] = [], bot: number[] = [], rim: number[] = [];
    for (let i = 0; i < NI - 1; i++)
      for (let j = 0; j < NJ - 1; j++) {
        if (!cell(i, j)) continue;
        const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
        top.push(a, c, b, a, d, c);
        bot.push(a + off, b + off, c + off, a + off, c + off, d + off);
        // rim where the neighbour cell is empty
        const edge = (p: number, q: number) => rim.push(p, q, q + off, p, q + off, p + off);
        if (!cell(i - 1, j) || i === 0) edge(d, a);
        if (!cell(i + 1, j) || i === NI - 2) edge(b, c);
        if (!cell(i, j - 1) || j === 0) edge(a, b);
        if (!cell(i, j + 1) || j === NJ - 2) edge(c, d);
      }
    cache = { n: mat.length, uv: new Float32Array(uv), mat, top, bot, rim };
    return cache;
  };
})();

export const ShirtMesh: React.FC<{ cs: ClothState; t: Tex }> = ({ cs, t }) => {
  const tp = topo();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("uv", new THREE.BufferAttribute(tp.uv, 2));
    g.setIndex([...tp.top, ...tp.bot, ...tp.rim]);
    g.addGroup(0, tp.top.length, 0);
    g.addGroup(tp.top.length, tp.bot.length, 1);
    g.addGroup(tp.top.length + tp.bot.length, tp.rim.length, 2);
    return g;
  }, [tp]);
  const pos = new Float32Array(tp.n * 3);
  tp.mat.forEach(([u, v, w], k) => { const p = world(u, v, w, cs); pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2]; });
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshPhysicalMaterial attach="material-0" map={t.front} bumpMap={t.knit} bumpScale={0.6} alphaTest={0.5} roughness={0.92} sheen={0.6} sheenRoughness={0.8} sheenColor="#9fd6ff" />
      <meshPhysicalMaterial attach="material-1" map={t.back} bumpMap={t.knit} bumpScale={0.6} alphaTest={0.5} roughness={0.92} sheen={0.6} sheenRoughness={0.8} sheenColor="#9fd6ff" />
      <meshStandardMaterial attach="material-2" visible={false} />
    </mesh>
  );
};

/** a glowing guide line drawn on the cloth surface between material points (u0,v0)→(u1,v1) */
export const ClothLine: React.FC<{ cs: ClothState; a: [number, number]; b: [number, number]; draw: number; o: number }> = ({ cs, a, b, draw, o }) => {
  if (o <= 0.01 || draw <= 0.01) return null;
  const n = 24, segs: React.ReactNode[] = [];
  const pt = (k: number) => {
    const u = a[0] + ((b[0] - a[0]) * k) / n, v = a[1] + ((b[1] - a[1]) * k) / n;
    const p = world(u, v, T / 2, cs);
    return new THREE.Vector3(p[0], p[1] + 0.0025, p[2]);
  };
  const last = Math.max(1, Math.round(n * draw));
  for (let k = 0; k < last; k++) {
    const A = pt(k), B = pt(k + 1), d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
    const c = A.add(B).multiplyScalar(0.5).toArray() as V3;
    segs.push(
      <group key={k} position={c} quaternion={q}>
        <mesh>
          <boxGeometry args={[0.007, 0.003, d.length() + 0.001]} />
          <meshBasicMaterial color="#7dff8a" transparent opacity={o} toneMapped={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.02, 0.0025, d.length() + 0.001]} />
          <meshBasicMaterial color="#2bff57" transparent opacity={o * 0.28} toneMapped={false} depthWrite={false} />
        </mesh>
      </group>,
    );
  }
  return <>{segs}</>;
};
export const LINE_A: [[number, number], [number, number]] = [[UA, 6], [UA, 22]];
export const LINE_B: [[number, number], [number, number]] = [[NU, VB], [0, VB]];

/* ---------------- the folder ---------------- */
export const Folder: React.FC<{ g: number; cs: ClothState; t: Tex; look: V3; hideHead?: boolean; exprOverride?: Expr }> = ({ g, cs, t, look, hideHead, exprOverride }) => {
  const { boxes, hands } = solids(g, cs);
  const b = bodyAt(g);
  const torso = boxes.find((x) => x.tag === "torso")!;
  const head = boxes.find((x) => x.tag === "head")!;
  // head turns toward what matters
  const hq = (() => {
    const d = new THREE.Vector3(...look).sub(new THREE.Vector3(...head.c)).normalize();
    const yaw = Math.atan2(d.x, d.z), pitch = Math.asin(Math.max(-0.9, Math.min(0.9, d.y)));
    return new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch * 0.85, yaw * 0.8, 0, "YXZ"));
  })();
  // expression keyed to the story beats; blinks avoid the first second
  const blink = g > 30 && ((g + 40) % 97 < 4 || (g + 13) % 151 < 3);
  const expr: Expr = blink ? "blink"
    : exprOverride ? exprOverride
    : g < F("flat") - 10 ? "smile"
    : g < F("pinch0") - 6 ? "hmm"
    : g < F("air") - 12 ? "focus"
    : g < F("sleeve0") ? "wow"
    : g < F("rect") - 4 ? "focus" : "smile";
  // eyes do the last 20 % of the turn toward the look target, plus small saccades every ~0.8 s
  const dir = new THREE.Vector3(...look).sub(new THREE.Vector3(...head.c)).normalize();
  const sac = Math.floor(g / 24);
  const px = Math.round((Math.atan2(dir.x, dir.z) * 0.2 * 30 + Math.sin(sac * 2.3) * 2) / 2) * 2;
  const py = Math.round((-Math.asin(Math.max(-0.9, Math.min(0.9, dir.y))) * 0.15 * 30 + Math.cos(sac * 1.7) * 1.5) / 2) * 2;
  const face = faceTex(expr, Math.max(-6, Math.min(6, px)), Math.max(-4, Math.min(6, py)));
  const legs: V3[] = [[b.hip[0] - 0.1, 0.47, b.hip[2]], [b.hip[0] + 0.1, 0.47, b.hip[2]]];
  return (
    <>
      {hideHead ? null : <VBox c={torso.c} q={torso.q} s={torso.s} color="#f0843a" rough={0.9} />}
      {legs.map((p, i) => <VBox key={i} c={p} s={[0.18, 0.94, 0.2]} color="#3d5a8a" rough={0.9} />)}
      <group position={head.c} quaternion={hq} visible={!hideHead}>
        <VBox c={[0, 0, 0]} s={[HEAD, HEAD, HEAD]} color="#e6a57c" rough={0.6} />
        <mesh position={[0, 0, HEAD / 2 + 0.0008]}>
          <planeGeometry args={[HEAD * 0.9, HEAD * 0.9]} />
          <meshStandardMaterial map={face} transparent roughness={0.6} />
        </mesh>
        <VBox c={[0, HEAD / 2 + 0.012, -0.012]} s={[HEAD + 0.016, 0.05, HEAD + 0.006]} color="#3b2416" rough={0.7} />
        <VBox c={[0, 0.01, -HEAD / 2 - 0.006]} s={[HEAD + 0.024, HEAD * 0.9, 0.04]} color="#3b2416" rough={0.7} />
        {[[-0.09, -0.2], [-0.015, 0.15], [0.075, -0.1]].map(([x, rz], i) => (
          <VBox key={i} c={[x, HEAD / 2 + 0.03, HEAD / 2 - 0.04]} s={[0.09, 0.05, 0.075]} q={new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, rz))} color="#432a19" rough={0.7} />
        ))}
      </group>
      {hands.map((h) => <Arm key={h.side} h={h} t={t} boxes={boxes} />)}
    </>
  );
};

const Arm: React.FC<{ h: HandState; t: Tex; boxes: Box[] }> = ({ h, t, boxes }) => {
  const mine = boxes.filter((b) => b.tag.startsWith(h.side));
  const upper = mine.find((b) => b.tag.endsWith("upper"))!, fore = mine.find((b) => b.tag.endsWith("fore"))!;
  const fingers = mine.filter((b) => !b.tag.endsWith("upper") && !b.tag.endsWith("fore"));
  return (
    <>
      <VBox c={upper.c} q={upper.q} s={upper.s} color="#f0843a" rough={0.9} />
      <VBox c={fore.c} q={fore.q} s={fore.s} color="#e6a57c" rough={0.6} />
      <VBox c={h.arm.E} s={[0.086, 0.086, 0.086]} q={fore.q} color="#e6a57c" rough={0.6} />
      {fingers.map((b) => {
        const nail = /f\d2|t2/.test(b.tag);
        return (
          <group key={b.tag}>
            <VBox c={b.c} q={b.q} s={b.s} color={b.tag.endsWith("palm") ? "#e6a57c" : "#eaab83"} rough={0.6} />
            {nail ? (
              <group position={b.c} quaternion={b.q}>
                <mesh position={[0, b.s[1] / 2 + 0.0006, b.s[2] / 2 - 0.006]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[b.s[0] * 0.7, 0.009]} />
                  <meshStandardMaterial color="#f3c9b4" roughness={0.35} />
                </mesh>
              </group>
            ) : null}
          </group>
        );
      })}
      {void handBoxes}
    </>
  );
};

/* ---------------- lights ---------------- */
export const Lights: React.FC = () => (
  <>
    <hemisphereLight args={["#ffeedd", "#a0724a", 0.6]} />
    <directionalLight
      position={[-1.6, 3.2, 1.6]}
      intensity={1.55}
      color="#fff0d6"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.01}
      shadow-camera-left={-1.4}
      shadow-camera-right={1.4}
      shadow-camera-top={1.4}
      shadow-camera-bottom={-1.4}
      shadow-camera-near={0.5}
      shadow-camera-far={8}
    />
    {/* golden rim from the window behind the folder: separates hair, shoulders and the hanging shirt from the wall */}
    <directionalLight position={[-0.9, 2.3, -2.6]} intensity={1.5} color="#ffcf8a" />
    <directionalLight position={[1.8, 1.6, 2.2]} intensity={0.35} color="#bcd8ff" />
    <pointLight position={[0, 1.7, -2.6]} intensity={1.0} distance={4} color="#ffe2b8" />
  </>
);
export { PX };

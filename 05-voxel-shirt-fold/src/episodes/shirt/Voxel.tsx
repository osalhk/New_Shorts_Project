/**
 * Voxel world, shader-lit: procedural 16-px textures (nearest filtered), PBR materials, soft sun shadows.
 * Original designs (oak-like planks, stone bricks, a pixel tee with a gem) — no game assets.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { seeded } from "../../lib/anim";
import { handBoxes, HEAD, type Box, type HandState, body as bodyAt, solids } from "./body";
import { inShirt, world, type ClothState, type V3 } from "./cloth";
import { BLOCK, NU, NV, PX, T, TABLE, TOP, UA, VB } from "./layout";

/* ---------------- pixel textures ---------------- */
type Paint = (x: number, y: number, r: () => number) => string;
const tex = (w: number, h: number, paint: Paint, seed: string) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  const r = seeded(seed);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = paint(x, y, r); g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k);
  return `#${c.getHexString()}`;
};
const noise = (base: string, amp: number): Paint => (_x, _y, r) => shade(base, (r() - 0.5) * amp);

export const useTextures = () =>
  useMemo(() => {
    const planks = tex(16, 16, (x, y, r) => {
      const row = Math.floor(y / 4), seam = y % 4 === 3, joint = (x + row * 5) % 16 === 0;
      return seam || joint ? shade("#7a5a33", (r() - 0.5) * 0.04) : shade(row % 2 ? "#b88f58" : "#c49a62", (r() - 0.5) * 0.07 + (x % 7 === 0 ? -0.03 : 0));
    }, "planks");
    const floor = tex(16, 16, (x, y, r) => {
      const row = Math.floor(y / 4), seam = y % 4 === 3, joint = (x + row * 7) % 16 === 0;
      return seam || joint ? shade("#3e2815", (r() - 0.5) * 0.03) : shade("#6e4a2a", (r() - 0.5) * 0.07);
    }, "floor");
    const log = tex(16, 16, (x, _y, r) => shade(x % 4 === 0 ? "#4a3420" : "#5f4329", (r() - 0.5) * 0.08), "log");
    const stone = tex(16, 16, (x, y, r) => {
      const row = Math.floor(y / 8), mortar = y % 8 === 7 || (x + (row % 2) * 8) % 16 === 15;
      return mortar ? shade("#6f7176", (r() - 0.5) * 0.03) : shade("#a3a6ab", (r() - 0.5) * 0.09);
    }, "stone");
    const skin = tex(8, 8, noise("#e0a27c", 0.05), "skin");
    const tee = tex(8, 8, noise("#d9622b", 0.06), "tee");
    const jeans = tex(8, 8, noise("#34507a", 0.06), "jeans");
    const hair = tex(8, 8, noise("#4a2c18", 0.07), "hair");
    // shirt: canvas x = v (across), y = NU-1-u (collar at the top)
    const front = tex(NV, NU, (x, y, r) => {
      const u = NU - 1 - y, v = x;
      const gem = [[0, 1, 1, 1, 1, 0], [1, 2, 2, 1, 1, 1], [1, 2, 1, 1, 1, 1], [0, 1, 1, 1, 1, 0], [0, 0, 1, 1, 0, 0]];
      const gy = 19 - u, gx = v - 11;
      if (gy >= 0 && gy < 5 && gx >= 0 && gx < 6 && gem[gy][gx]) return gem[gy][gx] === 2 ? "#eafffb" : shade("#41e0d0", (r() - 0.5) * 0.08);
      const neck = (u === 21 && v >= 11 && v <= 16) || (u >= 20 && (v === 10 || v === 17) && u <= 23) || (u === 20 && v >= 12 && v <= 15);
      if (neck) return shade("#f2f2ea", (r() - 0.5) * 0.04);
      if (u === 0 || ((v === 0 || v === NV - 1) && u >= 16)) return shade("#163a52", (r() - 0.5) * 0.05);
      return shade("#1b4664", (r() - 0.5) * 0.08);
    }, "front");
    const back = tex(NV, NU, (x, y, r) => {
      const u = NU - 1 - y, v = x;
      if (u === 0 || ((v === 0 || v === NV - 1) && u >= 16)) return shade("#163a52", (r() - 0.5) * 0.05);
      if (u === 21 && v >= 13 && v <= 14) return "#f2f2ea";
      return shade("#173d57", (r() - 0.5) * 0.08);
    }, "back");
    const sky = (() => {
      const t = tex(32, 48, (x, y, r) => {
        const cloud = (y > 10 && y < 14 && x > 4 && x < 16) || (y > 18 && y < 21 && x > 18 && x < 28);
        if (cloud) return shade("#ffffff", (r() - 0.5) * 0.02);
        if (y > 40) return shade(y > 43 ? "#4f8a3a" : "#6bab48", (r() - 0.5) * 0.06);
        return shade("#7cc8ff", -y / 220);
      }, "sky");
      return t;
    })();
    return { planks, floor, log, stone, skin, tee, jeans, hair, front, back, sky };
  }, []);
export type Tex = ReturnType<typeof useTextures>;

const faceTex = (mode: "open" | "blink" | "smile") =>
  tex(8, 8, (x, y, r) => {
    if (y < 2 || (y === 2 && (x === 0 || x === 7))) return shade("#4a2c18", (r() - 0.5) * 0.06);
    if (y === 3 && (x === 1 || x === 2 || x === 5 || x === 6)) return mode === "blink" ? "#c98a66" : x === 2 || x === 5 ? "#2a1c12" : "#f4f1ea";
    if (y === 2 && x >= 1 && x <= 6 && x !== 3 && x !== 4) return "#3a2414";
    if (y === 5 && x >= 3 && x <= 4) return "#b0644a";
    if (mode === "smile" && y === 5 && (x === 2 || x === 5)) return "#b0644a";
    if (y === 4 && (x === 3 || x === 4)) return shade("#d08e6a", 0);
    return shade("#e0a27c", (r() - 0.5) * 0.05);
  }, `face${mode}`);

/* ---------------- box with world-scaled UVs (16 px per block) ---------------- */
const geoCache = new Map<string, THREE.BoxGeometry>();
const boxGeo = (s: V3) => {
  const k = s.map((v) => v.toFixed(4)).join(",");
  let g = geoCache.get(k);
  if (!g) {
    g = new THREE.BoxGeometry(s[0], s[1], s[2]);
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    // faces: ±x (z,y), ±y (x,z), ±z (x,y)
    const dims: [number, number][] = [[s[2], s[1]], [s[2], s[1]], [s[0], s[2]], [s[0], s[2]], [s[0], s[1]], [s[0], s[1]]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, (uv.getX(j) * dims[f][0]) / BLOCK, (uv.getY(j) * dims[f][1]) / BLOCK); }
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

/* ---------------- the shirt mesh: top + bottom layers + rim ---------------- */
const SUB = 2;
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
      <meshPhysicalMaterial attach="material-0" map={t.front} roughness={0.92} sheen={0.6} sheenRoughness={0.8} sheenColor="#9fd6ff" />
      <meshPhysicalMaterial attach="material-1" map={t.back} roughness={0.92} sheen={0.6} sheenRoughness={0.8} sheenColor="#9fd6ff" />
      <meshStandardMaterial attach="material-2" color="#173f57" roughness={0.95} />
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
const SKIN = "#ffffff";
export const Folder: React.FC<{ g: number; cs: ClothState; t: Tex; look: V3 }> = ({ g, cs, t, look }) => {
  const faces = useMemo(() => ({ open: faceTex("open"), blink: faceTex("blink"), smile: faceTex("smile") }), []);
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
  const blink = g % 97 < 4 || g % 151 < 3;
  const smile = g > 860;
  const face = blink ? faces.blink : smile ? faces.smile : faces.open;
  const legs: V3[] = [[b.hip[0] - 0.1, 0.47, b.hip[2]], [b.hip[0] + 0.1, 0.47, b.hip[2]]];
  return (
    <>
      <VBox c={torso.c} q={torso.q} s={torso.s} map={t.tee} />
      {legs.map((p, i) => <VBox key={i} c={p} s={[0.18, 0.94, 0.2]} map={t.jeans} />)}
      <group position={head.c} quaternion={hq}>
        <VBox c={[0, 0, 0]} s={[HEAD, HEAD, HEAD]} map={t.skin} color={SKIN} />
        <mesh position={[0, 0, HEAD / 2 + 0.0008]}>
          <planeGeometry args={[HEAD, HEAD]} />
          <meshStandardMaterial map={face} roughness={0.8} />
        </mesh>
        <VBox c={[0, HEAD / 2 - 0.02, -0.01]} s={[HEAD + 0.02, 0.06, HEAD + 0.0]} map={t.hair} />
        <VBox c={[0, 0.0, -HEAD / 2 - 0.005]} s={[HEAD + 0.02, HEAD, 0.03]} map={t.hair} />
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
      <VBox c={upper.c} q={upper.q} s={upper.s} map={t.tee} />
      <VBox c={fore.c} q={fore.q} s={fore.s} map={t.skin} />
      <VBox c={h.arm.E} s={[0.09, 0.09, 0.09]} q={fore.q} map={t.skin} />
      {fingers.map((b) => {
        const nail = /f\d2|t2/.test(b.tag);
        return (
          <group key={b.tag}>
            <VBox c={b.c} q={b.q} s={b.s} map={t.skin} color={b.tag.endsWith("palm") ? "#ffffff" : "#fff4ef"} rough={0.7} />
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
    <hemisphereLight args={["#cfe9ff", "#8a6a45", 0.55]} />
    <directionalLight
      position={[-1.6, 3.2, 1.6]}
      intensity={1.7}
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
      shadow-radius={4}
    />
    <directionalLight position={[1.8, 1.6, 2.2]} intensity={0.5} color="#bcd8ff" />
    <pointLight position={[0, 1.7, -2.6]} intensity={1.2} distance={4} color="#bfe6ff" />
  </>
);
export { PX };

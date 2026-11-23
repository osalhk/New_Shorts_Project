import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../lib/types";
import { SKY, SKY_TOP, TABLE, TOP } from "./layout";

/* Reference look: flat sky-blue backdrop with a soft bright horizon, light oak plank table, warm daylight. */

/** vertical sky gradient as the scene background (screen-space) */
const useSky = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 512;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, SKY_TOP);
    gr.addColorStop(0.55, SKY);
    gr.addColorStop(0.82, "#8fdcf7");
    gr.addColorStop(1, "#d8f3fc");
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

/** light oak planks: warm base, plank seams, flowing grain + a few knots (deterministic) */
const useOak = () =>
  useMemo(() => {
    const S = 1024;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const g = c.getContext("2d")!;
    let seed = 11;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const planks = 6;
    for (let k = 0; k < planks; k++) {
      const y0 = (k * S) / planks;
      const tone = 0.92 + r() * 0.16;
      g.fillStyle = `rgb(${Math.round(222 * tone)},${Math.round(170 * tone)},${Math.round(112 * tone)})`;
      g.fillRect(0, y0, S, S / planks);
      for (let i = 0; i < 70; i++) {
        const y = y0 + r() * (S / planks), a = 0.05 + r() * 0.12, w = 0.6 + r() * 2.4;
        g.strokeStyle = r() > 0.45 ? `rgba(150,92,45,${a})` : `rgba(255,226,175,${a})`;
        g.lineWidth = w;
        g.beginPath();
        for (let x = 0; x <= S; x += 24) {
          const yy = y + Math.sin(x * 0.004 + i * 1.7 + k) * 6 + Math.sin(x * 0.017 + i) * 1.5;
          if (x === 0) g.moveTo(x, yy);
          else g.lineTo(x, yy);
        }
        g.stroke();
      }
      for (let n = 0; n < 2; n++) {
        const kx = r() * S, ky = y0 + 20 + r() * (S / planks - 40);
        const gr = g.createRadialGradient(kx, ky, 1, kx, ky, 14);
        gr.addColorStop(0, "rgba(110,60,25,0.55)");
        gr.addColorStop(1, "rgba(110,60,25,0)");
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(kx, ky, 26, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "rgba(95,55,25,0.55)";
      g.fillRect(0, y0, S, 2.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.2, 1.2);
    t.anisotropy = 8;
    return t;
  }, []);

const B: React.FC<{ s: Vec3; p: Vec3; c: string; rough?: number; map?: THREE.Texture }> = ({ s, p, c, rough = 0.7, map }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} map={map} />
  </mesh>
);

export const SkySet: React.FC = () => {
  const sky = useSky();
  const oak = useOak();
  const w = TABLE.x1 - TABLE.x0, d = TABLE.z1 - TABLE.z0;
  const cx = (TABLE.x0 + TABLE.x1) / 2, cz = (TABLE.z0 + TABLE.z1) / 2;
  return (
    <>
      <primitive attach="background" object={sky} />
      <hemisphereLight args={["#cfeeff", "#e9c79a", 0.75]} />
      {/* warm daylight key from front-left above, soft shadows */}
      <directionalLight
        position={[-0.9, 2.4, 1.3]}
        intensity={2.3}
        color="#fff3e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.01}
        shadow-camera-left={-1.2}
        shadow-camera-right={1.2}
        shadow-camera-top={1.2}
        shadow-camera-bottom={-1.2}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
      />
      {/* cool sky fill from behind-right (matches the blue backdrop bounce) */}
      <directionalLight position={[1.4, 1.6, -1.8]} intensity={0.8} color="#9fdcff" />
      <directionalLight position={[0.5, 1.2, 2.4]} intensity={0.45} color="#ffe7cc" />
      {/* table top + thick edge */}
      <mesh position={[cx, TOP - 0.025, cz]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshStandardMaterial color="#ffffff" map={oak} roughness={0.5} />
      </mesh>
      {[[TABLE.x0 + 0.06, TABLE.z0 + 0.06], [TABLE.x1 - 0.06, TABLE.z0 + 0.06], [TABLE.x0 + 0.06, TABLE.z1 - 0.06], [TABLE.x1 - 0.06, TABLE.z1 - 0.06]].map(([x, z], i) => (
        <B key={i} s={[0.05, TOP - 0.05, 0.05]} p={[x, (TOP - 0.05) / 2, z]} c="#b07d4b" />
      ))}
      {/* floor far below reads as a soft warm ground in low shots */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#e3c9a6" roughness={0.95} />
      </mesh>
    </>
  );
};

/** stool under the seated folder */
export const Stool: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <B s={[0.42, 0.05, 0.42]} p={[0, 0.555, 0]} c="#f4f1ea" rough={0.5} />
    {[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z], i) => (
      <B key={i} s={[0.035, 0.53, 0.035]} p={[x, 0.265, z]} c="#c9a477" />
    ))}
  </group>
);

/* ---------------- glowing guide lines (drawn on top, follow the cloth) ---------------- */
/** a polyline of world points as glowing box segments; `draw` 0..1 grows it from the first point */
export const GlowPath: React.FC<{ pts: Vec3[]; color: string; o: number; w?: number; draw?: number; core?: string }> = ({ pts, color, o, w = 0.006, draw = 1, core }) => {
  if (o <= 0.01 || draw <= 0.001 || pts.length < 2) return null;
  const seg: [THREE.Vector3, THREE.Vector3][] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += new THREE.Vector3(...pts[i]).distanceTo(new THREE.Vector3(...pts[i - 1]));
  let left = total * draw;
  for (let i = 1; i < pts.length && left > 1e-5; i++) {
    const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]);
    const l = a.distanceTo(b);
    if (l < 1e-6) continue;
    const e = l <= left ? b : a.clone().lerp(b, left / l);
    seg.push([a, e]);
    left -= l;
  }
  const up = new THREE.Vector3(0, 1, 0);
  return (
    <>
      {seg.map(([a, b], k) => {
        const d = b.clone().sub(a);
        const len = d.length();
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
        void up;
        return (
          <group key={k} position={mid} quaternion={q}>
            <mesh renderOrder={12}>
              <boxGeometry args={[len + w * 0.5, w * 0.7, w]} />
              <meshBasicMaterial color={core ?? color} transparent opacity={o} depthTest={false} toneMapped={false} />
            </mesh>
            <mesh renderOrder={11}>
              <boxGeometry args={[len + w * 2.5, w * 0.4, w * 3.2]} />
              <meshBasicMaterial color={color} transparent opacity={o * 0.28} depthTest={false} toneMapped={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

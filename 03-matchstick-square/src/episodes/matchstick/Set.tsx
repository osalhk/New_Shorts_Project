import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../lib/types";
import { BG, LM, TABLE, TOP, W, type MatchPose } from "./layout";

/* ---------------- materials ---------------- */
/** procedural walnut grain (canvas texture, deterministic) */
const useWalnut = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext("2d")!;
    g.fillStyle = "#4a2c1b";
    g.fillRect(0, 0, 1024, 1024);
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 220; i++) {
      const y = r() * 1024, a = 0.04 + r() * 0.1, w = 1 + r() * 4;
      g.strokeStyle = r() > 0.5 ? `rgba(30,16,9,${a})` : `rgba(120,74,44,${a})`;
      g.lineWidth = w;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 32) {
        const yy = y + Math.sin(x * 0.006 + i) * 10 + Math.sin(x * 0.019 + i * 2.3) * 3;
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

const B: React.FC<{ s: Vec3; p: Vec3; c: string; rough?: number; map?: THREE.Texture }> = ({ s, p, c, rough = 0.8, map }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} map={map} />
  </mesh>
);

/* ---------------- room + table ---------------- */
export const Room: React.FC = () => {
  const walnut = useWalnut();
  const w = TABLE.x1 - TABLE.x0, d = TABLE.z1 - TABLE.z0;
  const cx = (TABLE.x0 + TABLE.x1) / 2, cz = (TABLE.z0 + TABLE.z1) / 2;
  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 3.5, 9]} />
      <hemisphereLight args={["#ffe9cc", "#10202a", 0.35]} />
      {/* warm pendant key straight above the puzzle */}
      <spotLight position={[0.05, 1.75, 0.05]} angle={0.62} penumbra={0.75} intensity={9} distance={4} decay={1.6} color="#ffd9a6" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} target-position={[0, TOP, 0]} />
      {/* cool teal rim from behind the cast */}
      <directionalLight position={[-1.6, 2.2, -2.6]} intensity={0.9} color="#7fd6d0" />
      {/* soft fill from the camera side */}
      <directionalLight position={[0.8, 1.6, 2.4]} intensity={0.35} color="#ffe2c0" />
      {/* pendant lamp */}
      <group position={[0.05, 1.75, 0.05]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 1, 6]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <mesh>
          <coneGeometry args={[0.2, 0.16, 32, 1, true]} />
          <meshStandardMaterial color="#1d3b3a" roughness={0.5} metalness={0.3} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <sphereGeometry args={[0.045, 16, 12]} />
          <meshBasicMaterial color="#fff1d6" />
        </mesh>
      </group>
      {/* floor + back wall */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#152027" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, -2.2]} receiveShadow>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#173339" roughness={0.95} />
      </mesh>
      {/* table */}
      <mesh position={[cx, TOP - 0.02, cz]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.04, d]} />
        <meshStandardMaterial color="#ffffff" map={walnut} roughness={0.55} />
      </mesh>
      {[[TABLE.x0 + 0.05, TABLE.z0 + 0.05], [TABLE.x1 - 0.05, TABLE.z0 + 0.05], [TABLE.x0 + 0.05, TABLE.z1 - 0.05], [TABLE.x1 - 0.05, TABLE.z1 - 0.05]].map(([x, z], i) => (
        <B key={i} s={[0.05, TOP - 0.04, 0.05]} p={[x, (TOP - 0.04) / 2, z]} c="#2e1a10" />
      ))}
    </>
  );
};

/** simple stool under a seated character */
export const Stool: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <B s={[0.42, 0.05, 0.42]} p={[0, 0.555, 0]} c="#2a3036" rough={0.6} />
    {[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z], i) => (
      <B key={i} s={[0.035, 0.53, 0.035]} p={[x, 0.265, z]} c="#1c2126" />
    ))}
  </group>
);

/* ---------------- matchstick ---------------- */
const WOOD = "#e9cf9c";
export const Match: React.FC<{ pose: MatchPose; glowInner?: number }> = ({ pose, glowInner = 0 }) => {
  const L = LM;
  return (
    <group position={pose.pos} rotation={[0, pose.yaw, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[L - 0.02, W, W]} />
        <meshStandardMaterial color={WOOD} roughness={0.85} />
      </mesh>
      {/* square-cut inner end (left) */}
      <mesh position={[-L / 2 + 0.01, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.02, W, W]} />
        <meshStandardMaterial color={glowInner > 0 ? "#ffd36b" : "#d9bb85"} emissive="#ffb21a" emissiveIntensity={glowInner * 1.2} roughness={0.8} />
      </mesh>
      {/* head at +x */}
      <mesh position={[L / 2 - 0.004, 0.001, 0]} scale={[1.45, 1.12, 1.12]} castShadow>
        <sphereGeometry args={[W * 0.62, 20, 14]} />
        <meshStandardMaterial color="#8e1d1d" roughness={0.6} />
      </mesh>
    </group>
  );
};

/* ---------------- overlay lines (drawn on top of the scene) ---------------- */
/** glowing line from a to b in the table plane; `draw` 0..1 grows it from a */
export const Line: React.FC<{ a: Vec3; b: Vec3; color: string; o: number; w?: number; draw?: number }> = ({ a, b, color, o, w = 0.006, draw = 1 }) => {
  if (o <= 0.01 || draw <= 0.001) return null;
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const d = Bv.clone().sub(A);
  const len = d.length() * draw;
  const mid = A.clone().add(d.clone().normalize().multiplyScalar(len / 2));
  const yaw = Math.atan2(-d.z, d.x);
  return (
    <group position={mid} rotation={[0, yaw, 0]}>
      <mesh renderOrder={10}>
        <boxGeometry args={[len + w, w * 0.6, w]} />
        <meshBasicMaterial color={color} transparent opacity={o} depthTest={false} toneMapped={false} />
      </mesh>
      <mesh renderOrder={9}>
        <boxGeometry args={[len + w * 3, w * 0.3, w * 3]} />
        <meshBasicMaterial color={color} transparent opacity={o * 0.25} depthTest={false} toneMapped={false} />
      </mesh>
    </group>
  );
};
/** dashed version of Line */
export const Dashed: React.FC<{ a: Vec3; b: Vec3; color: string; o: number; w?: number; dash?: number; draw?: number }> = ({ a, b, color, o, w = 0.005, dash = 0.022, draw = 1 }) => {
  if (o <= 0.01) return null;
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const total = A.distanceTo(Bv) * draw;
  const dir = Bv.clone().sub(A).normalize();
  const segs: React.ReactNode[] = [];
  for (let s = 0, k = 0; s < total; s += dash * 2, k++) {
    const e = Math.min(total, s + dash);
    const p0 = A.clone().add(dir.clone().multiplyScalar(s)), p1 = A.clone().add(dir.clone().multiplyScalar(e));
    segs.push(<Line key={k} a={[p0.x, p0.y, p0.z]} b={[p1.x, p1.y, p1.z]} color={color} o={o} w={w} />);
  }
  return <>{segs}</>;
};

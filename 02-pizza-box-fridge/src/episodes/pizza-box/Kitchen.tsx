import React from "react";
import { BG, COUNTER, FRIDGE, GAP, SHELF_Y } from "./layout";

/** Plain rounded-ish box helper (cheap: standard material, shadows). */
const B: React.FC<{ s: [number, number, number]; p: [number, number, number]; c: string; r?: number; rough?: number; e?: string; ei?: number; o?: number }> = ({ s, p, c, rough = 0.7, e, ei = 0, o }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} emissive={e ?? "#000"} emissiveIntensity={ei} transparent={o !== undefined} opacity={o ?? 1} />
  </mesh>
);
const Cyl: React.FC<{ r: number; h: number; p: [number, number, number]; c: string; r2?: number; rough?: number }> = ({ r, h, p, c, r2, rough = 0.5 }) => (
  <mesh position={p} castShadow receiveShadow>
    <cylinderGeometry args={[r2 ?? r, r, h, 24]} />
    <meshStandardMaterial color={c} roughness={rough} />
  </mesh>
);

/** Fridge in its own local frame (front = +z), door hinged on the right. `wob` jiggles the shelf items (bump). */
export const Fridge: React.FC<{ door: number; wob: number }> = ({ door, wob }) => {
  const { w, h, d } = FRIDGE;
  const t = 0.04;
  const W = "#e9eef2";
  const IN = "#f6f9fb";
  const j = (k: number) => Math.sin(wob * 40 + k) * 0.012 * wob;
  const shelf = (y: number) => (
    <mesh position={[0, y - 0.006, -0.01]} receiveShadow castShadow>
      <boxGeometry args={[w - 2 * t, 0.012, d - 0.08]} />
      <meshPhysicalMaterial color="#dff3ff" roughness={0.1} transmission={0} transparent opacity={0.75} />
    </mesh>
  );
  return (
    <group position={FRIDGE.pos} rotation={[0, FRIDGE.yaw, 0]}>
      {/* shell */}
      <B s={[w, h, t]} p={[0, h / 2, -d / 2 + t / 2]} c={IN} />
      <B s={[t, h, d]} p={[-w / 2 + t / 2, h / 2, 0]} c={W} rough={0.35} />
      <B s={[t, h, d]} p={[w / 2 - t / 2, h / 2, 0]} c={W} rough={0.35} />
      <B s={[w, t, d]} p={[0, h - t / 2, 0]} c={W} rough={0.35} />
      <B s={[w, 0.1, d]} p={[0, 0.05, 0]} c={W} rough={0.35} />
      <B s={[w - 0.12, 0.08, 0.02]} p={[0, 0.05, d / 2 + 0.005]} c="#9aa6b0" />
      {/* interior light */}
      <pointLight position={[0, h - 0.18, 0.05]} intensity={0.9} distance={1.6} decay={2} color="#eaf6ff" />
      <B s={[0.3, 0.02, 0.06]} p={[0, h - t - 0.012, -0.1]} c="#fff" e="#fff" ei={1.4} />
      {[0.62, SHELF_Y, 1.38].map((y) => (
        <React.Fragment key={y}>{shelf(y)}</React.Fragment>
      ))}
      {/* middle shelf: crowded — only a GAP-wide hole in the middle */}
      <group position={[0, SHELF_Y, 0]}>
        <group position={[-w / 2 + t + 0.075 + j(1), 0, 0.02]}>
          <B s={[0.13, 0.26, 0.13]} p={[0, 0.13, 0]} c="#f4f4f0" />
          <B s={[0.13, 0.08, 0.131]} p={[0, 0.17, 0]} c="#3d8fd6" />
          <Cyl r={0.025} h={0.04} p={[0.03, 0.28, 0]} c="#3d8fd6" />
        </group>
        <group position={[-w / 2 + t + 0.06 + j(2), 0, -0.18]}>
          <Cyl r={0.05} h={0.22} p={[0, 0.11, 0]} c="#c8452f" />
        </group>
        <group position={[GAP / 2 + 0.08 + j(3), 0, 0.03]}>
          <Cyl r={0.08} r2={0.085} h={0.16} p={[0, 0.08, 0]} c="#e0a33a" rough={0.3} />
          <Cyl r={0.087} h={0.02} p={[0, 0.17, 0]} c="#3a3f45" />
        </group>
        <group position={[GAP / 2 + 0.07 + j(4), 0, -0.17]}>
          <B s={[0.12, 0.12, 0.14]} p={[0, 0.06, 0]} c="#7cbf5a" />
        </group>
      </group>
      {/* other shelves for life */}
      <group position={[0, 1.38, 0]}>
        <Cyl r={0.06} h={0.2} p={[-0.2, 0.1, -0.05]} c="#f1d7a8" />
        <Cyl r={0.045} h={0.26} p={[-0.06, 0.13, -0.12]} c="#5a8f3c" rough={0.2} />
        <B s={[0.22, 0.1, 0.16]} p={[0.17, 0.05, 0]} c="#e4e9ec" />
      </group>
      <group position={[0, 0.62, 0]}>
        <B s={[0.3, 0.16, 0.22]} p={[-0.13, 0.08, 0]} c="#d4e7f2" o={0.85} />
        <Cyl r={0.07} h={0.12} p={[0.18, 0.06, 0.02]} c="#b6463a" />
      </group>
      {/* door: hinge on the right front edge, swings out to the right */}
      <group position={[w / 2, 0, d / 2]} rotation={[0, door * 2.5, 0]}>
        <B s={[w, h, 0.07]} p={[-w / 2, h / 2, 0.035]} c={W} rough={0.3} />
        <B s={[w - 0.08, h - 0.12, 0.02]} p={[-w / 2, h / 2, -0.01]} c={IN} />
        <B s={[0.03, 0.5, 0.04]} p={[-w + 0.06, 1.1, 0.1]} c="#b8c2ca" rough={0.2} />
        {[0.5, 0.95, 1.4].map((y) => (
          <B key={y} s={[w - 0.14, 0.08, 0.08]} p={[-w / 2, y, -0.05]} c="#dfe9f0" o={0.9} />
        ))}
      </group>
    </group>
  );
};

export const Kitchen: React.FC<{ door: number; wob: number }> = ({ door, wob }) => {
  const { x0, x1, z0, z1, top } = COUNTER;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 6, 14]} />
      <hemisphereLight args={["#fff4e2", "#26323e", 0.6]} />
      <directionalLight
        position={[1.6, 4.2, 3.2]}
        intensity={2.3}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-2}
        shadow-camera-right={2.5}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-0.6}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
      />
      <directionalLight position={[-1, 2.6, -3]} intensity={1.2} color="#cfe3ff" />
      <pointLight position={[0, 2.3, 0.2]} intensity={1.4} distance={3.5} decay={2} color="#ffd59a" />

      {/* floor + back wall + tiled splash */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#5b4636" roughness={0.9} />
      </mesh>
      <mesh position={[0, 4, -1.35]} receiveShadow>
        <planeGeometry args={[30, 10]} />
        <meshStandardMaterial color="#2f4a5c" roughness={1} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-1.6 + i * 0.6, 1.5, -1.34]}>
          <planeGeometry args={[0.02, 1.0]} />
          <meshBasicMaterial color="#3d5a6d" />
        </mesh>
      ))}
      {/* upper cabinets (depth cue) */}
      <B s={[1.5, 0.7, 0.36]} p={[-0.3, 2.15, -1.16]} c="#e8dccb" />
      <B s={[0.02, 0.62, 0.01]} p={[-0.3, 2.15, -0.975]} c="#c9bba6" />

      {/* counter: cabinet + butcher-block top */}
      <B s={[x1 - x0, top - 0.06, z1 - z0 - 0.06]} p={[cx, (top - 0.06) / 2, cz - 0.03]} c="#ede3d3" />
      <B s={[x1 - x0 - 0.06, 0.02, 0.012]} p={[cx, top - 0.22, z1 - 0.055]} c="#c8b9a2" />
      <mesh position={[cx, top - 0.03, cz]} castShadow receiveShadow>
        <boxGeometry args={[x1 - x0 + 0.04, 0.06, z1 - z0 + 0.04]} />
        <meshPhysicalMaterial color="#c58d58" roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.4} />
      </mesh>
      {/* a few counter props for scale */}
      <Cyl r={0.055} h={0.12} p={[-0.6, top + 0.06, -0.22]} c="#f2ece2" rough={0.3} />
      <B s={[0.26, 0.015, 0.18]} p={[0.38, top + 0.008, -0.24]} c="#7a5434" />

      <Fridge door={door} wob={wob} />
    </>
  );
};

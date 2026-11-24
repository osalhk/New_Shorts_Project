import React, { useMemo } from "react";
import * as THREE from "three";
import { lerp, seeded } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { CELLAR, COURT, FARM, FIRE, RIVER, STUMP, STUMP_TOP, VAULT } from "./layout";
import { B, Campfire, Flames, Glow, Pine, Snow } from "./Props";

const add = (o: Vec3, p: Vec3): Vec3 => [o[0] + p[0], o[1] + p[1], o[2] + p[2]];
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

const useChecker = (a: string, b: string, n = 16) =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    const s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? a : b;
      g.fillRect(i * s, j * s, s, s);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }, [a, b, n]);

const useBrick = (base: string, mortar: string) =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = mortar;
    g.fillRect(0, 0, 512, 512);
    const r = seeded(base);
    for (let row = 0; row < 16; row++)
      for (let k = -1; k < 9; k++) {
        const x = k * 64 + (row % 2) * 32;
        const l = 0.85 + r() * 0.3;
        g.fillStyle = "#" + new THREE.Color(base).multiplyScalar(l).getHexString();
        g.fillRect(x + 2, row * 32 + 2, 60, 28);
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }, [base, mortar]);

/* ================= FARM (snowy, night ↔ day) ================= */
/** day: 0 = night (moon, warm windows, campfire key), 1 = cold bright snowy day */
export const Farm: React.FC<{ g: number; day: number; snow: number }> = ({ g, day, snow }) => {
  const O = FARM;
  const sky = mixC("#0d1a3a", "#9cc3e6", day);
  return (
    <group>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, 9, 26]} />
      <hemisphereLight args={[mixC("#3a5a9a", "#e8f2ff", day), mixC("#0a1020", "#c8d4e0", day), lerp(0.55, 1.1, day)]} />
      <directionalLight position={add(O, [-4, 7, 5])} intensity={lerp(0.9, 2.2, day)} color={mixC("#9db8ff", "#fff4e0", day)} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      {/* ground: snow */}
      <mesh position={add(O, [0, 0, 0])} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={"#e9f0f7"} roughness={0.95} />
      </mesh>
      {/* moon */}
      <mesh position={add(O, [-3.5, 7.5, -14])}>
        <sphereGeometry args={[0.7, 24, 16]} />
        <meshBasicMaterial color={"#fff8dc"} toneMapped={false} transparent opacity={1 - day} />
      </mesh>
      {/* farmhouse (log cabin), behind the action */}
      <group position={add(O, [-1.6, 0, -3.2])}>
        <B s={[3.2, 1.8, 2.2]} p={[0, 0.9, 0]} c={"#7a4a2a"} />
        {[0.2, 0.6, 1.0, 1.4].map((y) => <B key={y} s={[3.25, 0.06, 2.25]} p={[0, y, 0]} c={"#5a321c"} />)}
        <group position={[0, 1.8, 0]}>
          <B s={[3.5, 0.18, 1.5]} p={[0, 0.45, 0.6]} r={[0.6, 0, 0]} c={"#eef4fb"} />
          <B s={[3.5, 0.18, 1.5]} p={[0, 0.45, -0.6]} r={[-0.6, 0, 0]} c={"#eef4fb"} />
        </group>
        <B s={[0.6, 1.1, 0.05]} p={[0.6, 0.55, 1.11]} c={"#4a2814"} />
        {[-0.8, 1.35].map((x) => (
          <group key={x} position={[x, 1.0, 1.11]}>
            <Glow s={[0.5, 0.45, 0.02]} c={mixC("#ffc46a", "#7a8a9a", day)} />
            <B s={[0.05, 0.5, 0.03]} p={[0, 0, 0.01]} c={"#3a2414"} />
            <B s={[0.55, 0.05, 0.03]} p={[0, 0, 0.01]} c={"#3a2414"} />
          </group>
        ))}
        {day < 0.9 ? <pointLight position={[0, 1.0, 1.8]} intensity={1.2 * (1 - day)} distance={5} color={"#ffb25a"} /> : null}
        <B s={[0.35, 0.9, 0.35]} p={[1.1, 2.5, -0.3]} c={"#6a6a70"} />
      </group>
      {/* fence */}
      {Array.from({ length: 14 }, (_, i) => (
        <B key={i} s={[0.09, 0.8, 0.09]} p={add(O, [-4 + i * 0.6, 0.4, -1.4])} c={"#6a4428"} />
      ))}
      <B s={[8, 0.07, 0.05]} p={add(O, [-0.1, 0.6, -1.4])} c={"#6a4428"} />
      <B s={[8, 0.07, 0.05]} p={add(O, [-0.1, 0.3, -1.4])} c={"#6a4428"} />
      {/* pines */}
      {([[-4.5, -4, 1.4], [3.8, -4.5, 1.6], [4.6, -2, 1.1], [-5.2, -1, 1.2], [2.4, -6.5, 1.8], [-3, -7, 1.7], [5.5, 1.5, 1.3], [-5.5, 2.5, 1.2]] as [number, number, number][]).map(([x, z, s], i) => (
        <Pine key={i} p={add(O, [x, 0, z])} s={s} />
      ))}
      {/* chopping stump */}
      <group position={add(O, STUMP)}>
        <B s={[0.5, STUMP_TOP, 0.5]} p={[0, STUMP_TOP / 2, 0]} c={"#6a4428"} />
        <B s={[0.46, 0.02, 0.46]} p={[0, STUMP_TOP + 0.005, 0]} c={"#d8b47c"} />
        <B s={[0.12, 0.12, 0.12]} p={[0.32, 0.06, 0.1]} c={"#6a4428"} />
      </group>
      <Campfire g={g} p={add(O, FIRE)} s={1.4} />
      {snow > 0.01 ? <Snow g={g} c={add(O, [0, 0, 0.5])} size={[9, 5, 8]} n={700} o={0.85 * snow} /> : null}
    </group>
  );
};

/* ================= COURT ================= */
export const COURT_BENCH_TOP = 1.25;
export const Court: React.FC<{ g: number }> = () => {
  const O = COURT;
  const floor = useChecker("#2f7d4a", "#e8e0c8", 14);
  const wall = useBrick("#c9b48a", "#a8956c");
  return (
    <group>
      <color attach="background" args={["#2a1d16"]} />
      <fog attach="fog" args={["#2a1d16", 10, 24]} />
      <hemisphereLight args={["#ffe9cc", "#3a2a1a", 0.8]} />
      {/* daylight through the window behind the judge */}
      <directionalLight position={add(O, [1.5, 5, -6])} intensity={1.6} color={"#fff1d6"} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <directionalLight position={add(O, [-2, 3, 6])} intensity={0.7} color={"#ffd9a6"} />
      <mesh position={add(O, [0, 0, 0])} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial map={floor} roughness={0.6} />
      </mesh>
      {/* back wall with the lattice window */}
      <mesh position={add(O, [0, 3, -3.2])} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      <group position={add(O, [0, 2.45, -3.15])}>
        <Glow s={[1.8, 2.1, 0.02]} c={"#fff6df"} />
        {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => <B key={`v${x}`} s={[0.03, 2.1, 0.04]} p={[x, 0, 0.02]} r={[0, 0, 0.5]} c={"#3a2414"} shadow={false} />)}
        {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => <B key={`w${x}`} s={[0.03, 2.1, 0.04]} p={[x, 0, 0.02]} r={[0, 0, -0.5]} c={"#3a2414"} shadow={false} />)}
        <B s={[2.0, 0.12, 0.1]} p={[0, 1.1, 0.04]} c={"#5a321c"} />
        <B s={[2.0, 0.12, 0.1]} p={[0, -1.1, 0.04]} c={"#5a321c"} />
        {/* red curtains */}
        <B s={[0.5, 2.5, 0.12]} p={[-1.25, -0.05, 0.08]} c={"#a8202a"} />
        <B s={[0.5, 2.5, 0.12]} p={[1.25, -0.05, 0.08]} c={"#a8202a"} />
      </group>
      {/* side walls */}
      <mesh position={add(O, [-5, 3, 0])} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      <mesh position={add(O, [5, 3, 0])} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      {/* judge's bench (the judge stands behind it on a dais) */}
      <group position={add(O, [0, 0, -2.0])}>
        <B s={[2.6, 0.3, 1.2]} p={[0, 0.15, -0.3]} c={"#4a2814"} />
        <B s={[2.4, COURT_BENCH_TOP, 0.5]} p={[0, COURT_BENCH_TOP / 2, 0.35]} c={"#5a321c"} />
        <B s={[2.5, 0.08, 0.62]} p={[0, COURT_BENCH_TOP + 0.04, 0.35]} c={"#3a2414"} />
        <B s={[0.7, 0.5, 0.03]} p={[0, 0.7, 0.61]} c={"#c9a23a"} rough={0.4} metal={0.5} />
        <B s={[0.25, 0.06, 0.25]} p={[0.75, COURT_BENCH_TOP + 0.11, 0.35]} c={"#3a2414"} />
      </group>
      {/* crowd benches left + right */}
      {[-1, 1].map((sd) =>
        [0, 1].map((r) => (
          <group key={`${sd}${r}`} position={add(O, [sd * 2.7, 0, -0.4 + r * 1.3])}>
            <B s={[2.2, 0.08, 0.4]} p={[0, 0.5, 0]} c={"#6a4428"} />
            <B s={[2.2, 0.5, 0.06]} p={[0, 0.78, -0.2]} c={"#6a4428"} />
            <B s={[0.08, 0.5, 0.35]} p={[-1.0, 0.25, 0]} c={"#5a321c"} />
            <B s={[0.08, 0.5, 0.35]} p={[1.0, 0.25, 0]} c={"#5a321c"} />
          </group>
        )),
      )}
      {/* banners */}
      {[-3, 3].map((x) => (
        <group key={x} position={add(O, [x, 3.2, -3.1])}>
          <B s={[0.8, 1.4, 0.04]} c={"#2a4a8a"} />
          <B s={[0.3, 0.3, 0.05]} p={[0, 0.1, 0.01]} c={"#e0b64a"} />
        </group>
      ))}
    </group>
  );
};

/* ================= VAULT (the king's treasury) ================= */
export const Vault: React.FC<{ g: number }> = ({ g }) => {
  const O = VAULT;
  const wall = useBrick("#8a7a66", "#5a4e40");
  const sticks = useMemo(() => {
    const r = seeded("vault");
    const out: { p: Vec3; r: number; l: number; c: string }[] = [];
    for (const sd of [-1, 1])
      for (let bay = 0; bay < 6; bay++)
        for (let shelf = 0; shelf < 5; shelf++)
          for (let k = 0; k < 9; k++) {
            if (r() < 0.12) continue;
            out.push({
              p: [sd * 1.25 + (r() - 0.5) * 0.25, 0.42 + shelf * 0.52 + 0.04 + r() * 0.03, -bay * 1.4 + (k - 4) * 0.13],
              r: (r() - 0.5) * 0.3,
              l: 0.34 + r() * 0.12,
              c: ["#e2c48c", "#d4b47a", "#c9a46a", "#e8d2a0"][Math.floor(r() * 4)],
            });
          }
    return out;
  }, []);
  return (
    <group>
      <color attach="background" args={["#1a120c"]} />
      <fog attach="fog" args={["#1a120c", 4, 13]} />
      <hemisphereLight args={["#ffe0b0", "#2a1a10", 1.2]} />
      <directionalLight position={add(O, [0.5, 4, 3])} intensity={1.1} color={"#ffd9a6"} />
      <mesh position={add(O, [0, 0, -3])} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 14]} />
        <meshStandardMaterial color={"#6a5a48"} roughness={0.9} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={add(O, [sd * 1.75, 2, -3])} rotation={[0, -sd * Math.PI / 2, 0]}>
          <planeGeometry args={[14, 4]} />
          <meshStandardMaterial map={wall} roughness={0.9} />
        </mesh>
      ))}
      {/* shelves */}
      {[-1, 1].map((sd) =>
        [0, 1, 2, 3, 4, 5].map((bay) => (
          <group key={`${sd}${bay}`} position={add(O, [sd * 1.25, 0, -bay * 1.4])}>
            {[0, 1, 2, 3, 4].map((s) => <B key={s} s={[0.55, 0.05, 1.3]} p={[0, 0.42 + s * 0.52, 0]} c={"#5a321c"} />)}
            <B s={[0.55, 2.8, 0.06]} p={[0, 1.4, 0.67]} c={"#4a2814"} />
          </group>
        )),
      )}
      {sticks.map((s, i) => (
        <mesh key={i} position={add(O, s.p)} rotation={[0, 0, Math.PI / 2 + s.r]} castShadow>
          <boxGeometry args={[0.05, s.l, 0.04]} />
          <meshStandardMaterial color={s.c} roughness={0.8} />
        </mesh>
      ))}
      {/* candles down the aisle */}
      {[0, 1, 2, 3].map((k) => (
        <group key={k} position={add(O, [k % 2 ? 0.85 : -0.85, 1.5, -0.7 - k * 1.8])}>
          <B s={[0.05, 0.16, 0.05]} c={"#f1e6cf"} />
          <group position={[0, 0.08, 0]} scale={0.25}>
            <Flames g={g} light={0} seed={k} />
          </group>
          <pointLight position={[0, 0.2, 0.2]} intensity={1.6} distance={4} decay={1.5} color={"#ffb25a"} />
        </group>
      ))}
      {/* the chest */}
      <group position={add(O, [0, 0, -0.3])}>
        <B s={[0.8, 0.45, 0.5]} p={[0, 0.225, 0]} c={"#6a3a1c"} />
        <B s={[0.82, 0.06, 0.52]} p={[0, 0.2, 0]} c={"#c9a23a"} rough={0.4} metal={0.6} />
        <group position={[0, 0.45, -0.25]} rotation={[-1.1, 0, 0]}>
          <B s={[0.8, 0.08, 0.5]} p={[0, 0.04, 0.25]} c={"#6a3a1c"} />
        </group>
        {[0, 1, 2, 3, 4].map((k) => <B key={k} s={[0.05, 0.38, 0.04]} p={[-0.25 + k * 0.12, 0.5, 0.05 * (k % 2)]} r={[0.3, 0, 0.4 - k * 0.2]} c={"#e2c48c"} />)}
      </group>
    </group>
  );
};

/* ================= CELLAR (the stoves under Parliament) ================= */
/** roar 0..1 = furnace flare after the sticks go in */
export const Cellar: React.FC<{ g: number; roar: number }> = ({ g, roar }) => {
  const O = CELLAR;
  const brick = useBrick("#a0472c", "#4a2418");
  return (
    <group>
      <color attach="background" args={["#140a06"]} />
      <fog attach="fog" args={["#140a06", 4, 12]} />
      <hemisphereLight args={["#ffb27a", "#1a0a04", 0.35 + roar * 0.3]} />
      <mesh position={add(O, [0, 0, -1])} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 10]} />
        <meshStandardMaterial color={mixC("#5a4a40", "#8a3a20", roar)} roughness={0.9} emissive={"#ff4a1a"} emissiveIntensity={roar * 0.12} />
      </mesh>
      {/* brick barrel vault: walls + arch segments */}
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (i / 8);
        return (
          <mesh key={i} position={add(O, [Math.cos(a) * 2.2, 1.5 + Math.sin(a) * 1.6, -1])} rotation={[0, 0, a + Math.PI / 2]} receiveShadow>
            <boxGeometry args={[1.2, 0.2, 10]} />
            <meshStandardMaterial map={brick} roughness={0.9} />
          </mesh>
        );
      })}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={add(O, [sd * 2.25, 0.8, -1])} rotation={[0, -sd * Math.PI / 2, 0]}>
          <planeGeometry args={[10, 1.6]} />
          <meshStandardMaterial map={brick} roughness={0.9} />
        </mesh>
      ))}
      {/* two iron stoves along the back */}
      {[-0.75, 0.75].map((x, k) => (
        <group key={x} position={add(O, [x, 0, -2.2])}>
          <B s={[1.0, 1.1, 0.9]} p={[0, 0.55, 0]} c={"#2a2a2e"} rough={0.5} metal={0.6} />
          <B s={[0.2, 2.6, 0.2]} p={[0, 2.2, -0.2]} c={"#2a2a2e"} rough={0.5} metal={0.6} />
          <Glow s={[0.5, 0.4, 0.02]} p={[0, 0.55, 0.46]} c={mixC("#ff7a1a", "#ffe08a", roar)} />
          <group position={[0, 0.4, 0.5]} scale={0.6 + roar * 1.1}>
            <Flames g={g} light={2 + roar * 6} seed={k * 3} />
          </group>
          {/* open door */}
          <B s={[0.04, 0.42, 0.5]} p={[-0.27, 0.55, 0.7]} c={"#1d1d22"} rough={0.5} metal={0.6} />
        </group>
      ))}
      {/* the pile of old tally sticks */}
      {Array.from({ length: 26 }, (_, i) => {
        const r = seeded(`pile${i}`);
        return <B key={i} s={[0.05, 0.4, 0.04]} p={add(O, [0.9 + (r() - 0.5) * 0.7, 0.05 + r() * 0.25, -0.5 + (r() - 0.5) * 0.6])} r={[Math.PI / 2 + (r() - 0.5) * 0.4, 0, r() * 3]} c={["#e2c48c", "#d4b47a", "#c9a46a"][i % 3]} />;
      })}
    </group>
  );
};

/* ================= RIVER: Parliament on fire, night ================= */
/** blaze 0..1 = fire size on the building */
export const River: React.FC<{ g: number; blaze: number }> = ({ g, blaze }) => {
  const O = RIVER;
  const towers = useMemo(() => {
    const r = seeded("towers");
    return Array.from({ length: 13 }, (_, i) => ({ x: -6 + i, h: 1.4 + r() * 1.2, w: 0.5 + r() * 0.2 }));
  }, []);
  return (
    <group>
      <color attach="background" args={[mixC("#0b1230", "#2a0e10", blaze * 0.6)]} />
      <fog attach="fog" args={[mixC("#0b1230", "#2a0e10", blaze * 0.6), 12, 34]} />
      <hemisphereLight args={["#5a6aa8", "#0a0a14", 0.45]} />
      <directionalLight position={add(O, [3, 6, 8])} intensity={0.5} color={"#9db8ff"} />
      <pointLight position={add(O, [0, 4, -7])} intensity={10 + blaze * 50} distance={30} decay={1.3} color={"#ff7a2a"} />
      {/* water + embankment */}
      <mesh position={add(O, [0, -0.3, -4])} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 10]} />
        <meshStandardMaterial color={"#10203a"} roughness={0.25} metalness={0.4} emissive={"#ff5a1a"} emissiveIntensity={blaze * 0.15} />
      </mesh>
      <mesh position={add(O, [0, 0, 2.5])} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 5]} />
        <meshStandardMaterial color={"#4a4a52"} roughness={0.9} />
      </mesh>
      <B s={[40, 0.4, 0.3]} p={add(O, [0, 0.2, 0.1])} c={"#5a5a62"} />
      {/* Parliament: long gothic block, towers, lit windows, fire on the roof */}
      <group position={add(O, [0, 0, -9.5])}>
        <B s={[13, 2.2, 1.6]} p={[0, 1.1, 0]} c={"#4a4236"} />
        {towers.map((t, i) => (
          <group key={i} position={[t.x, 0, 0.3]}>
            <B s={[t.w, 2.2 + t.h, t.w]} p={[0, (2.2 + t.h) / 2, 0]} c={"#544a3c"} />
            <mesh position={[0, 2.2 + t.h + 0.3, 0]}>
              <coneGeometry args={[t.w * 0.7, 0.6, 4]} />
              <meshStandardMaterial color={"#5a5040"} />
            </mesh>
          </group>
        ))}
        <B s={[1.1, 5.5, 1.1]} p={[5.2, 2.75, 0.4]} c={"#544a3c"} />
        <B s={[0.9, 0.9, 0.05]} p={[5.2, 4.6, 0.96]} c={"#f1e6cf"} />
        {Array.from({ length: 24 }, (_, i) => (
          <Glow key={i} s={[0.16, 0.36, 0.02]} p={[-5.8 + i * 0.5, 1.0 + (i % 2) * 0.7, 0.82]} c={blaze > 0.3 && i % 3 !== 1 ? "#ffb347" : "#ffd88a"} o={0.6 + blaze * 0.4} />
        ))}
        {/* flames along the roof grow with blaze */}
        {Array.from({ length: 11 }, (_, i) => (
          <group key={`f${i}`} position={[-5 + i, 2.2 + (towers[i + 1]?.h ?? 0) * 0.9, 0.5]} scale={(0.4 + blaze * (3.2 + (i % 3) * 1.2)) * (blaze > 0.02 ? 1 : 0)}>
            <Flames g={g} light={0} seed={i * 1.7} />
          </group>
        ))}
        {/* smoke columns */}
        {blaze > 0.2
          ? Array.from({ length: 5 }, (_, i) => (
              <mesh key={`s${i}`} position={[-4 + i * 2, 4 + ((g * 0.02 + i) % 2), -0.3]} scale={[1 + blaze, 1.6 + blaze, 1]}>
                <sphereGeometry args={[0.8, 10, 8]} />
                <meshBasicMaterial color={"#2a2224"} transparent opacity={0.45 * blaze} />
              </mesh>
            ))
          : null}
      </group>
      {/* stars */}
      {Array.from({ length: 40 }, (_, i) => {
        const r = seeded(`st${i}`);
        return <Glow key={i} s={[0.05, 0.05, 0.05]} p={add(O, [(r() - 0.5) * 30, 6 + r() * 6, -16])} c={"#ffffff"} o={0.8 - blaze * 0.4} />;
      })}
    </group>
  );
};

import React from "react";
import * as THREE from "three";
import { seeded } from "../../lib/anim";
import { RB } from "../../three/Props";
import { BOARD, BT, COUNTER, GRIDDLE, GT, TOP } from "./layout";

/**
 * Original stylised kitchen: warm amber key + teal fill (cast lighting from 08/09), cream tiles, mint cabinets,
 * butcher-block counter, a steel flat-top griddle and a maple cutting board. Dressing stays outside the work zone.
 */
export const Kitchen: React.FC<{ heat: number }> = ({ heat }) => {
  const rnd = seeded("kitchen");
  const cx = (COUNTER.x0 + COUNTER.x1) / 2, cz = (COUNTER.z0 + COUNTER.z1) / 2, cw = COUNTER.x1 - COUNTER.x0, cd = COUNTER.z1 - COUNTER.z0;
  const jars = Array.from({ length: 5 }).map((_, i) => ({ x: -1.5 + i * 0.2, h: 0.16 + rnd() * 0.1, c: ["#e4572e", "#f4d35e", "#2a9d8f", "#f0e6cf", "#e2a93b"][i] }));
  return (
    <>
      <color attach="background" args={["#2a5560"]} />
      <hemisphereLight args={["#cdeff2", "#6a5238", 0.8]} />
      <directionalLight position={[3.2, 6, 5]} intensity={2.2} color="#ffd29a" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.02}
        shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-camera-near={0.5} shadow-camera-far={30} />
      <directionalLight position={[-5, 3, 3]} intensity={0.55} color="#7fd6d6" />
      <directionalLight position={[0.4, 2.6, 6]} intensity={0.75} color="#ffd8bc" />
      <directionalLight position={[-1, 4, -6]} intensity={0.9} color="#9fe8ff" />
      {/* griddle glow (warm) */}
      <pointLight position={[GRIDDLE.c[0], GT + 0.25, GRIDDLE.c[1] + 0.2]} intensity={0.6 + heat * 0.8} distance={1.6} color="#ffab5e" />
      {/* floor + back wall + side wall */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#c79a6a" roughness={0.8} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[-7 + i, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.015, 30]} />
          <meshBasicMaterial color="#9c7650" transparent opacity={0.45} />
        </mesh>
      ))}
      <RB s={[12, 4.4, 0.2]} p={[0, 2.2, -1.6]} c="#2f6a70" rad={0.02} />
      {/* tile splash behind the counter */}
      <group position={[0, 0, -1.48]}>
        {Array.from({ length: 13 }).flatMap((_, i) => Array.from({ length: 5 }).map((__, j) => (
          <RB key={`${i}-${j}`} s={[0.19, 0.12, 0.02]} p={[-1.25 + i * 0.2, 1.06 + j * 0.13, 0]} c={(i + j) % 5 === 0 ? "#e7f3ef" : "#f4ecdc"} rad={0.006} />
        )))}
      </group>
      {/* back counter + upper cabinets (dressing, far behind the cast) */}
      <RB s={[3.2, 0.95, 0.6]} p={[0, 0.475, -1.2]} c="#7ccdb8" rad={0.02} />
      <RB s={[3.3, 0.05, 0.64]} p={[0, 0.975, -1.2]} c="#d9a25f" rad={0.01} />
      {[-1.1, -0.4, 0.3, 1.0].map((x) => (
        <group key={x}>
          <RB s={[0.66, 0.62, 0.36]} p={[x, 2.45, -1.36]} c="#86d6c1" rad={0.02} />
          <RB s={[0.04, 0.16, 0.03]} p={[x + 0.24, 2.25, -1.17]} c="#e9d9bd" rad={0.01} />
        </group>
      ))}
      {jars.map((j, i) => (
        <group key={i}>
          <RB s={[0.12, j.h, 0.12]} p={[j.x + 2.6, 1.0 + j.h / 2, -1.25]} c={j.c} rad={0.03} />
          <RB s={[0.13, 0.03, 0.13]} p={[j.x + 2.6, 1.0 + j.h + 0.015, -1.25]} c="#6b4a2f" rad={0.01} />
        </group>
      ))}
      {/* window with a sunny sky */}
      <RB s={[1.3, 1.0, 0.06]} p={[-1.85, 1.75, -1.48]} c="#e9d9bd" rad={0.03} />
      <mesh position={[-1.85, 1.75, -1.44]}>
        <planeGeometry args={[1.15, 0.85]} />
        <meshBasicMaterial color="#8fd3f4" toneMapped={false} />
      </mesh>
      <RB s={[0.04, 0.85, 0.03]} p={[-1.85, 1.75, -1.42]} c="#e9d9bd" rad={0.01} />
      {/* plant on the back counter */}
      <RB s={[0.22, 0.2, 0.22]} p={[1.35, 1.1, -1.2]} c="#e2a93b" rad={0.04} />
      <RB s={[0.34, 0.34, 0.34]} p={[1.35, 1.36, -1.2]} c="#4f9a4a" rad={0.12} />
      {/* hanging pans */}
      {[-0.7, -0.35].map((x, i) => (
        <group key={x} position={[x + 1.9, 2.0, -1.45]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13 - i * 0.02, 0.13 - i * 0.02, 0.03, 28]} /><meshStandardMaterial color="#3a3f48" metalness={0.5} roughness={0.4} /></mesh>
          <RB s={[0.03, 0.22, 0.02]} p={[0, 0.22 - i * 0.02, 0]} c="#2b2f36" rad={0.01} />
        </group>
      ))}

      {/* ---- the island counter (work zone) ---- */}
      <RB s={[cw, TOP - 0.06, cd - 0.04]} p={[cx, (TOP - 0.06) / 2, cz]} c="#5fb8a3" rad={0.02} />
      {[-0.75, -0.15, 0.45].map((x) => <RB key={x} s={[0.5, 0.78, 0.02]} p={[x, 0.47, COUNTER.z1 - 0.01]} c="#6cc5af" rad={0.01} />)}
      {[-0.75, -0.15, 0.45].map((x) => <RB key={`h${x}`} s={[0.16, 0.025, 0.025]} p={[x, 0.78, COUNTER.z1 + 0.012]} c="#e9d9bd" rad={0.008} />)}
      <RB s={[cw + 0.04, 0.06, cd]} p={[cx, TOP - 0.03, cz]} c="#e0b077" rad={0.012} />
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[COUNTER.x0 + 0.12 + i * 0.22, TOP + 0.0005, cz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.006, cd]} />
          <meshBasicMaterial color="#c8935a" transparent opacity={0.5} />
        </mesh>
      ))}
      {/* cutting board */}
      <RB s={[BOARD.w, BT - TOP, BOARD.d]} p={[BOARD.c[0], (TOP + BT) / 2, BOARD.c[1]]} c="#f0c98d" rad={0.008} />
      {/* griddle: steel body, dark plate, rails, knobs, a red pilot light */}
      <group position={[GRIDDLE.c[0], TOP, GRIDDLE.c[1]]}>
        <RB s={[GRIDDLE.w + 0.02, GT - TOP - 0.012, GRIDDLE.d + 0.02]} p={[0, (GT - TOP - 0.012) / 2, 0]} c="#c3c9d1" rad={0.01} metal={0.6} rough={0.35} />
        <RB s={[GRIDDLE.w, 0.012, GRIDDLE.d]} p={[0, GT - TOP - 0.006, 0]} c="#2b2e33" rad={0.003} metal={0.5} rough={0.3} />
        {[-1, 1].map((s) => <RB key={s} s={[0.012, 0.022, GRIDDLE.d + 0.02]} p={[s * (GRIDDLE.w / 2 + 0.004), GT - TOP + 0.004, 0]} c="#c3c9d1" rad={0.004} metal={0.6} />)}
        {[-0.12, 0.0].map((x) => <RB key={x} s={[0.03, 0.03, 0.02]} p={[x, 0.03, GRIDDLE.d / 2 + 0.02]} c="#2b2f36" rad={0.01} />)}
        <mesh position={[0.12, 0.032, GRIDDLE.d / 2 + 0.012]}>
          <sphereGeometry args={[0.009, 12, 8]} />
          <meshBasicMaterial color={heat > 0.05 ? "#ff4a3a" : "#5a2020"} toneMapped={false} />
        </mesh>
        {/* heat shimmer on the plate (subtle) */}
        <mesh position={[0, GT - TOP + 0.0008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[GRIDDLE.w * 0.9, GRIDDLE.d * 0.85]} />
          <meshBasicMaterial color="#ff8a3d" transparent opacity={0.06 * heat} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0]} visible={false}><boxGeometry args={[0.01, 0.01, 0.01]} /><meshBasicMaterial color={new THREE.Color("#000")} /></mesh>
    </>
  );
};

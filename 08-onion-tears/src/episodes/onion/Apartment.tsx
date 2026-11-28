import React from "react";
import * as THREE from "three";
import { seeded } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { RB } from "../../three/Props";
import { MIC, SOFA_SEAT } from "./setData";

/** Original stylised apartment / workbench set: amber key light, teal fill. */
export const Apartment: React.FC<{ focus?: Vec3; shadow?: number; warm?: number; mic?: boolean }> = ({ focus = [0, 0, 0], shadow = 5, warm = 1, mic = true }) => {
  const rnd = seeded("books");
  const books = Array.from({ length: 14 }).map((_, i) => ({ x: -0.9 + i * 0.13, h: 0.22 + rnd() * 0.14, c: ["#e4572e", "#2a9d8f", "#f4d35e", "#6d3a73", "#3d7dd8", "#f0e6cf"][Math.floor(rnd() * 6)] }));
  return (
    <>
      <color attach="background" args={["#1d3f45"]} />
      <hemisphereLight args={["#bfe9ee", "#5a4632", 0.75]} />
      {/* warm amber key */}
      <directionalLight
        position={[focus[0] + 3.5, 6, focus[2] + 5]}
        intensity={2.2 * warm}
        color="#ffd29a"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-left={-shadow}
        shadow-camera-right={shadow}
        shadow-camera-top={shadow}
        shadow-camera-bottom={-shadow}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        target-position={focus}
      />
      {/* cool teal fill + rim */}
      <directionalLight position={[-5, 3, 3]} intensity={0.6} color="#7fd6d6" />
      {/* 08: soft warm front fill so the fairer skin reads as skin, not teal-grey (user asked for fairer characters) */}
      <directionalLight position={[0.4, 2.6, 6]} intensity={0.7} color="#ffd8bc" />
      <directionalLight position={[-1, 4, -6]} intensity={0.9} color="#9fe8ff" />
      {/* floor, rug, walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#b98a5e" roughness={0.8} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={i} position={[-7.5 + i, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.015, 30]} />
          <meshBasicMaterial color="#8f6643" transparent opacity={0.5} />
        </mesh>
      ))}
      <RB s={[3.6, 0.02, 2.4]} p={[0.3, 0.012, 0.0]} c="#2c6e6e" rad={0.01} />
      <RB s={[3.2, 0.022, 2.0]} p={[0.3, 0.014, 0.0]} c="#3f8f8a" rad={0.01} />
      <RB s={[12, 4.2, 0.2]} p={[0, 2.1, -2.4]} c="#2f6a70" rad={0.02} />
      <RB s={[0.2, 4.2, 8]} p={[-4.2, 2.1, 0.8]} c="#2a5f65" rad={0.02} />
      <RB s={[12, 0.18, 0.06]} p={[0, 0.09, -2.28]} c="#e9d9bd" rad={0.01} />
      {/* window with an evening sky */}
      <RB s={[1.9, 1.5, 0.08]} p={[-1.6, 2.5, -2.28]} c="#e9d9bd" rad={0.03} />
      <mesh position={[-1.6, 2.5, -2.23]}>
        <planeGeometry args={[1.7, 1.3]} />
        <meshBasicMaterial color="#f2a65a" toneMapped={false} />
      </mesh>
      <mesh position={[-1.6, 2.75, -2.225]}>
        <planeGeometry args={[1.7, 0.8]} />
        <meshBasicMaterial color="#5e7fb8" toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <RB s={[0.06, 1.3, 0.04]} p={[-1.6, 2.5, -2.2]} c="#e9d9bd" rad={0.01} />
      {/* shelf with books and a plant */}
      <RB s={[2.1, 0.06, 0.3]} p={[1.6, 2.4, -2.15]} c="#e9d9bd" rad={0.01} />
      {books.map((b, i) => (
        <RB key={i} s={[0.1, b.h, 0.22]} p={[1.6 + b.x, 2.43 + b.h / 2, -2.15]} c={b.c} rad={0.01} />
      ))}
      <RB s={[0.26, 0.24, 0.26]} p={[2.45, 0.12, -1.8]} c="#e2a93b" rad={0.04} />
      <RB s={[0.42, 0.5, 0.42]} p={[2.45, 0.5, -1.8]} c="#4f9a4a" rad={0.12} />
      <RB s={[0.3, 0.36, 0.3]} p={[2.38, 0.86, -1.75]} c="#5fae55" rad={0.1} />
      {/* floor lamp (amber) */}
      <RB s={[0.06, 1.7, 0.06]} p={[2.9, 0.85, -1.2]} c="#2b2f36" rad={0.02} />
      <mesh position={[2.9, 1.82, -1.2]}>
        <cylinderGeometry args={[0.18, 0.26, 0.3, 20, 1, true]} />
        <meshStandardMaterial color="#ffd38a" emissive="#ffb347" emissiveIntensity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[2.9, 1.7, -1.2]} intensity={3} distance={5} color="#ffbf70" />
      {/* workbench desk with a generic microphone */}
      <group position={[-1.75, 0, 0.75]}>
        <RB s={[1.3, 0.07, 0.7]} p={[0, 1.0, 0]} c="#d9a25f" rad={0.02} />
        {[-0.58, 0.58].flatMap((x) => [-0.3, 0.3].map((z) => <RB key={`${x}${z}`} s={[0.06, 1.0, 0.06]} p={[x, 0.5, z]} c="#2b2f36" rad={0.015} />))}
        <RB s={[0.5, 0.03, 0.34]} p={[-0.2, 1.05, -0.05]} c="#2b2f36" rad={0.01} />
        <mesh position={[-0.2, 1.07, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.44, 0.28]} />
          <meshBasicMaterial color="#1e4e57" toneMapped={false} />
        </mesh>
      </group>
      {mic ? (
      <group position={[MIC[0], 1.035, MIC[2]]}>
        <RB s={[0.18, 0.03, 0.18]} p={[0, 0, 0]} c="#2b2f36" rad={0.01} />
        <RB s={[0.025, 0.12, 0.025]} p={[0, 0.07, 0]} c="#3a3f48" rad={0.008} />
        <RB s={[0.11, 0.17, 0.11]} p={[0, 0.2, 0]} c="#c9ced6" rad={0.05} metal={0.4} />
        <RB s={[0.115, 0.03, 0.115]} p={[0, 0.16, 0]} c="#2b2f36" rad={0.01} />
      </group>
      ) : null}
      {/* sofa */}
      <group position={[SOFA_SEAT[0], 0, SOFA_SEAT[2] - 0.15]} rotation={[0, -0.5, 0]}>
        <RB s={[1.8, 0.45, 0.8]} p={[0, 0.25, 0]} c="#3f7f7a" rad={0.08} />
        <RB s={[1.8, 0.75, 0.25]} p={[0, 0.65, -0.33]} c="#3a746f" rad={0.08} />
        <RB s={[0.22, 0.6, 0.8]} p={[0.9, 0.42, 0]} c="#3a746f" rad={0.08} />
        <RB s={[0.22, 0.6, 0.8]} p={[-0.9, 0.42, 0]} c="#3a746f" rad={0.08} />
        <RB s={[0.4, 0.34, 0.12]} p={[0.55, 0.62, -0.18]} r={[-0.2, 0, 0.1]} c="#e2a93b" rad={0.05} />
      </group>
      {/* small side table for the mug */}
      <RB s={[0.5, 0.5, 0.5]} p={[2.25, 0.25, 0.6]} c="#d9a25f" rad={0.04} />
    </>
  );
};

/** Floating tiny mixing console (a METAPHOR, not anatomy). */
export const TinyConsole: React.FC<{ p: Vec3; appear: number; fader: number; slide: number }> = ({ p, appear, fader, slide }) => {
  if (appear <= 0.01) return null;
  return (
    <group position={[p[0] - slide * 2.2, p[1] + Math.sin(appear * Math.PI) * 0.02, p[2]]} scale={appear * 0.9} rotation={[0.35, 0.35, 0]}>
      <RB s={[0.62, 0.08, 0.36]} p={[0, 0, 0]} c="#2b2f36" rad={0.02} />
      <RB s={[0.6, 0.02, 0.34]} p={[0, 0.045, 0]} c="#3a3f48" rad={0.01} />
      {[-0.22, -0.11, 0, 0.11, 0.22].map((x, i) => (
        <group key={x}>
          <RB s={[0.015, 0.01, 0.24]} p={[x, 0.057, 0]} c="#1a1d22" rad={0.004} />
          <RB s={[0.06, 0.035, 0.04]} p={[x, 0.07, (i === 2 ? fader : Math.sin(i * 1.7) * 0.5) * 0.09]} c={i === 2 ? "#ffc23d" : "#e9e4d8"} rad={0.01} />
        </group>
      ))}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.06, -0.14]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.025, 14]} />
          <meshBasicMaterial color={x < 0 ? "#7fe3d4" : "#ff8a3d"} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

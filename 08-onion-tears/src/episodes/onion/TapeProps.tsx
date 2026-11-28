import React from "react";
import type { Vec3 } from "../../lib/types";
import { RB } from "../../three/Props";
import { BENCH, BENCH_TOP } from "./setData";

/** Workbench placed between the characters and the camera. */
export const Workbench: React.FC = () => (
  <group position={BENCH}>
    <RB s={[2.3, 0.08, 0.8]} p={[0, BENCH_TOP - 0.04, 0]} c="#d9a25f" rad={0.02} />
    <RB s={[2.2, 0.05, 0.75]} p={[0, 0.25, 0]} c="#b98a4e" rad={0.02} />
    {[-1.05, 1.05].flatMap((x) => [-0.32, 0.32].map((z) => <RB key={`${x}${z}`} s={[0.08, BENCH_TOP - 0.08, 0.08]} p={[x, (BENCH_TOP - 0.08) / 2, z]} c="#2b2f36" rad={0.015} />))}
    {/* pegboard strip on the front edge for detail */}
    <RB s={[2.3, 0.12, 0.03]} p={[0, BENCH_TOP - 0.13, 0.4]} c="#c48d4f" rad={0.01} />
  </group>
);

/**
 * Original, unbranded tape measure lying on the bench. Blade runs toward +x.
 * `travel` 0..1: hook slid out (pull) … in (push). The hook is always riveted to the blade.
 */
export const TapeMeasure: React.FC<{ p: Vec3; ext: number; travel: number; rotY?: number }> = ({ p, ext, travel, rotY = 0 }) => {
  const T = 0.012; // hook travel in metres on the 3D prop (slightly exaggerated for visibility)
  const hookX = ext + travel * T;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* case */}
      <RB s={[0.17, 0.17, 0.075]} p={[-0.06, 0.085, 0]} r={[Math.PI / 2, 0, 0]} c="#2b2f36" rad={0.03} />
      <RB s={[0.13, 0.13, 0.08]} p={[-0.06, 0.085, 0]} r={[Math.PI / 2, 0, 0]} c="#e2a93b" rad={0.03} />
      <RB s={[0.05, 0.03, 0.06]} p={[-0.06, 0.18, 0]} c="#e4572e" rad={0.01} />
      {/* blade (slightly cupped look via two strips) */}
      <mesh position={[ext / 2 + 0.02, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[ext, 0.003, 0.026]} />
        <meshStandardMaterial color="#f4d35e" roughness={0.5} metalness={0.2} />
      </mesh>
      {Array.from({ length: Math.floor(ext / 0.025) }).map((_, i) => (
        <mesh key={i} position={[0.03 + i * 0.025, 0.0137, 0.007]}>
          <boxGeometry args={[0.0015, 0.0005, i % 4 === 0 ? 0.012 : 0.006]} />
          <meshBasicMaterial color="#10202e" />
        </mesh>
      ))}
      {/* rivet plate + slot on the blade end */}
      <mesh position={[ext + 0.008, 0.0145, 0]}>
        <boxGeometry args={[0.03, 0.002, 0.022]} />
        <meshStandardMaterial color="#8d939b" metalness={0.6} roughness={0.35} />
      </mesh>
      {[-0.006, 0.006].map((z) => (
        <mesh key={z} position={[ext + 0.008 + travel * T * 0.5, 0.016, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0028, 0.0028, 0.002, 10]} />
          <meshStandardMaterial color="#c9ced6" metalness={0.7} roughness={0.25} />
        </mesh>
      ))}
      {/* the hook: L-shape, riveted, never detached */}
      <group position={[hookX + 0.02, 0, 0]}>
        <mesh position={[0, 0.0045, 0]} castShadow>
          <boxGeometry args={[0.004, 0.03, 0.03]} />
          <meshStandardMaterial color="#5a5f66" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[-0.008, 0.0145, 0]}>
          <boxGeometry args={[0.018, 0.0025, 0.026]} />
          <meshStandardMaterial color="#5a5f66" metalness={0.65} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

export const Clipboard: React.FC<{ p: Vec3; rotY?: number; slide?: number }> = ({ p, rotY = 0, slide = 0 }) => (
  <group position={[p[0] + slide, p[1], p[2]]} rotation={[0, rotY, 0]}>
    <RB s={[0.24, 0.012, 0.32]} p={[0, 0.006, 0]} c="#8a5a3b" rad={0.006} />
    <mesh position={[0, 0.0135, 0.01]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.2, 0.26]} />
      <meshStandardMaterial color="#fbf6ea" />
    </mesh>
    {[0.06, 0.03, 0, -0.03, -0.06].map((z) => (
      <mesh key={z} position={[0.01, 0.014, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.13, 0.006]} />
        <meshBasicMaterial color="#9aa7b0" />
      </mesh>
    ))}
    <RB s={[0.09, 0.02, 0.03]} p={[0, 0.02, -0.15]} c="#c9ced6" rad={0.006} metal={0.5} />
  </group>
);

/** Small red FIX IT ticket (text drawn as a 2D overlay where legible). */
export const Ticket: React.FC<{ p: Vec3; appear: number }> = ({ p, appear }) =>
  appear > 0.01 ? (
    <group position={[p[0], p[1] + 0.002 + (1 - appear) * 0.15, p[2]]} rotation={[0, 0.25, 0]} scale={appear}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, 0.07]} />
        <meshStandardMaterial color="#e5383b" />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.08, 0.012]} />
        <meshBasicMaterial color="#fbf6ea" />
      </mesh>
    </group>
  ) : null;

/** Niko's fingertip for the opening macro (stand-in close-up hand). */
export const Fingertip: React.FC<{ p: Vec3; push: number }> = ({ p, push }) => (
  <group position={[p[0] + 0.035 - push * 0.012, p[1] + 0.02, p[2] + 0.01]} rotation={[0, 0, 0.5]}>
    <RB s={[0.06, 0.028, 0.03]} p={[0.03, 0, 0]} c="#9a6240" rad={0.012} />
    <RB s={[0.04, 0.03, 0.032]} p={[0.07, 0.004, 0]} c="#9a6240" rad={0.012} />
  </group>
);

/** Paper medal pinned to Niko's shirt. */
export const Medal: React.FC<{ p: Vec3; appear: number }> = ({ p, appear }) =>
  appear > 0.01 ? (
    <group position={p} scale={appear}>
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.05, 0.09, 0.005]} />
        <meshStandardMaterial color="#1f8a86" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.006, 24]} />
        <meshStandardMaterial color="#ffd23f" emissive="#ffb020" emissiveIntensity={0.25} />
      </mesh>
    </group>
  ) : null;

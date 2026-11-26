/** Bright toy-block kitchen (soft bevelled boxes), dressed outside the work zone so nothing can collide. */
import { RoundedBox } from "@react-three/drei";
import React from "react";
import type { Vec3 } from "../../lib/types";
import { TABLE } from "./layout";

export const B: React.FC<{ s: Vec3; p?: Vec3; r?: Vec3; c: string; rough?: number; metal?: number; e?: string; ei?: number }> = ({
  s, p = [0, 0, 0], r = [0, 0, 0], c, rough = 0.8, metal = 0, e, ei = 0,
}) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={e ?? "#000000"} emissiveIntensity={ei} />
  </mesh>
);
export const RB: React.FC<{ s: Vec3; p?: Vec3; r?: Vec3; c: string; rad?: number; rough?: number; metal?: number }> = ({ s, p = [0, 0, 0], r = [0, 0, 0], c, rad, rough = 0.75, metal = 0 }) => (
  <RoundedBox args={s} radius={rad ?? Math.min(...s) * 0.14} smoothness={3} position={p} rotation={r} castShadow receiveShadow>
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} />
  </RoundedBox>
);

const WALL = "#f6e7cf", TILE = "#bfe6f2", WOOD = "#c98f5a", WOOD_D = "#9a6a3e", CAB = "#7fc8c2", COUNTER = "#f4f1ea";

export const Kitchen: React.FC = () => {
  const { top, x0, x1, z0, z1 } = TABLE;
  const tw = x1 - x0, td = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return (
    <>
      <color attach="background" args={["#f6e7cf"]} />
      <fog attach="fog" args={["#f6e7cf", 8, 18]} />
      <hemisphereLight args={["#fff6e8", "#b08a66", 0.9]} />
      <directionalLight position={[-2.2, 5.5, 3.0]} intensity={2.0} color={"#fff1dc"} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
      {/* warm window rim light from the back-left (05 learning: separates the cast) */}
      <directionalLight position={[-3, 3, -4]} intensity={0.9} color={"#ffd9a0"} />
      <pointLight position={[0, 2.9, 0]} intensity={1.2} distance={4} decay={1.6} color={"#ffe2b0"} />

      {/* floor + walls */}
      <B s={[10, 0.1, 10]} p={[0, -0.05, 0]} c={"#d9b48a"} rough={0.9} />
      {Array.from({ length: 10 }, (_, i) => (
        <B key={i} s={[0.01, 0.002, 10]} p={[-4.5 + i, 0.001, 0]} c={"#b99068"} />
      ))}
      <B s={[10, 4, 0.1]} p={[0, 2, -2.6]} c={WALL} rough={0.95} />
      <B s={[0.1, 4, 10]} p={[-3.2, 2, 0]} c={WALL} rough={0.95} />
      {/* back counter run: cabinets, worktop, tiled splashback, window, shelf */}
      <RB s={[4.4, 0.86, 0.62]} p={[0, 0.43, -2.24]} c={CAB} rad={0.03} />
      {[-1.65, -0.55, 0.55, 1.65].map((x) => (
        <B key={x} s={[0.24, 0.03, 0.02]} p={[x, 0.72, -1.92]} c={"#f2f2f2"} metal={0.6} rough={0.3} />
      ))}
      <RB s={[4.5, 0.06, 0.66]} p={[0, 0.89, -2.24]} c={COUNTER} rad={0.02} />
      <B s={[4.4, 0.7, 0.02]} p={[0, 1.27, -2.54]} c={TILE} rough={0.4} />
      {Array.from({ length: 22 }, (_, i) => (
        <B key={`t${i}`} s={[0.008, 0.7, 0.025]} p={[-2.2 + i * 0.2, 1.27, -2.535]} c={"#ffffff"} />
      ))}
      {/* window with sky (the reference's sky blue) */}
      <B s={[1.5, 1.0, 0.04]} p={[0.9, 2.25, -2.53]} c={"#ffffff"} />
      <B s={[1.36, 0.86, 0.02]} p={[0.9, 2.25, -2.5]} c={"#9fdcf0"} e={"#9fdcf0"} ei={0.9} />
      <B s={[0.03, 0.86, 0.03]} p={[0.9, 2.25, -2.48]} c={"#ffffff"} />
      {/* shelf with jars, plant, fridge */}
      <RB s={[1.1, 0.05, 0.26]} p={[-1.2, 2.0, -2.42]} c={WOOD} rad={0.015} />
      {[-1.55, -1.3, -1.05, -0.85].map((x, i) => (
        <RB key={x} s={[0.14, 0.2 + (i % 2) * 0.06, 0.14]} p={[x, 2.13 + (i % 2) * 0.03, -2.42]} c={["#f2b632", "#e86a50", "#7fc8c2", "#f4f1ea"][i]} rad={0.03} />
      ))}
      <RB s={[0.3, 0.26, 0.3]} p={[1.85, 1.05, -2.25]} c={"#e86a50"} rad={0.05} />
      <RB s={[0.42, 0.42, 0.42]} p={[1.85, 1.38, -2.25]} c={"#4f9a5a"} rad={0.12} />
      <RB s={[0.9, 2.0, 0.75]} p={[-2.6, 1.0, -2.1]} c={"#eef2f4"} rad={0.05} rough={0.35} />
      <B s={[0.04, 0.5, 0.04]} p={[-2.24, 1.3, -1.7]} c={"#c0c6cc"} metal={0.7} rough={0.3} />
      {/* the table: chunky wooden block table with a sky-blue cutting mat */}
      <RB s={[tw, 0.07, td]} p={[cx, top - 0.035, cz]} c={WOOD} rad={0.02} />
      {[
        [x0 + 0.06, z0 + 0.06], [x1 - 0.06, z0 + 0.06], [x0 + 0.06, z1 - 0.06], [x1 - 0.06, z1 - 0.06],
      ].map(([x, z]) => (
        <RB key={`${x}${z}`} s={[0.08, top - 0.07, 0.08]} p={[x, (top - 0.07) / 2, z]} c={WOOD_D} rad={0.015} />
      ))}
      <RB s={[0.5, 0.008, 0.9]} p={[0.0, top + 0.004 - 0.003, -0.08]} c={"#9fdcf0"} rad={0.003} rough={0.6} />
      {/* rug under the table */}
      <B s={[2.6, 0.01, 2.2]} p={[0, 0.005, -0.1]} c={"#f2b632"} rough={1} />
    </>
  );
};

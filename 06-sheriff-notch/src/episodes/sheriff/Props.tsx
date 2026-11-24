import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { seeded } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { FAKE_Y, NOTCH_Y, STICK, zig } from "./layout";

/* ---------------- primitives ---------------- */
export const B: React.FC<{ s: Vec3; p?: Vec3; r?: Vec3; c: string; rough?: number; metal?: number; e?: string; ei?: number; shadow?: boolean; map?: THREE.Texture }> = ({
  s, p = [0, 0, 0], r = [0, 0, 0], c, rough = 0.85, metal = 0, e, ei = 0, shadow = true, map,
}) => (
  <mesh position={p} rotation={r} castShadow={shadow} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={e ?? "#000000"} emissiveIntensity={ei} map={map} />
  </mesh>
);
export const RB: React.FC<{ s: Vec3; p?: Vec3; r?: Vec3; c: string; rad?: number; rough?: number; metal?: number; e?: string; ei?: number }> = ({
  s, p = [0, 0, 0], r = [0, 0, 0], c, rad, rough = 0.8, metal = 0, e, ei = 0,
}) => (
  <RoundedBox args={s} radius={rad ?? Math.min(...s) * 0.18} smoothness={3} position={p} rotation={r} castShadow receiveShadow>
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={e ?? "#000000"} emissiveIntensity={ei} />
  </RoundedBox>
);
/** unlit glowing shape (fire, windows, notch highlights) */
export const Glow: React.FC<{ s: Vec3; p?: Vec3; r?: Vec3; c: string; o?: number }> = ({ s, p = [0, 0, 0], r = [0, 0, 0], c, o = 1 }) =>
  o <= 0.01 ? null : (
    <mesh position={p} rotation={r}>
      <boxGeometry args={s} />
      <meshBasicMaterial color={c} transparent={o < 1} opacity={o} toneMapped={false} />
    </mesh>
  );

/* ---------------- the tally stick ---------------- */
const WOOD = "#e2c48c", BARK = "#7a5432", NOTCH = "#4a2c16";
const halfShape = (side: -1 | 1, seed: number) => {
  const { len, w } = STICK;
  const sh = new THREE.Shape();
  const N = 40;
  sh.moveTo(side * w / 2, -len / 2);
  for (let i = 0; i <= N; i++) {
    const y = -len / 2 + (len * i) / N;
    sh.lineTo(zig(y, seed), y);
  }
  sh.lineTo(side * w / 2, len / 2);
  sh.lineTo(side * w / 2, -len / 2);
  return sh;
};
/**
 * One half of the split stick, standing along local y. side −1 = the farmer's (left) half, +1 = the sheriff's (right) half.
 * `notches` = how many of the 12 real notches are cut so far; `fakes` = sheriff's extra notches (right half only).
 * glow: highlight colours for the court match / explainer (real = gold/green, fake = red).
 */
export const StickHalf: React.FC<{
  side: -1 | 1; notches: number; fakes?: number; seed?: number; glowReal?: number; glowFake?: number; realColor?: string; gap?: number;
}> = ({ side, notches, fakes = 0, seed = 0, glowReal = 0, glowFake = 0, realColor = "#7dff9a", gap = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(halfShape(side, seed), { depth: STICK.d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    g.translate(0, 0, -STICK.d / 2);
    return g;
  }, [side, seed]);
  const { len, w, d } = STICK;
  const nx = (y: number) => {
    // notch spans from the crack to the outer edge of this half
    const z0 = zig(y, seed);
    const a = side < 0 ? -w / 2 : z0, b = side < 0 ? z0 : w / 2;
    return { cx: (a + b) / 2, l: Math.abs(b - a) };
  };
  const cut = (y: number, k: string, glow: number, gc: string) => {
    const { cx, l } = nx(y);
    return (
      <group key={k} position={[cx + side * gap, y, 0]}>
        {/* front + back grooves (V-cut reads as a dark line with a lit lower lip) */}
        <B s={[l + 0.002, 0.007, 0.006]} p={[0, 0, d / 2 + 0.001]} c={NOTCH} rough={1} shadow={false} />
        <B s={[l + 0.002, 0.003, 0.004]} p={[0, -0.005, d / 2 + 0.002]} c={"#f3dcaa"} rough={1} shadow={false} />
        <B s={[l + 0.002, 0.007, 0.006]} p={[0, 0, -d / 2 - 0.001]} c={NOTCH} rough={1} shadow={false} />
        <Glow s={[l + 0.008, 0.016, 0.004]} p={[0, 0, d / 2 + 0.005]} c={gc} o={glow * 0.85} />
      </group>
    );
  };
  return (
    <group>
      <mesh geometry={geo} position={[side * gap, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={WOOD} roughness={0.75} />
      </mesh>
      {/* bark strip on the outer face */}
      <B s={[0.008, len, d + 0.006]} p={[side * (w / 2 + 0.002) + side * gap, 0, 0]} c={BARK} rough={0.95} />
      {NOTCH_Y.slice(0, Math.round(notches)).map((y, i) => cut(y, `n${i}`, glowReal, realColor))}
      {side > 0 ? FAKE_Y.slice(0, Math.round(fakes)).map((y, i) => cut(y, `f${i}`, glowFake, "#ff3b30")) : null}
    </group>
  );
};

/* ---------------- horse ---------------- */
/** Blocky horse facing +z; back (saddle top) at y = HORSE_BACK. `walk` = gait phase (radians), `amp` 0..1 */
export const HORSE_BACK = 1.32;
export const Horse: React.FC<{ walk?: number; amp?: number; headUp?: number; color?: string }> = ({ walk = 0, amp = 0, headUp = 0, color = "#6b3d22" }) => {
  const legs: [number, number, number][] = [[0.15, 0.48, 0], [-0.15, 0.48, Math.PI], [0.15, -0.48, Math.PI], [-0.15, -0.48, 0]];
  const dark = "#3a2213";
  return (
    <group>
      <RB s={[0.42, 0.5, 1.25]} p={[0, 1.02, 0]} c={color} rad={0.12} />
      {legs.map(([x, z, ph], i) => {
        const sw = Math.sin(walk + ph) * 0.35 * amp;
        return (
          <group key={i} position={[x, 0.86, z]} rotation={[sw, 0, 0]}>
            <RB s={[0.13, 0.62, 0.15]} p={[0, -0.31, 0]} c={color} rad={0.04} />
            <RB s={[0.11, 0.26, 0.12]} p={[0, -0.72, 0]} c={color} rad={0.03} />
            <B s={[0.14, 0.08, 0.16]} p={[0, -0.82, 0.01]} c={dark} />
          </group>
        );
      })}
      {/* neck + head */}
      <group position={[0, 1.16, 0.55]} rotation={[-0.55 + headUp * 0.25, 0, 0]}>
        <RB s={[0.28, 0.66, 0.34]} p={[0, 0.3, 0.05]} c={color} rad={0.08} />
        <B s={[0.08, 0.62, 0.12]} p={[0, 0.32, -0.15]} c={dark} />
        <group position={[0, 0.64, 0.12]} rotation={[1.05, 0, 0]}>
          <RB s={[0.26, 0.5, 0.3]} p={[0, 0.18, 0.02]} c={color} rad={0.08} />
          <B s={[0.22, 0.12, 0.22]} p={[0, 0.4, 0.04]} c={"#2a1a10"} />
          {[1, -1].map((s) => (
            <group key={s}>
              <B s={[0.02, 0.06, 0.06]} p={[0.135 * s, 0.1, 0.1]} c={"#111"} shadow={false} />
              <B s={[0.07, 0.12, 0.05]} p={[0.08 * s, -0.08, -0.08]} r={[-0.3, 0, 0.2 * s]} c={color} />
            </group>
          ))}
        </group>
      </group>
      {/* tail */}
      <group position={[0, 1.18, -0.62]} rotation={[0.5 + Math.sin(walk * 0.5) * 0.08 * amp, 0, 0]}>
        <B s={[0.1, 0.55, 0.1]} p={[0, -0.27, 0]} c={dark} />
      </group>
      {/* saddle + blanket */}
      <B s={[0.46, 0.06, 0.5]} p={[0, 1.27, -0.02]} c={"#b03a2e"} />
      <RB s={[0.34, 0.08, 0.42]} p={[0, 1.31, -0.02]} c={"#4a2a16"} rad={0.03} />
      <B s={[0.04, 0.5, 0.04]} p={[0.25, 1.05, -0.02]} c={"#4a2a16"} />
      <B s={[0.04, 0.5, 0.04]} p={[-0.25, 1.05, -0.02]} c={"#4a2a16"} />
    </group>
  );
};

/* ---------------- hand props (local origin = grip point) ---------------- */
export const Knife: React.FC = () => (
  <group>
    <RB s={[0.03, 0.1, 0.03]} p={[0, 0, 0]} c={"#5a3a22"} rad={0.01} />
    <B s={[0.012, 0.11, 0.028]} p={[0, 0.1, 0.004]} c={"#cfd6dc"} rough={0.3} metal={0.7} />
  </group>
);
export const Coin: React.FC<{ p?: Vec3; r?: Vec3 }> = ({ p = [0, 0, 0], r = [0, 0, 0] }) => (
  <mesh position={p} rotation={r} castShadow>
    <cylinderGeometry args={[0.022, 0.022, 0.005, 20]} />
    <meshStandardMaterial color={"#d9b23a"} roughness={0.35} metalness={0.8} />
  </mesh>
);
export const CoinBag: React.FC = () => (
  <group>
    <RB s={[0.2, 0.2, 0.18]} p={[0, 0, 0]} c={"#a88550"} rad={0.08} />
    <B s={[0.08, 0.06, 0.08]} p={[0, 0.12, 0]} c={"#8a6a3a"} />
    <Coin p={[0.0, 0.17, 0.0]} r={[0.3, 0, 0.2]} />
  </group>
);
export const Gavel: React.FC = () => (
  <group>
    <B s={[0.025, 0.24, 0.025]} p={[0, 0.06, 0]} c={"#5a321c"} />
    <RB s={[0.06, 0.06, 0.15]} p={[0, 0.19, 0]} c={"#4a2814"} rad={0.02} />
  </group>
);
export const Shovel: React.FC<{ load?: number }> = ({ load = 0 }) => (
  <group>
    <B s={[0.03, 0.9, 0.03]} p={[0, 0, 0]} c={"#6a4a2a"} />
    <B s={[0.2, 0.22, 0.02]} p={[0, -0.55, 0.02]} r={[0.25, 0, 0]} c={"#5a5f66"} rough={0.4} metal={0.6} />
    {load > 0.02
      ? [0, 1, 2, 3].map((k) => <B key={k} s={[0.02, 0.02, 0.2]} p={[-0.06 + k * 0.04, -0.52, 0.06]} r={[1.3, 0, 0.1 * k]} c={"#d4b47a"} />)
      : null}
  </group>
);

/* ---------------- environment props ---------------- */
/** patchwork quilt canvas texture */
const useQuilt = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    const cols = ["#c0392b", "#e2a93b", "#3f8f5a", "#2a6f9c", "#8e5aa8", "#e86a50", "#f1e6cf"];
    const r = seeded("quilt");
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(i * 32, j * 32, 32, 32);
      g.strokeStyle = "rgba(60,30,20,0.6)";
      g.setLineDash([4, 3]);
      g.strokeRect(i * 32 + 2, j * 32 + 2, 28, 28);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
/** a quilt wrapped around a huddled group up to the necks (rounded block; heads stay out) */
export const Quilt: React.FC<{ s: Vec3; p: Vec3 }> = ({ s, p }) => {
  const map = useQuilt();
  return (
    <RoundedBox args={s} radius={0.18} smoothness={4} position={[p[0], p[1] + s[1] / 2, p[2]]} castShadow receiveShadow>
      <meshStandardMaterial map={map} roughness={0.95} />
    </RoundedBox>
  );
};

/** flickering flame stack (unlit cones) + its warm point light */
export const Flames: React.FC<{ g: number; s?: number; light?: number; seed?: number; color?: string }> = ({ g, s = 1, light = 2.5, seed = 0, color = "#ffb347" }) => {
  const f = (k: number) => 0.8 + 0.2 * Math.sin(g * 0.9 + k * 2.1 + seed) * Math.sin(g * 0.37 + k + seed * 3);
  return (
    <group scale={s}>
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2 + seed;
        const h = (0.32 - k * 0.03) * f(k);
        return (
          <mesh key={k} position={[Math.cos(a) * 0.06 * (k ? 1 : 0), h / 2, Math.sin(a) * 0.06 * (k ? 1 : 0)]} rotation={[0, a, 0.08 * Math.sin(g * 0.5 + k)]}>
            <coneGeometry args={[0.07 - k * 0.006, h, 6]} />
            <meshBasicMaterial color={k % 2 ? "#ff7a1a" : color} toneMapped={false} transparent opacity={0.92} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.06, 0]}>
        <coneGeometry args={[0.04, 0.14, 6]} />
        <meshBasicMaterial color={"#fff3b0"} toneMapped={false} />
      </mesh>
      {light > 0 ? <pointLight position={[0, 0.35, 0]} intensity={light * f(9)} distance={6} decay={1.6} color={"#ff9a4a"} /> : null}
    </group>
  );
};
export const Campfire: React.FC<{ g: number; p: Vec3; s?: number }> = ({ g, p, s = 1 }) => (
  <group position={p} scale={s}>
    {[0, 1, 2, 3].map((k) => (
      <B key={k} s={[0.06, 0.06, 0.42]} p={[0, 0.04, 0]} r={[0, (k * Math.PI) / 4, 0]} c={"#4a2c16"} />
    ))}
    {Array.from({ length: 8 }, (_, k) => (
      <B key={`s${k}`} s={[0.1, 0.08, 0.1]} p={[Math.cos(k * 0.785) * 0.3, 0.04, Math.sin(k * 0.785) * 0.3]} c={"#7d7f84"} />
    ))}
    <group position={[0, 0.06, 0]}>
      <Flames g={g} light={3} />
    </group>
  </group>
);

/** falling snow: instanced flakes in a box around `c`, deterministic per frame */
export const Snow: React.FC<{ g: number; c: Vec3; size?: Vec3; n?: number; speed?: number; o?: number }> = ({ g, c, size = [8, 5, 8], n = 500, speed = 1, o = 0.9 }) => {
  const seeds = useMemo(() => {
    const r = seeded("snow");
    return Array.from({ length: n }, () => [r(), r(), r(), r()]);
  }, [n]);
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const m = new THREE.Matrix4();
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    seeds.forEach(([a, b, cc, d], i) => {
      const fall = (b + (g * 0.004 * speed * (0.7 + d * 0.6)) / size[1]) % 1;
      const x = c[0] + (a - 0.5) * size[0] + Math.sin(g * 0.03 + d * 9) * 0.15;
      const y = c[1] + size[1] * (1 - fall);
      const z = c[2] + (cc - 0.5) * size[2];
      m.makeTranslation(x, y, z);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]}>
      <boxGeometry args={[0.022, 0.022, 0.022]} />
      <meshBasicMaterial color={"#ffffff"} transparent opacity={o} toneMapped={false} />
    </instancedMesh>
  );
};

/** blocky pine with snow caps */
export const Pine: React.FC<{ p: Vec3; s?: number; snow?: boolean }> = ({ p, s = 1, snow = true }) => (
  <group position={p} scale={s}>
    <B s={[0.16, 0.5, 0.16]} p={[0, 0.25, 0]} c={"#4a2c16"} />
    {[0, 1, 2].map((k) => (
      <group key={k}>
        <B s={[1.1 - k * 0.3, 0.45, 1.1 - k * 0.3]} p={[0, 0.7 + k * 0.42, 0]} c={"#1f4d34"} />
        {snow ? <B s={[1.0 - k * 0.3, 0.07, 1.0 - k * 0.3]} p={[0, 0.95 + k * 0.42, 0]} c={"#eef4fb"} /> : null}
      </group>
    ))}
  </group>
);

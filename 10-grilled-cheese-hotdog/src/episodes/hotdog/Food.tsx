/**
 * Food + tools, cartoon-toy look (soft rounded shapes, matte paint, a little gloss on oil/ketchup).
 * Every component is a pure function of its inputs (frame-driven by Episode).
 */
import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { seeded } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { RB } from "../../three/Props";
import { BOWL_R, BUN, DOG, GRATER, KNIFE, SAND, SPAT, SPAT_FLAT } from "./layout";

const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const M: React.FC<{ c: string; r?: number; m?: number; cc?: number }> = ({ c, r = 0.6, m = 0, cc = 0 }) =>
  cc ? <meshPhysicalMaterial color={c} roughness={r} metalness={m} clearcoat={cc} clearcoatRoughness={0.3} /> : <meshStandardMaterial color={c} roughness={r} metalness={m} />;

/* ---------------- hot dog ---------------- */
const RAW_DOG = "#e0705a", SEARED = "#a8432a";
/** capsule along x; scores = [stroke1, stroke2] progress (diagonal cuts appear as the blade passes) */
export const HotDog: React.FC<{ sear: number; scores: number[] }> = ({ sear, scores }) => {
  const L = DOG.len - 2 * DOG.r;
  const cuts: React.ReactNode[] = [];
  scores.forEach((pr, s) => {
    const n = Math.floor(pr * 5 + 0.001);
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + 0.02 + (i * (L - 0.04)) / 4;
      const ang = s === 0 ? 0.55 : 1.45; // stroke 1 on the front (camera) side, stroke 2 over the top
      cuts.push(
        <group key={`${s}-${i}`} position={[x, 0, 0]} rotation={[ang, 0, 0]}>
          <mesh position={[0, DOG.r - 0.0015, 0]} rotation={[0, 0.6, 0]}>
            <boxGeometry args={[0.004, 0.004, DOG.r * 1.5]} />
            <meshStandardMaterial color={mix("#8a2f22", "#4a1a10", sear)} roughness={0.8} />
          </mesh>
        </group>,
      );
    }
  });
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[DOG.r, L, 8, 20]} />
        <meshPhysicalMaterial color={mix(RAW_DOG, SEARED, sear)} roughness={0.45} clearcoat={0.35 * sear} clearcoatRoughness={0.4} />
      </mesh>
      {/* grill marks once seared */}
      {sear > 0.2 ? [-0.06, -0.02, 0.02, 0.06].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[DOG.r + 0.0005, 0.0022, 6, 20, Math.PI * 0.7]} />
          <meshBasicMaterial color="#3a160c" transparent opacity={Math.min(1, (sear - 0.2) * 2)} />
        </mesh>
      )) : null}
      {cuts}
    </group>
  );
};

/* ---------------- cheese shreds (static layer) ---------------- */
const SHRED = "#f6d36b", SHRED2 = "#f0c14d";
const useShreds = (seed: string, n: number, box: [number, number, number, number, number, number]) =>
  useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: n }).map(() => ({
      p: [box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), box[4] + r() * (box[5] - box[4])] as Vec3,
      rot: [r() * 0.5, r() * Math.PI, r() * 0.5] as Vec3,
      len: 0.025 + r() * 0.025,
      c: r() > 0.5 ? SHRED : SHRED2,
    }));
  }, [seed, n, box]);
const shredGeo = new THREE.BoxGeometry(1, 1, 1);
const Shreds: React.FC<{ items: ReturnType<typeof useShreds>; amount: number; tint?: number }> = ({ items, amount, tint = 0 }) => (
  <>
    {items.slice(0, Math.round(items.length * amount)).map((s, i) => (
      <mesh key={i} position={s.p} rotation={s.rot} scale={[s.len, 0.005, 0.007]} geometry={shredGeo}>
        <meshStandardMaterial color={mix(s.c, "#d8902a", tint)} roughness={0.7} />
      </mesh>
    ))}
  </>
);

/* ---------------- the sandwich: bun + dog + 2 cheese layers + crust + ketchup + bite ---------------- */
const BUN_C = "#eab06a", BUN_TOP = "#d98e44", CRUMB = "#f7e3bd";
const BOX1: [number, number, number, number, number, number] = [-BUN.len / 2 + 0.03, BUN.len / 2 - 0.03, 0, 0.012, -0.02, 0.02];
const BOX2: [number, number, number, number, number, number] = [-BUN.len / 2 + 0.02, BUN.len / 2 - 0.02, 0, 0.014, -BUN.w / 2 + 0.01, BUN.w / 2 - 0.01];
/**
 * Local frame: centre of the finished sandwich, x along it, +y = cheese (open) side, bun bottom at −SAND.h/2.
 * press: 0..1 squash; crust: 0..1 raw→golden; skirt: melted lace size; ketchup: 0..1 cap on +x; bitten: +x end gone.
 */
export const Sandwich: React.FC<{ dog: boolean; sear: number; c1: number; c2: number; press: number; crust: number; skirt: number; ketchup: number; bitten: boolean; showDog?: boolean }> = ({
  dog, sear, c1, c2, press, crust, skirt, ketchup, bitten, showDog = true,
}) => {
  const s1 = useShreds("c1", 70, BOX1);
  const s2 = useShreds("c2", 110, BOX2);
  const y0 = -SAND.h / 2;
  const sq = 1 - 0.1 * press;
  const cut = bitten ? 0.05 : 0;
  const len = BUN.len - cut;
  const golden = mix("#f6d36b", "#d9892b", crust);
  // crispy cheese crust: overlapping melted lumps over the top + a frilly lace edge (frico) round the rim
  const lace = useMemo(() => {
    const r = seeded("lace");
    const top = Array.from({ length: 44 }).map(() => ({ x: (r() - 0.5) * (BUN.len + 0.005), z: (r() - 0.5) * (BUN.w + 0.01), rad: 0.012 + r() * 0.012, t: r() }));
    const rim = Array.from({ length: 30 }).map((_, i) => {
      const a = (i / 30) * Math.PI * 2 + r() * 0.15;
      return { x: Math.cos(a) * (BUN.len / 2 + 0.006), z: Math.sin(a) * (BUN.w / 2 + 0.01), rad: 0.009 + r() * 0.01, t: r() };
    });
    return { top, rim };
  }, []);
  return (
    <group scale={[1, sq, 1]}>
      <group position={[-cut / 2, 0, 0]}>
        {/* bun: base + two soft sides, toasted top crust, crumb inside */}
        <RoundedBox args={[len, BUN.h * 0.45, BUN.w]} radius={0.02} smoothness={3} position={[0, y0 + BUN.h * 0.225, 0]} castShadow>
          <M c={mix(BUN_C, "#c9772f", crust * 0.4)} r={0.75} />
        </RoundedBox>
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[len, BUN.h, BUN.w * 0.34]} radius={0.022} smoothness={3} position={[0, y0 + BUN.h / 2, s * (BUN.w / 2 - BUN.w * 0.17)]} castShadow>
            <M c={BUN_TOP} r={0.7} />
          </RoundedBox>
        ))}
        <mesh position={[0, y0 + BUN.h * 0.45 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[len - 0.03, BUN.w * 0.34]} />
          <meshStandardMaterial color={CRUMB} roughness={0.9} />
        </mesh>
        {bitten ? [-0.03, 0, 0.03].map((z) => (
          <mesh key={z} position={[len / 2 - 0.004, y0 + SAND.h * 0.55, z]}>
            <sphereGeometry args={[0.026, 14, 10]} />
            <meshStandardMaterial color={CRUMB} roughness={0.9} />
          </mesh>
        )) : null}
      </group>
      {/* cheese layer 1 (in the trough) */}
      <group position={[-cut / 2, y0 + BUN.h * 0.45, 0]}>
        <Shreds items={s1} amount={c1} tint={crust * 0} />
      </group>
      {/* the dog in the bun */}
      {dog && showDog ? (
        <group position={[-cut / 2, y0 + BUN.h * 0.55 + DOG.r, 0]} scale={[(DOG.len - cut) / DOG.len, 1, 1]}>
          <HotDog sear={sear} scores={[1, 1]} />
        </group>
      ) : null}
      {/* cheese layer 2 (over the dog + bun) → fries into a golden crust */}
      <group position={[-cut / 2, y0 + BUN.h + 0.004, 0]}>
        {crust < 0.02 ? <Shreds items={s2} amount={c2} /> : null}
      </group>
      <group position={[-cut / 2, y0 + SAND.h - 0.02, 0]}>
        {crust >= 0.02 ? (
          <>
            <RoundedBox args={[len + 0.006, 0.012, BUN.w + 0.01]} radius={0.005} smoothness={3} position={[0, 0.008, 0]} castShadow>
              <meshPhysicalMaterial color={golden} roughness={0.45} clearcoat={0.5} clearcoatRoughness={0.35} />
            </RoundedBox>
            {lace.top.map((b, i) => (
              <mesh key={i} position={[Math.max(-len / 2, Math.min(len / 2, b.x)), 0.013, b.z]} scale={[1.5, 0.42, 1.2]} castShadow>
                <sphereGeometry args={[b.rad, 12, 8]} />
                <meshPhysicalMaterial color={mix(golden, b.t > 0.6 ? "#a9561b" : "#f2c25a", 0.15 + 0.3 * b.t * crust)} roughness={0.42} clearcoat={0.45} clearcoatRoughness={0.3} />
              </mesh>
            ))}
            {lace.rim.map((b, i) => (
              <mesh key={`r${i}`} position={[Math.max(-len / 2 - 0.006, Math.min(len / 2 + 0.006, b.x)), 0.006, b.z]} scale={[1.4, 0.3, 1.4]}>
                <sphereGeometry args={[b.rad, 10, 6]} />
                <meshStandardMaterial color={mix(golden, "#9a4a16", 0.35 + 0.35 * b.t * crust)} roughness={0.5} />
              </mesh>
            ))}
          </>
        ) : null}
        {/* melted lace skirt spreading past the bun (frico) */}
        {skirt > 0.02 ? (
          <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[len * (1 + 0.18 * skirt), BUN.w * (1 + 0.6 * skirt), 1]}>
            <circleGeometry args={[0.5, 28]} />
            <meshStandardMaterial color={mix("#f3cf6a", "#c47422", crust)} roughness={0.55} side={THREE.DoubleSide} transparent opacity={0.92} />
          </mesh>
        ) : null}
      </group>
      {/* ketchup on the +x end */}
      {ketchup > 0.01 ? (
        <group position={[len / 2 - cut / 2 - 0.016, 0, 0]} scale={[1, ketchup, 1]}>
          <RoundedBox args={[0.045, SAND.h * 0.95, BUN.w * 1.04]} radius={0.015} smoothness={3}>
            <meshPhysicalMaterial color="#c8231b" roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.15} />
          </RoundedBox>
        </group>
      ) : null}
    </group>
  );
};
/** the skirt circle is scaled to the bun's footprint; kept here so the plate/griddle can draw it consistently */
export const SKIRT_SCALE: Vec3 = [BUN.len, BUN.w, 1];

/* ---------------- tools ---------------- */
export const Knife: React.FC = () => (
  <group>
    <RB s={[KNIFE.handle, 0.024, 0.022]} c="#23262c" rad={0.009} />
    {[-0.03, 0.03].map((x) => <mesh key={x} position={[x, 0, 0.0115]}><cylinderGeometry args={[0.003, 0.003, 0.002, 10]} /><meshStandardMaterial color="#c9ced6" metalness={0.8} roughness={0.3} /></mesh>)}
    <RB s={[0.012, 0.03, 0.018]} p={[KNIFE.handle / 2 + 0.004, -0.002, 0]} c="#c9ced6" rad={0.004} metal={0.8} rough={0.25} />
    {/* blade: edge at −0.8 × height, spine at +0.2; the tip tapers */}
    <mesh position={[0.05 + KNIFE.blade * 0.45, -KNIFE.bladeH * 0.3, 0]}>
      <boxGeometry args={[KNIFE.blade * 0.9, KNIFE.bladeH, 0.003]} />
      <meshStandardMaterial color="#dfe4ea" metalness={0.85} roughness={0.22} />
    </mesh>
    <mesh position={[0.05 + KNIFE.blade * 0.93, -KNIFE.bladeH * 0.55, 0]} rotation={[0, 0, 0.6]}>
      <boxGeometry args={[KNIFE.blade * 0.14, KNIFE.bladeH * 0.55, 0.003]} />
      <meshStandardMaterial color="#dfe4ea" metalness={0.85} roughness={0.22} />
    </mesh>
  </group>
);
/** spatula; the blade is pitched so it lies flat when the shaft is tilted 0.12 rad down */
export const Spatula: React.FC = () => {
  const n0 = SPAT.handle / 2;
  const bc = n0 + SPAT.neck + SPAT.blade[0] / 2;
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.013, 0.011, SPAT.handle, 16]} />
        <meshStandardMaterial color="#23262c" roughness={0.6} />
      </mesh>
      <mesh position={[n0 + SPAT.neck / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.004, 0.004, SPAT.neck, 10]} />
        <meshStandardMaterial color="#c9ced6" metalness={0.8} roughness={0.3} />
      </mesh>
      <group position={[bc, 0, 0]} rotation={[0, 0, SPAT_FLAT]}>
        <RB s={SPAT.blade} c="#d7dde4" rad={0.0018} metal={0.8} rough={0.25} />
        {[-0.025, 0, 0.025].map((z) => <RB key={z} s={[SPAT.blade[0] * 0.55, 0.005, 0.006]} p={[0.005, 0, z]} c="#5a6068" rad={0.002} />)}
      </group>
    </group>
  );
};
/** rotary cheese mill: origin = grip point (body mid-height) */
export const Grater: React.FC<{ turn: number }> = ({ turn }) => {
  const b = -GRATER.grip;
  return (
    <group>
      <mesh position={[0, b + 0.03, 0]} castShadow>
        <cylinderGeometry args={[GRATER.r, GRATER.r, 0.06, 24]} />
        <meshStandardMaterial color="#c9ced6" metalness={0.75} roughness={0.3} />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[Math.cos(i * 0.63 + turn) * (GRATER.r + 0.0005), b + 0.03, Math.sin(i * 0.63 + turn) * (GRATER.r + 0.0005)]} rotation={[0, -(i * 0.63 + turn), 0]}>
          <boxGeometry args={[0.002, 0.04, 0.006]} />
          <meshStandardMaterial color="#6b7079" />
        </mesh>
      ))}
      <mesh position={[0, b + 0.1, 0]}>
        <cylinderGeometry args={[GRATER.r - 0.002, GRATER.r - 0.002, 0.08, 24]} />
        <meshPhysicalMaterial color="#e9f4f6" roughness={0.1} transmission={0} transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, b + 0.1, 0]}>
        <cylinderGeometry args={[GRATER.r - 0.01, GRATER.r - 0.01, 0.07, 18]} />
        <meshStandardMaterial color="#f6c94e" roughness={0.6} />
      </mesh>
      <RB s={[GRATER.r * 2 + 0.006, 0.04, GRATER.r * 2 + 0.006]} p={[0, b + 0.16, 0]} c="#e4572e" rad={0.015} />
      <mesh position={[0, b + 0.19, 0]}><sphereGeometry args={[0.016, 14, 10]} /><meshStandardMaterial color="#2b2f36" /></mesh>
    </group>
  );
};
/** falling shreds below the grater mouth (local to the mouth; fall = distance to the bun) */
export const FallingShreds: React.FC<{ g: number; fall: number; on: boolean }> = ({ g, fall, on }) => {
  const items = useMemo(() => { const r = seeded("fall"); return Array.from({ length: 26 }).map(() => ({ ph: r(), x: (r() - 0.5) * 0.05, z: (r() - 0.5) * 0.05, rot: r() * 6 })); }, []);
  if (!on) return null;
  return (
    <>
      {items.map((s, i) => {
        const t = (g / 9 + s.ph) % 1;
        return (
          <mesh key={i} position={[s.x * (1 + t), -fall * t * t, s.z * (1 + t)]} rotation={[s.rot + t * 3, s.rot, t * 2]} scale={[0.03, 0.005, 0.007]} geometry={shredGeo}>
            <meshStandardMaterial color={i % 2 ? SHRED : SHRED2} roughness={0.7} />
          </mesh>
        );
      })}
    </>
  );
};
export const Butter: React.FC<{ melt: number }> = ({ melt }) => (
  <group>
    {melt < 0.98 ? (
      <RoundedBox args={[0.05, 0.022 * (1 - 0.8 * melt), 0.036]} radius={0.004} smoothness={2} position={[0, 0.011 * (1 - 0.8 * melt), 0]} castShadow>
        <meshPhysicalMaterial color="#f7e08a" roughness={0.35} clearcoat={0.4} />
      </RoundedBox>
    ) : null}
    {melt > 0.02 ? (
      <mesh position={[0, 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.025 + 0.05 * melt, 28]} />
        <meshPhysicalMaterial color="#f2c94c" roughness={0.12} clearcoat={1} transparent opacity={0.75} />
      </mesh>
    ) : null}
  </group>
);
export const Bowl: React.FC<{ dipped: number }> = ({ dipped }) => (
  <group>
    <mesh position={[0, 0.026, 0]} castShadow>
      <cylinderGeometry args={[BOWL_R, BOWL_R * 0.7, 0.052, 28]} />
      <meshStandardMaterial color="#f4f1ea" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[BOWL_R - 0.008, 28]} />
      <meshPhysicalMaterial color="#c8231b" roughness={0.2} clearcoat={0.9} />
    </mesh>
    {dipped > 0 ? <mesh position={[-0.01, 0.043, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.012, 0.03, 20]} /><meshBasicMaterial color="#8a1410" transparent opacity={0.5 * dipped} /></mesh> : null}
  </group>
);
export const Plate: React.FC<{ r?: number }> = ({ r = 0.16 }) => (
  <group>
    <mesh position={[0, 0.008, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[r, r * 0.8, 0.016, 36]} />
      <meshStandardMaterial color="#f7f4ee" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.0165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r * 0.82, r * 0.88, 36]} />
      <meshBasicMaterial color="#7fd6d6" />
    </mesh>
  </group>
);
/** steam puffs + sizzle bubbles over a spot on the griddle */
export const Steam: React.FC<{ g: number; at: Vec3; k: number; seed: string }> = ({ g, at, k, seed }) => {
  const puffs = useMemo(() => { const r = seeded(seed); return Array.from({ length: 12 }).map(() => ({ ph: r(), x: (r() - 0.5) * 0.22, z: (r() - 0.5) * 0.1, s: 0.018 + r() * 0.02 })); }, [seed]);
  const bub = useMemo(() => { const r = seeded(seed + "b"); return Array.from({ length: 22 }).map(() => ({ ph: r(), x: (r() - 0.5) * 0.3, z: (r() - 0.5) * 0.16 })); }, [seed]);
  return (
    <group position={at}>
      {puffs.map((p, i) => {
        const t = (g / 45 + p.ph) % 1;
        return (
          <mesh key={i} position={[p.x + Math.sin(t * 5 + i) * 0.02, 0.03 + t * 0.32, p.z]} scale={p.s * (1 + t * 2.2)}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.13 * k * Math.sin(Math.PI * t)} depthWrite={false} />
          </mesh>
        );
      })}
      {bub.map((b, i) => {
        const t = (g / 7 + b.ph) % 1;
        return (
          <mesh key={`b${i}`} position={[b.x, 0.002 + t * 0.006, b.z]} scale={0.004 * (1 - t) * k}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#fff3c4" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

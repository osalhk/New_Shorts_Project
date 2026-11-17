import React from "react";
import * as THREE from "three";
import type { Vec3 } from "../../lib/types";
import { BOX, THICK, WALL_H } from "./layout";

/**
 * Pizza box built from hinged panels so every fold is a real rotation about a visible hinge.
 * Base (local frame: origin = base centre on its bottom, +z = front lip, −z = back hinge):
 *   A  x[-.14,.14] z[.06,.2]   floor of the wedge (slices stack here), front wall stays up
 *   SL/SR x[±.14,±.2] z[.06,.2] side flaps → fold UP 90° = side walls
 *   K  x[-.14,.14] z[-.2,.06]  W (back wall, rises 90°) → F (top flap, folds over) → T (tuck tab, folds down)
 *   gussets x[±.14,±.2] on W/F/T fold flat inward onto K before it rises
 * Lid (local frame: origin = lid centre, +y = inner face): 4 quadrants for fold/crease/rip.
 */
export const KRAFT = "#b9894f";
export const INNER = "#e6cda3";
export const GOLD = "#ffc531";
const H = 0.2;
const CW = 0.14; // half width of the wedge

/** a flat board x[x0,x1] z[z0,z1] lying on local y=0 (inner face up) */
const Board: React.FC<{ x0: number; x1: number; z0: number; z1: number; top?: string; o?: number }> = ({ x0, x1, z0, z1, top = INNER, o = 1 }) => {
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const tr = o < 1;
  return (
    <group position={[cx, THICK / 2, cz]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, THICK, d]} />
        <meshStandardMaterial color={KRAFT} roughness={0.85} transparent={tr} opacity={o} />
      </mesh>
      <mesh position={[0, THICK / 2 + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w - 0.002, d - 0.002]} />
        <meshStandardMaterial color={top} roughness={0.9} transparent={tr} opacity={o} />
      </mesh>
    </group>
  );
};
/** low wall along an edge: from (ax,az) to (bx,bz) on top of a board */
const Wall: React.FC<{ a: [number, number]; b: [number, number] }> = ({ a, b }) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, THICK + WALL_H / 2, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]} castShadow receiveShadow>
      <boxGeometry args={[len, WALL_H, THICK]} />
      <meshStandardMaterial color={KRAFT} roughness={0.85} />
    </mesh>
  );
};
/** glowing hinge line from a to b (local), drawn just above the board */
export const Glow: React.FC<{ a: Vec3; b: Vec3; o: number; w?: number }> = ({ a, b, o, w = 0.007 }) => {
  if (o <= 0.01) return null;
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
  return (
    <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q}>
      <boxGeometry args={[d.length(), w, w]} />
      <meshBasicMaterial color={GOLD} transparent opacity={o} toneMapped={false} />
    </mesh>
  );
};

export type BaseState = {
  /** 0..1 per side: gusset strips fold flat inward onto K */
  gusL: number; gusR: number;
  /** 0..1 per side: side flaps fold up to walls */
  sideL: number; sideR: number;
  wall: number; flap: number; tab: number;
  /** glow opacities */
  gHinge: number; gWalls: number;
};
export const BASE0: BaseState = { gusL: 0, gusR: 0, sideL: 0, sideR: 0, wall: 0, flap: 0, tab: 0, gHinge: 0, gWalls: 0 };

const Gusset: React.FC<{ side: 1 | -1; u: number; z0: number; z1: number; back?: boolean }> = ({ side, u, z0, z1, back }) => (
  // hinge along x = side*CW; folds inward on top (left: rot z −π·u, right: +π·u); local −y offset = lift once flipped
  <group position={[side * CW, 0, 0]} rotation={[0, 0, side * Math.PI * u]}>
    <group position={[0, -1.3 * THICK * u, 0]}>
      <Board x0={0} x1={side * (H - CW)} z0={z0} z1={z1} />
      {u < 0.5 ? <Wall a={[side * (H - CW), z0]} b={[side * (H - CW), z1]} /> : null}
      {back && u < 0.5 ? <Wall a={[0, z0]} b={[side * (H - CW), z0]} /> : null}
    </group>
  </group>
);

/** The base tray. Children are rendered inside its local frame (e.g. stacked slices). */
export const Base: React.FC<{ s: BaseState; children?: React.ReactNode }> = ({ s, children }) => {
  const r90 = Math.PI / 2;
  return (
    <group>
      {/* A: wedge floor + front wall */}
      <Board x0={-CW} x1={CW} z0={0.06} z1={H} />
      <Wall a={[-CW, H]} b={[CW, H]} />
      {/* side flaps → walls */}
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * CW, 0, 0]} rotation={[0, 0, side * r90 * (side === -1 ? s.sideL : s.sideR)]}>
          <Board x0={0} x1={side * (H - CW)} z0={0.06} z1={H} />
          <Wall a={[side * (H - CW), 0.06]} b={[side * (H - CW), H]} />
          <Wall a={[0, H]} b={[side * (H - CW), H]} />
          <Glow a={[side * (H - CW), THICK + 0.002, 0.06]} b={[side * (H - CW), THICK + 0.002, H]} o={s.gWalls} />
        </group>
      ))}
      {/* K chain: W (z .06→0) → F (0→−.14) → T (−.14→−.2) */}
      <group position={[0, 0, 0.06]} rotation={[r90 * s.wall, 0, 0]}>
        <Board x0={-CW} x1={CW} z0={-0.06} z1={0} />
        <Gusset side={-1} u={s.gusL} z0={-0.06} z1={0} />
        <Gusset side={1} u={s.gusR} z0={-0.06} z1={0} />
        <Glow a={[-CW, THICK + 0.002, -0.06]} b={[CW, THICK + 0.002, -0.06]} o={s.gWalls} />
        <group position={[0, 0, -0.06]} rotation={[r90 * s.flap, 0, 0]}>
          <Board x0={-CW} x1={CW} z0={-0.14} z1={0} />
          <Gusset side={-1} u={s.gusL} z0={-0.14} z1={0} />
          <Gusset side={1} u={s.gusR} z0={-0.14} z1={0} />
          <group position={[0, 0, -0.14]} rotation={[r90 * s.tab, 0, 0]}>
            <Board x0={-CW} x1={CW} z0={-0.06} z1={0} />
            <Wall a={[-CW, -0.06]} b={[CW, -0.06]} />
            <Gusset side={-1} u={s.gusL} z0={-0.06} z1={0} back />
            <Gusset side={1} u={s.gusR} z0={-0.06} z1={0} back />
          </group>
        </group>
      </group>
      {/* tear line where the lid hinges (back top edge) */}
      <Glow a={[-H, THICK + WALL_H, -H]} b={[H, THICK + WALL_H, -H]} o={s.gHinge} w={0.009} />
      {children}
    </group>
  );
};

export type LidState = { foldA: number; foldB: number; creaseA: number; creaseB: number; gapX: number; gapZ: number; spread: number[]; logo: number; gFold: number };
export const LID0: LidState = { foldA: 0, foldB: 0, creaseA: 0, creaseB: 0, gapX: 0, gapZ: 0, spread: [0, 0, 0, 0], logo: 1, gFold: 0 };
/** quadrant order (used for plates): front-left, front-right, back-left, back-right */
export const QUADS: [1 | -1, 1 | -1][] = [[-1, 1], [1, 1], [-1, -1], [1, -1]];

/** Lid in its local frame (centre origin, inner face +y). */
export const Lid: React.FC<{ s: LidState }> = ({ s }) => (
  <group>
    {QUADS.map(([sx, sz], i) => {
      const gx = sx * (s.gapX + s.spread[i]), gz = sz * (s.gapZ + s.spread[i]);
      const q = (
        <group position={[gx, 0, gz]}>
          <Board x0={0} x1={sx * H} z0={0} z1={sz * H} />
          {/* crease marks on the inner face */}
          {s.creaseA > 0.01 ? (
            <mesh position={[sx * 0.002, THICK + 0.0009, (sz * H) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.004, H]} />
              <meshBasicMaterial color="#8a6334" transparent opacity={s.creaseA} />
            </mesh>
          ) : null}
          {s.creaseB > 0.01 ? (
            <mesh position={[(sx * H) / 2, THICK + 0.0009, sz * 0.002]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[H, 0.004]} />
              <meshBasicMaterial color="#8a6334" transparent opacity={s.creaseB} />
            </mesh>
          ) : null}
        </group>
      );
      // fold A: right half over the left (about local z axis); fold B: front half over the back (about x)
      const lifted = (sx > 0 && s.foldA > 0) || (sz > 0 && s.foldB > 0) ? 0.003 : 0;
      return (
        <group key={i} position={[0, lifted, 0]}>
          <group rotation={[0, 0, sx > 0 ? Math.PI * s.foldA : 0]}>
            <group rotation={[sz > 0 ? -Math.PI * s.foldB : 0, 0, 0]}>{q}</group>
          </group>
        </group>
      );
    })}
    {/* fold-line guides */}
    <Glow a={[0, THICK + 0.002, -H]} b={[0, THICK + 0.002, H]} o={s.gFold * (s.foldB > 0 || s.creaseA > 0.5 ? 0 : 1)} />
    <Glow a={[-H, THICK + 0.002, 0]} b={[H, THICK + 0.002, 0]} o={s.gFold * (s.creaseA > 0.5 && s.creaseB < 0.5 ? 1 : 0)} />
    {/* printed logo on the outer face (visible when the box is closed) */}
    {s.logo > 0.01 ? (
      <group position={[0, -0.0008, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[0.085, 0.11, 48]} />
          <meshBasicMaterial color="#c8322b" side={THREE.DoubleSide} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.06, 32]} />
          <meshBasicMaterial color="#c8322b" side={THREE.DoubleSide} />
        </mesh>
      </group>
    ) : null}
  </group>
);

/** One pizza slice (1/8). Origin = the slice tip; `yaw` rotates its bisector to world angle (atan2(x,z)). */
const R = 0.175;
export const Slice: React.FC<{ i: number; pos: Vec3; yaw: number; o?: number }> = ({ i, pos, yaw }) => {
  const th = (i * Math.PI) / 4;
  const rot = yaw - (th + Math.PI / 8);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.004, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[R, R, 0.008, 12, 1, false, th, Math.PI / 4]} />
        <meshStandardMaterial color="#d79b4e" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.0095, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[R - 0.018, R - 0.018, 0.004, 12, 1, false, th + 0.01, Math.PI / 4 - 0.02]} />
        <meshStandardMaterial color="#f2c14e" roughness={0.6} />
      </mesh>
      {[0.07, 0.125].map((d, k) => {
        const a = th + Math.PI / 8 + (k ? 0.12 : -0.15);
        return (
          <mesh key={k} position={[Math.sin(a) * d, 0.0122, Math.cos(a) * d]}>
            <cylinderGeometry args={[0.017, 0.017, 0.002, 16]} />
            <meshStandardMaterial color="#b0302a" roughness={0.5} />
          </mesh>
        );
      })}
    </group>
  );
};
export const SLICE_R = R;
export { BOX };

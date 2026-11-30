import { RoundedBox } from "@react-three/drei";
import React from "react";
import * as THREE from "three";
import { ik2, toLocal } from "../fable/kit";
import { clamp } from "../lib/anim";
import { CharState, hipHeight, LEG } from "../lib/rig";
import type { CharacterId, PropName, Vec3 } from "../lib/types";
import { Prop } from "./Props";
import { ToyHand } from "../huhly/ToyHand";

export type Look = {
  skin: string;
  skinShade: string;
  shirt: string;
  pants: string;
  shoes: string;
  hair: string;
  vest?: string;
  vestStripe?: string;
  helmet?: string;
  scarf?: string;
  glasses?: string;
  hairStyle?: "helmet" | "tufts" | "curls" | "puff" | "sidesweep" | "bob";
  blush?: string;
  inner?: string;
  bag?: string;
  brow?: string;
  /** tracksuit trim colour: front zip, side stripes and a tiny whistle */
  trim?: string;
  /** 06 costumes: a hat replaces the hair style with short hair under the hat */
  hat?: "straw" | "sheriff" | "wig" | "top" | "cap" | "bonnet";
  hatColor?: string;
  hatBand?: string;
  /** long coat: coat-coloured skirt panels below the waist + lapels */
  coat?: string;
  badge?: boolean;
  mustache?: string;
};

export const LOOKS: Record<CharacterId, Look> = {
  mira: {
    skin: "#9a6240",
    skinShade: "#7d4c31",
    shirt: "#2a8c8c",
    pants: "#2b3550",
    shoes: "#3b2a20",
    hair: "#24160f",
    vest: "#ff7a1a",
    vestStripe: "#eef4f2",
    helmet: "#ffd23f",
    hairStyle: "helmet",
  },
  theo: {
    skin: "#f0c4a0",
    skinShade: "#d9a582",
    shirt: "#e2a93b",
    pants: "#5d4f86",
    shoes: "#5a3825",
    hair: "#c4572a",
    scarf: "#3f8f5a",
    glasses: "#1f2328",
    hairStyle: "tufts",
    brow: "#8a3a1a",
  },
  niko: {
    skin: "#8a5536",
    skinShade: "#714329",
    shirt: "#1f8a86",
    inner: "#f1e6cf",
    pants: "#3a3d44",
    shoes: "#2a2a2e",
    hair: "#1b120d",
    hairStyle: "curls",
  },
  castNiko: {
    // 08: user asked for fairer skin ("shall we the characters more fair in skin colors")
    skin: "#f6bb90",
    skinShade: "#de9c72",
    shirt: "#1f8a86",
    inner: "#f1e6cf",
    pants: "#3a3d44",
    shoes: "#ece8df",
    hair: "#1d140f",
    hairStyle: "sidesweep",
    brow: "#1d140f",
  },
  castMira: {
    skin: "#fbbd9c",
    skinShade: "#e3a17f",
    shirt: "#6d3a73",
    inner: "#f1e6cf",
    pants: "#2a2d36",
    shoes: "#33363d",
    hair: "#17100c",
    hairStyle: "bob",
    bag: "#e2a93b",
    brow: "#17100c",
  },
  rafi: {
    skin: "#c98e64",
    skinShade: "#b07650",
    shirt: "#2f6b45",
    pants: "#2c3f63",
    shoes: "#f2efe6",
    hair: "#3a2414",
    hairStyle: "curls",
    brow: "#3a2414",
  },
  jo: {
    skin: "#7a4b2e",
    skinShade: "#653d25",
    shirt: "#e86a50",
    pants: "#3a3d44",
    shoes: "#2b2f36",
    hair: "#24160f",
    hairStyle: "puff",
  },
  coach: {
    skin: "#c98e64",
    skinShade: "#b07650",
    shirt: "#34373e",
    pants: "#34373e",
    shoes: "#f4f2ec",
    hair: "#1d140f",
    hairStyle: "sidesweep",
    brow: "#1d140f",
    trim: "#f2b632",
  },
  mira2: {
    skin: "#a8704b",
    skinShade: "#8c5a3a",
    shirt: "#6d3a73",
    inner: "#f3e2c4",
    pants: "#2c3348",
    shoes: "#4a2e22",
    hair: "#20140e",
    hairStyle: "puff",
    bag: "#e2a93b",
  },
  /* ---- 06 sheriff-notch cast: Jo = the farmer, Rafi = the sheriff (same faces as coin-toss) ---- */
  farmer: {
    skin: "#7a4b2e", skinShade: "#653d25", shirt: "#e86a50", pants: "#5a4632", shoes: "#3b2a20", hair: "#24160f",
    hairStyle: "puff", scarf: "#3f8f5a", hat: "straw", hatColor: "#e3c275", hatBand: "#e2a93b",
  },
  sheriff: {
    skin: "#c98e64", skinShade: "#b07650", shirt: "#2f6b45", pants: "#2c3f63", shoes: "#2a1d14", hair: "#3a2414",
    hairStyle: "curls", brow: "#3a2414", hat: "sheriff", hatColor: "#7a4a26", hatBand: "#3a2414", coat: "#a8322d",
    badge: true, mustache: "#3a2414",
  },
  judge: {
    skin: "#f0c4a0", skinShade: "#d9a582", shirt: "#1f1d24", inner: "#f4f1ea", pants: "#1f1d24", shoes: "#141218",
    hair: "#ecebe6", glasses: "#c9a23a", hat: "wig", hatColor: "#ecebe6", coat: "#1f1d24", brow: "#9a958c",
  },
  wife: {
    skin: "#7a4b2e", skinShade: "#653d25", shirt: "#6d3a73", inner: "#f1e6cf", pants: "#4a3550", shoes: "#3b2a20",
    hair: "#17100c", hairStyle: "bob", hat: "bonnet", hatColor: "#f1e6cf", brow: "#17100c",
  },
  kid: {
    skin: "#8a5536", skinShade: "#714329", shirt: "#e2a93b", pants: "#3a3d44", shoes: "#2a2a2e", hair: "#1b120d",
    hairStyle: "curls", scarf: "#c0392b",
  },
  clerk: {
    skin: "#f0c4a0", skinShade: "#d9a582", shirt: "#2b2f3a", inner: "#f1e6cf", pants: "#2b2f3a", shoes: "#141218",
    hair: "#8a3a1a", hairStyle: "tufts", glasses: "#1f2328", hat: "top", hatColor: "#1d1d22", hatBand: "#8a2a2a",
    brow: "#8a3a1a", mustache: "#8a3a1a",
  },
  vil1: { skin: "#9a6240", skinShade: "#7d4c31", shirt: "#2a8c8c", pants: "#2b3550", shoes: "#3b2a20", hair: "#24160f", hairStyle: "sidesweep", hat: "cap", hatColor: "#5a6b3a" },
  vil2: { skin: "#f0c4a0", skinShade: "#d9a582", shirt: "#b8553a", pants: "#4a3a2a", shoes: "#3b2a20", hair: "#c4572a", hairStyle: "tufts", hat: "bonnet", hatColor: "#e9dcc0", brow: "#8a3a1a" },
  vil3: { skin: "#6f4127", skinShade: "#5a3420", shirt: "#3f5f9a", pants: "#2a2d36", shoes: "#33363d", hair: "#17100c", hairStyle: "bob", brow: "#17100c" },
  vil4: { skin: "#c98e64", skinShade: "#b07650", shirt: "#7a6a3a", pants: "#3a3d44", shoes: "#2a2a2e", hair: "#4a3020", hairStyle: "curls", hat: "straw", hatColor: "#cfae62", mustache: "#4a3020" },
};

const Mat: React.FC<{ c: string; rough?: number; emissive?: string; ei?: number }> = ({
  c,
  rough = 0.75,
  emissive,
  ei = 0,
}) => (
  <meshStandardMaterial
    color={c}
    roughness={rough}
    metalness={0}
    emissive={emissive ?? "#000000"}
    emissiveIntensity={ei}
  />
);

const Box: React.FC<{
  s: Vec3;
  p?: Vec3;
  r?: Vec3;
  c: string;
  round?: number;
  rough?: number;
  shadow?: boolean;
}> = ({ s, p = [0, 0, 0], r = [0, 0, 0], c, round = 0, rough, shadow = true }) =>
  round > 0 ? (
    <RoundedBox args={s} radius={round} smoothness={3} position={p} rotation={r} castShadow={shadow} receiveShadow>
      <Mat c={c} rough={rough} />
    </RoundedBox>
  ) : (
    <mesh position={p} rotation={r} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
      <Mat c={c} rough={rough} />
    </mesh>
  );

/** Flat face feature: unlit-ish so features stay readable regardless of light. */
const Feat: React.FC<{ s: [number, number]; p: Vec3; r?: number; c: string; o?: number }> = ({
  s,
  p,
  r = 0,
  c,
  o = 1,
}) => (
  <mesh position={p} rotation={[0, 0, r]}>
    <planeGeometry args={s} />
    <meshBasicMaterial color={c} transparent={o < 1} opacity={o} toneMapped={false} />
  </mesh>
);

const Ellipse: React.FC<{ w: number; h: number; p: Vec3; c: string }> = ({ w, h, p, c }) => (
  <mesh position={p} scale={[w, h, 1]}>
    <circleGeometry args={[0.5, 28]} />
    <meshBasicMaterial color={c} toneMapped={false} />
  </mesh>
);

const HEAD = { w: 0.64, h: 0.58, d: 0.56 };
const FACE_Z = HEAD.d / 2 + 0.004;

type Props = {
  id: CharacterId;
  state: CharState;
  cameraPos: Vec3;
  scale?: number;
  /** optional override for prop (e.g. scene-specific) */
  propOverride?: PropName;
  propHeat?: number;
  /** audio-driven mouth (0..1 openness) that replaces the keyframed approximate speech */
  mouthLevel?: number;
  mouthSeed?: number;
  /** optional reach-to-target arms (world targets, null = relaxed rest); u blends a→b */
  reach?: { L?: Reach; R?: Reach };
  /** costume extras toggled mid-episode */
  dress?: { headband?: string };
  /** hide the box hands at the end of IK arms (a detailed hand is rendered separately) */
  hideHands?: { L?: boolean; R?: boolean };
  /** IK arms as one continuous tapered limb: rounded shoulder, elbow and wrist joints + cuff (no box seams) */
  smoothArms?: boolean;
  /** 10 v2: world ground points of the left/right foot → legs solved by two-bone IK (planted feet, real steps) */
  feet?: { L: Vec3; R: Vec3 };
  /** frame (finger life on the FK hands) */
  t?: number;
};
/** pole: optional torso-local elbow pole (09: "elbow moves out" tell); default back/down */
export type Reach = { a: Vec3 | null; b: Vec3 | null; u: number; pole?: Vec3 };
const DOWN = new THREE.Vector3(0, -1, 0);
/** darken a hex colour (k = 0..1 of the original brightness) */
export const shade = (hex: string, k: number) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
/** hands get more top light than the face: tone them toward skinShade so they read as the same skin */
export const handSkin = (look: Look) => "#" + new THREE.Color(look.skin).lerp(new THREE.Color(look.skinShade), 0.4).getHexString();
/** box segment hanging from `a` to `b` (arm parts in IK mode) */
/** tapered limb from a (radius r0) to b (radius r1) with ball joints at both ends → continuous, seamless */
const Limb: React.FC<{ a: Vec3; b: Vec3; r0: number; r1: number; c: string }> = ({ a, b, r0, r1, c }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const l = Math.max(0.005, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  return (
    <>
      <mesh position={mid} quaternion={q} castShadow receiveShadow>
        <cylinderGeometry args={[r1, r0, l, 24, 1, true]} />
        <meshStandardMaterial color={c} roughness={0.8} />
      </mesh>
      <mesh position={A} castShadow receiveShadow>
        <sphereGeometry args={[r0, 24, 16]} />
        <meshStandardMaterial color={c} roughness={0.8} />
      </mesh>
      <mesh position={B} castShadow receiveShadow>
        <sphereGeometry args={[r1, 24, 16]} />
        <meshStandardMaterial color={c} roughness={0.8} />
      </mesh>
    </>
  );
};
const Seg: React.FC<{ a: Vec3; b: Vec3; w: number; c: string; children?: React.ReactNode }> = ({ a, b, w, c, children }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const l = Math.max(0.02, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(DOWN, d.normalize());
  return (
    <group position={A} quaternion={q}>
      <RoundedBox args={[w, l + 0.04, w]} radius={0.04} smoothness={3} position={[0, -l / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={c} roughness={0.75} metalness={0} />
      </RoundedBox>
      <group position={[0, -l, 0]}>{children}</group>
    </group>
  );
};

/** 06 costume hats (head-local; the head box spans y 0..0.6, face at +z) */
const Hat: React.FC<{ look: Look }> = ({ look }) => {
  const c = look.hatColor ?? "#7a4a26", band = look.hatBand ?? "#3a2414";
  const shortHair = (
    <>
      <Box s={[0.66, 0.28, 0.12]} p={[0, 0.45, -0.26]} c={look.hair} round={0.05} />
      <Box s={[0.06, 0.2, 0.3]} p={[0.33, 0.46, -0.08]} c={look.hair} round={0.03} />
      <Box s={[0.06, 0.2, 0.3]} p={[-0.33, 0.46, -0.08]} c={look.hair} round={0.03} />
    </>
  );
  if (look.hat === "wig")
    return (
      <>
        <Box s={[0.74, 0.2, 0.66]} p={[0, 0.66, -0.03]} c={c} round={0.09} />
        {[-1, 1].flatMap((sd) => [0.5, 0.34, 0.18].map((y, i) => <Box key={`${sd}${i}`} s={[0.12, 0.15, 0.4]} p={[0.37 * sd, y, -0.08]} c={c} round={0.06} />))}
        <Box s={[0.7, 0.5, 0.14]} p={[0, 0.36, -0.3]} c={c} round={0.06} />
      </>
    );
  if (look.hat === "top")
    return (
      <>
        {shortHair}
        <Box s={[0.8, 0.04, 0.74]} p={[0, 0.63, 0]} c={c} round={0.015} />
        <Box s={[0.56, 0.42, 0.52]} p={[0, 0.85, 0]} c={c} round={0.04} />
        <Box s={[0.57, 0.07, 0.53]} p={[0, 0.68, 0]} c={band} round={0.02} />
      </>
    );
  if (look.hat === "cap")
    return (
      <>
        {shortHair}
        <Box s={[0.7, 0.16, 0.64]} p={[0, 0.66, -0.02]} c={c} round={0.07} />
        <Box s={[0.5, 0.03, 0.2]} p={[0, 0.6, 0.38]} r={[0.15, 0, 0]} c={c} round={0.01} />
      </>
    );
  if (look.hat === "bonnet")
    return (
      <>
        <Box s={[0.74, 0.22, 0.6]} p={[0, 0.64, -0.06]} c={c} round={0.09} />
        <Box s={[0.08, 0.42, 0.56]} p={[0.36, 0.42, -0.05]} c={c} round={0.04} />
        <Box s={[0.08, 0.42, 0.56]} p={[-0.36, 0.42, -0.05]} c={c} round={0.04} />
        <Box s={[0.7, 0.4, 0.1]} p={[0, 0.42, -0.31]} c={c} round={0.04} />
      </>
    );
  // straw (farmer) / sheriff: wide brim + crown; the sheriff's brim curls up at the sides
  const sheriff = look.hat === "sheriff";
  return (
    <>
      {shortHair}
      <Box s={[1.02, 0.045, 0.94]} p={[0, 0.62, 0.02]} c={c} round={0.02} rough={sheriff ? 0.7 : 0.9} />
      {sheriff ? (
        <>
          <Box s={[0.16, 0.04, 0.86]} p={[0.5, 0.68, 0.02]} r={[0, 0, 0.55]} c={c} round={0.015} />
          <Box s={[0.16, 0.04, 0.86]} p={[-0.5, 0.68, 0.02]} r={[0, 0, -0.55]} c={c} round={0.015} />
          <Box s={[0.6, 0.3, 0.56]} p={[0, 0.8, 0]} c={c} round={0.08} />
          <Box s={[0.18, 0.05, 0.5]} p={[0, 0.955, 0]} c={band} round={0.02} />
        </>
      ) : (
        <Box s={[0.62, 0.24, 0.58]} p={[0, 0.76, 0]} c={c} round={0.1} rough={0.9} />
      )}
      <Box s={sheriff ? [0.62, 0.07, 0.58] : [0.64, 0.07, 0.6]} p={[0, 0.67, 0]} c={band} round={0.02} />
    </>
  );
};

export const Character: React.FC<Props> = ({ id, state, cameraPos, scale = 1, propOverride, propHeat = 0, mouthLevel, mouthSeed = 0, reach, dress, hideHands, smoothArms, feet, t = 0 }) => {
  const look = LOOKS[id];
  const { pose, expr } = state;
  const hipY = hipHeight(pose) - expr.recoil * 0.05;
  const prop = propOverride ?? state.prop;

  /* ---- gaze ---------------------------------------------------- */
  const headWorld: Vec3 = [state.pos[0], state.pos[1] + hipY * scale + 1.0 * scale, state.pos[2]];
  const tgt = state.gaze === "camera" ? cameraPos : state.gaze;
  const dx = tgt[0] - headWorld[0];
  const dy = tgt[1] - headWorld[1];
  const dz = tgt[2] - headWorld[2];
  let yaw = Math.atan2(dx, dz) - state.face;
  while (yaw > Math.PI) yaw -= Math.PI * 2;
  while (yaw < -Math.PI) yaw += Math.PI * 2;
  const pitch = Math.atan2(dy, Math.hypot(dx, dz));
  const headYawGaze = clamp(yaw * 0.5, -0.75, 0.75);
  const headPitchGaze = clamp(-pitch * 0.4, -0.35, 0.45);
  const eyeYaw = clamp((yaw - headYawGaze - pose.twist) / 0.7, -1, 1);
  const eyePitch = clamp((pitch + headPitchGaze * 0.9) / 0.5, -1, 1);

  /* ---- eyes, lids, brows -------------------------------------- */
  const eyeH = 0.17 * expr.eyeScale;
  const eyeW = 0.135 * (0.92 + expr.eyeScale * 0.08);
  const closure = clamp(Math.max(expr.lid, state.blink));
  const pupilX = eyeYaw * 0.032;
  const pupilY = eyePitch * 0.035 - closure * 0.02;
  const eyeY = 0.33;
  const browBase = eyeY + eyeH / 2 + (look.glasses ? 0.085 : 0.06);

  /* ---- mouth --------------------------------------------------- */
  let sw = state.speech.weight;
  let spOpen = state.speech.open;
  let spWide = state.speech.wide;
  if (mouthLevel !== undefined && mouthLevel > 0.02) {
    // amplitude-derived opening; width alternates slowly so it reads as syllables (approximate, not phonemes)
    sw = clamp(mouthLevel * 3);
    spOpen = clamp(mouthLevel * 1.4);
    spWide = 0.35 + 0.35 * Math.sin(mouthSeed * 0.9);
  }
  const open = clamp(expr.mouthOpen * (1 - sw) + spOpen * sw);
  const wide = clamp(expr.mouthWide * (1 - sw) + spWide * sw);
  const mouthW = 0.15 + 0.12 * wide;
  const mouthH = 0.014 + 0.15 * open;
  const smile = expr.smile;
  const mouthCX = expr.mouthX * 0.055;
  const mouthY = 0.15;
  const segs = 8;
  const curve: { x: number; y: number; r: number; len: number }[] = [];
  for (let i = 0; i < segs; i++) {
    const u0 = -1 + (2 * i) / segs;
    const u1 = -1 + (2 * (i + 1)) / segs;
    const um = (u0 + u1) / 2;
    const yAt = (u: number) => smile * 0.055 * (u * u) + expr.mouthX * 0.012 * u;
    const x0 = (u0 * mouthW) / 2;
    const x1 = (u1 * mouthW) / 2;
    const y0 = yAt(u0);
    const y1 = yAt(u1);
    curve.push({ x: (um * mouthW) / 2, y: (y0 + y1) / 2, r: Math.atan2(y1 - y0, x1 - x0), len: Math.hypot(x1 - x0, y1 - y0) * 1.15 });
  }
  const showOpen = mouthH > 0.03;

  /* ---- limbs ---------------------------------------------------- */
  const shrug = expr.shrug * 0.05;
  /** one sleeve from shoulder to wrist (ball joints, no seams), a shirt cuff band at the wrist, and the toy hand */
  const SmoothArm: React.FC<{ S: Vec3; E: Vec3; W: Vec3; side: 1 | -1; hand: { F: Vec3; B: Vec3; pose: React.ComponentProps<typeof ToyHand>["pose"] } | null }> = ({ S, E, W, side, hand }) => {
    const Wv = new THREE.Vector3(...W);
    const fe = Wv.clone().sub(new THREE.Vector3(...E)).normalize();
    const cuffA = Wv.clone().addScaledVector(fe, -0.05);
    const cuffB = Wv.clone().addScaledVector(fe, -0.004);
    const qc = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fe);
    let handEl: React.ReactNode = null;
    if (hand) {
      const z = new THREE.Vector3(...hand.F).normalize().negate();
      const y = new THREE.Vector3(...hand.B).addScaledVector(z, -new THREE.Vector3(...hand.B).dot(z)).normalize();
      const x = y.clone().cross(z).normalize();
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      const o = Wv.clone().sub(new THREE.Vector3(0, 0, 0.85 * 0.14).applyQuaternion(q));
      handEl = (
        <group position={o} quaternion={q} scale={0.14}>
          <group scale={[side === 1 ? -1 : 1, 1, 1]}>
            <ToyHand pose={hand.pose} skin={handSkin(look)} />
          </group>
        </group>
      );
    }
    return (
      <group>
        <Limb a={S} b={E} r0={0.088} r1={0.07} c={look.shirt} />
        <Limb a={E} b={cuffA.toArray() as Vec3} r0={0.07} r1={0.06} c={look.shirt} />
        {/* sleeve end: a slightly fuller hem in the sleeve colour, with a shadowed opening the wrist comes out of */}
        <mesh position={cuffA.clone().lerp(cuffB, 0.5)} quaternion={qc} castShadow receiveShadow>
          <cylinderGeometry args={[0.063, 0.061, cuffA.distanceTo(cuffB), 24]} />
          <meshStandardMaterial color={look.shirt} roughness={0.8} />
        </mesh>
        <mesh position={cuffB.clone().addScaledVector(fe, 0.001)} quaternion={qc}>
          <cylinderGeometry args={[0.054, 0.054, 0.002, 24]} />
          <meshStandardMaterial color={shade(look.shirt, 0.45)} roughness={1} />
        </mesh>
        {handEl}
      </group>
    );
  };
  const Arm: React.FC<{ side: 1 | -1 }> = ({ side }) => {
    const shX = side === 1 ? pose.lShX : pose.rShX;
    const shZ = side === 1 ? pose.lShZ : pose.rShZ;
    const el = side === 1 ? pose.lEl : pose.rEl;
    const holdsHere = side === -1 && prop !== "none";
    const rc = side === 1 ? reach?.L : reach?.R;
    if (rc && (rc.a || rc.b)) {
      // two-bone IK in torso space: world target → root → hip → torso (inverse lean/twist)
      const S: Vec3 = [0.37 * side, 0.6 + shrug, 0];
      const rest: Vec3 = [S[0] + 0.05 * side, S[1] - 0.6, 0.06];
      const qInv = new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.lean + expr.lean - expr.recoil, pose.twist, 0)).invert();
      const tl = (w: Vec3 | null): Vec3 => {
        if (!w) return rest;
        const r = toLocal(w, state.pos, state.face);
        const v = new THREE.Vector3(r[0] / scale, r[1] / scale - hipY, r[2] / scale).applyQuaternion(qInv);
        return [v.x, v.y, v.z];
      };
      const A = tl(rc.a), B = tl(rc.b);
      const T: Vec3 = [A[0] + (B[0] - A[0]) * rc.u, A[1] + (B[1] - A[1]) * rc.u, A[2] + (B[2] - A[2]) * rc.u];
      const k = ik2(S, T, 0.33, 0.34, rc.pole ?? [side * 0.4, -0.5, -1]);
      if (smoothArms) return <SmoothArm S={S} E={k.e} W={k.t} side={side} hand={null} />;
      return (
        <group>
          <Seg a={S} b={k.e} w={0.16} c={look.shirt} />
          <Seg a={k.e} b={k.t} w={0.145} c={look.shirt}>
            {(side === 1 ? hideHands?.L : hideHands?.R) ? null : (
              <>
                <Box s={[0.14, 0.14, 0.12]} p={[0, 0.02, 0]} c={look.skin} round={0.04} />
                <Box s={[0.05, 0.08, 0.05]} p={[-0.06 * side, 0.04, 0.06]} r={[0, 0, 0.5 * side]} c={look.skin} round={0.02} />
                {holdsHere ? <Prop name={prop} heat={propHeat} /> : null}
              </>
            )}
          </Seg>
        </group>
      );
    }
    if (smoothArms) {
      // FK arm with the same joints as the box arm, drawn as one sleeve + a toy hand hanging naturally
      const S: Vec3 = [0.37 * side, 0.6 + shrug, 0];
      const qS = new THREE.Quaternion().setFromEuler(new THREE.Euler(shX, 0, shZ * side));
      const Ev = new THREE.Vector3(...S).add(new THREE.Vector3(0, -0.33, 0).applyQuaternion(qS));
      const qE = qS.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-el, 0, 0)));
      const Wv = Ev.clone().add(new THREE.Vector3(0, -0.33, 0).applyQuaternion(qE));
      const fore = new THREE.Vector3(0, -1, 0).applyQuaternion(qE);
      // back of hand faces out (palm to the thigh); supinate toward palm-up; relaxed wrist flexes 0.18 rad toward the palm
      const up = clamp(pose.palmUp ?? 0);
      const out = new THREE.Vector3(side, 0, 0).applyQuaternion(qE).lerp(new THREE.Vector3(0, 0, -1).applyQuaternion(qE), up).normalize();
      const flex = 0.2 + 0.06 * Math.sin(t * 0.045 + side);
      const F = fore.clone().multiplyScalar(Math.cos(flex)).addScaledVector(out, -Math.sin(flex)).normalize();
      const live = 0.035 * Math.sin(t * 0.07 + side * 1.3);
      const hp = {
        index: 0.22 + live - up * 0.1, middle: 0.3 + live * 1.2 - up * 0.1, ring: 0.37 + live * 1.3 - up * 0.1, pinky: 0.44 + live * 1.4 - up * 0.1,
        thumb: 0.32, thumbLift: 0.02 - up * 0.12, spread: up * 0.03, vee: 0,
      };
      return <SmoothArm S={S} E={Ev.toArray() as Vec3} W={Wv.toArray() as Vec3} side={side} hand={{ F: F.toArray() as Vec3, B: out.toArray() as Vec3, pose: hp }} />;
    }
    return (
      <group position={[0.37 * side, 0.6 + shrug, 0]} rotation={[shX, 0, shZ * side]}>
        <Box s={[0.16, 0.36, 0.16]} p={[0, -0.16, 0]} c={look.shirt} round={0.04} />
        {look.vest ? null : null}
        <group position={[0, -0.33, 0]} rotation={[-el, 0, 0]}>
          <Box s={[0.145, 0.3, 0.145]} p={[0, -0.14, 0]} c={look.shirt} round={0.04} />
          <group position={[0, -0.33, 0]}>
            <Box s={[0.14, 0.14, 0.12]} p={[0, 0, 0]} c={look.skin} round={0.04} />
            <Box s={[0.05, 0.08, 0.05]} p={[-0.06 * side, 0.02, 0.06]} r={[0, 0, 0.5 * side]} c={look.skin} round={0.02} />
            {holdsHere ? <Prop name={prop} heat={propHeat} /> : null}
          </group>
        </group>
      </group>
    );
  };

  const Leg: React.FC<{ side: 1 | -1 }> = ({ side }) => {
    const ft = side === 1 ? feet?.L : feet?.R;
    if (ft) {
      // planted foot (world ground point) → hip-local ankle target; knee pole forward, slightly out (toes out)
      const r = toLocal(ft, state.pos, state.face);
      const H: Vec3 = [0.15 * side, 0, 0];
      const A: Vec3 = [r[0] / scale, r[1] / scale - hipY + LEG.foot, r[2] / scale];
      const kq = ik2(H, A, LEG.thigh, LEG.shin, [0.12 * side, 0, 1]);
      const toe = new THREE.Vector3(0.1 * side, 0, 1).normalize();
      const th = new THREE.Vector3(...kq.e).sub(new THREE.Vector3(...H)).normalize();
      const sh = new THREE.Vector3(...kq.t).sub(new THREE.Vector3(...kq.e)).normalize();
      const ax = new THREE.Vector3().crossVectors(th, sh);
      if (ax.lengthSq() < 1e-6 || ax.x * 1 < 0 && ax.lengthSq() < 1e-4) ax.set(1, 0, 0);
      const kneeQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax.normalize());
      return (
        <group>
          <Seg a={H} b={kq.e} w={0.21} c={look.pants} />
          {/* knee hinge: a rounded cylinder across the leg fills the bend (no notch between the boxes) */}
          <mesh position={kq.e} quaternion={kneeQ} castShadow receiveShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.19, 20]} />
            <Mat c={look.pants} />
          </mesh>
          <Seg a={kq.e} b={kq.t} w={0.19} c={look.pants} />
          <group position={kq.t} rotation={[0, Math.atan2(toe.x, toe.z), 0]}>
            <Box s={[0.2, LEG.foot, 0.32]} p={[0, -LEG.foot / 2, 0.06]} c={look.shoes} round={0.035} />
          </group>
        </group>
      );
    }
    const hx = side === 1 ? pose.lHipX : pose.rHipX;
    const kn = side === 1 ? pose.lKnee : pose.rKnee;
    // keep the foot roughly flat on the ground
    const footRot = -(hx + kn);
    return (
      <group position={[0.15 * side, 0, 0]} rotation={[hx, 0, (pose.hipSpread ?? 0) * side]}>
        <Box s={[0.21, LEG.thigh + 0.04, 0.23]} p={[0, -LEG.thigh / 2, 0]} c={look.pants} round={0.05} />
        <group position={[0, -LEG.thigh, 0]} rotation={[kn, 0, 0]}>
          <Box s={[0.19, LEG.shin + 0.02, 0.2]} p={[0, -LEG.shin / 2, 0]} c={look.pants} round={0.05} />
          <group position={[0, -LEG.shin, 0]} rotation={[footRot, 0, 0]}>
            <Box s={[0.2, LEG.foot, 0.32]} p={[0, -LEG.foot / 2, 0.06]} c={look.shoes} round={0.035} />
          </group>
        </group>
      </group>
    );
  };

  const hs = look.hairStyle ?? "tufts";
  const hairAndHat =
    hs === "helmet" ? (
      <>
        {/* hair under the helmet: side masses + a bun at the back */}
        <Box s={[0.68, 0.2, 0.46]} p={[0, 0.5, -0.07]} c={look.hair} round={0.06} />
        <Box s={[0.06, 0.24, 0.36]} p={[0.32, 0.4, -0.1]} c={look.hair} round={0.04} />
        <Box s={[0.06, 0.24, 0.36]} p={[-0.32, 0.4, -0.1]} c={look.hair} round={0.04} />
        <Box s={[0.26, 0.24, 0.2]} p={[0, 0.42, -0.36]} c={look.hair} round={0.08} />
        {/* helmet: shell + brim + ridge */}
        <Box s={[0.7, 0.24, 0.62]} p={[0, 0.66, 0.0]} c={look.helmet!} round={0.1} rough={0.35} />
        <Box s={[0.78, 0.04, 0.74]} p={[0, 0.56, 0.06]} c={look.helmet!} round={0.015} rough={0.35} />
        <Box s={[0.1, 0.06, 0.6]} p={[0, 0.79, 0]} c={"#f2b90f"} round={0.02} rough={0.35} />
      </>
    ) : hs === "curls" ? (
      <>
        {/* short blocky curls: a cap plus a grid of small rounded cubes */}
        <Box s={[0.66, 0.12, 0.6]} p={[0, 0.6, -0.02]} c={look.hair} round={0.05} />
        {[-0.24, -0.08, 0.08, 0.24].flatMap((x, i) =>
          [-0.2, 0, 0.18].map((z, j) => (
            <Box key={`c${i}${j}`} s={[0.15, 0.13, 0.15]} p={[x, 0.68 + ((i + j) % 2) * 0.03, z]} r={[0.2 * (j - 1), 0, 0.15 * (i - 1.5)]} c={look.hair} round={0.05} />
          )),
        )}
        <Box s={[0.66, 0.26, 0.12]} p={[0, 0.48, -0.26]} c={look.hair} round={0.05} />
        <Box s={[0.05, 0.16, 0.28]} p={[0.325, 0.5, -0.08]} c={look.hair} round={0.02} />
        <Box s={[0.05, 0.16, 0.28]} p={[-0.325, 0.5, -0.08]} c={look.hair} round={0.02} />
      </>
    ) : hs === "sidesweep" ? (
      <>
        {/* short dark side-swept hair: cap + a swept fringe mass toward screen-left */}
        <Box s={[0.68, 0.14, 0.6]} p={[0, 0.62, -0.02]} c={look.hair} round={0.06} />
        <Box s={[0.46, 0.16, 0.36]} p={[-0.1, 0.71, 0.08]} r={[0.15, 0, 0.18]} c={look.hair} round={0.07} />
        <Box s={[0.3, 0.12, 0.2]} p={[0.18, 0.65, 0.2]} r={[0.25, 0, -0.35]} c={look.hair} round={0.05} />
        <Box s={[0.66, 0.26, 0.12]} p={[0, 0.48, -0.26]} c={look.hair} round={0.05} />
        <Box s={[0.05, 0.18, 0.3]} p={[0.325, 0.5, -0.08]} c={look.hair} round={0.02} />
        <Box s={[0.05, 0.18, 0.3]} p={[-0.325, 0.5, -0.08]} c={look.hair} round={0.02} />
      </>
    ) : hs === "bob" ? (
      <>
        {/* chin-length bob with an asymmetric side part */}
        <Box s={[0.72, 0.18, 0.64]} p={[0, 0.62, -0.03]} c={look.hair} round={0.08} />
        <Box s={[0.4, 0.12, 0.3]} p={[0.12, 0.67, 0.18]} r={[0.2, 0, -0.22]} c={look.hair} round={0.05} />
        <Box s={[0.1, 0.5, 0.5]} p={[0.35, 0.32, -0.04]} r={[0, 0, -0.05]} c={look.hair} round={0.05} />
        <Box s={[0.1, 0.44, 0.5]} p={[-0.35, 0.35, -0.04]} r={[0, 0, 0.05]} c={look.hair} round={0.05} />
        <Box s={[0.7, 0.5, 0.12]} p={[0, 0.34, -0.27]} c={look.hair} round={0.05} />
      </>
    ) : hs === "puff" ? (
      <>
        {/* high rounded puff with an amber headband */}
        <Box s={[0.68, 0.16, 0.6]} p={[0, 0.6, -0.03]} c={look.hair} round={0.06} />
        <Box s={[0.56, 0.42, 0.5]} p={[0, 0.86, -0.12]} c={look.hair} round={0.18} />
        <Box s={[0.7, 0.07, 0.62]} p={[0, 0.64, -0.02]} c={"#e2a93b"} round={0.03} />
        <Box s={[0.66, 0.3, 0.12]} p={[0, 0.45, -0.26]} c={look.hair} round={0.05} />
        <Box s={[0.06, 0.22, 0.3]} p={[0.33, 0.46, -0.08]} c={look.hair} round={0.03} />
        <Box s={[0.06, 0.22, 0.3]} p={[-0.33, 0.46, -0.08]} c={look.hair} round={0.03} />
      </>
    ) : (
      <>
        {/* tufted ginger hair masses */}
        <Box s={[0.68, 0.16, 0.6]} p={[0, 0.62, -0.02]} c={look.hair} round={0.06} />
        <Box s={[0.22, 0.2, 0.22]} p={[-0.18, 0.72, 0.12]} r={[0.3, 0, 0.35]} c={look.hair} round={0.05} />
        <Box s={[0.24, 0.24, 0.24]} p={[0.06, 0.76, 0.1]} r={[0.35, 0, -0.1]} c={look.hair} round={0.05} />
        <Box s={[0.2, 0.18, 0.2]} p={[0.24, 0.7, 0.02]} r={[0.1, 0, -0.45]} c={look.hair} round={0.05} />
        <Box s={[0.66, 0.34, 0.12]} p={[0, 0.42, -0.26]} c={look.hair} round={0.05} />
        <Box s={[0.08, 0.22, 0.3]} p={[0.33, 0.44, -0.06]} c={look.hair} round={0.03} />
        <Box s={[0.08, 0.22, 0.3]} p={[-0.33, 0.44, -0.06]} c={look.hair} round={0.03} />
      </>
    );

  const glasses =
    look.glasses ? (
      <group position={[0, eyeY, FACE_Z + 0.03]}>
        {[1, -1].map((s) => (
          <group key={s} position={[0.135 * s, 0, 0]}>
            <Box s={[0.2, 0.022, 0.02]} p={[0, 0.1, 0]} c={look.glasses!} shadow={false} />
            <Box s={[0.2, 0.022, 0.02]} p={[0, -0.1, 0]} c={look.glasses!} shadow={false} />
            <Box s={[0.022, 0.22, 0.02]} p={[0.095, 0, 0]} c={look.glasses!} shadow={false} />
            <Box s={[0.022, 0.22, 0.02]} p={[-0.095, 0, 0]} c={look.glasses!} shadow={false} />
          </group>
        ))}
        <Box s={[0.07, 0.022, 0.02]} p={[0, 0.06, 0]} c={look.glasses!} shadow={false} />
      </group>
    ) : null;

  const headRoll = pose.headRoll + expr.headRoll;
  const headYaw = pose.headYaw + headYawGaze;
  const headPitch = pose.headPitch + headPitchGaze - expr.recoil * 0.6;

  return (
    <group position={state.pos} rotation={[0, state.face, 0]} scale={scale}>
      {/* contact shadow blob (always present, anchors feet even off the shadow map) */}
      <mesh position={[0, 0.006, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group position={[0, hipY, 0]}>
        {/* pelvis */}
        <Box s={[0.52, 0.2, 0.3]} p={[0, 0.02, 0]} c={look.pants} round={0.05} />
        <Leg side={1} />
        <Leg side={-1} />
        <group rotation={[pose.lean + expr.lean - expr.recoil, pose.twist, 0]}>
          {/* torso */}
          <Box s={[0.58, 0.62, 0.32]} p={[0, 0.36, 0]} c={look.shirt} round={0.06} />
          {look.coat ? (
            <>
              {/* coat: front panels over the shirt (shirt shows as a strip), skirt below the waist */}
              <Box s={[0.22, 0.6, 0.34]} p={[0.19, 0.36, 0]} c={look.coat} round={0.04} rough={0.6} />
              <Box s={[0.22, 0.6, 0.34]} p={[-0.19, 0.36, 0]} c={look.coat} round={0.04} rough={0.6} />
              <Box s={[0.6, 0.6, 0.12]} p={[0, 0.36, -0.12]} c={look.coat} round={0.04} rough={0.6} />
              <Box s={[0.26, 0.3, 0.08]} p={[0.16, -0.12, 0.13]} r={[0.12, 0, 0.06]} c={look.coat} round={0.03} rough={0.6} />
              <Box s={[0.26, 0.3, 0.08]} p={[-0.16, -0.12, 0.13]} r={[0.12, 0, -0.06]} c={look.coat} round={0.03} rough={0.6} />
              <Box s={[0.6, 0.34, 0.08]} p={[0, -0.13, -0.15]} r={[-0.12, 0, 0]} c={look.coat} round={0.03} rough={0.6} />
              <Box s={[0.045, 0.6, 0.02]} p={[0.085, 0.36, 0.175]} c={"#e0b64a"} rough={0.35} />
              <Box s={[0.045, 0.6, 0.02]} p={[-0.085, 0.36, 0.175]} c={"#e0b64a"} rough={0.35} />
            </>
          ) : null}
          {look.badge ? (
            <group position={[0.19, 0.48, 0.18]}>
              {[0, 1, 2, 3, 4].map((k) => (
                <Box key={k} s={[0.035, 0.1, 0.02]} p={[Math.sin((k * Math.PI * 2) / 5) * 0.035, Math.cos((k * Math.PI * 2) / 5) * 0.035, 0]} r={[0, 0, (-k * Math.PI * 2) / 5]} c={"#ffd23f"} rough={0.25} shadow={false} />
              ))}
              <Box s={[0.06, 0.06, 0.025]} p={[0, 0, 0.002]} c={"#ffd23f"} rough={0.25} shadow={false} />
            </group>
          ) : null}
          {look.vest ? (
            <>
              <Box s={[0.21, 0.56, 0.35]} p={[0.18, 0.36, 0]} c={look.vest} round={0.04} rough={0.6} />
              <Box s={[0.21, 0.56, 0.35]} p={[-0.18, 0.36, 0]} c={look.vest} round={0.04} rough={0.6} />
              <Box s={[0.6, 0.05, 0.36]} p={[0, 0.24, 0]} c={look.vestStripe!} rough={0.3} />
              <Box s={[0.6, 0.05, 0.36]} p={[0, 0.44, 0]} c={look.vestStripe!} rough={0.3} />
              <Box s={[0.08, 0.1, 0.03]} p={[0.2, 0.55, 0.18]} c={"#1f2a33"} />
            </>
          ) : null}
          {look.inner ? (
            <>
              <Box s={[0.2, 0.58, 0.02]} p={[0, 0.36, 0.165]} c={look.inner} />
              <Box s={[0.1, 0.5, 0.03]} p={[0.13, 0.4, 0.168]} r={[0, 0, -0.12]} c={look.shirt} round={0.01} />
              <Box s={[0.1, 0.5, 0.03]} p={[-0.13, 0.4, 0.168]} r={[0, 0, 0.12]} c={look.shirt} round={0.01} />
            </>
          ) : null}
          {look.bag ? (
            <>
              <Box s={[0.07, 0.86, 0.03]} p={[0.02, 0.36, 0.175]} r={[0, 0, 0.62]} c={"#7a4d1e"} />
              <Box s={[0.07, 0.86, 0.03]} p={[0.02, 0.36, -0.175]} r={[0, 0, 0.62]} c={"#7a4d1e"} />
              <Box s={[0.12, 0.3, 0.32]} p={[-0.33, 0.06, 0.02]} c={look.bag} round={0.05} />
            </>
          ) : null}
          {look.trim ? (
            <>
              <Box s={[0.04, 0.6, 0.02]} p={[0, 0.36, 0.166]} c={look.trim} />
              <Box s={[0.02, 0.6, 0.12]} p={[0.296, 0.36, 0.05]} c={look.trim} />
              <Box s={[0.02, 0.6, 0.12]} p={[-0.296, 0.36, 0.05]} c={look.trim} />
              <Box s={[0.6, 0.07, 0.34]} p={[0, 0.62, 0]} c={look.trim} round={0.02} />
              <Box s={[0.1, 0.06, 0.06]} p={[0.12, 0.42, 0.2]} c={"#d9dee5"} round={0.02} rough={0.25} />
              <Box s={[0.015, 0.2, 0.015]} p={[0.07, 0.52, 0.18]} r={[0, 0, 0.5]} c={"#1f2a33"} />
            </>
          ) : null}
          {look.scarf ? (
            <>
              <Box s={[0.5, 0.11, 0.38]} p={[0, 0.66, 0]} c={look.scarf} round={0.04} />
              <Box s={[0.12, 0.32, 0.06]} p={[0.12, 0.48, 0.18]} r={[0.05, 0, 0.08]} c={look.scarf} round={0.03} />
            </>
          ) : null}
          <Arm side={1} />
          <Arm side={-1} />
          {/* neck */}
          <Box s={[0.18, 0.12, 0.18]} p={[0, 0.7, 0]} c={look.skinShade} />
          {/* head */}
          <group position={[0, 0.74, 0]} rotation={[headPitch, headYaw, headRoll]}>
            <RoundedBox args={[HEAD.w, HEAD.h, HEAD.d]} radius={0.09} smoothness={4} position={[0, 0.3, 0]} castShadow receiveShadow>
              <Mat c={look.skin} rough={0.8} />
            </RoundedBox>
            {/* ears */}
            <Box s={[0.06, 0.13, 0.1]} p={[0.33, 0.3, 0]} c={look.skinShade} round={0.02} />
            <Box s={[0.06, 0.13, 0.1]} p={[-0.33, 0.3, 0]} c={look.skinShade} round={0.02} />
            {/* nose */}
            <Box s={[0.08, 0.09, 0.06]} p={[0, 0.24, FACE_Z + 0.01]} c={look.skinShade} round={0.025} />
            {/* eyes */}
            {[1, -1].map((s) => (
              <group key={`eye${s}`} position={[0.135 * s, eyeY, FACE_Z]}>
                <Feat s={[eyeW, eyeH]} p={[0, 0, 0.001]} c="#fbfbf7" />
                <Feat s={[0.068, 0.085]} p={[pupilX, pupilY, 0.003]} c="#1b1d24" />
                <Feat s={[0.022, 0.022]} p={[pupilX + 0.016, pupilY + 0.022, 0.004]} c="#ffffff" />
                {/* upper lid (skin) slides down for blinks / droop */}
                {closure > 0.01 ? (
                  <>
                    <Feat s={[eyeW + 0.012, eyeH * closure + 0.004]} p={[0, eyeH / 2 - (eyeH * closure) / 2, 0.006]} c={look.skinShade} />
                    <Feat s={[eyeW + 0.012, 0.014]} p={[0, eyeH / 2 - eyeH * closure, 0.007]} c="#2a1c18" />
                  </>
                ) : null}
                {/* brow */}
                <Feat
                  s={[0.16, 0.04]}
                  p={[0, browBase - eyeY + (s === 1 ? expr.browL : expr.browR) * 0.055 + expr.browTilt * 0.012, 0.008]}
                  r={-s * expr.browTilt * 0.38}
                  c={look.brow ?? "#1a0f0a"}
                />
              </group>
            ))}
            {/* cheeks */}
            {expr.cheeks > 0.02
              ? [1, -1].map((s) => (
                  <mesh key={`ck${s}`} position={[0.21 * s, 0.19, FACE_Z + 0.002]} scale={[0.1, 0.06, 1]}>
                    <circleGeometry args={[0.5, 20]} />
                    <meshBasicMaterial color="#ff7d7d" transparent opacity={0.45 * expr.cheeks} toneMapped={false} />
                  </mesh>
                ))
              : null}
            {/* mouth */}
            <group position={[mouthCX, mouthY, FACE_Z + 0.006]}>
              {showOpen ? (
                <>
                  <Ellipse w={mouthW * 0.95} h={mouthH} p={[0, -mouthH / 2 + 0.008 + smile * 0.012, 0]} c="#5b1d25" />
                  {open > 0.4 ? (
                    <Ellipse w={mouthW * 0.5} h={mouthH * 0.35} p={[0, -mouthH * 0.78 + 0.01 + smile * 0.012, 0.001]} c="#d0606a" />
                  ) : null}
                </>
              ) : null}
              {curve.map((c, i) => (
                <mesh key={i} position={[c.x, c.y + (showOpen ? 0.006 : 0), 0.002]} rotation={[0, 0, c.r]}>
                  <planeGeometry args={[c.len, 0.03]} />
                  <meshBasicMaterial color="#3b1a1a" toneMapped={false} />
                </mesh>
              ))}
            </group>
            {glasses}
            {look.hat ? <Hat look={look} /> : hairAndHat}
            {look.mustache ? (
              <group position={[0, 0.195, FACE_Z + 0.02]}>
                <Box s={[0.13, 0.05, 0.04]} p={[0.06, 0, 0]} r={[0, 0, -0.22]} c={look.mustache} round={0.02} shadow={false} />
                <Box s={[0.13, 0.05, 0.04]} p={[-0.06, 0, 0]} r={[0, 0, 0.22]} c={look.mustache} round={0.02} shadow={false} />
              </group>
            ) : null}
            {dress?.headband ? (
              <>
                <Box s={[0.7, 0.085, 0.62]} p={[0, 0.5, 0]} c={dress.headband} round={0.03} />
                <Box s={[0.09, 0.14, 0.05]} p={[0.06, 0.45, -0.33]} r={[0.3, 0, 0.5]} c={dress.headband} round={0.02} />
                <Box s={[0.09, 0.14, 0.05]} p={[-0.06, 0.44, -0.33]} r={[0.3, 0, -0.6]} c={dress.headband} round={0.02} />
              </>
            ) : null}
          </group>
        </group>
      </group>
    </group>
  );
};

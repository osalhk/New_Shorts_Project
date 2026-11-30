import { RoundedBox } from "@react-three/drei";
import React from "react";
import * as THREE from "three";

/**
 * Detailed macro hand for prop inserts (from the coin-toss rig): capsule phalanges, nails,
 * knuckle creases, palm lines, sleeve cuff. Right hand, back of hand +y, fingers point -z.
 * Scale: palm ≈ 0.92 units wide (≈ 8.5 cm), so 1 unit ≈ 9 cm in macro sets.
 */
export type FingerPose = { index: number; middle: number; ring: number; pinky: number; thumb: number; thumbLift: number; spread?: number; /** 09: scissors V — middle splays away from index */ vee?: number };
export const HAND_POSES: Record<string, FingerPose> = {
  relaxed: { index: 0.25, middle: 0.3, ring: 0.35, pinky: 0.4, thumb: 0.3, thumbLift: 0 },
  point: { index: 0.05, middle: 0.9, ring: 0.95, pinky: 0.95, thumb: 0.8, thumbLift: 0 },
  press: { index: 0.35, middle: 0.85, ring: 0.95, pinky: 0.95, thumb: 0.8, thumbLift: 0 },
  grip: { index: 0.75, middle: 0.8, ring: 0.85, pinky: 0.85, thumb: 0.9, thumbLift: 0.1 },
  pinch: { index: 0.55, middle: 0.6, ring: 0.7, pinky: 0.75, thumb: 1, thumbLift: 0.25 },
  flat: { index: 0.03, middle: 0.03, ring: 0.03, pinky: 0.05, thumb: 0.05, thumbLift: -0.15, spread: 0.05 },
  // 09 rock-paper-scissors
  rock: { index: 0.95, middle: 0.95, ring: 0.95, pinky: 0.95, thumb: 0.9, thumbLift: 0.05 },
  tight: { index: 1.05, middle: 1.05, ring: 1.05, pinky: 1.05, thumb: 1.0, thumbLift: 0.1 },
  paper: { index: 0.02, middle: 0.02, ring: 0.03, pinky: 0.05, thumb: 0.1, thumbLift: -0.1, spread: 0.04 },
  spread: { index: 0.25, middle: 0.25, ring: 0.3, pinky: 0.35, thumb: 0.35, thumbLift: -0.05, spread: 0.08 },
  scissors: { index: 0.02, middle: 0.02, ring: 0.97, pinky: 0.97, thumb: 0.9, thumbLift: 0.05, spread: 0.12, vee: 0.2 },
  snipped: { index: 0.05, middle: 0.05, ring: 0.97, pinky: 0.97, thumb: 0.9, thumbLift: 0.05, spread: 0.0, vee: 0.0 },
};
export const mixPose = (a: FingerPose, b: FingerPose, t: number): FingerPose => ({
  index: a.index + (b.index - a.index) * t,
  middle: a.middle + (b.middle - a.middle) * t,
  ring: a.ring + (b.ring - a.ring) * t,
  pinky: a.pinky + (b.pinky - a.pinky) * t,
  thumb: a.thumb + (b.thumb - a.thumb) * t,
  thumbLift: a.thumbLift + (b.thumbLift - a.thumbLift) * t,
  spread: (a.spread ?? 0) + ((b.spread ?? 0) - (a.spread ?? 0)) * t,
  vee: (a.vee ?? 0) + ((b.vee ?? 0) - (a.vee ?? 0)) * t,
});

type Skin = { skin: string; shade: string; nail: string; sleeve?: string; cuff?: string };
export type Who = "niko" | "mira" | "glove" | "rafi" | "theo" | "jo" | "castNiko" | "castMira";
export const SKINS: Record<Who, Skin> = {
  niko: { skin: "#9a6240", shade: "#7f4f33", nail: "#d9b3a0", sleeve: "#1f8a86", cuff: "#f1e6cf" },
  mira: { skin: "#6f4127", shade: "#5a3420", nail: "#c79a86", sleeve: "#6d3a73", cuff: "#f1e6cf" },
  /** Mira's garden glove (canvas tan), plum sleeve */
  glove: { skin: "#c9a26b", shade: "#a8834f", nail: "#c9a26b", sleeve: "#6d3a73", cuff: "#b88a50" },
  rafi: { skin: "#c98e64", shade: "#b07650", nail: "#e8c2ae" },
  jo: { skin: "#6a3f25", shade: "#56321d", nail: "#c79a86" },
  // 09: the 08 fair-skin cast (sleeve drawn by smoothArms)
  castNiko: { skin: "#f6bb90", shade: "#de9c72", nail: "#fbd9c4" },
  castMira: { skin: "#fbbd9c", shade: "#e3a17f", nail: "#fde0d0" },
  theo: { skin: "#d89e78", shade: "#bd845f", nail: "#ecc6b0", sleeve: "#e2a93b", cuff: "#f2c86a" },
};
/** wrist position in hand-local units (where the forearm meets the heel of the palm) */
export const WRIST_LOCAL: [number, number, number] = [0, 0, 0.85];
const HL = "#ffd54a";

const skinMat = (c: string) => ({ color: c, envMapIntensity: 0.45, roughness: 0.56, sheen: 0.55, sheenColor: "#ffb08f", sheenRoughness: 0.5, clearcoat: 0.08 });

const Seg: React.FC<{ len: number; w: number; s: Skin; nail?: boolean; crease?: boolean; hl?: number }> = ({ len, w, s, nail, crease, hl = 0 }) => (
  <>
    {hl > 0.01 ? (
      <mesh position={[0, 0, -len / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[w * 0.66, Math.max(0.01, len - w * 0.6), 6, 12]} />
        <meshBasicMaterial color={HL} transparent opacity={0.45 * hl} toneMapped={false} depthWrite={false} />
      </mesh>
    ) : null}
    <mesh position={[0, 0, -len / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <capsuleGeometry args={[w / 2, Math.max(0.01, len - w * 0.6), 8, 16]} />
      <meshPhysicalMaterial {...skinMat(s.skin)} />
    </mesh>
    {crease ? (
      <mesh position={[0, w * 0.47, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.55, 0.012]} />
        <meshBasicMaterial color={s.shade} transparent opacity={0.65} />
      </mesh>
    ) : null}
    {nail ? (
      <mesh position={[0, w * 0.42, -len + w * 0.42]} rotation={[-Math.PI / 2 + 0.12, 0, 0]} scale={[1, 1.25, 0.25]}>
        <sphereGeometry args={[w * 0.36, 16, 10]} />
        <meshPhysicalMaterial color={s.nail} roughness={0.2} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
    ) : null}
  </>
);

const Finger: React.FC<{ x: number; curl: number; len: number; s: Skin; splay?: number; hl?: number }> = ({ x, curl, len, s, splay = 0, hl = 0 }) => (
  <group position={[x, 0, -0.46]} rotation={[-curl * 0.9, splay, 0]}>
    <Seg len={len} w={0.19} s={s} crease hl={hl} />
    <group position={[0, 0, -len]} rotation={[-curl * 1.3, 0, 0]}>
      <Seg len={len * 0.85} w={0.18} s={s} crease hl={hl} />
      <group position={[0, 0, -len * 0.85]} rotation={[-curl * 0.9, 0, 0]}>
        <Seg len={len * 0.62} w={0.17} s={s} nail hl={hl} />
      </group>
    </group>
  </group>
);

/** Right hand. Mirror with scale-x -1 for a left hand. */
export const MacroHand: React.FC<{ pose: FingerPose; who?: Who; sleeve?: boolean; hl?: { middle?: number; thumb?: number }; glow?: number }> = ({ pose, who = "niko", sleeve = true, hl, glow = 0 }) => {
  const s = SKINS[who];
  const sp = pose.spread ?? 0;
  const vee = pose.vee ?? 0;
  const g = glow > 0.01 ? glow : 0;
  return (
    <group>
      <RoundedBox args={[0.92, 0.27, 0.98]} radius={0.12} smoothness={6} castShadow receiveShadow>
        <meshPhysicalMaterial {...skinMat(s.skin)} />
      </RoundedBox>
      {[-0.33, -0.11, 0.11, 0.33].map((x) => (
        <mesh key={x} position={[x, 0.07, -0.44]} castShadow>
          <sphereGeometry args={[0.11, 16, 12]} />
          <meshPhysicalMaterial {...skinMat(s.skin)} />
        </mesh>
      ))}
      {/* tendons / back-of-hand lines */}
      {[-0.25, -0.08, 0.1, 0.27].map((x, k) => (
        <mesh key={k} position={[x, 0.137, -0.12]} rotation={[-Math.PI / 2, 0, 0.05 * (k - 1.5)]}>
          <planeGeometry args={[0.012, 0.5]} />
          <meshBasicMaterial color={s.shade} transparent opacity={0.25} />
        </mesh>
      ))}
      <mesh position={[0, -0.02, 0.62]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.22, 0.3, 8, 16]} />
        <meshPhysicalMaterial {...skinMat(s.shade)} />
      </mesh>
      {sleeve && s.sleeve ? (
        <>
          <RoundedBox args={[0.72, 0.62, 0.7]} radius={0.16} smoothness={4} position={[0, 0.02, 1.15]} castShadow receiveShadow>
            <meshPhysicalMaterial color={s.cuff} roughness={0.9} sheen={0.4} sheenColor="#ffffff" />
          </RoundedBox>
          <RoundedBox args={[0.86, 0.76, 1.6]} radius={0.2} smoothness={4} position={[0, 0.04, 1.95]} castShadow receiveShadow>
            <meshPhysicalMaterial color={s.sleeve} roughness={0.85} sheen={0.5} sheenColor="#ffffff" />
          </RoundedBox>
        </>
      ) : null}
      {g ? (
        // 09: yellow glow shell (reference look) — palm + every finger segment
        <RoundedBox args={[1.08, 0.43, 1.14]} radius={0.2} smoothness={4}>
          <meshBasicMaterial color={HL} transparent opacity={0.42 * g} toneMapped={false} depthWrite={false} />
        </RoundedBox>
      ) : null}
      <Finger x={-0.33} curl={pose.index} len={0.35} s={s} splay={0.06 + sp + vee} hl={g} />
      <Finger x={-0.11} curl={pose.middle} len={0.38} s={s} splay={0.02 - vee} hl={g || hl?.middle} />
      <Finger x={0.11} curl={pose.ring} len={0.35} s={s} splay={-0.02 - sp * 0.5} hl={g} />
      <Finger x={0.33} curl={pose.pinky} len={0.28} s={s} splay={-0.07 - sp} hl={g} />
      <group position={[-0.5, 0.05, -0.12]} rotation={[0, 0.9 - pose.thumb * 0.6, 0.35 + pose.thumbLift]}>
        <mesh position={[0.05, -0.02, 0.12]} scale={[1, 0.7, 1.3]}>
          <sphereGeometry args={[0.2, 16, 12]} />
          <meshPhysicalMaterial {...skinMat(s.skin)} />
        </mesh>
        <Seg len={0.34} w={0.21} s={s} crease hl={g || hl?.thumb} />
        <group position={[0, 0, -0.34]} rotation={[0, -0.5 * pose.thumb, 0]}>
          <Seg len={0.3} w={0.2} s={s} nail hl={g || hl?.thumb} />
        </group>
      </group>
    </group>
  );
};

/**
 * Place a macro hand so its index fingertip lands on `tip` (macro units).
 * yaw: direction the fingers point (0 = -z, π = +z toward a front camera); pitch < 0 tilts fingers down.
 * `left` mirrors it into a left hand.
 */
export const HandAt: React.FC<{ tip: [number, number, number]; yaw: number; pitch: number; roll?: number; pose: FingerPose; who?: Who; left?: boolean; sleeve?: boolean }> = ({ tip, yaw, pitch, roll = 0, pose, who = "niko", left = false, sleeve = true }) => {
  const curl = pose.index;
  const reach = 0.46 + 0.87 * (1 - 0.35 * curl);
  const local = new THREE.Vector3((left ? 1 : -1) * 0.33, -0.05 - 0.25 * curl, -reach);
  const e = new THREE.Euler(pitch, yaw, roll, "YXZ");
  local.applyEuler(e);
  return (
    <group position={[tip[0] - local.x, tip[1] - local.y, tip[2] - local.z]} rotation={e}>
      <group scale={[left ? -1 : 1, 1, 1]}>
        <MacroHand pose={pose} who={who} sleeve={sleeve} />
      </group>
    </group>
  );
};

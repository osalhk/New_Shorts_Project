import { RoundedBox } from "@react-three/drei";
import React from "react";
import * as THREE from "three";

/**
 * Detailed macro hand for prop inserts (from the coin-toss rig): capsule phalanges, nails,
 * knuckle creases, palm lines, sleeve cuff. Right hand, back of hand +y, fingers point -z.
 * Scale: palm ≈ 0.92 units wide (≈ 8.5 cm), so 1 unit ≈ 9 cm in macro sets.
 */
export type FingerPose = { index: number; middle: number; ring: number; pinky: number; thumb: number; thumbLift: number; spread?: number; /** 04: 0 = contact at the index tip, 1 = contact inside the closed fist (cloth grip) */ grip?: number;
  /** 04: per-joint shape. hook 0 = the curl spreads over all three joints; 1 = straighter base joint (MCP) with the curl moved
   *  into the middle/end joints (claw, pinch). ihook adds hook to the index only (precision pinch). */
  hook?: number; ihook?: number;
  /** 04: thumb opposition 0..1: the thumb swings under the palm toward the index pad (pinch) */
  opp?: number };
/** joint flexion angles [MCP, PIP, DIP] for a curl + hook (hands.ts indexTipN mirrors this: keep in sync) */
export const jointAngles = (curl: number, hook = 0): [number, number, number] => {
  const h = Math.max(0, Math.min(1, hook));
  return [-curl * 0.9 * (1 - 0.7 * h), -curl * 1.3 * (1 + 0.32 * h), -curl * 0.9 * (1 + 0.45 * h)];
};
export const HAND_POSES: Record<string, FingerPose> = {
  relaxed: { index: 0.25, middle: 0.3, ring: 0.35, pinky: 0.4, thumb: 0.3, thumbLift: 0 },
  point: { index: 0.05, middle: 0.9, ring: 0.95, pinky: 0.95, thumb: 0.8, thumbLift: 0 },
  press: { index: 0.35, middle: 0.85, ring: 0.95, pinky: 0.95, thumb: 0.8, thumbLift: 0 },
  grip: { index: 0.75, middle: 0.8, ring: 0.85, pinky: 0.85, thumb: 0.9, thumbLift: 0.1 },
  pinch: { index: 0.55, middle: 0.6, ring: 0.7, pinky: 0.75, thumb: 1, thumbLift: 0.25 },
  flat: { index: 0.03, middle: 0.03, ring: 0.03, pinky: 0.05, thumb: 0.05, thumbLift: -0.15, spread: 0.05 },
};
export const mixPose = (a: FingerPose, b: FingerPose, t: number): FingerPose => ({
  index: a.index + (b.index - a.index) * t,
  middle: a.middle + (b.middle - a.middle) * t,
  ring: a.ring + (b.ring - a.ring) * t,
  pinky: a.pinky + (b.pinky - a.pinky) * t,
  thumb: a.thumb + (b.thumb - a.thumb) * t,
  thumbLift: a.thumbLift + (b.thumbLift - a.thumbLift) * t,
  spread: (a.spread ?? 0) + ((b.spread ?? 0) - (a.spread ?? 0)) * t,
  hook: (a.hook ?? 0) + ((b.hook ?? 0) - (a.hook ?? 0)) * t,
  ihook: (a.ihook ?? 0) + ((b.ihook ?? 0) - (a.ihook ?? 0)) * t,
  opp: (a.opp ?? 0) + ((b.opp ?? 0) - (a.opp ?? 0)) * t,
});

type Skin = { skin: string; shade: string; nail: string; sleeve?: string; cuff?: string };
export type Who = "niko" | "mira" | "glove" | "rafi" | "theo";
export const SKINS: Record<Who, Skin> = {
  niko: { skin: "#9a6240", shade: "#7f4f33", nail: "#d9b3a0", sleeve: "#1f8a86", cuff: "#f1e6cf" },
  mira: { skin: "#6f4127", shade: "#5a3420", nail: "#c79a86", sleeve: "#6d3a73", cuff: "#f1e6cf" },
  /** Mira's garden glove (canvas tan), plum sleeve */
  glove: { skin: "#c9a26b", shade: "#a8834f", nail: "#c9a26b", sleeve: "#6d3a73", cuff: "#b88a50" },
  rafi: { skin: "#c98e64", shade: "#b07650", nail: "#e8c2ae" },
  theo: { skin: "#d89e78", shade: "#bd845f", nail: "#ecc6b0", sleeve: "#e2a93b", cuff: "#f2c86a" },
};
/** wrist position in hand-local units (where the forearm meets the heel of the palm) */
export const WRIST_LOCAL: [number, number, number] = [0, 0, 0.85];
const HL = "#ffd54a";

/**
 * 04 v4 (user: "hands look abnormal… like a normal person's hands", style = the clay/vinyl-toy cast in
 * `sample images for animations/`): soft matte clay skin, chunky fingers that are ONE continuous tapered tube each
 * (a sphere at every joint + a cone between joints → no beads, gaps or seam rings), no crease/tendon decals, thick soft palm.
 * Bone lengths and joint pivots are unchanged, so hands.ts FK (indexEndN, thumbTipN) still matches.
 */
const skinMat = (c: string) => ({ color: c, envMapIntensity: 0.35, roughness: 0.68, sheen: 0.35, sheenColor: "#ffc2a0", sheenRoughness: 0.6, clearcoat: 0 });

/** one bone of a finger: a cone from radius r0 (at the joint) to r1 (at the next joint) with a sphere closing each end */
const Seg: React.FC<{ len: number; r0: number; r1: number; s: Skin; nail?: boolean; hl?: number }> = ({ len, r0, r1, s, nail, hl = 0 }) => (
  <>
    {hl > 0.01 ? (
      <mesh position={[0, 0, -len / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[r0 * 1.3, len, 6, 12]} />
        <meshBasicMaterial color={HL} transparent opacity={0.45 * hl} toneMapped={false} depthWrite={false} />
      </mesh>
    ) : null}
    <mesh position={[0, 0, 0]} castShadow receiveShadow>
      <sphereGeometry args={[r0, 20, 14]} />
      <meshPhysicalMaterial {...skinMat(s.skin)} />
    </mesh>
    <mesh position={[0, 0, -len / 2]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[r1, r0, len, 20, 1, true]} />
      <meshPhysicalMaterial {...skinMat(s.skin)} side={THREE.DoubleSide} />
    </mesh>
    {nail ? (
      <>
        {/* soft rounded fingertip pad + a small, matte nail (the samples barely show nails) */}
        <mesh position={[0, -r1 * 0.08, -len]} scale={[1, 0.92, 1.08]} castShadow receiveShadow>
          <sphereGeometry args={[r1, 20, 14]} />
          <meshPhysicalMaterial {...skinMat(s.skin)} />
        </mesh>
        <mesh position={[0, r1 * 0.62, -len - r1 * 0.12]} rotation={[-Math.PI / 2 + 0.25, 0, 0]} scale={[1, 1.15, 0.22]}>
          <sphereGeometry args={[r1 * 0.62, 16, 10]} />
          <meshPhysicalMaterial color={s.nail} roughness={0.45} sheen={0.2} sheenColor="#ffffff" />
        </mesh>
      </>
    ) : null}
  </>
);

/** finger radius at the base (native units); fingers taper ~12 % to the tip, and sit close together like the samples */
const FW = { index: 0.125, middle: 0.13, ring: 0.123, pinky: 0.108, thumb: 0.14 };
const Finger: React.FC<{ x: number; curl: number; hook?: number; len: number; r: number; s: Skin; splay?: number; hl?: number }> = ({ x, curl, hook = 0, len, r, s, splay = 0, hl = 0 }) => {
  const [a0, a1, a2] = jointAngles(curl, hook);
  return (
    <group position={[x, 0, -0.46]} rotation={[a0, splay, 0]}>
      <Seg len={len} r0={r} r1={r * 0.96} s={s} hl={hl} />
      <group position={[0, 0, -len]} rotation={[a1, 0, 0]}>
        <Seg len={len * 0.85} r0={r * 0.96} r1={r * 0.91} s={s} hl={hl} />
        <group position={[0, 0, -len * 0.85]} rotation={[a2, 0, 0]}>
          <Seg len={len * 0.62} r0={r * 0.91} r1={r * 0.88} s={s} nail hl={hl} />
        </group>
      </group>
    </group>
  );
};

/** Right hand. Mirror with scale-x -1 for a left hand. */
export const MacroHand: React.FC<{ pose: FingerPose; who?: Who; sleeve?: boolean; hl?: { middle?: number; thumb?: number } }> = ({ pose, who = "niko", sleeve = true, hl }) => {
  const s = SKINS[who];
  const sp = pose.spread ?? 0;
  return (
    <group>
      {/* thick, soft palm (clay toy proportions), with a gentle back-of-hand dome */}
      <RoundedBox args={[0.94, 0.34, 0.98]} radius={0.16} smoothness={6} castShadow receiveShadow>
        <meshPhysicalMaterial {...skinMat(s.skin)} />
      </RoundedBox>
      <mesh position={[0, 0.07, -0.08]} scale={[0.44, 0.14, 0.42]} castShadow receiveShadow>
        <sphereGeometry args={[1, 24, 14]} />
        <meshPhysicalMaterial {...skinMat(s.skin)} />
      </mesh>
      {/* heel of the hand / wrist, same skin (no two-tone ring) */}
      <mesh position={[0, -0.01, 0.6]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.25, 0.3, 8, 18]} />
        <meshPhysicalMaterial {...skinMat(s.skin)} />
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
      <Finger x={-0.33} curl={pose.index} hook={(pose.hook ?? 0) + (pose.ihook ?? 0)} len={0.35} r={FW.index} s={s} splay={0.04 + sp} />
      <Finger x={-0.11} curl={pose.middle} hook={pose.hook} len={0.38} r={FW.middle} s={s} splay={0.01} hl={hl?.middle} />
      <Finger x={0.11} curl={pose.ring} hook={pose.hook} len={0.35} r={FW.ring} s={s} splay={-0.015 - sp * 0.5} />
      <Finger x={0.32} curl={pose.pinky} hook={pose.hook} len={0.28} r={FW.pinky} s={s} splay={-0.05 - sp} />
      {/* thumb: CMC swing (yaw), abduction (roll) and 04 opposition (pitch under the palm); hands.ts thumbTipN mirrors this */}
      <group position={[-0.5, 0.05, -0.12]} rotation={[-(pose.opp ?? 0) * 0.85, 0.9 - pose.thumb * 0.6, 0.35 + pose.thumbLift]}>
        {/* fleshy thenar mound blending the thumb into the palm */}
        <mesh position={[0.08, -0.04, 0.14]} scale={[1.05, 0.8, 1.4]} castShadow receiveShadow>
          <sphereGeometry args={[0.22, 20, 14]} />
          <meshPhysicalMaterial {...skinMat(s.skin)} />
        </mesh>
        <Seg len={0.34} r0={FW.thumb} r1={FW.thumb * 0.94} s={s} hl={hl?.thumb} />
        <group position={[0, 0, -0.34]} rotation={[-(pose.opp ?? 0) * 0.35, -0.5 * pose.thumb, 0]}>
          <Seg len={0.3} r0={FW.thumb * 0.94} r1={FW.thumb * 0.86} s={s} nail hl={hl?.thumb} />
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

import { RoundedBox } from "@react-three/drei";
import React from "react";
import type { FP } from "../episodes/hotdog/layout";
import { FINGERS, JOINTS, SEG_LEN, THUMB, WRIST } from "../episodes/hotdog/handGeom";

/**
 * 10 v2 toy-block hand (user: "body parts … disjoint … should be appropriate to the character").
 * Same skin material as the face (matte, no sheen), softly bevelled square fingers that are one continuous piece
 * (rounded joint balls fill every bend), fingers close together, a thick palm with a knuckle bridge, and an oval
 * wrist that runs from the heel of the palm into the sleeve cuff, so the hand grows out of the arm.
 * Skeleton (bone lengths, pivots) is shared with the collision proxies via handGeom.ts.
 * Right hand; mirror with scale-x −1 for a left hand.
 */
const Skin: React.FC<{ c: string }> = ({ c }) => <meshStandardMaterial color={c} roughness={0.74} metalness={0} />;

const Bone: React.FC<{ l: number; w: number; c: string; tip?: boolean }> = ({ l, w, c, tip }) => (
  <>
    <mesh castShadow receiveShadow>
      <sphereGeometry args={[w * 0.49, 18, 12]} />
      <Skin c={c} />
    </mesh>
    <RoundedBox args={[w, w * 0.9, tip ? l + w * 0.12 : l]} radius={w * (tip ? 0.42 : 0.34)} smoothness={4} position={[0, 0, -(tip ? l + w * 0.12 : l) / 2]} castShadow receiveShadow>
      <Skin c={c} />
    </RoundedBox>
  </>
);

export const ToyHand: React.FC<{ pose: FP; skin: string; shade?: string }> = ({ pose, skin, shade }) => {
  const [t0, t1] = THUMB.len;
  const wl = WRIST.z1 - WRIST.z0;
  return (
    <group>
      {/* thick palm + knuckle bridge (no gap between palm and fingers) */}
      <RoundedBox args={[0.92, 0.27, 0.98]} radius={0.12} smoothness={5} castShadow receiveShadow>
        <Skin c={skin} />
      </RoundedBox>
      <RoundedBox args={[0.86, 0.22, 0.2]} radius={0.09} smoothness={4} position={[0, 0.0, -0.44]} castShadow receiveShadow>
        <Skin c={skin} />
      </RoundedBox>
      {/* wrist: oval, palm heel → into the cuff */}
      <mesh position={[0, -0.01, (WRIST.z0 + WRIST.z1) / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[WRIST.rx / WRIST.ry, 1, 1]} castShadow receiveShadow>
        <capsuleGeometry args={[WRIST.ry, wl - WRIST.ry * 2, 6, 18]} />
        <Skin c={shade ?? skin} />
      </mesh>
      {FINGERS(pose).map((f) => {
        const [a0, a1, a2] = JOINTS(f.curl);
        const [l0, l1, l2] = SEG_LEN(f.len);
        return (
          <group key={f.name} position={[f.x, 0, -0.46]} rotation={[a0, f.splay, 0]}>
            <Bone l={l0} w={f.w} c={skin} />
            <group position={[0, 0, -l0]} rotation={[a1, 0, 0]}>
              <Bone l={l1} w={f.w * 0.97} c={skin} />
              <group position={[0, 0, -l1]} rotation={[a2, 0, 0]}>
                <Bone l={l2} w={f.w * 0.94} c={skin} tip />
              </group>
            </group>
          </group>
        );
      })}
      {/* thumb: fleshy mound blends it into the palm */}
      <group position={[...THUMB.base]} rotation={[...THUMB.rot(pose)]}>
        <mesh position={[0.06, -0.02, 0.13]} scale={[1, 0.68, 1.3]} castShadow receiveShadow>
          <sphereGeometry args={[0.2, 18, 12]} />
          <Skin c={skin} />
        </mesh>
        <Bone l={t0} w={THUMB.w} c={skin} />
        <group position={[0, 0, -t0]} rotation={[...THUMB.tipRot(pose)]}>
          <Bone l={t1} w={THUMB.w * 0.95} c={skin} tip />
        </group>
      </group>
    </group>
  );
};

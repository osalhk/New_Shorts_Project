import React from "react";
import * as THREE from "three";
import type { Vec3 } from "../../lib/types";

/**
 * Two-tone coin, native size r=0.296 / thickness 0.04 (scale it). +y face = GOLD ("your side"),
 * -y face = cool silver. Colours never swap mid-video.
 */
const GOLD = "#ffc531";
const SILVER = "#b9c4cf";
const RIM = { color: "#d9dee5", metalness: 1, roughness: 0.22, clearcoat: 0.4, clearcoatRoughness: 0.2 };

const STAR = (() => {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.055 : 0.14;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sh.closePath();
  return new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 2 });
})();

/** reeded edge + dotted border rings as instanced meshes (cheap) */
const makeInstanced = (geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]) => {
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  return im;
};
const reedMats = (() => {
  const o = new THREE.Object3D();
  return Array.from({ length: 96 }).map((_, i) => {
    const a = (i / 96) * Math.PI * 2;
    o.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3);
    o.rotation.set(0, -a, 0);
    o.updateMatrix();
    return o.matrix.clone();
  });
})();
const dotMats = (() => {
  const o = new THREE.Object3D();
  const out: THREE.Matrix4[] = [];
  for (const side of [1, -1])
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      o.position.set(Math.cos(a) * 0.237, 0.024 * side, Math.sin(a) * 0.237);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      out.push(o.matrix.clone());
    }
  return out;
})();

const Faces: React.FC<{ opacity: number }> = ({ opacity }) => {
  const t = opacity < 1;
  const reeds = React.useMemo(() => makeInstanced(new THREE.BoxGeometry(0.006, 0.04, 0.008), new THREE.MeshPhysicalMaterial(RIM), reedMats), []);
  const dots = React.useMemo(() => makeInstanced(new THREE.SphereGeometry(0.006, 6, 4), new THREE.MeshPhysicalMaterial(RIM), dotMats), []);
  return (
    <>
      <mesh castShadow={!t}>
        <cylinderGeometry args={[0.296, 0.296, 0.04, 64]} />
        <meshPhysicalMaterial {...RIM} transparent={t} opacity={opacity} />
      </mesh>
      {t ? null : <primitive object={reeds} />}
      {t ? null : <primitive object={dots} />}
      {[1, -1].map((side) => (
        <group key={side} rotation={[side > 0 ? 0 : Math.PI, 0, 0]}>
          <mesh position={[0, 0.021, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.272, 0.012, 10, 64]} />
            <meshPhysicalMaterial {...RIM} transparent={t} opacity={opacity} />
          </mesh>
          <mesh position={[0, 0.0205, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.258, 64]} />
            <meshPhysicalMaterial
              color={side > 0 ? GOLD : SILVER}
              metalness={side > 0 ? 0.85 : 0.9}
              roughness={side > 0 ? 0.3 : 0.38}
              clearcoat={0.4}
              emissive={side > 0 ? GOLD : "#000000"}
              emissiveIntensity={side > 0 ? 0.18 : 0}
              transparent={t}
              opacity={opacity}
            />
          </mesh>
          {side > 0 ? (
            <mesh position={[0, 0.021, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={STAR}>
              <meshPhysicalMaterial color="#e0a417" metalness={1} roughness={0.2} clearcoat={0.5} transparent={t} opacity={opacity} />
            </mesh>
          ) : (
            <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.06, 0.1, 6]} />
              <meshPhysicalMaterial color="#8d99a6" metalness={1} roughness={0.3} transparent={t} opacity={opacity} />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
};

/** "your side" arrow: a gold rod + ball sticking out of the gold face along its normal */
const Arrow: React.FC<{ o: number; color: string }> = ({ o, color }) => (
  <group>
    <mesh position={[0, 0.3, 0]}>
      <cylinderGeometry args={[0.022, 0.022, 0.56, 10]} />
      <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0.6, 0]}>
      <sphereGeometry args={[0.06, 16, 12]} />
      <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
    </mesh>
  </group>
);

export const Coin: React.FC<{ pos: Vec3; quat: THREE.Quaternion; scale: number; opacity?: number; arrow?: number; arrowColor?: string }> = ({
  pos,
  quat,
  scale,
  opacity = 1,
  arrow = 0,
  arrowColor = "#ffd54a",
}) => (
  <group position={pos} quaternion={quat} scale={scale}>
    <Faces opacity={opacity} />
    {arrow > 0.01 ? <Arrow o={arrow * opacity} color={arrowColor} /> : null}
  </group>
);

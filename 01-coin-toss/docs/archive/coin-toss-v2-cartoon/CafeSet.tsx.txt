import React from "react";

/** Calm café corner: slate seamless backdrop, round wooden table with a dark felt mat, warm key + cool rim. */
export const BG = "#2a3d50";
export const TABLE = { c: [0, 0.3] as [number, number], r: 0.38, top: 1.02 };

export const CafeSet: React.FC = () => (
  <>
    <color attach="background" args={[BG]} />
    <fog attach="fog" args={[BG, 6, 14]} />
    <hemisphereLight args={["#fff3dd", "#2a3d50", 0.55]} />
    <directionalLight
      position={[2.2, 4, 3.5]}
      intensity={2.4}
      color="#fff1dc"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-camera-left={-1.6}
      shadow-camera-right={1.6}
      shadow-camera-top={2.6}
      shadow-camera-bottom={-0.4}
      shadow-camera-near={0.5}
      shadow-camera-far={12}
    />
    <directionalLight position={[0, 2.5, -3.5]} intensity={1.6} color="#cfe3ff" />
    <directionalLight position={[-3, 1.8, 1.5]} intensity={0.45} color="#ffd9a8" />
    {/* warm practical glow above the table */}
    <pointLight position={[0, 2.4, 0.4]} intensity={1.2} distance={4} decay={2} color="#ffcf8a" />

    {/* floor + back wall (seamless) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial color="#22313f" roughness={1} />
    </mesh>
    <mesh position={[0, 4, -3.2]} receiveShadow>
      <planeGeometry args={[30, 10]} />
      <meshStandardMaterial color="#2e4357" roughness={1} />
    </mesh>
    {/* soft wall lamps for depth */}
    {[-2.2, 2.4].map((x) => (
      <mesh key={x} position={[x, 2.6, -3.15]}>
        <circleGeometry args={[0.18, 32]} />
        <meshBasicMaterial color="#ffd8a0" toneMapped={false} />
      </mesh>
    ))}

    {/* table */}
    <group position={[TABLE.c[0], 0, TABLE.c[1]]}>
      <mesh position={[0, TABLE.top - 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[TABLE.r, TABLE.r, 0.05, 64]} />
        <meshPhysicalMaterial color="#b07a4f" roughness={0.45} clearcoat={0.5} clearcoatRoughness={0.3} />
      </mesh>
      <mesh position={[-0.08, TABLE.top + 0.002, 0.12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.22, 48]} />
        <meshStandardMaterial color="#1c2733" roughness={0.95} />
      </mesh>
      <mesh position={[0, TABLE.top / 2, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, TABLE.top - 0.05, 16]} />
        <meshStandardMaterial color="#3b2a20" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.03, 32]} />
        <meshStandardMaterial color="#3b2a20" roughness={0.6} metalness={0.3} />
      </mesh>
      {/* a cup for scale/story */}
      <group position={[0.2, TABLE.top, -0.12]}>
        <mesh position={[0, 0.045, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.036, 0.09, 24]} />
          <meshPhysicalMaterial color="#f2ece2" roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 0.003, 0]} receiveShadow>
          <cylinderGeometry args={[0.075, 0.07, 0.006, 32]} />
          <meshPhysicalMaterial color="#f2ece2" roughness={0.3} clearcoat={0.6} />
        </mesh>
      </group>
    </group>
  </>
);

import { RoundedBox } from "@react-three/drei";
import React from "react";
import type { PropName, Vec3 } from "../lib/types";

const M: React.FC<{ c: string; r?: number; m?: number; e?: string; ei?: number }> = ({ c, r = 0.6, m = 0, e, ei = 0 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000"} emissiveIntensity={ei} />
);

export const RB: React.FC<{ s: Vec3; p?: Vec3; r?: Vec3; c: string; rad?: number; rough?: number; metal?: number; e?: string; ei?: number }> = ({
  s,
  p = [0, 0, 0],
  r = [0, 0, 0],
  c,
  rad = 0.02,
  rough,
  metal,
  e,
  ei,
}) => (
  <RoundedBox args={s} radius={Math.min(rad, Math.min(...s) / 2.05)} smoothness={3} position={p} rotation={r} castShadow receiveShadow>
    <M c={c} r={rough} m={metal} e={e} ei={ei} />
  </RoundedBox>
);

/** Props held in the right hand. Hand-local frame: forearm runs along -y. */
export const Prop: React.FC<{ name: PropName; heat?: number }> = ({ name, heat = 0 }) => {
  switch (name) {
    case "thermometer":
      // Original blocky infrared thermometer: barrel points along the forearm (-y)
      return (
        <group position={[0, -0.05, 0.05]}>
          <RB s={[0.11, 0.3, 0.12]} p={[0, -0.12, 0.04]} c="#2f6fd6" rad={0.03} />
          <RB s={[0.09, 0.07, 0.16]} p={[0, -0.02, -0.06]} c="#20242c" rad={0.02} />
          <mesh position={[0, -0.28, 0.04]}>
            <boxGeometry args={[0.06, 0.02, 0.06]} />
            <meshBasicMaterial color={heat > 0.5 ? "#ff4d3d" : "#ffd23f"} toneMapped={false} />
          </mesh>
          {/* little screen facing the holder */}
          <mesh position={[0, -0.1, -0.025]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.07, 0.09]} />
            <meshBasicMaterial color="#9ff0c6" toneMapped={false} />
          </mesh>
        </group>
      );
    case "tablet":
      return (
        <group position={[0, -0.12, 0.02]} rotation={[0.2, 0, 0]}>
          <RB s={[0.36, 0.03, 0.26]} p={[0, 0, 0]} c="#1d2330" rad={0.012} />
          <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.32, 0.22]} />
            <meshBasicMaterial color="#7fd6ff" toneMapped={false} />
          </mesh>
          <mesh position={[-0.06, 0.018, 0.03]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 0.04]} />
            <meshBasicMaterial color="#ff7a1a" toneMapped={false} />
          </mesh>
        </group>
      );
    case "suitcase":
      return (
        <group position={[0, -0.06, 0]}>
          <RB s={[0.18, 0.04, 0.05]} p={[0, -0.02, 0]} c="#2a2a2a" rad={0.015} />
          <RB s={[0.5, 0.36, 0.16]} p={[0, -0.24, 0]} c="#b23a48" rad={0.04} />
          <RB s={[0.52, 0.04, 0.17]} p={[0, -0.18, 0]} c="#7d2531" rad={0.015} />
        </group>
      );
    case "toolbox":
      return (
        <group position={[0, -0.06, 0]}>
          <RB s={[0.2, 0.04, 0.05]} p={[0, -0.02, 0]} c="#333" rad={0.015} />
          <RB s={[0.46, 0.24, 0.22]} p={[0, -0.18, 0]} c="#d9342b" rad={0.03} />
        </group>
      );
    case "phone":
      // generic phone held upright, screen facing the holder (+z of hand when forearm is forward)
      return (
        <group position={[0, -0.1, 0.06]} rotation={[-1.2, 0, 0]}>
          <RB s={[0.17, 0.32, 0.025]} p={[0, 0, 0]} c="#22252c" rad={0.02} />
          <mesh position={[0, 0, 0.0135]}>
            <planeGeometry args={[0.15, 0.29]} />
            <meshBasicMaterial color="#173b45" toneMapped={false} />
          </mesh>
          <mesh position={[0.01, 0.03, 0.015]} rotation={[0, 0, -Math.PI / 2]}>
            <circleGeometry args={[0.04, 3]} />
            <meshBasicMaterial color="#ffc23d" toneMapped={false} />
          </mesh>
          {[-0.05, -0.03, -0.01, 0.01, 0.03, 0.05].map((x, i) => (
            <mesh key={x} position={[x, -0.08, 0.015]}>
              <planeGeometry args={[0.012, 0.01 + ((i * 7) % 5) * 0.008]} />
              <meshBasicMaterial color="#7fe3d4" toneMapped={false} />
            </mesh>
          ))}
        </group>
      );
    case "roller":
      // small paint roller with blue paint (story prop)
      return (
        <group position={[0, -0.05, 0.03]}>
          <RB s={[0.035, 0.22, 0.035]} p={[0, -0.08, 0]} c="#2b2f36" rad={0.012} />
          <RB s={[0.012, 0.012, 0.12]} p={[0, -0.2, 0.06]} c="#8d939b" rad={0.005} />
          <mesh position={[0, -0.24, 0.12]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.2, 18]} />
            <meshStandardMaterial color="#3d8de0" roughness={0.9} />
          </mesh>
        </group>
      );
    case "mug":
      return (
        <group position={[0, -0.12, 0.05]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.065, 0.16, 18]} />
            <meshStandardMaterial color="#f2efe6" roughness={0.5} />
          </mesh>
          <mesh position={[0.075, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.035, 0.012, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#f2efe6" />
          </mesh>
          <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.06, 18]} />
            <meshStandardMaterial color="#6b3e22" />
          </mesh>
        </group>
      );
    case "sandwich":
    case "sandwichHat":
      // plain cheese sandwich (two slices, cheese edge); optional tiny paper party hat
      return (
        <group position={[0, -0.14, 0.07]} rotation={[-0.4, 0, 0]}>
          <RB s={[0.2, 0.035, 0.2]} p={[0, 0.03, 0]} c="#e8c48a" rad={0.015} />
          <RB s={[0.205, 0.02, 0.205]} p={[0, 0.0, 0]} c="#f2c84b" rad={0.006} />
          <RB s={[0.2, 0.035, 0.2]} p={[0, -0.03, 0]} c="#e8c48a" rad={0.015} />
          {name === "sandwichHat" ? (
            <mesh position={[0, 0.11, 0]}>
              <coneGeometry args={[0.05, 0.12, 20]} />
              <meshStandardMaterial color="#ffd23f" roughness={0.8} />
            </mesh>
          ) : null}
        </group>
      );
    case "bowl":
      // soup bowl carried in front
      return (
        <group position={[0, -0.16, 0.12]}>
          <mesh>
            <cylinderGeometry args={[0.11, 0.07, 0.08, 24]} />
            <meshPhysicalMaterial color="#f2efe6" roughness={0.25} clearcoat={0.7} />
          </mesh>
          <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.095, 24]} />
            <meshPhysicalMaterial color="#b8572a" roughness={0.2} clearcoat={0.8} />
          </mesh>
        </group>
      );
    case "pitcher":
      return (
        <group position={[0, -0.14, 0.08]} rotation={[0.3, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.05, 0.065, 0.14, 20]} />
            <meshPhysicalMaterial color="#f2efe6" roughness={0.2} clearcoat={0.8} />
          </mesh>
          <mesh position={[0.06, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.035, 0.01, 8, 14, Math.PI]} />
            <meshPhysicalMaterial color="#f2efe6" roughness={0.2} />
          </mesh>
        </group>
      );
    case "bread":
      return (
        <mesh position={[0, -0.13, 0.06]} scale={[0.09, 0.06, 0.13]}>
          <sphereGeometry args={[1, 18, 12]} />
          <meshPhysicalMaterial color="#c98a4b" roughness={0.7} sheen={0.5} sheenColor="#f2d29b" />
        </mesh>
      );
    case "trophy":
      return (
        <group position={[0, -0.14, 0.05]} scale={0.1}>
          <RB s={[0.7, 0.25, 0.5]} p={[0, -0.4, 0]} c="#2b2f36" rad={0.04} />
          <mesh>
            <cylinderGeometry args={[0.45, 0.2, 0.6, 24]} />
            <meshPhysicalMaterial color="#e3b84a" metalness={1} roughness={0.2} />
          </mesh>
        </group>
      );
    case "card":
      // small paper agenda card
      return (
        <group position={[0, -0.13, 0.06]} rotation={[-0.7, 0, 0]}>
          <mesh>
            <planeGeometry args={[0.16, 0.2]} />
            <meshStandardMaterial color="#fbf8f0" roughness={0.9} side={2} />
          </mesh>
          {[0.05, 0.0, -0.05].map((y) => (
            <mesh key={y} position={[0.01, y, 0.002]}>
              <planeGeometry args={[0.1, 0.012]} />
              <meshBasicMaterial color="#2c7f7a" />
            </mesh>
          ))}
        </group>
      );
    case "receipt":
      // a curling strip of receipt paper pinched in the hand
      return (
        <group position={[0, -0.12, 0.06]} rotation={[-0.6, 0, 0]}>
          <mesh>
            <planeGeometry args={[0.09, 0.32]} />
            <meshStandardMaterial color="#fbf8f0" roughness={0.9} side={2} />
          </mesh>
          {[0.1, 0.06, 0.02, -0.02].map((y) => (
            <mesh key={y} position={[0, y, 0.002]}>
              <planeGeometry args={[0.06, 0.008]} />
              <meshBasicMaterial color="#6b6f76" />
            </mesh>
          ))}
        </group>
      );
    case "clipboard":
      // oversized blank clipboard (lines are an editable overlay, not baked text)
      return (
        <group position={[0, -0.18, 0.12]} rotation={[-0.35, 0, 0]}>
          <RB s={[0.46, 0.6, 0.03]} p={[0, 0, 0]} c="#b5793f" rad={0.02} />
          <mesh position={[0, -0.02, 0.017]}>
            <planeGeometry args={[0.4, 0.5]} />
            <meshStandardMaterial color="#fbf8f0" roughness={0.9} />
          </mesh>
          {[0.14, 0.06, -0.02, -0.1, -0.18].map((y) => (
            <mesh key={y} position={[0.03, y, 0.018]}>
              <planeGeometry args={[0.26, 0.022]} />
              <meshBasicMaterial color="#8d939b" />
            </mesh>
          ))}
          {[0.14, 0.06, -0.02, -0.1, -0.18].map((y) => (
            <mesh key={`b${y}`} position={[-0.15, y, 0.018]}>
              <planeGeometry args={[0.04, 0.04]} />
              <meshBasicMaterial color="#2b2f36" />
            </mesh>
          ))}
          <RB s={[0.18, 0.06, 0.05]} p={[0, 0.3, 0.02]} c="#c9ced6" rad={0.015} metal={0.6} rough={0.3} />
        </group>
      );
    case "remote":
      // original golden-yellow SKIP remote: one big white button with a charcoal forward chevron
      return <SkipRemote p={[0, -0.09, 0.03]} r={[-1.25, 0, 0]} s={0.75} />;
    default:
      return null;
  }
};

/** Big chunky clamp used in the "hold the rail" demonstration (illustrative, not real equipment). */
export const Clamp: React.FC<{ p: Vec3; drop: number; flip?: boolean }> = ({ p, drop, flip }) => (
  <group position={[p[0], p[1] + (1 - drop) * 2.2, p[2]]} rotation={[0, flip ? Math.PI : 0, 0]}>
    <RB s={[0.5, 0.18, 2.1]} p={[0, 0.42, 0]} c="#ff9f1c" rad={0.05} rough={0.4} />
    <RB s={[0.5, 0.5, 0.18]} p={[0, 0.15, 0.96]} c="#ff9f1c" rad={0.05} rough={0.4} />
    <RB s={[0.5, 0.5, 0.18]} p={[0, 0.15, -0.96]} c="#ff9f1c" rad={0.05} rough={0.4} />
    <RB s={[0.6, 0.14, 0.4]} p={[0, 0.06, 0.72]} c="#3a3f4b" rad={0.03} />
    <RB s={[0.6, 0.14, 0.4]} p={[0, 0.06, -0.72]} c="#3a3f4b" rad={0.03} />
    <RB s={[0.12, 0.3, 0.12]} p={[0, 0.62, 0.72]} c="#c9ced6" metal={0.6} rough={0.3} />
    <RB s={[0.12, 0.3, 0.12]} p={[0, 0.62, -0.72]} c="#c9ced6" metal={0.6} rough={0.3} />
  </group>
);

/** Force arrow along +x (or -x when dir=-1). `len` world units. */
export const Arrow: React.FC<{ p: Vec3; len: number; dir: 1 | -1; color?: string; thick?: number }> = ({
  p,
  len,
  dir,
  color = "#ff3b30",
  thick = 0.075,
}) => {
  if (len <= 0.01) return null;
  const head = Math.min(0.35, len * 0.5);
  return (
    <group position={p} rotation={[0, 0, dir === 1 ? -Math.PI / 2 : Math.PI / 2]}>
      <mesh position={[0, (len - head) / 2, 0]}>
        <cylinderGeometry args={[thick, thick, len - head, 14]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, len - head / 2, 0]}>
        <coneGeometry args={[thick * 2.4, head, 18]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Simple blocky bogie / wheelset used for the clickety-clack shot and the end wipe. */
export const Bogie: React.FC<{ x: number; spin: number; bump?: number }> = ({ x, spin, bump = 0 }) => (
  <group position={[x, 0.56 + bump, 0]}>
    {[-0.9, 0.9].map((ax) => (
      <group key={ax} position={[ax, 0.38, 0]}>
        {[0.72, -0.72].map((z) => (
          <group key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh rotation={[0, spin, 0]} castShadow>
              <cylinderGeometry args={[0.4, 0.4, 0.1, 22]} />
              <meshStandardMaterial color="#4a4f58" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh rotation={[0, spin, 0]} position={[0, 0.06 * (z > 0 ? 1 : -1), 0]}>
              <boxGeometry args={[0.55, 0.02, 0.08]} />
              <meshStandardMaterial color="#9aa1ab" />
            </mesh>
          </group>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 1.6, 10]} />
          <meshStandardMaterial color="#2c3038" />
        </mesh>
      </group>
    ))}
    <RB s={[2.6, 0.32, 1.7]} p={[0, 0.72, 0]} c="#2c3540" rad={0.05} />
    <RB s={[3.4, 1.4, 2.2]} p={[0, 1.65, 0]} c="#2a9d8f" rad={0.12} />
    <RB s={[3.42, 0.14, 2.22]} p={[0, 1.2, 0]} c="#f4d35e" rad={0.04} />
    {[-1.1, 0, 1.1].map((wx) => (
      <mesh key={wx} position={[wx, 1.85, 1.111]}>
        <planeGeometry args={[0.7, 0.55]} />
        <meshStandardMaterial color="#cfe8ff" emissive="#9fd3ff" emissiveIntensity={0.25} />
      </mesh>
    ))}
  </group>
);

/** Bobbing yellow pointer that marks the joint gap being discussed. */
export const GapMarker: React.FC<{ p: Vec3; frame: number; appear: number }> = ({ p, frame, appear }) =>
  appear > 0.01 ? (
    <group position={[p[0], p[1] + 0.05 * Math.sin(frame * 0.18), p[2]]} scale={appear * 0.55}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.11, 0.26, 4]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[0.07, 0.24, 0.07]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>
    </group>
  ) : null;

/** Palm-size golden-yellow remote (unbranded). `pressed` 0..1 sinks the button. */
export const SkipRemote: React.FC<{ p?: Vec3; r?: Vec3; s?: number; pressed?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, pressed = 0 }) => (
  <group position={p} rotation={r} scale={s}>
    <RB s={[0.12, 0.22, 0.035]} p={[0, 0, 0]} c="#f2b632" rad={0.03} rough={0.55} />
    <mesh position={[0, 0.02, 0.019 - pressed * 0.006]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.04, 0.042, 0.014, 28]} />
      <meshStandardMaterial color="#f7f5ef" roughness={0.4} />
    </mesh>
    <group position={[0, 0.02, 0.0275 - pressed * 0.006]}>
      {[-0.012, 0.008].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.007, 0]} rotation={[0, 0, -0.75]}>
            <planeGeometry args={[0.006, 0.02]} />
            <meshBasicMaterial color="#2b2f36" />
          </mesh>
          <mesh position={[0, -0.007, 0]} rotation={[0, 0, 0.75]}>
            <planeGeometry args={[0.006, 0.02]} />
            <meshBasicMaterial color="#2b2f36" />
          </mesh>
        </group>
      ))}
    </group>
  </group>
);

/**
 * 09 chocolate RPS — one continuous kitchen scene: Niko vs Mira for the last chocolate bar.
 * Reference look: hand close-ups, yellow glow on the active hand/forearm, curved arrows, a thought cloud;
 * our rules: one eased camera (no cuts), captions from timeline.json, hands solved on the real arms.
 */
import { RoundedBox } from "@react-three/drei";
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { clamp, easeInOut, easeOutBack } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { MacroHand, type Who } from "../../huhly/MacroHand";
import { fontFamily } from "../../overlay/fonts";
import { project } from "../../shorts/ShortEpisode";
import type { Cam } from "../../shorts/types";
import { Character } from "../../three/Character";
import { RB } from "../../three/Props";
import { Stage } from "../../three/Stage";
import { Apartment } from "./Apartment";
import { camAt, FPS, FRAMES, handAt, stateAt, type SolvedHand } from "./build";
import { barAt } from "./build";
import {
  BAR, CRUNCH, ev, HK, handQuat, MIRA_POS, MOUTH_AT, originFromWrist, PINCH_LOCAL, ROUNDS, SCALE, SNAP, TABLE_R, TABLE_Z, TOP,
} from "./layout";
import TL from "./timeline.json";

export { FPS, FRAMES };
const INK = "#10202e";
const GLOW = "#ffd54a";

/* ---------------- set pieces ---------------- */
const Table: React.FC = () => (
  <group position={[0, 0, TABLE_Z]}>
    <mesh position={[0, TOP - 0.022, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[TABLE_R, TABLE_R, 0.044, 48]} />
      <meshStandardMaterial color="#d9a25f" roughness={0.55} />
    </mesh>
    <mesh position={[0, TOP - 0.05, 0]}>
      <cylinderGeometry args={[TABLE_R - 0.01, TABLE_R - 0.03, 0.02, 48]} />
      <meshStandardMaterial color="#b98a4e" />
    </mesh>
    <mesh position={[0, (TOP - 0.05) / 2, 0]} castShadow>
      <cylinderGeometry args={[0.035, 0.045, TOP - 0.05, 20]} />
      <meshStandardMaterial color="#2b2f36" metalness={0.3} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[0.2, 0.22, 0.04, 36]} />
      <meshStandardMaterial color="#2b2f36" metalness={0.3} roughness={0.5} />
    </mesh>
  </group>
);

const CHOC = "#5a2f1b";
const SQ = BAR.len / 6;
/** one bevelled chocolate square ("pillow") */
const Square: React.FC<{ p: Vec3 }> = ({ p }) => (
  <RoundedBox args={[SQ - 0.006, 0.012, BAR.wid / 3 - 0.006]} radius={0.004} smoothness={3} position={p} castShadow>
    <meshPhysicalMaterial color={CHOC} roughness={0.35} clearcoat={0.4} clearcoatRoughness={0.4} />
  </RoundedBox>
);
/** the column of 3 squares at the −x end (the piece Niko snaps off) */
const Piece: React.FC = () => (
  <group>
    <RB s={[SQ, BAR.h * 0.55, BAR.wid]} p={[0, BAR.h * 0.275, 0]} c={CHOC} rad={0.003} />
    {[-1, 0, 1].map((r) => <Square key={r} p={[0, BAR.h * 0.55 + 0.004, (r * BAR.wid) / 3]} />)}
  </group>
);
/** chocolate bar: 6 × 3 squares, the +x half in a purple paper sleeve with a gold band and foil peeking out */
const ChocBar: React.FC<{ p: Vec3; pieceOff: boolean }> = ({ p, pieceOff }) => (
  <group position={p}>
    <RB s={[BAR.len - (pieceOff ? SQ : 0), BAR.h * 0.55, BAR.wid]} p={[(pieceOff ? SQ / 2 : 0), BAR.h * 0.275, 0]} c={CHOC} rad={0.003} />
    {Array.from({ length: 6 }).flatMap((_, c) =>
      c === 0 && pieceOff ? [] : [-1, 0, 1].map((r) => <Square key={`${c}${r}`} p={[-BAR.len / 2 + SQ * (c + 0.5), BAR.h * 0.55 + 0.004, (r * BAR.wid) / 3]} />),
    )}
    {/* foil */}
    <RB s={[SQ * 3.25, BAR.h + 0.004, BAR.wid + 0.006]} p={[SQ * 1.4, BAR.h / 2, 0]} c="#d8dde3" rad={0.004} metal={0.8} />
    {/* paper sleeve */}
    <RB s={[SQ * 2.8, BAR.h + 0.01, BAR.wid + 0.012]} p={[SQ * 1.6, BAR.h / 2 + 0.001, 0]} c="#5b2a86" rad={0.005} />
    <RB s={[SQ * 0.5, BAR.h + 0.012, BAR.wid + 0.014]} p={[SQ * 1.25, BAR.h / 2 + 0.001, 0]} c="#e8b53a" rad={0.004} />
    {!pieceOff ? null : null}
  </group>
);

/** thought cloud above Mira: soft white puffs + a glowing scissors hand (reference beat) */
const ThoughtCloud: React.FC<{ g: number }> = ({ g }) => {
  const a = ev("mind") - 6, b = ev("scissorsThink") + 30;
  const inn = easeOutBack(clamp((g - a) / 12));
  const out = 1 - easeInOut(clamp((g - b) / 10));
  const s = inn * out;
  if (s <= 0.01) return null;
  const C: Vec3 = [MIRA_POS[0] + 0.02, 2.95, 0.12];
  const puffs: [number, number, number, number][] = [[0, 0, 0, 0.2], [-0.2, -0.04, 0, 0.15], [0.2, -0.03, 0, 0.16], [-0.1, 0.12, -0.02, 0.15], [0.12, 0.12, -0.02, 0.15], [0, -0.12, 0.02, 0.15], [-0.28, 0.08, -0.03, 0.1], [0.28, 0.08, -0.03, 0.1]];
  const bob = Math.sin(g * 0.12) * 0.01;
  const q = handQuat([0.15, 1, 0.1], [0, 0, 1]);
  const hk = 0.11;
  return (
    <group>
      <group position={[C[0], C[1] + bob, C[2]]} scale={s}>
        {puffs.map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[r, 24, 16]} />
            <meshStandardMaterial color="#f4f6f8" roughness={0.9} transparent opacity={0.93} />
          </mesh>
        ))}
        <group position={[0, -0.05, 0.2]} quaternion={q} scale={hk}>
          <group position={[0, 0, 0.3]}>
            <MacroHand pose={{ index: 0.02, middle: 0.02, ring: 0.97, pinky: 0.97, thumb: 0.9, thumbLift: 0.05, spread: 0.12, vee: 0.22 }} who="castNiko" sleeve={false} glow={1} />
          </group>
        </group>
      </group>
      {[[0.03, 2.62, 0.2, 0.045], [0.06, 2.5, 0.22, 0.03]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[C[0] + x, y + bob, z]} scale={clamp(s * 1.4 - i * 0.3)}>
          <sphereGeometry args={[r, 16, 12]} />
          <meshStandardMaterial color="#f4f6f8" roughness={0.9} transparent opacity={0.93} />
        </mesh>
      ))}
    </group>
  );
};

/** detailed hand riding the IK wrist; mirrored for a left hand */
const Hand: React.FC<{ h: SolvedHand; who: Who; scale: number; left?: boolean }> = ({ h, who, scale, left }) => {
  const hk = HK(scale);
  const q = handQuat(h.F, h.B);
  const o = originFromWrist(h.W, q, hk);
  return (
    <group position={o} quaternion={q} scale={hk}>
      <group scale={[left ? -1 : 1, 1, 1]}>
        <MacroHand pose={h.pose} who={who} sleeve={false} glow={h.glow} />
      </group>
    </group>
  );
};
/** translucent yellow sleeve over the forearm (elbow → wrist) for the arm tells */
const ArmGlow: React.FC<{ h: SolvedHand; o: number }> = ({ h, o }) => {
  if (o <= 0.01) return null;
  const A = new THREE.Vector3(...h.E), B = new THREE.Vector3(...h.W);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const m = A.clone().add(B).multiplyScalar(0.5);
  return (
    <group>
      <mesh position={m} quaternion={q}>
        <cylinderGeometry args={[0.092, 0.11, d.length() + 0.04, 24, 1, true]} />
        <meshBasicMaterial color={GLOW} transparent opacity={0.4 * o} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={h.E}>
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshBasicMaterial color={GLOW} transparent opacity={0.38 * o} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ---------------- 2D overlays (projected from world points) ---------------- */
const Arrow: React.FC<{ d: string; p: number; head: [number, number, number] }> = ({ d, p, head }) => (
  <g>
    <path d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" strokeDasharray={`${p} 2`} />
    <path d={d} pathLength={1} fill="none" stroke={GLOW} strokeWidth={21} strokeLinecap="round" strokeDasharray={`${p} 2`} />
    {p > 0.97 ? (
      <g transform={`translate(${head[0]} ${head[1]}) rotate(${head[2]})`}>
        <path d="M 34 0 L -26 -34 L -14 0 L -26 34 Z" fill={GLOW} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      </g>
    ) : null}
  </g>
);
const life = (g: number, a: number, len: number, hold: number) => ({ p: easeInOut(clamp((g - a) / len)), o: clamp((g - a) / 4) * (1 - clamp((g - a - hold) / 8)) });

const TellArrows: React.FC<{ cam: Cam; g: number }> = ({ cam, g }) => {
  const m = handAt("mira", g);
  const out: React.ReactNode[] = [];
  // 1) "rotates": a curved arrow wrapping round the forearm's middle
  {
    const { p, o } = life(g, ev("rotates") - 2, 20, 62);
    if (o > 0.01) {
      const mid: Vec3 = [(m.E[0] + m.W[0]) / 2, (m.E[1] + m.W[1]) / 2, (m.E[2] + m.W[2]) / 2];
      const c = project(cam, mid);
      const R = 150;
      const a0 = -150, a1 = 130;
      const pt = (deg: number) => [c.x + R * Math.cos((deg * Math.PI) / 180), c.y + R * 0.45 * Math.sin((deg * Math.PI) / 180)];
      const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
      const [xb, yb] = pt(a1 - 8);
      out.push(<g key="rot" opacity={o}><Arrow d={`M ${x0} ${y0} A ${R} ${R * 0.45} 0 1 1 ${x1} ${y1}`} p={p} head={[x1, y1, (Math.atan2(y1 - yb, x1 - xb) * 180) / Math.PI]} /></g>);
    }
  }
  // 2) "elbow moves out": from where the elbow was to where it goes, extended
  {
    const t0 = ev("elbowOut");
    const { p, o } = life(g, t0, 16, 60);
    if (o > 0.01) {
      // the real (solved) elbow before and after it moves out
      const e0 = handAt("mira", t0 - 2).E;
      const e1 = handAt("mira", t0 + 24).E;
      const A = project(cam, e0), B = project(cam, e1);
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / L, uy = dy / L;
      const sx = A.x - ux * 40 + uy * 90, sy = A.y - uy * 40 - ux * 90;
      const ex = A.x + ux * 230 + uy * 90, ey = A.y + uy * 230 - ux * 90;
      out.push(<g key="elb" opacity={o}><Arrow d={`M ${sx} ${sy} L ${ex} ${ey}`} p={p} head={[ex, ey, (Math.atan2(uy, ux) * 180) / Math.PI]} /></g>);
    }
  }
  // 3) "rises": an upward arrow beside the fist
  {
    const { p, o } = life(g, ev("rises") - 2, 16, 56);
    if (o > 0.01) {
      const hk = HK(SCALE.castMira);
      const q = handQuat(m.F, m.B);
      const c = project(cam, originFromWrist(m.W, q, hk));
      const x = c.x + 170, y0 = c.y + 150, y1 = c.y - 190;
      out.push(<g key="rise" opacity={o}><Arrow d={`M ${x} ${y0} L ${x} ${y1}`} p={p} head={[x, y1, -90]} /></g>);
    }
  }
  return out.length ? <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>{out}</svg> : null;
};

/** quick sparkle burst at Niko's hand on "flash" */
const Sparkle: React.FC<{ cam: Cam; g: number }> = ({ cam, g }) => {
  const t = (g - ev("flash") + 2) / 16;
  if (t < 0 || t > 1) return null;
  const n = handAt("niko", g);
  const c = project(cam, originFromWrist(n.W, handQuat(n.F, n.B), HK(SCALE.castNiko)));
  const r = 60 + 160 * easeInOut(t);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 1 - t }}>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        return <line key={i} x1={c.x + Math.cos(a) * r * 0.55} y1={c.y + Math.sin(a) * r * 0.55} x2={c.x + Math.cos(a) * r} y2={c.y + Math.sin(a) * r} stroke={GLOW} strokeWidth={10} strokeLinecap="round" />;
      })}
    </svg>
  );
};

/** "ROCK" / "SCISSORS" tags on the two hands after each reveal */
const RESULTS: { at: number; niko: string; mira: string }[] = [
  { at: ROUNDS.win1, niko: "ROCK", mira: "SCISSORS" },
  { at: ROUNDS.win2, niko: "SCISSORS", mira: "PAPER" },
  { at: ROUNDS.win3, niko: "PAPER", mira: "ROCK" },
];
const Tag: React.FC<{ cam: Cam; who: "niko" | "mira"; text: string; o: number; win: boolean; g: number }> = ({ cam, who, text, o, win, g }) => {
  const h = handAt(who, g);
  const sc = who === "niko" ? SCALE.castNiko : SCALE.castMira;
  const c = project(cam, originFromWrist(h.W, handQuat(h.F, h.B), HK(sc)));
  if (!c.visible) return null;
  return (
    <div style={{ position: "absolute", left: c.x, top: c.y + 190, transform: `translate(-50%, 0) scale(${0.85 + 0.15 * o})`, opacity: o, fontFamily, fontWeight: 900, fontSize: 40, color: INK, background: win ? GLOW : "#f4f6f8", border: `5px solid ${INK}`, borderRadius: 16, padding: "2px 18px", whiteSpace: "nowrap" }}>
      {text}{win ? " ✓" : ""}
    </div>
  );
};
const Results: React.FC<{ cam: Cam; g: number }> = ({ cam, g }) => {
  const r = RESULTS.find((x) => g >= x.at && g < x.at + 40);
  if (!r) return null;
  const o = easeOutBack(clamp((g - r.at) / 6)) * (1 - clamp((g - r.at - 32) / 8));
  return (
    <>
      <Tag cam={cam} who="niko" text={r.niko} o={o} win g={g} />
      <Tag cam={cam} who="mira" text={r.mira} o={o} win={false} g={g} />
    </>
  );
};

/** score chip: NIKO n – m MIRA with a tiny chocolate square */
const Score: React.FC<{ g: number }> = ({ g }) => {
  const show = clamp((g - ev("rpsTitle") - 10) / 8);
  if (show <= 0) return null;
  const n = [ROUNDS.win1, ROUNDS.win2, ROUNDS.win3].filter((w) => g >= w).length;
  const last = [ROUNDS.win1, ROUNDS.win2, ROUNDS.win3].filter((w) => g >= w).pop() ?? -99;
  const pop = 1 + 0.25 * Math.sin(Math.PI * clamp((g - last) / 10));
  return (
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: show }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily, fontWeight: 900, fontSize: 36, color: "#fbf6ea", background: "rgba(28,30,34,0.86)", borderRadius: 26, padding: "5px 20px", border: `3px solid ${GLOW}` }}>
        <span style={{ color: "#7fe3d4" }}>NIKO</span>
        <span style={{ display: "inline-block", transform: `scale(${pop})`, color: GLOW, minWidth: 30, textAlign: "center" }}>{n}</span>
        <div style={{ width: 32, height: 32, background: CHOC, borderRadius: 6, boxShadow: "inset 0 0 0 4px #7a4428", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, padding: 5, boxSizing: "border-box" }}>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{ background: "#6b3a22", borderRadius: 3 }} />)}
        </div>
        <span style={{ minWidth: 30, textAlign: "center" }}>0</span>
        <span style={{ color: "#e6b3ef" }}>MIRA</span>
      </div>
    </div>
  );
};

/* ---------------- captions (timeline pages) ---------------- */
const SPEAKER_COLOR: Record<string, string> = { niko: "#7fe3d4", mira: "#e6b3ef", narrator: "#fbf6ea" };
const normW = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const Captions: React.FC<{ g: number }> = ({ g }) => {
  const t = g / FPS;
  const p = TL.pages.find((x) => t >= x.start && t < x.end);
  if (!p) return null;
  const o = clamp((t - p.start) * 12) * clamp((p.end - t) * 12);
  const pop = 0.92 + 0.08 * easeOutBack(clamp((t - p.start) * 7));
  let used = false;
  return (
    <div style={{ position: "absolute", left: 80, right: 180, top: 1360, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${pop})` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 60, lineHeight: 1.16, color: "#fbf6ea", textAlign: "center", background: "rgba(28,30,34,0.84)", borderRadius: 22, padding: "10px 26px 14px", maxWidth: 820 }}>
        {p.speaker !== "narrator" ? <div style={{ fontSize: 28, fontWeight: 800, color: SPEAKER_COLOR[p.speaker], marginBottom: 2 }}>{p.speaker.toUpperCase()}</div> : null}
        {p.text.split(" ").map((w, i) => {
          const hit = !used && p.em.includes(normW(w));
          if (hit) used = true;
          return <span key={i} style={{ color: hit ? "#ffc23d" : undefined }}>{w} </span>;
        })}
      </div>
    </div>
  );
};

/* ---------------- the short ---------------- */
export const ChocolateRPS: React.FC<{ withAudio: boolean; frame?: number }> = ({ withAudio, frame }) => {
  const cur = useCurrentFrame();
  const g = frame ?? cur;
  useVideoConfig();
  const cam = camAt(g);
  const niko = handAt("niko", g), mira = handAt("mira", g);
  const nSt = stateAt("castNiko", g), mSt = stateAt("castMira", g);

  // bar: carried by Niko's palm (slap, drag) — same function the collision gate uses
  const barP = barAt(g);
  // snapped piece: breaks off on "hands", rides at the thumb–index pinch, popped into the mouth on the crunch
  const pieceOff = g >= SNAP;
  const hk = HK(SCALE.castNiko);
  const nq = handQuat(niko.F, niko.B);
  const pinch = new THREE.Vector3(...PINCH_LOCAL).multiplyScalar(hk).applyQuaternion(nq).add(new THREE.Vector3(...originFromWrist(niko.W, nq, hk)));
  const pop = easeInOut(clamp((g - (CRUNCH - 7)) / 7));
  // the snapped column starts exactly where it sat on the bar and settles into the fingers over 4 frames
  const onBar = new THREE.Vector3(barP[0] - BAR.len / 2 + SQ / 2, barP[1], barP[2]);
  const held = onBar.clone().lerp(pinch, easeInOut(clamp((g - SNAP) / 4)));
  const piecePos = held.lerp(new THREE.Vector3(...MOUTH_AT), pop).add(new THREE.Vector3(0, 0.05 * Math.sin(Math.PI * pop), 0));
  const pieceScale = 1 - clamp((g - CRUNCH + 1) / 3);

  return (
    <AbsoluteFill style={{ background: "#1d3f45" }}>
      <Stage cam={cam}>
        <Apartment focus={[0, 0, 0]} shadow={3.5} mic={false} />
        <Table />
        <ChocBar p={barP} pieceOff={pieceOff} />
        {!pieceOff ? (
          <group position={[barP[0] - BAR.len / 2 + SQ / 2, barP[1], barP[2]]}><Piece /></group>
        ) : pieceScale > 0.02 ? (
          <group position={piecePos} quaternion={nq} scale={pieceScale}>
            <group rotation={[0.3, 0, 0.5]} position={[0, -0.01, 0]}><Piece /></group>
          </group>
        ) : null}
        <Character id="castNiko" state={nSt} cameraPos={cam.pos} scale={SCALE.castNiko} mouthLevel={0} mouthSeed={g}
          reach={{ R: { a: niko.W, b: niko.W, u: 0, pole: niko.pole } }} hideHands={{ R: true }} smoothArms />
        <Character id="castMira" state={mSt} cameraPos={cam.pos} scale={SCALE.castMira} mouthLevel={0} mouthSeed={g}
          reach={{ L: { a: mira.W, b: mira.W, u: 0, pole: mira.pole } }} hideHands={{ L: true }} smoothArms />
        <Hand h={niko} who="castNiko" scale={SCALE.castNiko} />
        <Hand h={mira} who="castMira" scale={SCALE.castMira} left />
        <ArmGlow h={mira} o={mira.armGlow} />
        <ThoughtCloud g={g} />
      </Stage>
      <Sparkle cam={cam} g={g} />
      <TellArrows cam={cam} g={g} />
      <Results cam={cam} g={g} />
      <Score g={g} />
      {frame === undefined ? <Captions g={g} /> : null}
      {withAudio ? <Audio src={staticFile("rps/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

/** YouTube cover: the round-1 reveal (glowing rock vs scissors, Mira shocked) + a punchy title */
export const RPSCover: React.FC = () => (
  <AbsoluteFill>
    <ChocolateRPS withAudio={false} frame={ROUNDS.win1 + 8} />
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", fontFamily, fontWeight: 900, lineHeight: 1.0, transform: "rotate(-3deg)" }}>
      <div style={{ fontSize: 132, color: GLOW, WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke", textShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>WIN EVERY</div>
      <div style={{ fontSize: 150, color: "#fbf6ea", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke", textShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>TIME 🍫</div>
    </div>
  </AbsoluteFill>
);

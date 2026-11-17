import { Line } from "@react-three/drei";
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { MacroHand } from "../../huhly/MacroHand";
import { clamp, easeOut, easeOutBack, sampleOrbit, type OrbitKey } from "../../lib/anim";
import { sampleCharacter } from "../../lib/rig";
import type { CharKey, Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { project } from "../../shorts/ShortEpisode";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import { BG, CafeSet } from "./CafeSet";
import { Coin } from "./Coin";
import TL from "./timeline.json";
import { E, FPS, FRAMES, HK, JO, PALM_WORLD, RAFI, REST_WORLD, ghostPosAt, handMatrix, normalTrail, sceneAt, wobblePosAt } from "./trick";

/**
 * Coin-toss v2: one continuous café scene, no cuts. Every time comes from timeline.json
 * (ElevenLabs-measured words → cues), shared with the audio mix.
 */
export { FPS, FRAMES };
const fr = (s: number) => Math.round(s * FPS);
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const LAT: Vec3 = [Math.cos(RAFI.face + Math.PI), 0, -Math.sin(RAFI.face + Math.PI)];
const JO_HEAD: Vec3 = [JO.pos[0], 1.86, JO.pos[2]];
const RAFI_HEAD: Vec3 = [RAFI.pos[0], 1.92, RAFI.pos[2]];

/* ---------------- camera: continuous orbit path ---------------- */
const HOOK: Omit<OrbitKey, "t"> = { target: [-0.1, 1.5, 0.25], az: -40, el: 8, dist: 3.6, fov: 35 };
const GRIP: Omit<OrbitKey, "t"> = { target: add(REST_WORLD, [0, 0.03, 0]), az: -30, el: 38, dist: 0.85, fov: 30 };
const ANALYSIS_T = add(REST_WORLD, [LAT[0] * 0.11, 0.2, LAT[2] * 0.11]);
const K = (t: number, k: Omit<OrbitKey, "t">, over: Partial<OrbitKey> = {}): OrbitKey => ({ ...k, ...over, t });
const CAM: OrbitKey[] = [
  K(0, HOOK),
  K(E("hookReveal") + 0.6, HOOK, { dist: 3.45 }),
  K(E("wideOut") + 1.1, { target: [0, 1.38, 0.15], az: -18, el: 4, dist: 3.7, fov: 36 }),
  K(E("never"), { target: [0, 1.38, 0.15], az: -18, el: 4, dist: 3.6, fov: 36 }),
  K(E("middle") - 0.15, GRIP),
  K(E("gold") - 0.2, GRIP, { dist: 0.71 }),
  K(E("gold") + 0.7, GRIP, { az: -20, el: 62, dist: 0.78 }),
  K(E("pin") + 0.6, GRIP, { az: -22, el: 58, dist: 0.76 }),
  K(E("povGlide") - 0.1, GRIP, { az: -25, el: 48, dist: 0.72 }),
  K(E("snap") - 0.15, { target: add(REST_WORLD, [0, 0.19, 0]), az: 100, el: 18, dist: 0.85, fov: 34 }),
  K(E("slow"), { target: add(REST_WORLD, [0, 0.16, 0]), az: 98, el: 18, dist: 0.8, fov: 34 }),
  K(E("rewindEnd"), { target: ANALYSIS_T, az: 50, el: 34, dist: 1.5, fov: 34 }),
  K(E("catch") - 0.3, { target: ANALYSIS_T, az: 52, el: 35, dist: 1.43, fov: 34 }),
  K(E("catch") + 0.9, { target: add(PALM_WORLD, [0, 0.01, 0]), az: 50, el: 64, dist: 0.76, fov: 30 }),
  K(E("reveal") + 1.0, { target: add(PALM_WORLD, [0, 0.01, 0]), az: 50, el: 64, dist: 0.72, fov: 30 }),
  K(E("joReact") + 1.0, { target: [0.4, 1.68, 0.05], az: -40, el: 4, dist: 2.4, fov: 32 }),
  K(E("loopGlide"), { target: [0.4, 1.68, 0.05], az: -40, el: 4, dist: 2.3, fov: 32 }),
  K(E("loopGlide") + 1.4, HOOK),
  K(FRAMES / FPS, HOOK),
];

/* ---------------- characters ---------------- */
const f = (k: string) => fr(E(k));
const RAFI_KEYS: CharKey[] = [
  { f: 0, x: RAFI.pos[0], z: RAFI.pos[2], face: RAFI.face, pose: "idle", expr: "smug" },
  { f: f("never"), expr: "explaining", blend: 10 },
  { f: f("illusion"), expr: "smug", blend: 10 },
  { f: f("reveal"), expr: "happy", blend: 8 },
  { f: f("joReact"), expr: "smug", blend: 12 },
];
const JO_KEYS: CharKey[] = [
  { f: 0, x: JO.pos[0], z: JO.pos[2], face: JO.face, pose: "idle", expr: "curious" },
  { f: f("hookReveal"), expr: "embarrassed", blend: 8 },
  { f: f("never"), expr: "skeptical", blend: 12 },
  { f: f("middle"), expr: "curious", blend: 12 },
  { f: f("illusion"), expr: "surprised", blend: 6 },
  { f: f("rewindEnd"), expr: "curious", blend: 12 },
  { f: f("catch"), expr: "confused", blend: 8 },
  { f: f("joPoint"), expr: "skeptical", pose: "point", blend: 8 },
  { f: f("loses"), expr: "embarrassed", blend: 8 },
  { f: f("loopGlide"), expr: "curious", pose: "idle", blend: 14 },
];
const rafiGaze = (t: number, coin: Vec3, cam: Vec3): Vec3 => {
  if (t < E("wideOut")) return JO_HEAD;
  if (t < E("preload")) return cam;
  if (t < E("illusion")) return coin;
  if (t < E("slow")) return JO_HEAD;
  if (t < E("joReact")) return coin;
  return JO_HEAD;
};

/* ---------------- 2D overlays ---------------- */
const INK = "#0f1b26";
const Chip: React.FC<{ x: number; y: number; text: string; o: number; bg?: string; fg?: string; size?: number }> = ({ x, y, text, o, bg = "#ffc531", fg = INK, size = 34 }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.9 + 0.1 * o})`, opacity: o, fontFamily, fontWeight: 900, fontSize: size, color: fg, background: bg, borderRadius: 14, padding: "4px 16px", whiteSpace: "nowrap", boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }}>
      {text}
    </div>
  );

type Page = { text: string; startFrame: number; endFrame: number; words: { text: string; startFrame: number; endFrame: number; em: boolean }[] };
const Captions: React.FC<{ g: number; top: boolean }> = ({ g, top }) => {
  const p = (TL.pages as Page[]).find((x) => g >= x.startFrame && g < x.endFrame);
  if (!p) return null;
  const inn = easeOut((g - p.startFrame) / 4);
  const out = clamp((p.endFrame - g) / 3);
  return (
    <div style={{ position: "absolute", left: 80, right: 150, top: top ? 250 : 1290, display: "flex", justifyContent: "center", opacity: inn * out, transform: `translateY(${(1 - inn) * 10}px)` }}>
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 68, lineHeight: 1.12, color: "#fff", WebkitTextStroke: "6px rgba(10,16,24,0.85)", paintOrder: "stroke fill", textShadow: "0 5px 16px rgba(0,0,0,0.45)" }}>
        {p.words.map((w, i) => {
          const spoken = g >= w.startFrame - 1;
          const active = g >= w.startFrame - 1 && g <= w.endFrame + 2;
          const color = w.em && spoken ? "#ffc531" : active ? "#ffe9a3" : "#ffffff";
          return (
            <span key={i} style={{ color, opacity: spoken ? 1 : 0.42, transition: "none" }}>
              {w.text.replace(/—$/, "")}
              {i < p.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 3D world ---------------- */
const World: React.FC<{ t: number; g: number; cam: { pos: Vec3; target: Vec3; fov: number } }> = ({ t, g, cam }) => {
  const s = sceneAt(t);
  const M = handMatrix(s.hand);
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  M.decompose(pos, q, sc);
  const rafi = sampleCharacter({ id: "rafi", keys: RAFI_KEYS }, g, FPS, "coin");
  rafi.gaze = rafiGaze(t, s.coin.pos, cam.pos);
  const jo = sampleCharacter({ id: "jo", keys: JO_KEYS }, g, FPS, "coin");
  jo.gaze = t > E("joReact") && t < E("loopGlide") ? RAFI_HEAD : s.ghost && s.ghost.o > 0.5 ? s.ghost.pos : s.coin.pos;

  // trails ("your side" arrow tip path) during the slow-mo comparison
  const ghostTrail = s.ghost && s.ghost.tau > 0.02 && s.ghost.o > 0.05 ? normalTrail("flip", s.ghost.tau, ghostPosAt) : null;
  const coinTrail = s.slowmo > 0.2 && s.coin.kind === "wobble" && s.coin.tau !== null && s.coin.tau > 0.03 ? normalTrail("wobble", s.coin.tau, wobblePosAt) : null;
  const arrowCoin = s.slowmo > 0.2 && t > E("wobblePop") ? s.slowmo : 0;
  const arrowGhost = s.ghost ? s.ghost.o : 0;
  // motion-blur echoes at real speed
  const echoes = s.coin.airborne && s.rate >= 0.9 && s.coin.tau !== null ? [-1 / 90, 1 / 90].map((d) => wobblePosAt(Math.max(0, s.coin.tau! + d))) : [];

  return (
    <>
      <CafeSet />
      <Character id="rafi" state={rafi} cameraPos={cam.pos} mouthLevel={(TL.lip as number[])[g] ?? 0} mouthSeed={g} reach={{ R: { a: s.wrist, b: s.wrist, u: 0 } }} hideHands={{ R: true }} />
      <Character id="jo" state={jo} cameraPos={cam.pos} scale={JO.scale} />
      <group position={pos} quaternion={q} scale={sc}>
        <MacroHand pose={s.pose} who="rafi" sleeve={false} hl={s.hl} />
      </group>
      <Coin pos={s.coin.pos} quat={s.coin.quat} scale={HK} arrow={arrowCoin} />
      {echoes.map((p, i) => (
        <Coin key={i} pos={p} quat={s.coin.quat} scale={HK} opacity={0.28} />
      ))}
      {s.ghost && s.ghost.o > 0.01 ? <Coin pos={s.ghost.pos} quat={s.ghost.quat} scale={HK} opacity={0.62 * s.ghost.o} arrow={arrowGhost} arrowColor="#e8f1ff" /> : null}
      {ghostTrail ? <Line points={ghostTrail} color="#e8f1ff" lineWidth={5} transparent opacity={0.85 * (s.ghost?.o ?? 0)} /> : null}
      {coinTrail ? <Line points={coinTrail} color="#ffd54a" lineWidth={6} transparent opacity={0.95 * s.slowmo} /> : null}
    </>
  );
};

export const CoinToss: React.FC<{ withAudio: boolean; debugSync?: boolean; debugCam?: Omit<OrbitKey, "t"> }> = ({ withAudio, debugSync, debugCam }) => {
  const g = useCurrentFrame();
  const t = g / FPS;
  const cam = debugCam ? sampleOrbit([{ ...debugCam, t: 0 }], 0) : sampleOrbit(CAM, t);
  const s = sceneAt(t);

  // overlays
  const scoreO = clamp(t / 0.25) * (1 - clamp((t - E("never")) / 0.4));
  const score = t >= E("hookReveal") ? 3 : 2;
  const scorePop = t >= E("hookReveal") ? easeOutBack(clamp((t - E("hookReveal")) * 6)) : 1;
  const replayO = clamp((t - E("slow")) / 0.2) * (1 - clamp((t - (E("catch") - 0.1)) / 0.3));
  const ghostLabelO = s.ghost ? s.ghost.o * clamp((t - E("ghostPop") - 0.1) / 0.2) : 0;
  const ghostLanded = t >= E("ghostLand");
  const wobbleLabelO = clamp((t - E("wobbleLabel")) / 0.25) * (1 - clamp((t - (E("catch") - 0.3)) / 0.3));
  const ringT = t - E("reveal");
  const coin2d = project(cam, s.coin.pos);
  const ghost2d = s.ghost ? project(cam, s.ghost.pos) : null;
  const captionsTop = t >= E("povGlide") && t < E("rewindEnd");
  const desat = s.rewinding ? 0.55 : 1;
  // analysis spotlight: dim everything but the coins during the slow-mo comparison
  const spot = clamp((t - E("slow")) / 0.8) * (1 - clamp((t - (E("catch") - 0.1)) / 0.5));
  const spot2d = project(cam, ANALYSIS_T);

  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ filter: s.rewinding ? `saturate(${desat}) brightness(0.92) hue-rotate(-8deg)` : undefined }}>
        <Stage cam={cam} realistic>
          <World t={t} g={g} cam={cam} />
        </Stage>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(8,14,22,0.42) 100%)" }} />
      {spot > 0.01 ? (
        <AbsoluteFill style={{ background: `radial-gradient(circle at ${spot2d.x}px ${spot2d.y}px, rgba(4,9,16,0) 240px, rgba(4,9,16,${0.62 * spot}) 560px)` }} />
      ) : null}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.05, mixBlendMode: "overlay", pointerEvents: "none" }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={g % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>

      {/* score */}
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: scoreO }}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 44, color: "#fff", background: "rgba(10,16,24,0.72)", borderRadius: 18, padding: "8px 26px", letterSpacing: 1 }}>
          RAFI <span style={{ color: "#ffc531", display: "inline-block", transform: `scale(${scorePop})` }}>{score}</span> · JO 0
        </div>
      </div>
      {/* replay chip */}
      <Chip x={540} y={170} o={replayO} bg="rgba(10,16,24,0.78)" fg="#e8f1ff" size={36} text={s.rewinding ? "◀◀  REPLAY" : "SLOW-MO  ·  0.1×"} />
      {/* comparison labels */}
      {ghost2d ? <Chip x={Math.min(860, Math.max(200, ghost2d.x))} y={Math.max(290, ghost2d.y - 120)} o={ghostLabelO} bg="#e8f1ff" text={ghostLanded ? "REAL FLIP → 50/50" : "REAL FLIP"} /> : null}
      <Chip x={Math.min(860, Math.max(200, coin2d.x))} y={Math.max(290, coin2d.y - 130)} o={wobbleLabelO} text="FAKE: WOBBLE" />
      {/* reveal ring */}
      {ringT > 0 && ringT < 1.2 ? (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <circle cx={coin2d.x} cy={coin2d.y} r={90 + 160 * easeOut(ringT / 1.2)} fill="none" stroke="#ffc531" strokeWidth={10 * (1 - ringT / 1.2)} opacity={1 - ringT / 1.2} />
        </svg>
      ) : null}

      <Captions g={g} top={captionsTop} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} t={t.toFixed(2)} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}{" "}
          {Object.entries(TL.events as Record<string, { contact: number }>).filter(([, e]) => Math.abs(e.contact - g) < 4).map(([k]) => k).join(" ")}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("coin-toss/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

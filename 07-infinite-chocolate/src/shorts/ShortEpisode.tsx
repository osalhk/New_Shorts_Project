import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { clamp, sampleCamera } from "../lib/anim";
import { sampleCharacter } from "../lib/rig";
import type { Label, Vec3 } from "../lib/types";
import { fontFamily } from "../overlay/fonts";
import { Labels } from "../overlay/Overlays";
import { Character } from "../three/Character";
import { Stage } from "../three/Stage";
import type { Cam, ShortScene } from "./types";

export const SCALE: Record<string, number> = { castNiko: 1.04, castMira: 0.98 };
const INK = "#10202e";

export const project = (cam: Cam, p: Vec3) => {
  const c = new THREE.PerspectiveCamera(cam.fov, 1080 / 1920, 0.05, 900);
  c.position.set(...cam.pos);
  c.lookAt(...cam.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
};

/** Editable text pinned to a 3D point. */
export const Pin: React.FC<{ cam: Cam; p: Vec3; text: string; size?: number; bg?: string; fg?: string; dx?: number; dy?: number; o?: number }> = ({
  cam,
  p,
  text,
  size = 32,
  bg = "#ffd23f",
  fg = INK,
  dx = 0,
  dy = 0,
  o = 1,
}) => {
  const pr = project(cam, p);
  if (!pr.visible || o <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: pr.x + dx, top: pr.y + dy, transform: "translate(-50%, -50%)", opacity: o, fontFamily, fontWeight: 900, fontSize: size, color: fg, background: bg, border: `4px solid ${INK}`, borderRadius: 14, padding: "3px 14px", whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
};

type Phrase = { text: string; start: number; end: number; speaker: string; line: string };
type Timing = { phrases: Phrase[] };
const SPEAKER_COLOR: Record<string, string> = { niko: "#7fe3d4", mira: "#e6b3ef", narrator: "#fbf6ea" };

const Captions: React.FC<{ frame: number; fps: number; scenes: ShortScene[]; timing: Timing }> = ({ frame, fps, scenes, timing }) => {
  const t = frame / fps;
  const p = timing.phrases.find((x) => t >= x.start && t < x.end);
  if (!p) return null;
  const sc = scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ?? scenes[scenes.length - 1];
  const emph = sc.emphasis.map((e) => e.toLowerCase());
  let used = false;
  const o = clamp((t - p.start) * 12) * clamp((p.end - t) * 12);
  return (
    <div style={{ position: "absolute", left: 80, right: 180, top: sc.diagram ? 945 : 1330, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 60, lineHeight: 1.16, color: "#fbf6ea", textAlign: "center", background: "rgba(28,30,34,0.82)", borderRadius: 22, padding: "10px 26px 14px", maxWidth: 820 }}>
        {p.speaker !== "narrator" ? <div style={{ fontSize: 28, fontWeight: 800, color: SPEAKER_COLOR[p.speaker], marginBottom: 2 }}>{p.speaker === "niko" ? "NIKO" : "MIRA"}</div> : null}
        {p.text.split(" ").map((w, k) => {
          const hit = !used && emph.includes(w.toLowerCase());
          if (hit) used = true;
          return (
            <span key={k} style={{ color: hit ? "#ffc23d" : undefined }}>
              {w}{" "}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export type WorldFn = (ctx: { sc: ShortScene; i: number; f: number; g: number; cam: Cam }) => React.ReactNode;

const SceneView: React.FC<{ sc: ShortScene; i: number; lip: Record<string, number[]>; world: WorldFn; overlay: WorldFn; hideChars?: (sc: ShortScene, f: number) => boolean }> = ({
  sc,
  i,
  lip,
  world,
  overlay,
  hideChars,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = sc.startFrame + f;
  const cam = sampleCamera(sc.cameraTrack, f);
  const ctx = { sc, i, f, g, cam };
  const labels: Label[] = sc.label && !sc.diagram ? [...sc.labels, { id: `${sc.id}-label`, from: 15, to: 245, text: sc.label, kind: "card", y: 0.1 }] : sc.labels;
  return (
    <AbsoluteFill>
      <Stage cam={cam}>
        {world(ctx)}
        {hideChars?.(sc, f)
          ? null
          : sc.characterTracks.map((t) => (
              <Character key={t.id} id={t.id} state={sampleCharacter(t, f, fps, sc.id)} cameraPos={cam.pos} scale={SCALE[t.id] ?? 1} mouthLevel={lip[t.id]?.[g] ?? 0} mouthSeed={g} />
            ))}
      </Stage>
      {overlay(ctx)}
      <Labels labels={labels} frame={f} />
    </AbsoluteFill>
  );
};

export const ShortEpisode: React.FC<{
  scenes: ShortScene[];
  timing: Timing;
  lip: Record<string, number[]>;
  audio: string | null;
  world: WorldFn;
  overlay: WorldFn;
  hideChars?: (sc: ShortScene, f: number) => boolean;
}> = ({ scenes, timing, lip, audio, world, overlay, hideChars }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#1d3f45" }}>
      {scenes.map((s, i) => (
        <Sequence key={s.id} from={s.startFrame} durationInFrames={s.endFrame - s.startFrame} name={s.id} premountFor={0}>
          <SceneView sc={s} i={i} lip={lip} world={world} overlay={overlay} hideChars={hideChars} />
        </Sequence>
      ))}
      <Captions frame={frame} fps={fps} scenes={scenes} timing={timing} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Shared SVG diagram helpers                                           */
/* ------------------------------------------------------------------ */
export const DPanel: React.FC<{ o: number; title: string; sub?: string; tag?: string; h?: number; children: React.ReactNode }> = ({ o, title, sub, tag = "SIMPLIFIED", h = 760, children }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
    <rect x={70} y={150} width={940} height={h} rx={44} fill="#fffaf0" stroke={INK} strokeWidth={7} />
    <DT x={540} y={222} s={48}>{title}</DT>
    {sub ? <DT x={540} y={262} s={28} w={800} o={0.75}>{sub}</DT> : null}
    {tag ? (
      <g>
        <rect x={1000 - Math.max(240, tag.length * 15 + 44)} y={96} width={Math.max(240, tag.length * 15 + 44)} height={44} rx={22} fill="#ffd23f" stroke={INK} strokeWidth={4} />
        <DT x={1000 - Math.max(240, tag.length * 15 + 44) / 2} y={127} s={24}>{tag}</DT>
      </g>
    ) : null}
    {children}
  </svg>
);
export const DT: React.FC<{ x: number; y: number; s: number; c?: string; w?: number; a?: "middle" | "start" | "end"; o?: number; children: React.ReactNode }> = ({ x, y, s, c = INK, w = 900, a = "middle", o = 1, children }) => (
  <text x={x} y={y} fontFamily={fontFamily} fontWeight={w} fontSize={s} fill={c} textAnchor={a} opacity={o}>
    {children}
  </text>
);
export const DArrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; c?: string; w?: number; p?: number }> = ({ x1, y1, x2, y2, c = "#f2a516", w = 12, p = 1 }) => {
  if (p <= 0.01) return null;
  const x = x1 + (x2 - x1) * p;
  const y = y1 + (y2 - y1) * p;
  const a = Math.atan2(y - y1, x - x1);
  const h = 30;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x - Math.cos(a) * h * 0.6} y2={y - Math.sin(a) * h * 0.6} stroke={c} strokeWidth={w} strokeLinecap="round" />
      <polygon points={`${x},${y} ${x - Math.cos(a - 0.45) * h},${y - Math.sin(a - 0.45) * h} ${x - Math.cos(a + 0.45) * h},${y - Math.sin(a + 0.45) * h}`} fill={c} />
    </g>
  );
};

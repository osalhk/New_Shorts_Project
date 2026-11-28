/**
 * 08 onion tears — one continuous kitchen scene (props, diagrams and staging ported from cartoon-explainer ep 04),
 * re-timed to the new dialogue: camera glides between framings, captions/diagram beats come from timeline.json.
 */
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, easeInOut, easeOutBack, seeded } from "../../lib/anim";
import { sampleCharacter } from "../../lib/rig";
import type { Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { DArrow, DPanel, DT, Pin, project, SCALE } from "../../shorts/ShortEpisode";
import type { Cam } from "../../shorts/types";
import { Character } from "../../three/Character";
import { RB } from "../../three/Props";
import { Stage } from "../../three/Stage";
import { Apartment } from "./Apartment";
import { camAt, ev, evLocal, FPS, FRAMES, SCENES, sceneAt, toLocal, TRACKS } from "./build";
import { BOARD, CHOPPED, NIKO, ONION_WHOLE, PLATE, TOP } from "./data";
import { Workbench } from "./TapeProps";
import TL from "./timeline.json";

export { FPS, FRAMES };
const INK = "#10202e";
const ORIG = (k: number) => SCENES[k].orig;
/** card spots clear of the onion's slide path, the plate and the board (no interpenetration) */
const SUSPECT_AT: Vec3 = [0.45, TOP, 0.47];
const REVIEW_AT: Vec3 = [-0.48, TOP, 0.32];

/* ---------------- 3D props (source) ---------------- */
const Onion: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.075, 0]} scale={[1, 0.85, 1]} castShadow>
      <sphereGeometry args={[0.09, 32, 24]} />
      <meshStandardMaterial color="#c98a3e" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.17, 0]} castShadow>
      <coneGeometry args={[0.03, 0.06, 16]} />
      <meshStandardMaterial color="#b0742f" />
    </mesh>
    {[-1, 0, 1].map((k) => (
      <mesh key={k} position={[k * 0.01, 0.005, 0]} rotation={[0, 0, k * 0.4]}>
        <boxGeometry args={[0.004, 0.02, 0.004]} />
        <meshStandardMaterial color="#e9dcc0" />
      </mesh>
    ))}
  </group>
);

const Chopped: React.FC<{ p: Vec3 }> = ({ p }) => {
  const rnd = seeded("onion-bits");
  return (
    <group position={p}>
      <group position={[-0.08, 0.0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <sphereGeometry args={[0.08, 28, 18, 0, Math.PI]} />
          <meshStandardMaterial color="#c98a3e" side={2} />
        </mesh>
        {[0.075, 0.058, 0.04, 0.022].map((r, i) => (
          <mesh key={r} position={[0.001 + i * 0.0005, 0.0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <ringGeometry args={[r - 0.008, r, 32]} />
            <meshStandardMaterial color={i % 2 ? "#f4ecd8" : "#e9dcc0"} side={2} />
          </mesh>
        ))}
      </group>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[0.02 + rnd() * 0.16, 0.012, (rnd() - 0.5) * 0.14]} rotation={[0, rnd() * 3, 0]} castShadow>
          <boxGeometry args={[0.025, 0.018, 0.02]} />
          <meshStandardMaterial color={rnd() < 0.5 ? "#f4ecd8" : "#e9dcc0"} />
        </mesh>
      ))}
    </group>
  );
};

const Board: React.FC = () => (
  <group position={BOARD}>
    <RB s={[0.6, 0.03, 0.34]} p={[0, 0.015, 0]} c="#c48d4f" rad={0.012} />
    <group position={[0.12, 0.034, -0.11]} rotation={[0, 0.15, 0]}>
      <mesh>
        <boxGeometry args={[0.24, 0.004, 0.035]} />
        <meshStandardMaterial color="#c9ced6" metalness={0.7} roughness={0.25} />
      </mesh>
      <RB s={[0.11, 0.022, 0.028]} p={[-0.17, 0.006, 0]} c="#2b2f36" rad={0.008} />
    </group>
  </group>
);

const Card: React.FC<{ p: Vec3; appear: number; color?: string; rotY?: number }> = ({ p, appear, color = "#fbf6ea", rotY = 0.2 }) =>
  appear > 0.01 ? (
    <group position={[p[0], p[1] + 0.002 + (1 - appear) * 0.12, p[2]]} rotation={[0, rotY, 0]} scale={appear}>
      <mesh rotation={[-1.2, 0, 0]} position={[0, 0.035, 0]}>
        <planeGeometry args={[0.11, 0.075]} />
        <meshStandardMaterial color={color} side={2} />
      </mesh>
    </group>
  ) : null;

const Plate: React.FC<{ p: Vec3; appear: number }> = ({ p, appear }) =>
  appear > 0.01 ? (
    <group position={p} scale={appear}>
      <mesh position={[0, 0.008, 0]} receiveShadow>
        <cylinderGeometry args={[0.13, 0.11, 0.016, 36]} />
        <meshStandardMaterial color="#f7f5ef" />
      </mesh>
      <group position={[0, 0.016, 0]}>
        <mesh position={[0, 0.035, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.07, 3]} />
          <meshStandardMaterial color="#f2d8a7" />
        </mesh>
        <mesh position={[0, 0.072, 0]}>
          <cylinderGeometry args={[0.071, 0.071, 0.01, 3]} />
          <meshStandardMaterial color="#e4572e" />
        </mesh>
      </group>
    </group>
  ) : null;

/* ---------------- diagrams (source), key moments on spoken words ---------------- */
const fade = (f: number, a: number, len = 12) => easeInOut(clamp((f - a) / len));

const Cell: React.FC<{ x: number; y: number; open: number }> = ({ x, y, open }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-130} y={-90} width={260} height={180} rx={50} fill="#f4ecd8" stroke={INK} strokeWidth={6} />
    <line x1={0} y1={-90 + open * 60} x2={0} y2={90 - open * 60} stroke={INK} strokeWidth={6} strokeDasharray={open > 0.05 ? "10 10" : "none"} opacity={1 - open * 0.6} />
  </g>
);

const CellsDiagram: React.FC<{ f: number; cutAt: number; mixEnd: number }> = ({ f, cutAt, mixEnd }) => {
  const o = fade(f, 0, 10);
  const cut = easeInOut(clamp((f - cutAt) / 25));
  const mix = easeInOut(clamp((f - (mixEnd - 70)) / 70));
  const rnd = seeded("dots");
  const dots = Array.from({ length: 16 }).map((_, i) => ({ k: i % 2, x: rnd(), y: rnd() }));
  return (
    <DPanel o={o} title="Cutting damages cells" sub="symbolic, not to scale">
      {[300, 780].map((cx) => (
        <g key={cx}>
          <Cell x={cx} y={520} open={cut} />
          {dots.map((d, i) => {
            const left = d.k === 0;
            const bx = cx + (left ? -100 : 20) + d.x * 80;
            const by = 460 + d.y * 120;
            const tx = cx - 60 + d.x * 120;
            return <circle key={i} cx={bx + (tx - bx) * mix} cy={by} r={13} fill={left ? "#f2a516" : "#1fa3a0"} stroke={INK} strokeWidth={3} />;
          })}
        </g>
      ))}
      <line x1={120} y1={520} x2={120 + 840 * cut} y2={520} stroke="#c0392b" strokeWidth={8} strokeDasharray="20 12" opacity={cut > 0 && cut < 1 ? 1 : 0.35} />
      <g>
        <circle cx={250} cy={760} r={14} fill="#f2a516" stroke={INK} strokeWidth={3} />
        <DT x={275} y={770} s={30} a="start">chemicals</DT>
        <circle cx={600} cy={760} r={14} fill="#1fa3a0" stroke={INK} strokeWidth={3} />
        <DT x={625} y={770} s={30} a="start">enzymes</DT>
      </g>
      <DT x={540} y={850} s={34} o={mix}>damaged cells let them meet</DT>
    </DPanel>
  );
};

const IrritantDiagram: React.FC<{ f: number; showAt: number }> = ({ f, showAt }) => {
  const o = fade(f, 0, 10);
  const rise = (f % 90) / 90;
  const show = fade(f, showAt, 20);
  return (
    <DPanel o={o} title="An invisible irritant" sub="volatile: it escapes into the air">
      <circle cx={540} cy={700} r={60} fill="#f2a516" stroke={INK} strokeWidth={5} />
      <circle cx={590} cy={690} r={45} fill="#1fa3a0" stroke={INK} strokeWidth={5} />
      <DT x={565} y={800} s={28} w={800}>reaction</DT>
      {[440, 540, 640].map((x, i) => {
        const t = (rise + i * 0.33) % 1;
        return (
          <g key={x} opacity={show * (1 - t) * 0.9}>
            <DArrow x1={x} y1={620 - t * 160} x2={x + (i - 1) * 20} y2={520 - t * 160} c="#9fc6d8" w={10} />
          </g>
        );
      })}
      <g opacity={show}>
        <rect x={330} y={300} width={420} height={64} rx={32} fill="#eaf4f8" stroke={INK} strokeWidth={4} strokeDasharray="10 8" />
        <DT x={540} y={343} s={32}>INVISIBLE IRRITANT</DT>
      </g>
      <DT x={540} y={880} s={26} w={800} o={0.7}>shown as arrows · not real smoke</DT>
    </DPanel>
  );
};

const EyeDiagram: React.FC<{ f: number; arriveAt: number; tearAt: number }> = ({ f, arriveAt, tearAt }) => {
  const o = fade(f, 0, 10);
  const arrive = easeInOut(clamp((f - arriveAt) / 50));
  const tear = easeOutBack(clamp((f - tearAt) / 16));
  return (
    <DPanel o={o} title="The eyes respond" sub="simple icon, not anatomy">
      <path d="M 340 560 Q 540 400 740 560 Q 540 720 340 560 Z" fill="#fbfbf7" stroke={INK} strokeWidth={7} />
      <circle cx={540} cy={560} r={62} fill="#5a3420" stroke={INK} strokeWidth={5} />
      <circle cx={540} cy={560} r={26} fill={INK} />
      <circle cx={560} cy={540} r={10} fill="#fff" />
      <DArrow x1={170} y1={380} x2={360} y2={520} c="#9fc6d8" w={10} p={arrive} />
      <DT x={170} y={350} s={28} w={800} a="start" o={arrive}>irritant</DT>
      <g transform={`translate(700 ${640 + tear * 60}) scale(${tear})`}>
        <path d="M 0 -40 Q 30 0 0 30 Q -30 0 0 -40 Z" fill="#7fc4ff" stroke={INK} strokeWidth={5} />
      </g>
      <DT x={540} y={840} s={36} o={tear}>tears help wash it away</DT>
    </DPanel>
  );
};

/** one exaggerated cartoon tear sliding down Niko's cheek (opening) */
const Tear: React.FC<{ cam: Cam; f: number }> = ({ cam, f }) => {
  const pr = project(cam, [NIKO[0] + 0.17, 1.98, NIKO[2] + 0.33]);
  const o = clamp((f - 10) / 10) * (1 - clamp((f - 225) / 20));
  if (!pr.visible || o <= 0) return null;
  const drop = easeInOut(clamp((f - 20) / 160)) * 70;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
      <path d={`M ${pr.x} ${pr.y + drop - 34} Q ${pr.x + 24} ${pr.y + drop} ${pr.x} ${pr.y + drop + 22} Q ${pr.x - 24} ${pr.y + drop} ${pr.x} ${pr.y + drop - 34} Z`} fill="#7fc4ff" stroke={INK} strokeWidth={4} />
    </svg>
  );
};

/* ---------------- captions (timeline pages) ---------------- */
const SPEAKER_COLOR: Record<string, string> = { niko: "#7fe3d4", mira: "#e6b3ef", narrator: "#fbf6ea" };
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const Captions: React.FC<{ g: number }> = ({ g }) => {
  const t = g / FPS;
  const p = TL.pages.find((x) => t >= x.start && t < x.end);
  if (!p) return null;
  const k = sceneAt(g);
  // diagram scenes keep captions just under the card; the camera-glide frames use the incoming scene's slot
  const top = SCENES[k].diagram ? 945 : 1330;
  const o = clamp((t - p.start) * 12) * clamp((p.end - t) * 12);
  const pop = 0.92 + 0.08 * easeOutBack(clamp((t - p.start) * 7));
  let used = false;
  return (
    <div style={{ position: "absolute", left: 80, right: 180, top, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${pop})` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 60, lineHeight: 1.16, color: "#fbf6ea", textAlign: "center", background: "rgba(28,30,34,0.84)", borderRadius: 22, padding: "10px 26px 14px", maxWidth: 820 }}>
        {p.speaker !== "narrator" ? <div style={{ fontSize: 28, fontWeight: 800, color: SPEAKER_COLOR[p.speaker], marginBottom: 2 }}>{p.speaker.toUpperCase()}</div> : null}
        {p.text.split(" ").map((w, i) => {
          const hit = !used && p.em.includes(norm(w));
          if (hit) used = true;
          return <span key={i} style={{ color: hit ? "#ffc23d" : undefined }}>{w} </span>;
        })}
      </div>
    </div>
  );
};

const XF = 10;
const diagram = (k: number, f: number) => {
  const oi = ORIG(k);
  // a cross-faded-in card starts fully drawn panel-wise (its own 10-unit fade would double-dip)
  if (oi === 4) return <CellsDiagram f={f} cutAt={evLocal(k, "damage") - 12} mixEnd={evLocal(k, "together")} />;
  if (oi === 5) return <IrritantDiagram f={f} showAt={evLocal(k, "drifts") - 8} />;
  if (oi === 6) return <EyeDiagram f={f} arriveAt={evLocal(k, "respond") - 10} tearAt={evLocal(k, "reveal") - 4} />;
  return null;
};

/* ---------------- the short ---------------- */
export const OnionTears: React.FC<{ withAudio: boolean }> = ({ withAudio }) => {
  const g = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = sceneAt(g);
  const oi = ORIG(k);
  const f = toLocal(k, g);
  const cam = camAt(g);
  const sc = SCENES[k];
  // a diagram card fades out before a glide back to the room; into another card it cross-fades instead
  const nextDiagram = k + 1 < SCENES.length && SCENES[k + 1].diagram;
  const outFade = nextDiagram ? 1 : 1 - clamp((g - (sc.endFrame - 8)) / 8);

  // props
  // SUSPECT card stays on the table once placed (in front of the onion's slide path: nothing passes through it);
  // its label shows only while Mira questions Niko
  const suspect = g < SCENES[1].startFrame ? 0 : easeOutBack(clamp((g - SCENES[1].startFrame - 4) / 9));
  const suspectLabel = clamp((suspect - 0.3) / 0.4) * (1 - clamp((g - SCENES[2].startFrame + 6) / 6));
  const reviewK = SCENES.findIndex((s) => s.orig === 7);
  const reviewCard = k === reviewK ? 1 - easeInOut(clamp((g - ev("review")) / 9)) : 0;
  const lastK = SCENES.length - 1;
  const onionSlide = k === lastK ? easeInOut(clamp((g - ev("fine")) / 18)) * -0.25 : 0;
  const plate = k === lastK ? easeOutBack(clamp((g - SCENES[lastK].startFrame - 2) / 10)) : 0;

  return (
    <AbsoluteFill style={{ background: "#1d3f45" }}>
      <Stage cam={cam}>
        <Apartment focus={[cam.target[0], 0, cam.target[2]]} shadow={4.5} mic={false} />
        <Workbench />
        <Board />
        <Chopped p={CHOPPED} />
        <Onion p={[ONION_WHOLE[0] + onionSlide, ONION_WHOLE[1], ONION_WHOLE[2]]} />
        <Card p={SUSPECT_AT} appear={suspect} />
        <Card p={REVIEW_AT} appear={reviewCard} color="#ffe0d6" rotY={-0.3} />
        <Plate p={PLATE} appear={plate} />
        {TRACKS.map((t) => (
          <Character key={t.id} id={t.id} state={sampleCharacter(t, g, fps, "onion")} cameraPos={cam.pos} scale={SCALE[t.id] ?? 1} mouthLevel={0} mouthSeed={g} />
        ))}
      </Stage>
      {oi === 0 ? <Tear cam={cam} f={f} /> : null}
      {suspectLabel > 0.01 ? <Pin cam={cam} p={[SUSPECT_AT[0], TOP + 0.06, SUSPECT_AT[2]]} text="SUSPECT" size={26} bg="#fbf6ea" dy={-40} o={suspectLabel} /> : null}
      {reviewCard > 0.05 ? <Pin cam={cam} p={[REVIEW_AT[0], TOP + 0.06, REVIEW_AT[2]]} text="★☆☆☆☆" size={28} bg="#ffe0d6" dy={-40} o={reviewCard} /> : null}
      {/* card → card: the outgoing card (frozen at its end) cross-fades under the incoming one, no empty frames */}
      {k > 0 && sc.diagram && SCENES[k - 1].diagram && g < sc.startFrame + XF ? (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - easeInOut((g - sc.startFrame) / XF) }}>{diagram(k - 1, 250)}</div>
      ) : null}
      <div style={{ position: "absolute", inset: 0, opacity: outFade }}>{diagram(k, f)}</div>
      <Captions g={g} />
      {withAudio ? <Audio src={staticFile("onion/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

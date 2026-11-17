import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeOut, easeOutBack, sampleOrbit, type OrbitKey } from "../../lib/anim";
import { sampleCharacter } from "../../lib/rig";
import type { CharKey, Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { project } from "../../shorts/ShortEpisode";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import { Base, Glow, Lid, Slice } from "./BoxRig";

/** 12 edges of the full 0.4 box (centred) for the "same pizza" ghost */
const GH = [0.2, (0.045 + 0.006) / 2, 0.2];
const GHOST_EDGES: [Vec3, Vec3][] = (() => {
  const out: [Vec3, Vec3][] = [];
  const c = (sx: number, sy: number, sz: number): Vec3 => [sx * GH[0], sy * GH[1], sz * GH[2]];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    out.push([c(-1, a, b), c(1, a, b)], [c(a, -1, b), c(a, 1, b)], [c(a, b, -1), c(a, b, 1)]);
  }
  return out;
})();
import { GHOST_O, T_ARR, T_FR, T_PICK, baseState, basePose, doorAt, handsAt, lidPose, lidState, rafiAt, slicePose } from "./beats";
import { Kitchen } from "./Kitchen";
import { BASE_SPOT, BG, F, FPS, FRAMES, LID_SPOT, SLOT, THICK, WALL_H, fridgeToWorld } from "./layout";
import TL from "./timeline.json";

/**
 * 02 pizza-box fridge hack — one continuous kitchen scene, no cuts.
 * Every time comes from timeline.json (ElevenLabs-measured words → cues), shared with the audio mix.
 */
export { FPS, FRAMES };
const s = (f: number) => f / FPS;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------------- camera: continuous orbit path ---------------- */
type K0 = Omit<OrbitKey, "t">;
const HOOK: K0 = { target: [1.1, 1.2, -0.42], az: 2, el: 11, dist: 3.4, fov: 36 };
const COUNTER_WIDE: K0 = { target: [0, 1.0, 0.12], az: 0, el: 50, dist: 1.9, fov: 36 };
const TEAR: K0 = { target: [0, 1.0, 0.1], az: -8, el: 52, dist: 1.65, fov: 36 };
const LIDV: K0 = { target: add(LID_SPOT, [0, 0.02, -0.02]), az: 0, el: 62, dist: 1.2, fov: 36 };
const PLATES: K0 = { target: [0, 0.98, 0.2], az: 4, el: 56, dist: 1.6, fov: 36 };
const BASEV: K0 = { target: add(BASE_SPOT, [0, 0.04, 0.06]), az: -14, el: 44, dist: 1.15, fov: 36 };
const FRIDGEV: K0 = { target: add(SLOT, [0, 0.1, 0]), az: -30, el: 10, dist: 1.5, fov: 34 };
const K = (f: number, k: K0, over: Partial<OrbitKey> = {}): OrbitKey => ({ ...k, ...over, t: s(f) });
const CAM: OrbitKey[] = [
  K(0, HOOK),
  K(F("glide") - 6, HOOK, { dist: 2.85 }),
  // arc up and over Rafi while he walks (a straight lerp dipped through his body)
  K(F("glide") + 14, { target: [0.4, 1.0, -0.45], az: 2, el: 30, dist: 3.6, fov: 36 }),
  K(T_ARR + 4, COUNTER_WIDE),
  K(F("tear") - 6, TEAR),
  K(F("lidOff") - 2, TEAR, { dist: 1.6 }),
  K(F("fold") - 2, LIDV),
  K(F("rip") + 22, LIDV, { dist: 1.12 }),
  K(F("plates") - 4, PLATES),
  K(F("zero") + 30, PLATES, { dist: 1.55 }),
  K(F("stack") - 4, BASEV, { dist: 1.25, el: 52 }),
  K(F("corner") + 10, BASEV, { dist: 1.2, el: 50 }),
  K(F("sides") - 4, BASEV),
  K(F("walls") + 10, BASEV, { dist: 1.05 }),
  K(F("tuck") + 6, BASEV, { az: 10, el: 40, dist: 1.05 }),
  K(F("tucked") + 2, BASEV, { az: 14, el: 38, dist: 1.0 }),
  K(F("open") + 12, { target: [0.45, 1.0, -0.5], az: -4, el: 28, dist: 3.6, fov: 36 }),
  K(T_FR + 2, FRIDGEV),
  K(F("same") + 20, FRIDGEV, { dist: 1.42 }),
  K(F("space") - 22, FRIDGEV, { dist: 1.6 }),
  // pull back while the door closes so the closing reads (and lands on the opening framing → loop)
  K(F("space") + 14, HOOK, { dist: 3.0 }),
  K(FRAMES - 4, HOOK),
  K(FRAMES, HOOK),
];

/* ---------------- Rafi ---------------- */
const RAFI_KEYS: CharKey[] = [
  { f: 0, pose: "idle", expr: "curious" },
  { f: F("bump") + 2, expr: "surprised", blend: 4 },
  { f: F("bump") + 14, expr: "confused", blend: 10 },
  { f: F("shrink"), expr: "smug", blend: 8 },
  { f: F("tear"), expr: "happy", blend: 10 },
  { f: F("plates") - 6, pose: "present", expr: "happy", blend: 10 },
  { f: F("stack") - 8, pose: "idle", expr: "curious", blend: 10 },
  { f: F("walls") - 4, pose: "present", expr: "happy", blend: 10 },
  { f: T_PICK - 4, pose: "idle", expr: "smug", blend: 8 },
  { f: F("same"), expr: "happy", blend: 10 },
  { f: F("space") + 4, expr: "smug", blend: 10, nod: 18 },
];

/* ---------------- 2D overlays ---------------- */
const INK = "#0f1b26";
const Chip: React.FC<{ x: number; y: number; text: string; o: number; bg?: string; fg?: string; size?: number; pop?: number }> = ({ x, y, text, o, bg = "#ffc531", fg = INK, size = 40, pop = 1 }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${(0.9 + 0.1 * o) * pop})`, opacity: o, fontFamily, fontWeight: 900, fontSize: size, color: fg, background: bg, borderRadius: 16, padding: "6px 20px", whiteSpace: "nowrap", boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }}>
      {text}
    </div>
  );

type Page = { text: string; startFrame: number; endFrame: number; words: { text: string; startFrame: number; endFrame: number; em: boolean }[] };
const Captions: React.FC<{ g: number; top: number }> = ({ g, top }) => {
  const pg = (TL.pages as Page[]).find((x) => g >= x.startFrame && g < x.endFrame);
  if (!pg) return null;
  const inn = easeOut((g - pg.startFrame) / 4);
  const out = clamp((pg.endFrame - g) / 3);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top, display: "flex", justifyContent: "center", opacity: inn * out, transform: `translateY(${(1 - inn) * 10}px)` }}>
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 72, lineHeight: 1.12, color: "#fff", WebkitTextStroke: "7px rgba(10,16,24,0.85)", paintOrder: "stroke fill", textShadow: "0 5px 16px rgba(0,0,0,0.45)" }}>
        {pg.words.map((w, i) => {
          const spoken = g >= w.startFrame - 1;
          const active = g >= w.startFrame - 1 && g <= w.endFrame + 2;
          const color = w.em && spoken ? "#ffc531" : active ? "#ffe9a3" : "#ffffff";
          return (
            <span key={i} style={{ color, opacity: spoken ? 1 : 0.42 }}>
              {w.text.replace(/\.\.\.$/, "…")}
              {i < pg.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 3D world ---------------- */
const World: React.FC<{ g: number; cam: { pos: Vec3; target: Vec3; fov: number } }> = ({ g, cam }) => {
  const bp = basePose(g);
  const lp = lidPose(g);
  const r = rafiAt(g);
  const rafi = sampleCharacter({ id: "rafi", keys: RAFI_KEYS.map((k, i) => (i === 0 ? { ...k, x: r.pos[0], z: r.pos[2], face: r.face } : k)) }, g, FPS, "pizza");
  // position/facing come from the analytic path (keys only carry pose/expression)
  rafi.pos = [r.pos[0], 0, r.pos[2]];
  rafi.face = r.face;
  const walking = (g > F("glide") - 4 && g < T_ARR) || (g > F("open") - 2 && g < T_FR);
  rafi.walkWeight = walking ? 1 : 0;
  rafi.walkPhase = g * 0.42;
  const focus: Vec3 = g < F("tear") - 10 ? add(bp.pos, [0, 0.05, 0]) : g < F("fold") - 4 ? lp.pos : g < F("stack") - 6 ? LID_SPOT : g < T_PICK ? add(BASE_SPOT, [0, 0.05, 0.08]) : g < F("same") ? add(bp.pos, [0, 0.05, 0]) : cam.pos;
  rafi.gaze = focus;
  const hands = handsAt(g);
  const bs = baseState(g);
  const ghost = GHOST_O(g);
  const ghostC = add(SLOT, [0, 0, 0]);

  return (
    <>
      <Kitchen door={doorAt(g)} wob={bp.bump} />
      <Character
        id="rafi"
        state={rafi}
        cameraPos={cam.pos}
        reach={{ L: hands.L, R: hands.R }}
      />
      {/* base tray (+ stacked slices ride along via world poses) */}
      <group position={bp.pos} rotation={[0, bp.yaw, 0]}>
        <Base s={bs} />
      </group>
      {/* lid */}
      <group position={lp.pos} quaternion={lp.quat}>
        <Lid s={lidState(g)} />
      </group>
      {/* slices */}
      {Array.from({ length: 8 }, (_, i) => {
        const sp = slicePose(i, g);
        return <Slice key={i} i={i} pos={sp.pos} yaw={sp.yaw} />;
      })}
      {/* ghost of the whole box at the slot: "same pizza, a quarter of the space" */}
      {ghost > 0.01 ? (
        <group position={fridgeToWorld([0, 1.0 + 0.026, 0.12])} rotation={[0, -Math.PI / 4, 0]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.4, WALL_H + THICK, 0.4]} />
            <meshBasicMaterial color="#ffc531" transparent opacity={0.16 * ghost} depthWrite={false} />
          </mesh>
          {GHOST_EDGES.map(([a, b], k) => (
            <Glow key={k} a={a} b={b} o={ghost} w={0.008} />
          ))}
        </group>
      ) : null}
      {void ghostC}
    </>
  );
};

export const PizzaBox: React.FC<{ withAudio: boolean; debugSync?: boolean; debugCam?: Omit<OrbitKey, "t"> }> = ({ withAudio, debugSync, debugCam }) => {
  const g = useCurrentFrame();
  const t = g / FPS;
  const cam = debugCam ? sampleOrbit([{ ...debugCam, t: 0 }], 0) : sampleOrbit(CAM, t);

  // overlay chips
  const zeroO = clamp((g - F("zero")) / 4) * (1 - clamp((g - (F("zero") + 40)) / 6));
  const zeroPop = easeOutBack(clamp((g - F("zero")) / 8));
  const quarterO = clamp((g - (F("same") + 24)) / 5) * (1 - clamp((g - (F("space") - 4)) / 6));
  const slot2d = project(cam, add(SLOT, [0, 0.2, 0]));
  const plates2d = project(cam, add(LID_SPOT, [0, 0.02, 0.27]));
  const capTop = g < F("glide") ? 1330 : g < T_PICK + 20 ? 230 : 1330;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage cam={cam} realistic>
        <World g={g} cam={cam} />
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(8,14,22,0.38) 100%)" }} />
      <Chip x={plates2d.x} y={Math.min(1600, plates2d.y + 40)} o={zeroO} pop={zeroPop} text="0 DISHES" />
      <Chip x={Math.min(880, Math.max(200, slot2d.x))} y={Math.max(420, slot2d.y - 120)} o={quarterO} text="¼ OF THE SPACE" />
      <Captions g={g} top={capTop} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} t={t.toFixed(2)} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}{" "}
          {Object.entries(TL.events as Record<string, { contact: number }>).filter(([, e]) => Math.abs(e.contact - g) < 4).map(([k]) => k).join(" ")}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("pizza-box/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

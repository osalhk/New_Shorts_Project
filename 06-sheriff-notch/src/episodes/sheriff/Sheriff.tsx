import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeOut, easeOutBack, sampleOrbit, type OrbitKey } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { project } from "../../shorts/ShortEpisode";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import { add, cellar, court, farm, river, STICK_UP, vault, type Actor, type HeldHalf } from "./cast";
import { CELLAR, COURT, F, FPS, FRAMES, RIVER, SCENES, sceneAt, VAULT, WIPE, Wd, type SceneId } from "./layout";
import { CoinBag, Coin, Gavel, Glow, Horse, Knife, Quilt, Shovel, StickHalf } from "./Props";
import { Cellar, Court, Farm, River, Vault } from "./Sets";
import TL from "./timeline.json";

export { FPS, FRAMES };

/* ---------------- camera: orbit keys per location, Gaussian-smoothed inside the location ---------------- */
type K0 = Omit<OrbitKey, "t">;
const K = (f: number, target: Vec3, az: number, el: number, dist: number, fov = 40): OrbitKey => ({ t: f, target, az, el, dist, fov });
const o = (b: Vec3, p: Vec3): Vec3 => [b[0] + p[0], b[1] + p[1], b[2] + p[2]];
const CAMS: Record<SceneId, OrbitKey[]> = {
  farm: [
    K(0, [-0.15, 1.65, 0.5], 16, 6, 3.4),
    K(F("split") + 10, [-0.12, 1.65, 0.55], 14, 5, 2.9),
    K(F("offer"), [0.7, 1.6, 0.1], 10, 8, 7.5),
    K(Wd("my") - 6, [0.75, 1.7, 0.2], 8, 8, 6.5),
    K(F("laugh") + 4, [1.3, 2.3, 0.0], 22, 4, 4.5),
    K(F("kindling1") + 10, [1.2, 2.2, 0.0], 20, 5, 5.0),
    K(F("carve") - 26, [-0.52, 0.95, 0.6], -60, 40, 1.6),
    K(F("notches12"), [-0.55, 0.92, 0.6], -50, 46, 1.15),
    K(F("year") - 4, [0.6, 1.5, 0.2], 14, 12, 9),
    K(F("year") + 40, [1.2, 2.2, 0.0], 18, 5, 5.5),
    K(F("fifteen") - 2, [1.09, 2.56, 0.14], 12, 0, 1.3),
    K(F("fifteen") + 14, [1.09, 2.56, 0.14], 12, 0, 1.2),
    K(F("huh") - 2, [0.15, 2.0, 0.5], 30, 2, 2.6),
    K(F("paid12"), [0.65, 2.0, 0.25], 10, 4, 5.5),
    K(F("three1") + 10, [0.9, 1.9, 0.0], 22, 6, 5.5),
    K(F("refused"), [0.15, 1.8, 0.45], 20, 4, 3.4),
    K(Wd("and", 2), [-0.6, 1.4, 0.6], 8, 12, 8),
    K(F("snow"), [-1.6, 0.8, 1.3], 10, 14, 4.2),
    K(SCENES.farm[1], [-1.6, 0.8, 1.3], 8, 12, 3.4),
  ],
  court: [
    K(SCENES.court[0], o(COURT, [0, 1.6, -1.0]), 0, 18, 9.0),
    K(F("gavel") - 14, o(COURT, [0, 1.9, -1.8]), 0, 24, 5.5),
    K(F("gavel") + 10, o(COURT, [0, 2.1, -2.0]), 10, 22, 4.0),
    K(F("press") + 10, STICK_UP, 0, -30, 2.0),
    K(F("together"), STICK_UP, 0, -38, 1.2),
    K(F("three2"), STICK_UP, 0, -40, 0.95),
    K(F("nothing") + 6, STICK_UP, 0, -40, 0.85),
    K(F("gasp") - 2, o(COURT, [-2.6, 1.2, 0.25]), 90, 10, 3.0, 46),
    K(F("back") - 6, o(COURT, [0, 1.6, -0.75]), 0, 8, 3.4),
    K(F("cheer") + 10, o(COURT, [0, 1.3, -0.3]), 0, 22, 5.2, 46),
    K(F("wood") + 20, STICK_UP, 0, -38, 0.95),
    K(F("twin") + 6, STICK_UP, 0, -40, 0.85),
    K(SCENES.court[1], STICK_UP, 0, -40, 0.7),
  ],
  vault: [
    K(SCENES.vault[0], o(VAULT, [-0.2, 1.1, -0.3]), 20, 20, 3.4),
    K(F("years") - 10, o(VAULT, [0, 1.4, -2.5]), 0, 10, 4.0),
    K(SCENES.vault[1], o(VAULT, [0, 1.5, -5]), 0, 6, 3.0),
  ],
  cellar: [
    K(SCENES.cellar[0], o(CELLAR, [0.6, 1.0, -1.7]), 25, 14, 3.0),
    K(F("fed") - 10, o(CELLAR, [0.55, 0.9, -1.6]), 22, 12, 2.8),
    K(F("stoves") + 10, o(CELLAR, [0.75, 0.8, -2.0]), 10, 6, 2.6),
    K(SCENES.cellar[1], o(CELLAR, [0.75, 0.7, -2.1]), 6, 4, 2.0),
  ],
  river: [
    K(SCENES.river[0], o(RIVER, [0, 2.6, -9.5]), 0, 2, 15, 55),
    K(F("fire") + 20, o(RIVER, [0, 2.9, -9.5]), 0, 3, 14, 55),
    K(F("guess") - 8, o(RIVER, [0, 1.8, 1.2]), 0, 6, 5.0),
    K(F("kindling2"), o(RIVER, [0, 1.9, 1.4]), 0, 6, 4.2),
    K(FRAMES, o(RIVER, [0, 2.0, 1.4]), 0, 8, 4.6),
  ],
};
const camAt = (g: number) => {
  const sc = sceneAt(g);
  const [a, b] = SCENES[sc];
  const keys = CAMS[sc];
  const sigma = 7, R = 18;
  let ws = 0, fov = 0;
  const pos = [0, 0, 0], tgt = [0, 0, 0];
  for (let k = -R; k <= R; k++) {
    const w = Math.exp(-(k * k) / (2 * sigma * sigma));
    const c = sampleOrbit(keys, Math.min(b - 1, Math.max(a, g + k)));
    ws += w; fov += c.fov * w;
    for (let i = 0; i < 3; i++) { pos[i] += c.pos[i] * w; tgt[i] += c.target[i] * w; }
  }
  return { pos: pos.map((v) => v / ws) as Vec3, target: tgt.map((v) => v / ws) as Vec3, fov: fov / ws, shot: sc };
};
void (null as unknown as K0);

/* ---------------- 3D helpers ---------------- */
const ik = (w: Vec3 | null) => ({ a: w, b: w, u: 0 });
const Actors: React.FC<{ list: Actor[]; cam: Vec3 }> = ({ list, cam }) => (
  <>
    {list.map((a) => (
      <Character key={a.id} id={a.id} state={a.st} cameraPos={cam} scale={a.scale ?? 1} reach={{ L: ik(a.L), R: ik(a.R) }} />
    ))}
  </>
);
const Half: React.FC<{ h: HeldHalf }> = ({ h }) => (
  <group position={h.pos} rotation={[0, h.yaw, 0]}>
    <group rotation={[h.flat ? -Math.PI / 2 : 0, 0, 0]}>
      <StickHalf side={h.side} notches={h.notches} fakes={h.fakes} gap={h.gap ?? 0} glowReal={h.glowReal} glowFake={h.glowFake} realColor={h.realColor} />
    </group>
  </group>
);

const World: React.FC<{ g: number; cam: { pos: Vec3 } }> = ({ g, cam }) => {
  const sc = sceneAt(g);
  if (sc === "farm") {
    const s = farm(g, cam.pos);
    const year = F("year"), night = Wd("and", 2);
    const carveA = F("carve"), n12 = F("notches12");
    // night → (time-lapse pulses while carving) → bright day a year later → night again
    const lapse = g > carveA - 10 && g < n12 + 20 ? 0.5 * (0.5 - 0.5 * Math.cos(((g - carveA) / ((n12 - carveA) / 11.999)) * Math.PI * 2)) : 0;
    const day = Math.max(lapse, clamp((g - (year - 12)) / 16) * (1 - clamp((g - (night - 10)) / 30)));
    const snow = 0.35 + 0.65 * clamp((g - (night - 10)) / 20);
    return (
      <>
        <Farm g={g} day={day} snow={snow} />
        <group position={s.horse.pos} rotation={[0, s.horse.face, 0]}>
          <Horse walk={s.horse.walk} amp={s.horse.amp} headUp={s.horse.headUp} />
        </group>
        <Actors list={s.actors} cam={cam.pos} />
        {s.halves.map((h, i) => <Half key={i} h={h} />)}
        {s.knife ? (
          <group position={s.knife} rotation={[1.2, 0, 0.3]}>
            <Knife />
          </group>
        ) : null}
        {Array.from({ length: s.coins }, (_, i) => <Coin key={i} p={[s.stumpC[0] - 0.16 + (i % 2) * 0.004, s.stumpC[1] - 0.03 + i * 0.006, s.stumpC[2] - 0.16]} />)}
        {s.quilt > 0 ? <Quilt s={[2.1, 0.98 * s.quilt, 1.0]} p={[s.FAM[0] + 0.05, 0, s.FAM[2] + 0.02]} /> : null}
      </>
    );
  }
  if (sc === "court") {
    const s = court(g);
    return (
      <>
        <Court g={g} />
        <Actors list={s.actors} cam={cam.pos} />
        {s.halves.map((h, i) => <Half key={i} h={h} />)}
        {s.gavel ? (
          <group position={s.gavel} rotation={[0, 0, 0]}>
            <Gavel />
          </group>
        ) : null}
        {s.bag ? (
          <group position={add(s.bag, [0, -0.06, 0])}>
            <CoinBag />
          </group>
        ) : null}
        {/* the jagged seam glows while the explainer traces it */}
        {s.seamGlow > 0.01 ? <Glow s={[0.012, 0.44, 0.01]} p={add(STICK_UP, [0, 0.1, 0.035])} c={"#ffe9a3"} o={s.seamGlow * 0.6} /> : null}
      </>
    );
  }
  if (sc === "vault") {
    const s = vault(g);
    return (
      <>
        <Vault g={g} />
        <Actors list={s.actors} cam={cam.pos} />
        {s.half ? <Half h={s.half} /> : null}
      </>
    );
  }
  if (sc === "cellar") {
    const s = cellar(g);
    const door = o(CELLAR, [0.75, 0.55, -1.7]);
    return (
      <>
        <Cellar g={g} roar={s.roar} />
        <Actors list={s.actors} cam={cam.pos} />
        <group position={s.shovel.pos} quaternion={s.shovel.quat}>
          <group position={[0, -0.12, 0]}>
            <Shovel load={s.shovel.load} />
          </group>
        </group>
        {s.flying >= 0
          ? [0, 1, 2, 3].map((k) => {
              const u = clamp(s.flying + k * 0.05);
              const blade = new THREE.Vector3(0, -0.67, 0).applyQuaternion(s.shovel.quat).add(new THREE.Vector3(...s.shovel.pos));
              const p: Vec3 = [blade.x + (door[0] - blade.x) * u, blade.y + (door[1] - blade.y) * u + Math.sin(u * Math.PI) * 0.25, blade.z + (door[2] - blade.z) * u];
              return u < 1 ? (
                <mesh key={k} position={p} rotation={[u * 6 + k, k, u * 4]}>
                  <boxGeometry args={[0.04, 0.34, 0.035]} />
                  <meshStandardMaterial color={"#d4b47a"} />
                </mesh>
              ) : null;
            })
          : null}
      </>
    );
  }
  const s = river(g);
  return (
    <>
      <River g={g} blaze={s.blaze} />
      <Actors list={s.actors} cam={cam.pos} />
    </>
  );
};

/* ---------------- 2D overlays ---------------- */
const INK = "#1a0f08";
const Chip: React.FC<{ x: number; y: number; text: string; o: number; bg?: string; fg?: string; size?: number; pop?: number }> = ({ x, y, text, o, bg = "#ffc531", fg = INK, size = 56, pop = 1 }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${(0.85 + 0.15 * o) * pop})`, opacity: o, fontFamily, fontWeight: 900, fontSize: size, color: fg, background: bg, borderRadius: 18, padding: "6px 24px", whiteSpace: "nowrap", boxShadow: "0 8px 22px rgba(0,0,0,0.4)" }}>
      {text}
    </div>
  );
const win = (g: number, a: number, b: number, fi = 5, fo = 6) => clamp((g - a) / fi) * clamp((b - g) / fo);

type Page = { text: string; startFrame: number; endFrame: number; words: { text: string; startFrame: number; endFrame: number; em: boolean }[] };
const Captions: React.FC<{ g: number; top: number }> = ({ g, top }) => {
  const pg = (TL.pages as Page[]).find((x) => g >= x.startFrame && g < x.endFrame);
  if (!pg) return null;
  const inn = easeOut((g - pg.startFrame) / 4);
  const out = clamp((pg.endFrame - g) / 3);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top, display: "flex", justifyContent: "center", opacity: inn * out, transform: `translateY(${(1 - inn) * 10}px)` }}>
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 68, lineHeight: 1.12, color: "#fff", WebkitTextStroke: "7px rgba(10,6,4,0.88)", paintOrder: "stroke fill", textShadow: "0 5px 16px rgba(0,0,0,0.5)" }}>
        {pg.words.map((w, i) => {
          const spoken = g >= w.startFrame - 1;
          const active = g >= w.startFrame - 1 && g <= w.endFrame + 2;
          const color = w.em && spoken ? "#ffc531" : active ? "#ffe9a3" : "#ffffff";
          return (
            <span key={i} style={{ color, opacity: spoken ? 1 : 0.42 }}>
              {w.text.replace(/"/g, "“")}
              {i < pg.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** soft transition: a puff of snow / parchment / smoke / embers swells over the frame while the camera jumps */
const WIPES: { at: number; c: string; c2: string }[] = [
  { at: SCENES.court[0], c: "#f4f8fc", c2: "#cfe0f0" },
  { at: SCENES.vault[0], c: "#f1dfb4", c2: "#c9a46a" },
  { at: SCENES.cellar[0], c: "#3a2a22", c2: "#140a06" },
  { at: SCENES.river[0], c: "#ff9a4a", c2: "#2a0e10" },
];
const Wipe: React.FC<{ g: number }> = ({ g }) => {
  const w = WIPES.find((x) => Math.abs(g - x.at) <= WIPE);
  if (!w) return null;
  const u = 1 - Math.abs(g - w.at) / WIPE; // 0 → 1 at the cut → 0
  const r = 15 + 140 * easeOut(u);
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, ${w.c} ${r * 0.55}%, ${w.c2} ${r}%, rgba(0,0,0,0) ${r + 25}%)`, opacity: Math.min(1, u * 1.6) }} />;
};

export const Sheriff: React.FC<{ withAudio: boolean; debugSync?: boolean }> = ({ withAudio, debugSync }) => {
  const g = useCurrentFrame();
  const cam = camAt(g);
  const sc = sceneAt(g);
  // chips pinned to the sticks
  let chips: React.ReactNode = null;
  if (sc === "farm") {
    const s = farm(g, cam.pos);
    const carveA = F("carve"), n12 = F("notches12");
    const nCut = g < carveA ? 0 : Math.min(12, 1 + Math.floor(((g - carveA) / (n12 - carveA)) * 11.999));
    const pStump = project(cam, add(s.stumpC, [0, 0.05, 0]));
    const rafiHalf = s.halves.find((h) => h.side > 0 && h.fakes > 0);
    const joHalf = s.halves.find((h) => h.side < 0 && h.notches === 12 && !h.flat);
    const pr = rafiHalf ? project(cam, add(rafiHalf.pos, [0, 0.3, 0])) : null;
    const pj = joHalf ? project(cam, add(joHalf.pos, [0, 0.3, 0])) : null;
    chips = (
      <>
        <Chip x={pStump.x} y={Math.max(380, pStump.y - 330)} o={win(g, carveA, F("year") - 6)} text={`${nCut} coins · ${nCut} notches`} size={50} />
        {pr ? <Chip x={pr.x + 170} y={Math.max(300, pr.y + 120)} o={win(g, F("fifteen") - 2, F("three1"))} pop={easeOutBack(clamp((g - F("fifteen") + 2) / 8))} bg="#ff4a3d" fg="#fff" text="15" size={72} /> : null}
        {pj ? <Chip x={pj.x} y={Math.max(300, pj.y)} o={win(g, F("paid12") - 4, F("three1"))} pop={easeOutBack(clamp((g - F("paid12") + 4) / 8))} text="12" size={72} /> : null}
      </>
    );
  } else if (sc === "court") {
    const p = project(cam, add(STICK_UP, [0.0, 0.25, 0]));
    chips = (
      <>
        <Chip x={p.x + 190} y={Math.max(300, p.y - 40)} o={win(g, F("nothing") - 2, F("gasp") + 8)} pop={easeOutBack(clamp((g - F("nothing") + 2) / 8))} bg="#ff3b30" fg="#fff" text="3 FAKE" />
        <Chip x={p.x - 170} y={Math.max(300, p.y + 340)} o={win(g, F("splits"), F("twin") + 20)} bg="#3ddc84" text="REAL ✓ both halves" size={44} />
        <Chip x={p.x + 160} y={Math.max(300, p.y - 120)} o={win(g, F("fake"), SCENES.court[1])} bg="#ff3b30" fg="#fff" text="FAKE ✗ no twin" size={44} />
      </>
    );
  } else if (sc === "vault") {
    const a = F("england"), b = F("years");
    const yr = Math.round(1100 + 726 * clamp((g - a) / (b - a)));
    chips = (
      <>
        <Chip x={540} y={420} o={win(g, a, SCENES.vault[1])} text={`${yr}`} size={96} />
        <Chip x={540} y={560} o={win(g, b - 8, SCENES.vault[1])} bg="#1a0f08" fg="#ffc531" text="600 YEARS" size={58} />
      </>
    );
  } else if (sc === "cellar") {
    chips = <Chip x={540} y={420} o={win(g, Wd("then"), F("fed"))} pop={easeOutBack(clamp((g - Wd("then")) / 8))} text="1834" size={96} />;
  }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} realistic>
        <World g={g} cam={cam} />
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(6,4,2,0.45) 100%)" }} />
      {chips}
      <Captions g={g} top={1430} />
      <Wipe g={g} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} {sc} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("sheriff/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

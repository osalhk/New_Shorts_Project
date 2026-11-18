import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeOut, easeOutBack, sampleOrbit, type OrbitKey } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { project } from "../../shorts/ShortEpisode";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import { bottomMatch, innerGlow, missingDraw, missingO, plusDraw, plusO, targetO, tinyEdge, tinyO, topMatch } from "./beats";
import { HK, type SolvedHand } from "./hands";
import { actors } from "./acting";
import { MacroHand, type Who } from "../../huhly/MacroHand";
import { BG, CS, F, FPS, FRAMES, LEFT0, LM, MY, NIKO, RIGHT0, THEO, TOP, W } from "./layout";
import { Dashed, Line, Match, Room, Stool } from "./Set";
import TL from "./timeline.json";

/**
 * 03 matchstick square — one continuous table scene, no cuts.
 * Every time comes from timeline.json (ElevenLabs-measured words → cues), shared with the audio mix.
 */
export { FPS, FRAMES };
const s = (f: number) => f / FPS;

/* ---------------- camera: continuous orbit path ---------------- */
type K0 = Omit<OrbitKey, "t">;
const C: Vec3 = [0, TOP, 0];
/** the whole plus, from above-front: hook + loop framing */
const PUZZLE: K0 = { target: [0.0, TOP, -0.01], az: -10, el: 66, dist: 1.05, fov: 34 };
/** two-shot: Theo behind, Niko at the right end, puzzle in front — camera from front-left past Niko */
const TWO: K0 = { target: [0.13, TOP + 0.26, -0.1], az: -9, el: 27, dist: 3.15, fov: 34 };
/** the L attempt + Theo behind it, so his shrug and face read with the missing sides */
const CORNERV: K0 = { target: [-0.08, TOP + 0.12, -0.2], az: -4, el: 42, dist: 1.6, fov: 34 };
const CLOSE: K0 = { target: [0, TOP, 0.012], az: 0, el: 84, dist: 0.36, fov: 32 };
const K = (f: number, k: K0, over: Partial<OrbitKey> = {}): OrbitKey => ({ ...k, ...over, t: s(f) });
const CAM: OrbitKey[] = [
  // hook: oblique enough that Niko's tap and raised "one" finger read, then rise over the plus
  K(0, PUZZLE, { dist: 1.0, el: 50, target: [0.04, TOP + 0.04, 0.0] }),
  K(F("one") + 30, PUZZLE, { dist: 1.05, el: 48, target: [0.06, TOP + 0.06, 0.0] }),
  K(F("plus") - 4, PUZZLE),
  K(F("square1") + 24, PUZZLE, { dist: 1.12 }),
  // rise and pull back above the heads on the way to the two-shot
  K(F("grab") - 32, { target: [0.06, TOP + 0.1, -0.06], az: -10, el: 46, dist: 1.9, fov: 34 }),
  K(F("grab") - 8, TWO),
  K(F("corner0"), TWO, { dist: 2.75, az: -17 }),
  K(F("corner") + 6, CORNERV),
  K(F("back") + 4, CORNERV, { dist: 1.5 }),
  K(F("look") + 4, PUZZLE, { dist: 0.95, el: 70 }),
  // slow push-in to the centre over "look closely at the center"
  K(F("center") + 6, CLOSE, { dist: 0.44 }),
  // follow the slide a little lower so the pulling fingertip enters the bottom of the frame
  K(F("slide") + 10, CLOSE, { dist: 0.52, target: [0, TOP, 0.06] }),
  K(F("settle") + 10, CLOSE, { dist: 0.48, target: [0, TOP, 0.045] }),
  K(F("meet") + 10, CLOSE, { dist: 0.34 }),
  K(F("yours") + 2, CLOSE, { dist: 0.4 }),
  // pull back to the two-shot for the payoff line, then settle on the opening framing (loop)
  K(F("nobody") + 22, TWO, { dist: 2.7, el: 32 }),
  K(F("big") + 4, TWO, { dist: 2.65, el: 34 }),
  // climb high over the table (not through Niko) and land exactly on frame 0's framing → seamless loop
  K(F("big") + 26, { target: [0.06, TOP + 0.06, -0.02], az: -10, el: 56, dist: 1.6, fov: 34 }),
  K(FRAMES, PUZZLE, { dist: 1.0, el: 50, target: [0.04, TOP + 0.04, 0.0] }),
];

const smoothCam = (g: number) => {
  // camera = orbit path filtered with a Gaussian in time (σ 7 f): no dead stops at keys, holds still hold
  const sigma = 7, R = 18;
  let ws = 0, fov = 0;
  const pos = [0, 0, 0], tgt = [0, 0, 0];
  for (let k = -R; k <= R; k++) {
    const w = Math.exp(-(k * k) / (2 * sigma * sigma));
    const c = sampleOrbit(CAM, Math.min(FRAMES, Math.max(0, g + k)) / FPS);
    ws += w; fov += c.fov * w;
    for (let i = 0; i < 3; i++) { pos[i] += c.pos[i] * w; tgt[i] += c.target[i] * w; }
  }
  return { pos: pos.map((v) => v / ws) as Vec3, target: tgt.map((v) => v / ws) as Vec3, fov: fov / ws, shot: "orbit" };
};

/* ---------------- 2D overlays ---------------- */
const INK = "#0f1b26";
const Chip: React.FC<{ x: number; y: number; text: string; o: number; bg?: string; fg?: string; size?: number; pop?: number }> = ({ x, y, text, o, bg = "#ffc531", fg = INK, size = 44, pop = 1 }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${(0.9 + 0.1 * o) * pop})`, opacity: o, fontFamily, fontWeight: 900, fontSize: size, color: fg, background: bg, borderRadius: 16, padding: "6px 22px", whiteSpace: "nowrap", boxShadow: "0 6px 18px rgba(0,0,0,0.35)" }}>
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
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 70, lineHeight: 1.12, color: "#fff", WebkitTextStroke: "7px rgba(6,12,16,0.85)", paintOrder: "stroke fill", textShadow: "0 5px 16px rgba(0,0,0,0.5)" }}>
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

/* ---------------- detailed hands ---------------- */
const Hand: React.FC<{ h: SolvedHand; left: boolean; who: Who }> = ({ h, left, who }) => (
  <group position={h.pos} quaternion={h.quat} scale={[HK * (left ? -1 : 1), HK, HK]}>
    <MacroHand pose={h.pose} who={who} sleeve={false} />
  </group>
);
const ik = (w: Vec3) => ({ a: w, b: w, u: 0 });

/* ---------------- 3D world ---------------- */
const OY = MY + W / 2 + 0.002; // overlay lines sit on the matches' top faces
const GOLD = "#ffc531", CYAN = "#5ff3ea", RED = "#ff6b5a";
const World: React.FC<{ g: number; cam: { pos: Vec3; target: Vec3; fov: number } }> = ({ g, cam }) => {
  const { theo: T, niko: N } = actors(g, cam.pos);
  const pd = plusDraw(g), po = plusO(g);
  const h = W / 2, e = W / 2 + LM; // inner / outer extent of the plus
  const tO = tinyO(g);
  const glow = innerGlow(g);
  const sq: [Vec3, Vec3][] = [
    [[-h, OY, -h], [h, OY, -h]],
    [[h, OY, -h], [h, OY, h]],
    [[h, OY, h], [-h, OY, h]],
    [[-h, OY, h], [-h, OY, -h]],
  ];
  return (
    <>
      <Room />
      <Stool p={[THEO.pos[0], 0, THEO.pos[2]]} s={CS} />
      <Stool p={[NIKO.pos[0], 0, NIKO.pos[2]]} s={CS} />
      {/* Theo reaches with his right hand (the side nearer the camera), Niko with his left */}
      <Character id="theo" state={T.st} cameraPos={cam.pos} scale={CS} reach={{ L: ik(T.L.wrist), R: ik(T.R.wrist) }} hideHands={{ L: true, R: true }} smoothArms />
      <Character id="castNiko" state={N.st} cameraPos={cam.pos} scale={CS} reach={{ L: ik(N.L.wrist), R: ik(N.R.wrist) }} hideHands={{ L: true, R: true }} smoothArms />
      <Hand h={T.L} left who="theo" />
      <Hand h={T.R} left={false} who="theo" />
      <Hand h={N.L} left who="niko" />
      <Hand h={N.R} left={false} who="niko" />
      <Match pose={LEFT0} glowInner={glow} />
      <Match pose={RIGHT0} glowInner={glow} />
      <Match pose={topMatch(g)} glowInner={glow} />
      <Match pose={bottomMatch(g)} glowInner={glow} />
      {/* the plus, traced from the centre outwards */}
      {([[e, 0], [-e, 0], [0, e], [0, -e]] as const).map(([x, z], k) => (
        <Line key={`p${k}`} a={[0, OY, 0]} b={[x, OY, z]} color={CYAN} o={po * 0.9} draw={pd} />
      ))}
      {/* the big square people imagine */}
      {(
        [
          [[-h, OY, -h], [-e, OY, -h]],
          [[-e, OY, -h], [-e, OY, -e]],
          [[-e, OY, -e], [-h, OY, -e]],
          [[-h, OY, -e], [-h, OY, -h]],
        ] as [Vec3, Vec3][]
      ).map(([a, b], k) => (
        <Dashed key={`t${k}`} a={a} b={b} color={GOLD} o={targetO(g)} />
      ))}
      {/* corner attempt: the two sides still missing */}
      <Dashed a={[-(e + W), OY, -e]} b={[-h, OY, -e]} color={RED} o={missingO(g)} draw={missingDraw(g)} w={0.007} />
      <Dashed a={[0, OY, -e]} b={[0, OY, -h]} color={RED} o={missingO(g)} draw={missingDraw(g)} w={0.007} />
      {/* the tiny square */}
      {sq.map(([a, b], k) => (
        <Line key={`s${k}`} a={a} b={b} color={GOLD} o={tO} w={0.0028} draw={tinyEdge(g, k)} />
      ))}
      {void C}
    </>
  );
};

export const Matchstick: React.FC<{ withAudio: boolean; debugSync?: boolean; debugCam?: Omit<OrbitKey, "t"> }> = ({ withAudio, debugSync, debugCam }) => {
  const g = useCurrentFrame();
  const t = g / FPS;
  const cam = debugCam ? sampleOrbit([{ ...debugCam, t: 0 }], 0) : smoothCam(g);
  const ctr = project(cam, [0, OY, 0]);
  const yoursO = clamp((g - F("yours")) / 4) * (1 - clamp((g - (F("nobody") + 6)) / 8));
  const yoursPop = easeOutBack(clamp((g - F("yours")) / 8));
  const oneO = clamp((g - F("one")) / 4) * (1 - clamp((g - (F("plus") - 10)) / 8));
  const macro = g >= F("look") + 20 && g < F("nobody") + 10;
  const capTop = macro ? 250 : 1420;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage cam={cam} realistic>
        <World g={g} cam={cam} />
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(4,10,14,0.5) 100%)" }} />
      <Chip x={540} y={1650} o={oneO} text="1 MOVE" />
      <Chip x={ctr.x} y={Math.max(520, ctr.y - 260)} o={yoursO} pop={yoursPop} text="SQUARE ✓" />
      <Captions g={g} top={capTop} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} t={t.toFixed(2)} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}{" "}
          {Object.entries(TL.events as Record<string, { contact: number }>).filter(([, e]) => Math.abs(e.contact - g) < 4).map(([k]) => k).join(" ")}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("matchstick/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

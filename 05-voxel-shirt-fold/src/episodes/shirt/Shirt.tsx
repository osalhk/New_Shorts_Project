import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeOut, easeOutBack, sampleOrbit, type OrbitKey } from "../../lib/anim";
import { fontFamily } from "../../overlay/fonts";
import { Stage } from "../../three/Stage";
import { headCenter, rectCenter } from "./body";
import { clothState, T_, type V3 } from "./cloth";
import { BG, F, FPS, FRAMES, REPLAY, replayPicture, TOP } from "./layout";
import { ClothLine, type Expr, Folder, LINE_A, LINE_B, Lights, Room, ShirtMesh, useTextures } from "./Voxel";
import TL from "./timeline.json";

export { FPS, FRAMES };
const K = T_();

/* ---------------- camera: one continuous orbit path, Gaussian-filtered (σ 7 f) ---------------- */
type K0 = Omit<OrbitKey, "t">;
/* shot grammar for a how-to: side hook at table height → over-the-shoulder POV for the steps → low side angle
   for the arm crossing → orbit around the mid-air money shot → push-ins on key words → top-down result → replay */
const C0: V3 = [0.0, TOP + 0.02, -0.25];
const HOOK: K0 = { target: [0, TOP + 0.12, -0.25], az: 62, el: 7, dist: 1.25, fov: 38 };
const REVEAL: K0 = { target: [0, TOP + 0.28, -0.4], az: 28, el: 18, dist: 1.75, fov: 38 };
const POV: K0 = { target: [0.02, TOP, -0.2], az: 180, el: 72, dist: 0.8, fov: 46 };
const POVPIN: K0 = { target: [0.04, TOP + 0.02, -0.26], az: 176, el: 70, dist: 0.7, fov: 44 };
const SIDE: K0 = { target: [-0.06, TOP + 0.12, -0.3], az: 74, el: 14, dist: 1.0, fov: 38 };
const AIR: K0 = { target: [-0.06, TOP + 0.26, -0.16], az: 0, el: 12, dist: 1.2, fov: 38 };
const LOW: K0 = { target: [-0.1, TOP + 0.14, -0.33], az: -12, el: 30, dist: 1.1, fov: 38 };
const RECT: K0 = { target: [rectCenter[0], TOP, rectCenter[2]], az: 0, el: 66, dist: 0.85, fov: 38 };
const REPLAYCAM: K0 = { target: [-0.03, TOP + 0.16, -0.3], az: 18, el: 30, dist: 1.5, fov: 38 };
const k = (f: number, a: K0, o: Partial<OrbitKey> = {}): OrbitKey => ({ ...a, ...o, t: f / FPS });
const CAM: OrbitKey[] = [
  k(0, HOOK), k(F("twoA") + 10, HOOK, { az: 48, el: 11, dist: 1.35 }), k(F("flat") - 4, REVEAL),
  // POV over the left shoulder for the guide lines and the pinch (push in on "pinch")
  k(F("lineA") - 6, POV), k(F("hem1") + 4, POV, { az: 176 }), k(F("pinch") - 6, POVPIN), k(F("pinch") + 10, POVPIN, { dist: 0.7 }),
  k(F("grip") - 4, POVPIN, { target: [0.15, TOP + 0.02, -0.26], az: 176, dist: 0.74, fov: 52 }), k(F("grip") + 12, POVPIN, { target: [0.13, TOP + 0.03, -0.26], az: 176, dist: 0.76, fov: 52 }),
  // low side angle so the arm crossing over the other reads (push in on "hem")
  k(F("cross0") + 2, SIDE), k(F("grab") - 2, SIDE, { dist: 0.86, az: 70 }), k(F("grab") + 16, SIDE, { dist: 0.9, az: 66 }),
  // lift: rise to the front, then orbit around the hanging shirt for the mid-air money shot
  k(F("lift") + 10, AIR, { az: 30, el: 16, dist: 1.3 }), k(F("air") - 20, AIR, { az: 35 }), k(F("air") + 24, AIR, { az: -15, dist: 1.1 }), k(F("sleeve0") - 2, AIR, { az: -40, dist: 1.15 }),
  k(F("touch") + 8, LOW), k(F("flip0") + 4, LOW, { el: 40, dist: 0.98 }), k(F("lay") + 4, LOW, { el: 52, dist: 0.9, target: [rectCenter[0], TOP + 0.04, rectCenter[2] - 0.04] }),
  k(F("rect") - 4, RECT), k(F("rect") + 8, RECT, { dist: 0.78 }), k(F("end") - 2, RECT, { dist: 0.8 }),
  k(REPLAY.r0 - 2, REPLAYCAM), k(REPLAY.r1 + 6, REPLAYCAM, { dist: 1.42 }), k(FRAMES, REPLAYCAM, { el: 40, dist: 1.3 }),
];
void C0;
const smoothCam = (g: number) => {
  const sigma = 7, R = 18;
  let ws = 0, fov = 0;
  const pos = [0, 0, 0], tgt = [0, 0, 0];
  for (let j = -R; j <= R; j++) {
    const w = Math.exp(-(j * j) / (2 * sigma * sigma));
    const c = sampleOrbit(CAM, Math.min(FRAMES, Math.max(0, g + j)) / FPS);
    ws += w; fov += c.fov * w;
    for (let i = 0; i < 3; i++) { pos[i] += c.pos[i] * w; tgt[i] += c.target[i] * w; }
  }
  return { pos: pos.map((v) => v / ws) as V3, target: tgt.map((v) => v / ws) as V3, fov: fov / ws, shot: "orbit" };
};

/* ---------------- captions + overlays ---------------- */
type Page = { text: string; startFrame: number; endFrame: number; words: { text: string; startFrame: number; endFrame: number; em: boolean }[] };
const Captions: React.FC<{ g: number; top: number }> = ({ g, top }) => {
  const pg = (TL.pages as Page[]).find((x) => g >= x.startFrame && g < x.endFrame);
  if (!pg) return null;
  const inn = easeOut((g - pg.startFrame) / 4), out = clamp((pg.endFrame - g) / 3);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top, display: "flex", justifyContent: "center", opacity: inn * out, transform: `translateY(${(1 - inn) * 10}px)` }}>
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 68, lineHeight: 1.12, color: "#fff", WebkitTextStroke: "8px rgba(10,20,12,0.9)", paintOrder: "stroke fill", textShadow: "6px 6px 0 rgba(0,0,0,0.35)" }}>
        {pg.words.map((w, i) => {
          const spoken = g >= w.startFrame - 1, active = spoken && g <= w.endFrame + 2;
          return (
            <span key={i} style={{ color: w.em && spoken ? "#7dff8a" : active ? "#fff6b0" : "#fff", opacity: spoken ? 1 : 0.45 }}>
              {w.text.replace(/\.\.\.$/, "…")}{i < pg.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};
/** blocky "2 SECONDS" stamp (digital green, pixel shadow) */
const Stamp: React.FC<{ g: number; at: number; until: number; y: number; scale?: number }> = ({ g, at, until, y, scale = 1 }) => {
  const o = clamp((g - at) / 3) * (1 - clamp((g - until) / 6));
  if (o <= 0) return null;
  const pop = easeOutBack(clamp((g - at) / 9));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", flexDirection: "column", alignItems: "center", opacity: o, transform: `scale(${(0.6 + 0.4 * pop) * scale})` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 300, lineHeight: 0.9, color: "#3dff6a", textShadow: "12px 12px 0 #0b3d17, 0 0 40px rgba(61,255,106,0.7)" }}>2</div>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 96, letterSpacing: 8, color: "#3dff6a", textShadow: "7px 7px 0 #0b3d17, 0 0 26px rgba(61,255,106,0.6)" }}>SECONDS</div>
    </div>
  );
};

/** "REAL SPEED" badge + stopwatch during the replay */
const ReplayHud: React.FC<{ g: number }> = ({ g }) => {
  const t = clamp((g - REPLAY.r0) / (REPLAY.r1 - REPLAY.r0)) * ((REPLAY.r1 - REPLAY.r0) / FPS);
  const o = clamp((g - REPLAY.r0 + 3) / 4);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: o }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 64, color: "#fff", background: "#e8473c", borderRadius: 18, padding: "8px 30px", boxShadow: "6px 6px 0 rgba(0,0,0,0.3)" }}>▶▶ REAL SPEED</div>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 120, color: "#3dff6a", textShadow: "8px 8px 0 #0b3d17, 0 0 30px rgba(61,255,106,0.6)" }}>{t.toFixed(1)}s</div>
    </div>
  );
};

/* ---------------- scene ---------------- */
const World: React.FC<{ g: number; camPos: V3; expr?: Expr }> = ({ g, camPos, expr }) => {
  const t = useTextures();
  const cs = clothState(g);
  const linesO = clamp((g - F("lineA")) / 4) * (1 - clamp((g - (K.cross0 - 4)) / 8));
  const look: V3 = g < K.lift0 ? [0.02, TOP, -0.24] : g < K.flip0 ? [-0.1, TOP + 0.4, -0.3] : [rectCenter[0], TOP, rectCenter[2]];
  return (
    <>
      <Lights />
      <Room t={t} />
      <ShirtMesh cs={cs} t={t} />
      <ClothLine cs={cs} a={LINE_A[0]} b={LINE_A[1]} draw={clamp((g - F("lineA")) / 14)} o={linesO} />
      <ClothLine cs={cs} a={LINE_B[0]} b={LINE_B[1]} draw={clamp((g - F("lineB")) / 16)} o={linesO} />
      {/* first-person shots: the camera sits at the eyes, so the head is hidden while the camera is inside it */}
      <Folder g={g} cs={cs} t={t} look={look} hideHead={Math.hypot(...headCenter(g).map((v, i) => v - camPos[i])) < 0.3} exprOverride={expr} />
    </>
  );
};

export const Shirt: React.FC<{ withAudio: boolean; debugSync?: boolean; debugCam?: Omit<OrbitKey, "t"> }> = ({ withAudio, debugSync, debugCam }) => {
  const g = useCurrentFrame();
  const cam = debugCam ? sampleOrbit([{ ...debugCam, t: 0 }], 0) : smoothCam(g);
  // picture clock: real time, except the replay re-plays the fold at real speed, then the result settles again
  const pg = g < REPLAY.r0 ? g : g <= REPLAY.r1 ? replayPicture(g) : REPLAY.p1 + (g - REPLAY.r1);
  const inReplay = g >= REPLAY.r0 && g <= REPLAY.r1 + 4;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage cam={cam} realistic>
        {/* reaction vocals (mix.ts): "Hmm?" ≈ 3.1 s, "Whoa!" ≈ 23 s (already "wow"), "Nice." after the replay */}
        <World g={pg} camPos={cam.pos} expr={g >= 92 && g < 112 ? "hmm" : g > REPLAY.r1 ? "smile" : undefined} />
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,16,30,0.42) 100%)" }} />
      <Stamp g={g} at={F("twoA") - 4} until={F("flat") - 30} y={300} scale={0.7} />
      <Stamp g={g} at={F("twoB")} until={REPLAY.r0 - 6} y={560} />
      <Stamp g={g} at={REPLAY.r1 + 6} until={FRAMES + 10} y={520} scale={0.85} />
      {inReplay ? <ReplayHud g={g} /> : null}
      <Captions g={g} top={1440} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("shirt/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

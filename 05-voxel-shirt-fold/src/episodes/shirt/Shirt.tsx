import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeOut, easeOutBack, sampleOrbit, type OrbitKey } from "../../lib/anim";
import { fontFamily } from "../../overlay/fonts";
import { Stage } from "../../three/Stage";
import { rectCenter } from "./body";
import { clothState, T_, type V3 } from "./cloth";
import { BG, F, FPS, FRAMES, TOP } from "./layout";
import { ClothLine, Folder, LINE_A, LINE_B, Lights, Room, ShirtMesh, useTextures } from "./Voxel";
import TL from "./timeline.json";

export { FPS, FRAMES };
const K = T_();

/* ---------------- camera: one continuous orbit path, Gaussian-filtered (σ 7 f) ---------------- */
type K0 = Omit<OrbitKey, "t">;
const WIDE: K0 = { target: [0, TOP + 0.3, -0.42], az: 0, el: 20, dist: 2.1, fov: 38 };
const TOPV: K0 = { target: [0, TOP, -0.16], az: -6, el: 68, dist: 1.08, fov: 38 };
const PIN: K0 = { target: [0.02, TOP + 0.02, -0.28], az: -18, el: 50, dist: 0.66, fov: 38 };
const CROSS: K0 = { target: [0, TOP + 0.08, -0.3], az: 4, el: 38, dist: 0.9, fov: 38 };
const AIR: K0 = { target: [-0.1, TOP + 0.3, -0.33], az: 10, el: 14, dist: 1.32, fov: 38 };
const LOW: K0 = { target: [-0.1, TOP + 0.14, -0.36], az: -8, el: 30, dist: 1.12, fov: 38 };
const RECT: K0 = { target: [rectCenter[0], TOP, rectCenter[2]], az: 0, el: 66, dist: 0.85, fov: 38 };
const k = (f: number, a: K0, o: Partial<OrbitKey> = {}): OrbitKey => ({ ...a, ...o, t: f / FPS });
const CAM: OrbitKey[] = [
  k(0, WIDE, { dist: 1.7, el: 24 }), k(F("twoA") + 20, WIDE), k(F("flat") - 6, WIDE, { el: 34, dist: 1.45 }),
  k(F("lineA") - 4, TOPV), k(F("hem1") + 6, TOPV, { az: 6 }),
  k(F("pinch") + 4, PIN), k(F("grip") - 6, PIN, { target: [0.08, TOP + 0.02, -0.28], az: -6 }), k(F("grip") + 12, PIN, { target: [0.08, TOP + 0.02, -0.28], az: -4, dist: 0.74 }),
  k(F("cross0") + 6, CROSS), k(F("grab") + 6, CROSS, { az: -4, dist: 0.86 }),
  k(F("lift") + 14, AIR, { az: 4 }), k(F("air"), AIR, { az: 14 }), k(F("sleeve0"), AIR, { az: 6, dist: 1.25 }),
  k(F("touch") + 10, LOW), k(F("lay"), LOW, { el: 46, dist: 1.0, target: [rectCenter[0], TOP + 0.05, rectCenter[2] - 0.04] }),
  k(F("rect") - 4, RECT), k(F("end") + 4, RECT, { dist: 0.72 }), k(FRAMES, RECT, { dist: 0.7 }),
];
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

/* ---------------- scene ---------------- */
const World: React.FC<{ g: number }> = ({ g }) => {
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
      <Folder g={g} cs={cs} t={t} look={look} />
    </>
  );
};

export const Shirt: React.FC<{ withAudio: boolean; debugSync?: boolean; debugCam?: Omit<OrbitKey, "t"> }> = ({ withAudio, debugSync, debugCam }) => {
  const g = useCurrentFrame();
  const cam = debugCam ? sampleOrbit([{ ...debugCam, t: 0 }], 0) : smoothCam(g);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage cam={cam} realistic>
        <World g={g} />
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,16,30,0.42) 100%)" }} />
      <Stamp g={g} at={F("twoA") - 4} until={F("flat") - 30} y={300} scale={0.7} />
      <Stamp g={g} at={F("twoB")} until={FRAMES + 10} y={560} />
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

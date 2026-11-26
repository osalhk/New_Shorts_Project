import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { clamp, easeInOut, easeOut, easeOutBack, lerp, sampleOrbit, seeded, type OrbitKey } from "../../lib/anim";
import { sampleCharacter } from "../../lib/rig";
import type { CharKey, CharacterId, Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { project } from "../../shorts/ShortEpisode";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import { ChocPiece, Flat, Knife, knifeFrame, Line2, Outline } from "./Choc";
import { Kitchen } from "./Kitchen";
import { bw, CELL, F, FPS, FRAMES, JO_SPOT, PILLOW, RAFI_BACK, RAFI_SPOT, SLAB, TABLE, Wd } from "./layout";
import { endH, endStrokes, H_FINAL, knifeAt, revealAt, ROUNDS, SLOT, trickAt, type P2, type Piece } from "./trick";
import TL from "./timeline.json";

export { FPS, FRAMES };

/* ---------------- camera: orbit keys, Gaussian-smoothed in time (learning 19b) ---------------- */
const K = (f: number, target: Vec3, az: number, el: number, dist: number, fov = 40): OrbitKey => ({ t: f, target, az, el, dist, fov });
const BAR_C: Vec3 = bw(2, 3.6, 0.02);
/**
 * "top-down" = a high 62° view from the front-left. A true overhead camera is always blocked by Jo's big head
 * (0.64 m + puff hair leans over the bar), at any height; at 62° from az ≈ −22 both heads sit above the frame's top edge.
 */
const TOP = (f: number, target: Vec3 = BAR_C, dist = 0.86, az = -12, _el = 86, fov = 40) => K(f, target, az - 10, 62, dist * 1.22, fov * 0.95);
const RAFI_HEAD: Vec3 = [RAFI_SPOT[0], 1.95, RAFI_SPOT[2]];
const KEYS: OrbitKey[] = [
  // hook: two-shot at table height, push in to the bar
  K(0, [0.2, 1.3, -0.35], -28, 8, 5.6),
  K(F("watch") - 6, [0.05, 1.0, -0.05], -8, 72, 1.6),
  // top-down for the cuts and the swap (the reference's angle), slow drift + roll-like az change
  TOP(F("cut") + 6, BAR_C, 0.9, -14),
  TOP(F("swap"), BAR_C, 0.86, -8),
  TOP(F("together"), bw(2, 4.1, 0.02), 0.84, -4),
  // push toward the left column on "free … square"
  TOP(F("free") + 4, bw(1.4, 5.2, 0.02), 0.7, -6),
  TOP(F("extra") + 10, bw(1.8, 4.8, 0.02), 0.74, -8),
  // pull up to see the extra squares lining up
  TOP(F("again1"), bw(2, 4.4, 0.02), 0.95, -10),
  TOP(F("again2") + 12, bw(2, 4.6, 0.02), 0.98, -12),
  // glide to the cast: Rafi's greedy face
  // route the glide left first, then high, away from Jo's head (13b)
  TOP(F("infinite") - 6, bw(1.2, 4.6, 0.02), 1.05, -30, 78),
  K(F("infinite") + 6, [-0.1, 1.25, -0.4], -36, 46, 2.5),
  K(F("infinite") + 16, [0.0, 1.75, -0.6], -6, 8, 2.9),
  K(F("ooh") - 2, [RAFI_HEAD[0], RAFI_HEAD[1] - 0.05, RAFI_HEAD[2]], 4, 6, 2.05),
  K(F("ooh") + 16, [RAFI_HEAD[0], RAFI_HEAD[1] - 0.05, RAFI_HEAD[2]], 4, 6, 2.0),
  // back to top-down for the explanation
  TOP(F("notquite") + 16, bw(2, 4.0, 0.02), 0.95, -6),
  TOP(F("shorter") + 6, bw(2, 4.6, 0.02), 0.88, -4),
  // the ghost slides beside the bar: wide enough for both
  TOP(F("grid") + 14, bw(-0.25, 3.9, 0.02), 1.1, -2, 86, 54),
  TOP(F("same") + 20, bw(-0.25, 3.9, 0.02), 1.08, -2, 86, 54),
  // back over the bar, push into the gap, then the slivers
  TOP(F("missing") + 8, bw(2, 5.4, 0.02), 0.85, -6),
  TOP(F("reveal") - 8, bw(2, 5.6, 0.02), 0.8, -8),
  TOP(F("reveal") + 14, bw(2, 4.6, 0.02), 0.92, -10),
  // keep going: pull back to a high three-quarter view
  TOP(F("keep") + 20, bw(2, 5.6, 0.05), 0.92, -8, 86, 52),
  TOP(F("nobar") + 2, bw(2, 6.6, 0.05), 0.9, -6, 86, 52),
  // the pile + the cast reaction
  K(F("nobar") + 16, bw(2, 5.5, 0.1), -32, 58, 1.9),
  K(F("pile") + 14, [0.2, 1.3, -0.35], -26, 14, 4.8),
  K(FRAMES, [0.2, 1.3, -0.35], -28, 10, 5.6),
];
const camAt = (g: number) => {
  const sigma = 6, R = 16;
  let ws = 0, fov = 0;
  const pos = [0, 0, 0], tgt = [0, 0, 0];
  for (let k = -R; k <= R; k++) {
    const w = Math.exp(-(k * k) / (2 * sigma * sigma));
    const c = sampleOrbit(KEYS, Math.min(FRAMES - 1, Math.max(0, g + k)));
    ws += w; fov += c.fov * w;
    for (let i = 0; i < 3; i++) { pos[i] += c.pos[i] * w; tgt[i] += c.target[i] * w; }
  }
  return { pos: pos.map((v) => v / ws) as Vec3, target: tgt.map((v) => v / ws) as Vec3, fov: fov / ws, shot: "orbit" };
};

/* ---------------- cast acting ---------------- */
const BAR_LOOK: Vec3 = bw(2, 3.5, 0.03);
const joKeys = (): CharKey[] => [
  { f: 0, x: JO_SPOT[0], z: JO_SPOT[2], face: -Math.PI / 2, pose: "idle", expr: "happy", gaze: "camera" },
  { f: F("cut") - 14, pose: "cut", expr: "thinking", gaze: BAR_LOOK, blend: 10 },
  { f: F("extra") + 6, expr: "happy", gaze: "camera" },
  { f: F("again1") - 4, expr: "thinking", gaze: BAR_LOOK },
  { f: F("again2") + 8, pose: "idle", blend: 10 },
  { f: F("infinite"), expr: "smug", gaze: RAFI_HEAD },
  { f: F("notquite") - 2, expr: "explaining", gaze: "camera" },
  { f: F("shorter"), gaze: BAR_LOOK },
  { f: F("reveal"), expr: "smug", gaze: "camera" },
  { f: F("keep") - 6, expr: "thinking", gaze: BAR_LOOK },
  { f: F("pile") - 10, pose: "idle", expr: "happy", gaze: RAFI_HEAD, blend: 12 },
  { f: F("end") - 8, gaze: "camera" },
];
const rafiKeys = (): CharKey[] => [
  { f: 0, x: RAFI_SPOT[0], z: RAFI_SPOT[2], face: 0, pose: "idle", expr: "intrigued", gaze: BAR_LOOK },
  { f: F("hook") + 30, gaze: "camera" },
  { f: F("watch") - 26, z: RAFI_SPOT[2] },
  { f: F("watch"), z: RAFI_BACK, expr: "curious", gaze: BAR_LOOK },
  { f: F("extra") - 2, expr: "surprised", blend: 4 },
  { f: F("extra") + 14, expr: "amazed" },
  { f: F("another"), expr: "happy" },
  { f: F("infinite") - 6, z: RAFI_BACK },
  { f: F("infinite") - 4, expr: "amazed", gaze: "camera" },
  { f: F("infinite") + 16, z: RAFI_SPOT[2] },
  { f: F("ooh") - 3, pose: "celebrate", expr: "amazed", blend: 6 },
  { f: F("notquite") - 4, pose: "idle", expr: "confused", gaze: [0.6, 1.95, 0.02], blend: 8 },
  { f: F("notquite") + 2, z: RAFI_SPOT[2] },
  { f: F("notquite") + 22, z: RAFI_BACK },
  { f: F("shorter") - 6, expr: "skeptical", gaze: BAR_LOOK },
  { f: F("reveal") - 2, expr: "realization", blend: 4 },
  { f: F("aww") - 2, expr: "worried", gaze: "camera", blend: 5 },
  { f: F("keep"), expr: "frustrated", gaze: BAR_LOOK },
  { f: F("pile") - 16, z: RAFI_BACK },
  { f: F("pile") + 6, z: RAFI_SPOT[2] },
  { f: F("pile") - 4, pose: "shrug", expr: "embarrassed", gaze: "camera", blend: 10 },
];
const JK = joKeys(), RK = rafiKeys();
const track = (id: CharacterId, keys: CharKey[], g: number) => sampleCharacter({ id, keys }, g, FPS, "chocolate");

/* ---------------- the chocolate at frame g ---------------- */
const SLV = (k: number, q: number): { home: P2; gap: P2 } => {
  const [su, sv] = SLOT(k);
  return { home: [su, sv + q * 0.25], gap: [q, H_FINAL + k * 0.25] };
};
const PILE = (() => {
  const r = seeded("pile");
  const out: { u: number; v: number; y: number; rot: number }[] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) out.push({ u: -0.35 + i * 1.02 + (r() - 0.5) * 0.15, v: 6.4 + j * 1.05 + (r() - 0.5) * 0.15, y: 0, rot: (r() - 0.5) * 0.35 });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) out.push({ u: 0.15 + i * 1.02 + (r() - 0.5) * 0.12, v: 6.9 + j * 1.05 + (r() - 0.5) * 0.12, y: SLAB + PILLOW + 0.003, rot: (r() - 0.5) * 0.5 });
  out.push({ u: 1.6, v: 7.4, y: 2 * (SLAB + PILLOW + 0.003), rot: 0.3 });
  return out;
})();
const SQ: P2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const SLIVER: P2[] = [[0, 0], [1, 0], [1, 0.25], [0, 0.25]];

type Scene = { pieces: Piece[]; extra: React.ReactNode[]; pileSquares: { u: number; v: number; y: number; rot: number }[] };
const chocolateAt = (g: number): Scene => {
  const nq = F("notquite"), rev = F("reveal"), keep = F("keep");
  const R = revealAt(g);
  const extra: React.ReactNode[] = [];
  const pileSquares: Scene["pileSquares"] = [];
  let pieces: Piece[] = [];
  if (g < nq - 10) {
    const st = trickAt(g);
    pieces = st.pieces;
    st.cutLines.forEach((l, i) => extra.push(<Line2 key={`cl${i}`} a={l.a} b={l.b} y={SLAB + PILLOW + 0.009} c={"#ffe9a3"} o={0.85 * l.o} w={0.06} />));
  } else if (g < keep) {
    // plain bar: 6 rows, each a bit shorter (the honest state after 3 swaps)
    pieces.push({ key: "final", poly: [[0, 0], [4, 0], [4, H_FINAL], [0, H_FINAL]], rh: H_FINAL / 6, du: 0, dv: 0, lift: 0 });
    for (let k = 0; k < 3; k++) {
      if (g < rev - 16) {
        const [su, sv] = SLOT(k);
        pieces.push({ key: `ex${k}`, poly: SQ, rh: 1, du: su, dv: sv, lift: 0 });
        for (let q = 1; q < 4; q++) extra.push(<Line2 key={`sc${k}${q}`} a={[su - 0.05, sv + q * 0.25]} b={[su - 0.05 + 1.1 * R.sliverCut, sv + q * 0.25]} y={SLAB + PILLOW + 0.009} c={"#ffe9a3"} o={R.sliverCut > 0 ? 0.95 : 0} w={0.05} />);
      } else {
        for (let q = 0; q < 4; q++) {
          const s = SLV(k, q);
          // stagger: square by square, sliver by sliver
          const u = easeInOut(clamp((g - (rev - 16) - k * 3 - q * 1) / 10));
          const lift = 0.05 * Math.sin(Math.PI * u);
          pieces.push({ key: `sl${k}${q}`, poly: SLIVER, rh: 1, v0: 0, du: lerp(s.home[0], s.gap[0], u), dv: lerp(s.home[1], s.gap[1], u), lift });
        }
      }
    }
  } else {
    // ending: the bar loses ¾ row (3 squares) per stroke; squares pile up
    const H = endH(g);
    if (H > 0.01) pieces.push({ key: `end${H}`, poly: [[0, 0], [4, 0], [4, H], [0, H]], rh: H_FINAL / 6, du: 0, dv: 0, lift: 0 });
    // slivers rebuild into 3 squares and go to the pile first
    const back = easeInOut(clamp((g - keep) / 12));
    for (let k = 0; k < 3; k++) {
      for (let q = 0; q < 4; q++) {
        if (back >= 1) continue;
        const s = SLV(k, q);
        const p = PILE[k];
        pieces.push({ key: `sb${k}${q}`, poly: SLIVER, rh: 1, du: lerp(s.gap[0], p.u, back), dv: lerp(s.gap[1], p.v + q * 0.25, back), lift: 0.04 * Math.sin(Math.PI * back) });
      }
      if (back >= 1) pileSquares.push(PILE[k]);
    }
    endStrokes().forEach((c, i) => {
      if (g < c) return;
      const hAfter = H_FINAL - 0.75 * (i + 1);
      for (let k = 0; k < 3; k++) {
        const idx = 3 + i * 3 + k;
        const p = PILE[idx];
        if (!p) continue;
        const u = easeOut(clamp((g - c) / 9));
        if (u >= 1) pileSquares.push(p);
        else pieces.push({ key: `fly${idx}`, poly: SQ, rh: 1, du: lerp(k * 1.4, p.u, u), dv: lerp(hAfter, p.v, u), lift: p.y + 0.06 * Math.sin(Math.PI * u) });
      }
    });
  }
  return { pieces, extra, pileSquares };
};

/* ---------------- world ---------------- */
const World: React.FC<{ g: number; cam: { pos: Vec3 } }> = ({ g, cam }) => {
  const jo = track("jo", JK, g);
  const rafi = track("rafi", RK, g);
  const kn = knifeAt(g);
  const { handle } = knifeFrame(kn.tip, kn.heel, kn.y);
  const hand: Vec3 = [handle.x, handle.y, handle.z];
  const sc = chocolateAt(g);
  const R = revealAt(g);
  const nq = F("notquite");
  const ghostOn = g >= nq && R.ghost > 0.01;
  return (
    <>
      <Kitchen />
      <Character id="jo" state={jo} cameraPos={cam.pos} reach={{ R: { a: hand, b: hand, u: 0 } }} />
      <Character id="rafi" state={rafi} cameraPos={cam.pos} smoothArms />
      <Knife tip={kn.tip} heel={kn.heel} y={kn.y} />
      {sc.pieces.map((p) => <ChocPiece key={p.key} p={p} />)}
      {sc.pileSquares.map((p, i) => (
        <group key={`pile${i}`} position={[0, p.y, 0]}>
          <ChocPiece p={{ key: `pile${i}`, poly: SQ, rh: 1, du: p.u, dv: p.v, lift: 0 }} />
        </group>
      ))}
      {sc.extra}
      {/* snap highlight on the square that sticks up */}
      {ghostOn ? (
        <>
          <group>
            <ChocPiece p={{ key: "ghost", poly: [[0, 0], [4, 0], [4, 6], [0, 6]], rh: 1, du: R.ghostDu, dv: 0, lift: 0.0005, op: (0.12 + 0.4 * clamp(-R.ghostDu / 4)) * R.ghost }} color={"#f4f8ff"} />
          </group>
          <Outline u0={R.ghostDu} v0={0} u1={R.ghostDu + 4} v1={6} y={SLAB + PILLOW + 0.012} c={"#ffffff"} o={0.95 * R.ghost} w={0.07} />
          {/* the missing strip */}
          <Flat u0={0} v0={H_FINAL} u1={4} v1={6} y={0.012} c={"#ffd23f"} o={0.75 * R.gapGlow * (0.75 + 0.25 * Math.sin(g * 0.5))} />
          {/* a dashed level line from the ghost's top across the real bar */}
          {R.ghostDu < -0.5 ? <Line2 a={[R.ghostDu, 6]} b={[4.3, 6]} y={SLAB + PILLOW + 0.012} c={"#ffd23f"} o={0.9 * clamp(-R.ghostDu / 4)} w={0.06} /> : null}
          {/* row-by-row flash on both bars: 6 rows each, the real ones are shorter */}
          {R.rowFlash >= 0 ? (
            <>
              <Flat u0={R.ghostDu} v0={R.rowFlash} u1={R.ghostDu + 4} v1={R.rowFlash + 1} y={SLAB + PILLOW + 0.011} c={"#7fe0ff"} o={0.45} />
              <Flat u0={0} v0={(R.rowFlash * H_FINAL) / 6} u1={4} v1={((R.rowFlash + 1) * H_FINAL) / 6} y={SLAB + PILLOW + 0.011} c={"#ffb347"} o={0.5} />
            </>
          ) : null}
        </>
      ) : null}
    </>
  );
};

/* ---------------- 2D overlays ---------------- */
const INK = "#1a0f08";
const Chip: React.FC<{ x: number; y: number; text: string; o: number; bg?: string; fg?: string; size?: number; pop?: number }> = ({ x, y, text, o, bg = "#ffc531", fg = INK, size = 56, pop = 1 }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${(0.85 + 0.15 * o) * pop})`, opacity: o, fontFamily, fontWeight: 900, fontSize: size, color: fg, background: bg, borderRadius: 18, padding: "6px 24px", whiteSpace: "nowrap", boxShadow: "0 8px 22px rgba(0,0,0,0.35)" }}>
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
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 66, lineHeight: 1.12, color: "#fff", WebkitTextStroke: "7px rgba(10,6,4,0.88)", paintOrder: "stroke fill", textShadow: "0 5px 16px rgba(0,0,0,0.5)" }}>
        {pg.words.map((w, i) => {
          const spoken = g >= w.startFrame - 1;
          const active = g >= w.startFrame - 1 && g <= w.endFrame + 2;
          const color = w.em && spoken ? "#ffc531" : active ? "#ffe9a3" : "#ffffff";
          return (
            <span key={i} style={{ color, opacity: spoken ? 1 : 0.42 }}>
              {w.text}
              {i < pg.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Overlays: React.FC<{ g: number; cam: ReturnType<typeof camAt> }> = ({ g, cam }) => {
  const R = ROUNDS();
  const chips: React.ReactNode[] = [];
  // +1 +2 +3 over each extra square as it lands in its slot
  R.forEach((r, k) => {
    const [su, sv] = SLOT(r.slot);
    const p = project(cam, bw(su + 0.5, sv + 1.2, 0.04));
    const o = win(g, r.fly - 4, F("infinite") + 4);
    chips.push(<Chip key={`p${k}`} x={p.x} y={p.y} o={o} pop={easeOutBack(clamp((g - r.fly + 4) / 8))} text={`+${k + 1}`} size={60} bg="#3ddc84" />);
  });
  chips.push(<Chip key="inf" x={540} y={360} o={win(g, F("infinite"), F("notquite") - 6)} pop={easeOutBack(clamp((g - F("infinite")) / 8))} text="∞ chocolate?!" size={70} />);
  const pg = project(cam, bw(4.2, (H_FINAL + 6) / 2, 0.03));
  chips.push(<Chip key="short" x={Math.min(900, pg.x + 150)} y={pg.y} o={win(g, F("shorter") - 2, F("grid") - 4)} pop={easeOutBack(clamp((g - F("shorter") + 2) / 8))} text="¾ row shorter" size={46} bg="#ff4a3d" fg="#fff" />);
  chips.push(<Chip key="rows" x={540} y={330} o={win(g, F("grid") + 10, F("missing") - 10)} text="6 rows = 6 rows… but shorter" size={46} />);
  const pr = project(cam, bw(2, 6.6, 0.03));
  chips.push(<Chip key="eq" x={pr.x} y={Math.max(300, pr.y - 60)} o={win(g, F("reveal"), F("keep") - 4)} pop={easeOutBack(clamp((g - F("reveal")) / 8))} text="gap = 3 free squares" size={50} bg="#ffc531" />);
  const ph = endH(g);
  chips.push(<Chip key="cnt" x={540} y={330} o={win(g, F("keep") + 6, FRAMES + 10)} text={ph > 0.01 ? `bar: ${(ph / 6 * 100).toFixed(0)}% · squares: ${Math.min(24, 3 + Math.round((H_FINAL - ph) * 4))}` : "bar: 0% · squares: 24"} size={44} bg={INK} fg="#ffc531" />);
  return <>{chips}</>;
};

export const Chocolate: React.FC<{ withAudio: boolean; debugSync?: boolean }> = ({ withAudio, debugSync }) => {
  const g = useCurrentFrame();
  const cam = camAt(g);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage cam={cam} realistic>
        <World g={g} cam={cam} />
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(30,16,6,0.35) 100%)" }} />
      <Overlays g={g} cam={cam} />
      <Captions g={g} top={1500} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("chocolate/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
void Wd; void TABLE; void CELL;

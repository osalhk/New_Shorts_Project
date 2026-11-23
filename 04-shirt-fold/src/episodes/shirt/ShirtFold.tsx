import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { clamp, easeInOut, easeOut, easeOutBack, lerp, lerp3, type CameraState } from "../../lib/anim";
import type { Vec3 } from "../../lib/types";
import { fontFamily } from "../../overlay/fonts";
import { MacroHand } from "../../huhly/MacroHand";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import { actor } from "./acting";
import { arrowDraw, arrowO, dotPop, frameDraw, frameO, glowO, line1Draw, line2Draw, line2O, linesO, outlineDraw, outlineO, swooshO, twoO } from "./beats";
import { clothFinal, grip, OUTLINE } from "./cloth";
import { HK, type SolvedHand } from "./hands";
import { AIR, CS, F, FOLDER, FPS, FRAMES, HANG, SH, SKY, TOP, UA } from "./layout";
import { GlowPath, SkySet, Stool } from "./Set";
import { Shirt } from "./Shirt";
import TL from "./timeline.json";

/**
 * 04 shirt fold — the reference's one continuous gliding camera (no cuts), rebuilt in our cartoon world.
 * Every time comes from timeline.json (ElevenLabs-measured words → cues), shared with the audio mix.
 */
export { FPS, FRAMES };
const { W, L } = SH;

/* ---------------- camera: orbit keys + roll, Gaussian-smoothed (σ 7 f) ---------------- */
type Key = { f: number; target: Vec3; az: number; el: number; dist: number; fov: number; roll: number };
const SC: Vec3 = [0, TOP, SH.Z0 + L / 2];
const B0: Vec3 = [UA, TOP, SH.Z0 + L / 2];
const RECT: Vec3 = [AIR.X, TOP + 0.01, AIR.Z + HANG / 4];
/** framing scale: the cartoon cast is big-headed — 03-style distances crop to a face (stills 2026-11-23). Overheads stay ≤ 68° so the camera never enters the head. */
const DZ = 1.75;
const K = (f: number, target: Vec3, az: number, el: number, dist: number, roll = 0, fov = 38): Key => ({ f, target, az, el: Math.min(el, 68), dist: dist * DZ, fov, roll });
const CAM: Key[] = [
  // open on the folder laying the shirt down (face visible, like the reference's first second)
  K(0, [0, 1.0, -0.28], -6, 14, 1.3, -4, 40),
  K(F("land") - 8, [0, 0.9, -0.16], -2, 30, 1.05, -2, 40),
  // "flat": rise to top-down while the outline traces the shirt
  K(F("outline") + 10, [0, TOP, SC[2] + 0.04], 0, 50, 1.0, -8),
  // "a line across the middle": dive to a low raking angle with roll (reference 1.5–3.6 s)
  K(F("line1") + 6, [-0.03, TOP + 0.02, 0.0], -30, 32, 0.74, -18),
  K(F("middle") + 2, [0.0, TOP + 0.02, 0.0], -16, 34, 0.72, -10),
  // "another line down from the shoulder": glide across the chest
  K(F("line2") + 4, [UA, TOP + 0.02, -0.04], 26, 32, 0.68, 13),
  K(F("edge1"), [UA, TOP + 0.02, 0.02], 14, 36, 0.72, 6),
  // pinch: push in on the crossing and HOLD on the action (reference holds during hand actions)
  K(F("pinchOn") - 12, B0, -14, 48, 0.44, -6),
  K(F("pinchOn") + 24, B0, -12, 50, 0.41, -5),
  // grip the shoulder: glide to frame A and B together
  K(F("gripOn"), [0.04, TOP + 0.02, -0.12], 20, 40, 0.6, 10),
  K(F("without"), [0.04, TOP + 0.02, -0.1], 24, 38, 0.62, 12),
  // cross over: the long orbit with roll + pull-out (reference 12.4–17.9 s), then hold on the crossed arms
  K(F("crossOver") + 10, [0.04, TOP + 0.04, 0.0], 38, 34, 0.8, 16),
  K(F("grabOn") - 6, [0.03, TOP + 0.04, 0.02], -26, 34, 0.74, -12),
  K(F("sameLine") + 10, [0.0, TOP + 0.06, -0.02], -20, 34, 0.64, -8),
  // uncross → in the air: rise to eye level, sky behind, face above the hanging shirt
  // v5: a higher eye line (8° → 20°) puts the head ABOVE the hanging shirt instead of behind it (user: shirt not clearly visible)
  K(F("folds") - 6, [AIR.X, AIR.Y - 0.17, AIR.Z], 0, 20, 1.15, 0),
  K(F("air") + 14, [AIR.X, AIR.Y - 0.15, AIR.Z], 4, 18, 1.06, 2),
  // lay the loose sleeve down: tilt down and push in to the touch
  K(F("sleeveDown") - 2, [AIR.X, TOP + 0.07, AIR.Z + 0.04], -24, 24, 0.66, -8),
  // set the shirt over the sleeve: arc to top-down
  K(F("setDown") + 4, [AIR.X, TOP, AIR.Z + 0.12], 0, 56, 0.7, 10),
  K(F("rectangle"), RECT, 0, 60, 0.62, 0),
  K(F("rectangle") + 34, RECT, 0, 62, 0.6, 0),
  // payoff: pull back to the folder's face, V-sign, rectangle in front
  K(F("two") + 4, [0.03, TOP + 0.36, -0.12], 0, 18, 1.6, 0, 40),
  K(FRAMES, [0.03, TOP + 0.36, -0.12], 2, 17, 1.54, 1, 40),
];
const rawCam = (g: number): { pos: Vec3; target: Vec3; fov: number; roll: number } => {
  let i = 0;
  while (i + 1 < CAM.length && CAM[i + 1].f <= g) i++;
  const a = CAM[i], b = CAM[i + 1] ?? a;
  const u = b === a ? 0 : easeInOut((g - a.f) / Math.max(1, b.f - a.f));
  const target = lerp3(a.target, b.target, u);
  const az = (lerp(a.az, b.az, u) * Math.PI) / 180, el = (lerp(a.el, b.el, u) * Math.PI) / 180;
  const dist = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), u));
  return {
    target,
    pos: [target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az)],
    fov: lerp(a.fov, b.fov, u),
    roll: (lerp(a.roll, b.roll, u) * Math.PI) / 180,
  };
};
export const camAt = (g: number): CameraState => {
  const sigma = 10, R = 26; // σ 10 f: butter-smooth glides (user: "butter smooth transitions")
  let ws = 0, fov = 0, roll = 0;
  const pos = [0, 0, 0], tgt = [0, 0, 0];
  for (let k = -R; k <= R; k++) {
    const w = Math.exp(-(k * k) / (2 * sigma * sigma));
    const c = rawCam(Math.min(FRAMES, Math.max(0, g + k)));
    ws += w; fov += c.fov * w; roll += c.roll * w;
    for (let i = 0; i < 3; i++) { pos[i] += c.pos[i] * w; tgt[i] += c.target[i] * w; }
  }
  return { pos: pos.map((v) => v / ws) as Vec3, target: tgt.map((v) => v / ws) as Vec3, fov: fov / ws, roll: roll / ws, shot: "orbit" };
};
/** world → screen px, matching Stage's camera (incl. roll) */
const project = (cam: CameraState, p: Vec3) => {
  const c = new THREE.PerspectiveCamera(cam.fov, 1080 / 1920, 0.05, 900);
  c.position.set(...cam.pos);
  c.lookAt(...cam.target);
  if (cam.roll) c.rotateZ(cam.roll);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  const d = c.position.distanceTo(new THREE.Vector3(...p));
  return { x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920, ok: v.z < 1, px: 1920 / (2 * d * Math.tan((cam.fov * Math.PI) / 360)) };
};

/* ---------------- captions (reference look: white bold, soft shadow, lower third; green keywords) ---------------- */
const GREEN = "#3dff6e", CYAN = "#7ff6ff";
type Page = { text: string; startFrame: number; endFrame: number; words: { text: string; startFrame: number; endFrame: number; em: boolean }[] };
const Captions: React.FC<{ g: number; top: number }> = ({ g, top }) => {
  const pg = (TL.pages as Page[]).find((x) => g >= x.startFrame && g < x.endFrame);
  if (!pg) return null;
  const inn = easeOut((g - pg.startFrame) / 4);
  const out = clamp((pg.endFrame - g) / 3);
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top, display: "flex", justifyContent: "center", opacity: inn * out, transform: `translateY(${(1 - inn) * 12}px) scale(${0.96 + 0.04 * inn})` }}>
      <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 66, lineHeight: 1.14, color: "#fff", WebkitTextStroke: "3px rgba(10,20,30,0.55)", paintOrder: "stroke fill", textShadow: "0 4px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.6)" }}>
        {pg.words.map((w, i) => {
          const spoken = g >= w.startFrame - 1;
          const active = g >= w.startFrame - 1 && g <= w.endFrame + 2;
          const color = w.em && spoken ? GREEN : "#ffffff";
          return (
            <span key={i} style={{ color, opacity: spoken ? 1 : 0.55, display: "inline-block", transform: active ? "translateY(-3px) scale(1.06)" : undefined }}>
              {w.text.replace(/\.\.\.$/, "…")}
              {i < pg.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 2D overlays ---------------- */
const Glow: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", opacity: o, mixBlendMode: "screen", background: `radial-gradient(circle, rgba(170,255,255,0.95) 0%, rgba(60,220,255,0.6) 28%, rgba(40,160,255,0.18) 58%, rgba(0,0,0,0) 72%)` }} />
  );
/** curved rotation arrow (the reference's "uncross your arms" arrow) */
const RotArrow: React.FC<{ x: number; y: number; r: number; o: number; draw: number }> = ({ x, y, r, o, draw }) => {
  if (o <= 0.01) return null;
  const a0 = Math.PI * 0.95, a1 = a0 - Math.PI * 1.15 * draw;
  const pt = (a: number) => [x + r * Math.cos(a), y + r * 0.42 * Math.sin(a)];
  const n = 40;
  const d = Array.from({ length: n + 1 }, (_, i) => pt(a0 + (a1 - a0) * (i / n))).map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const [ex, ey] = pt(a1), [bx, by] = pt(a1 + 0.08);
  const ang = Math.atan2(ey - by, ex - bx);
  const head = [[ex + Math.cos(ang) * 34, ey + Math.sin(ang) * 34], [ex + Math.cos(ang + 2.4) * 30, ey + Math.sin(ang + 2.4) * 30], [ex + Math.cos(ang - 2.4) * 30, ey + Math.sin(ang - 2.4) * 30]];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o, filter: "drop-shadow(0 0 10px rgba(61,255,110,0.8))" }}>
      <path d={d} stroke={GREEN} strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d={d} stroke="#e9ffe9" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8} />
      {draw > 0.15 ? <polygon points={head.map((p) => p.join(",")).join(" ")} fill={GREEN} /> : null}
    </svg>
  );
};
/** cyan swoosh arcs around the shirt flipping in the air */
const Swoosh: React.FC<{ x: number; y: number; r: number; o: number; g: number }> = ({ x, y, r, o, g }) => {
  if (o <= 0.01) return null;
  const arcs = [0, 1, 2].map((k) => {
    const ph = g * 0.14 + k * 2.1;
    const a0 = ph, a1 = ph + 1.3;
    const pts = Array.from({ length: 24 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / 23;
      return `${i ? "L" : "M"}${(x + r * (1 + k * 0.12) * Math.cos(a)).toFixed(1)},${(y + r * 0.32 * Math.sin(a) + (k - 1) * r * 0.35).toFixed(1)}`;
    });
    return <path key={k} d={pts.join(" ")} stroke={CYAN} strokeWidth={7 - k * 1.5} fill="none" strokeLinecap="round" opacity={0.85 - k * 0.2} />;
  });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o, filter: "drop-shadow(0 0 8px rgba(127,246,255,0.9))" }}>
      {arcs}
    </svg>
  );
};
/** 7-segment digit (the reference's digital "2 SECONDS") */
const SEG: Record<string, string> = { "2": "abged" };
const Seg7: React.FC<{ ch: string; s: number }> = ({ ch, s }) => {
  const on = SEG[ch] ?? "";
  const w = 60 * s, h = 110 * s, t = 13 * s, gap = 2 * s;
  const H = (x: number, y: number) => `${x + t / 2 + gap},${y} ${x + w - t / 2 - gap},${y} ${x + w - gap},${y + t / 2} ${x + w - t / 2 - gap},${y + t} ${x + t / 2 + gap},${y + t} ${x + gap},${y + t / 2}`;
  const V = (x: number, y: number) => `${x},${y + t / 2 + gap} ${x + t / 2},${y + gap} ${x + t},${y + t / 2 + gap} ${x + t},${y + h / 2 - t / 2 - gap} ${x + t / 2},${y + h / 2 - gap} ${x},${y + h / 2 - t / 2 - gap}`;
  const segs: Record<string, string> = {
    a: H(0, 0), g: H(0, h / 2 - t / 2), d: H(0, h - t),
    f: V(0, 0), b: V(w - t, 0), e: V(0, h / 2 - t / 2), c: V(w - t, h / 2 - t / 2),
  };
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      {Object.entries(segs).map(([k, pts]) => (
        <polygon key={k} points={pts} fill={on.includes(k) ? GREEN : "rgba(61,255,110,0.07)"} />
      ))}
    </svg>
  );
};
const TwoSeconds: React.FC<{ o: number; g: number; x: number; y: number }> = ({ o, g, x, y }) => {
  if (o <= 0.01) return null;
  const pop = easeOutBack(clamp((g - F("two") + 2) / 9));
  const flick = g - F("two") < 5 ? (Math.floor(g) % 2 ? 0.55 : 1) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.4 + 0.6 * pop})`, opacity: o * flick, display: "flex", flexDirection: "column", alignItems: "center", filter: "drop-shadow(0 0 14px rgba(61,255,110,0.95)) drop-shadow(0 0 30px rgba(61,255,110,0.5))" }}>
      <Seg7 ch="2" s={1.55} />
      <div style={{ marginTop: 14, fontFamily: "NotoSansMonoLocal, monospace", fontWeight: 500, fontSize: 62, letterSpacing: 9, color: GREEN, transform: "skewX(-8deg)" }}>SECONDS</div>
    </div>
  );
};

/* ---------------- 3D world ---------------- */
const Hand: React.FC<{ h: SolvedHand; left: boolean }> = ({ h, left }) => (
  <group position={h.pos} quaternion={h.quat} scale={[HK * (left ? -1 : 1), HK, HK]}>
    <MacroHand pose={h.pose} who="theo" sleeve={false} />
  </group>
);
const ik = (w: Vec3) => ({ a: w, b: w, u: 0 });
const lift = (q: Vec3, d = 0.004): Vec3 => [q[0], q[1] + d, q[2]];
const polyOnCloth = (pts: [number, number][], g: number, d = 0.004) => pts.map(([u, v]) => lift(clothFinal(u, v, g), d));
const sampleLine = (a: [number, number], b: [number, number], n = 28): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const OUT_PTS: [number, number][] = [...OUTLINE, OUTLINE[0]];
const LINE1 = sampleLine([-W / 2 - 0.03, L / 2], [W / 2 + 0.03, L / 2]);
const LINE2 = sampleLine([UA, -0.01], [UA, L + 0.012]);

const World: React.FC<{ g: number; cam: CameraState }> = ({ g, cam }) => {
  const a = actor(g, cam.pos);
  const fo = frameO(g), fd = frameDraw(g);
  const r0: Vec3 = [AIR.X - L / 4 - 0.012, TOP + 0.03, AIR.Z - 0.01], r1: Vec3 = [AIR.X + L / 4 + 0.012, TOP + 0.03, AIR.Z + HANG / 2 + 0.012];
  const rect: Vec3[] = [[r0[0], r0[1], r0[2]], [r1[0], r0[1], r0[2]], [r1[0], r0[1], r1[2]], [r0[0], r0[1], r1[2]], [r0[0], r0[1], r0[2]]];
  const dp = dotPop(g);
  const B = grip("B", g);
  return (
    <>
      <SkySet />
      <Stool p={[FOLDER.pos[0], 0, FOLDER.pos[2] - 0.02]} s={CS * 0.9} />
      <Character id="theo" state={a.st} cameraPos={cam.pos} scale={CS} reach={{ L: ik(a.L.wrist), R: ik(a.R.wrist) }} hideHands={{ L: true, R: true }} smoothArms />
      <Hand h={a.L} left />
      <Hand h={a.R} left={false} />
      <Shirt g={g} />
      {/* "flat": white-cyan glow traces the silhouette */}
      <GlowPath pts={polyOnCloth(OUT_PTS, g, 0.003)} color="#bff8ff" core="#ffffff" o={outlineO(g)} draw={outlineDraw(g)} w={0.005} />
      {/* the two imaginary lines (neon green), drawn on the cloth so they ride its folds */}
      <GlowPath pts={polyOnCloth(LINE1, g)} color={GREEN} core="#b9ffc9" o={linesO(g)} draw={line1Draw(g)} w={0.0065} />
      <GlowPath pts={polyOnCloth(LINE2, g)} color={GREEN} core="#b9ffc9" o={line2O(g)} draw={line2Draw(g)} w={0.0065} />
      {dp > 0 && linesO(g) > 0.01 ? (
        <mesh position={lift(B, 0.006)} scale={easeOutBack(dp) * 0.011} renderOrder={13}>
          <sphereGeometry args={[1, 18, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={linesO(g)} depthTest={false} toneMapped={false} />
        </mesh>
      ) : null}
      {/* "a neat rectangle": glowing frame */}
      <GlowPath pts={rect} color="#bff8ff" core="#ffffff" o={fo} draw={fd} w={0.007} />
    </>
  );
};

/* ---------------- hook: flash-forward teaser of the magic, then a rewind whip into the tutorial ---------------- */
const HOOK_END = F("rewind");
const T0 = F("folds") - 34, T1 = F("air") + 14;
/** scene time shown on screen: the in-air fold during the hook, then the real timeline */
const sceneFrame = (g: number) => (g < HOOK_END ? T0 + (g * (T1 - T0)) / HOOK_END : g);
const teaserCam = (g: number): CameraState => {
  const u = easeInOut(g / HOOK_END);
  // v5: higher eye line (12–8° → 22–18°) so the folder's head sits above the hanging shirt, not behind it
  const target: Vec3 = [AIR.X, AIR.Y - 0.2, AIR.Z];
  const az = ((-28 + 44 * u) * Math.PI) / 180, el = ((22 - 4 * u) * Math.PI) / 180, dist = 2.3 - 0.55 * u;
  return { target, pos: [target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az)], fov: 38, roll: ((-6 + 10 * u) * Math.PI) / 180, shot: "teaser" };
};
const HookTitle: React.FC<{ g: number }> = ({ g }) => {
  const s0 = F("stop") - 2;
  const o = clamp((g - s0) / 3) * clamp((HOOK_END - 2 - g) / 4);
  if (o <= 0.01) return null;
  const pop = easeOutBack(clamp((g - s0) / 9));
  const pop2 = easeOutBack(clamp((g - s0 - 7) / 9));
  const wig = Math.sin(g * 0.9) * 1.6;
  const txt = { fontFamily, fontWeight: 900, lineHeight: 1, WebkitTextStroke: "4px rgba(8,18,28,0.6)", paintOrder: "stroke fill", textShadow: "0 6px 18px rgba(0,0,0,0.45)" } as const;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 110, display: "flex", flexDirection: "column", alignItems: "center", opacity: o, transform: `rotate(${wig}deg)` }}>
      <div style={{ ...txt, fontSize: 92, color: "#fff", transform: `scale(${0.3 + 0.7 * pop})` }}>FOLD IT IN</div>
      <div style={{ ...txt, fontSize: 132, color: GREEN, marginTop: 10, transform: `scale(${0.3 + 0.7 * pop2})`, filter: "drop-shadow(0 0 18px rgba(61,255,110,0.7))" }}>2 SECONDS?!</div>
    </div>
  );
};
/** whip-blur + flash around the hook→tutorial cut (reads as a fast rewind, not a hard cut) */
const whip = (g: number) => {
  const d = g - HOOK_END;
  const k = Math.max(0, 1 - Math.abs(d + 0.5) / 6);
  return { blur: 26 * k * k, x: (d < 0 ? -1 : 1) * 140 * k * k * Math.sign(d + 0.5), flash: Math.max(0, 1 - Math.abs(d) / 3) * 0.55, rewindLines: d >= -6 && d < 0 ? 1 : 0 };
};

export const ShirtFold: React.FC<{ withAudio: boolean; debugSync?: boolean }> = ({ withAudio, debugSync }) => {
  const g = useCurrentFrame();
  const t = g / FPS;
  const gs = sceneFrame(g);
  const cam = g < HOOK_END ? teaserCam(g) : camAt(g);
  const gl = (k: "A" | "B" | "C") => {
    const pr = project(cam, grip(k, gs));
    return pr.ok ? <Glow key={k} x={pr.x} y={pr.y} r={Math.min(150, Math.max(50, pr.px * 0.06))} o={glowO(gs, k) * 0.9} /> : null;
  };
  const a = actor(gs, cam.pos);
  const wrists = project(cam, lerp3(a.L.wrist, a.R.wrist, 0.5));
  const mid = project(cam, [AIR.X, AIR.Y - HANG * 0.45, AIR.Z]);
  const capTop = 1430;
  const w = whip(g);
  return (
    <AbsoluteFill style={{ background: SKY }}>
      <AbsoluteFill style={{ filter: w.blur > 0.3 ? `blur(${w.blur.toFixed(1)}px)` : undefined, transform: w.x ? `translateX(${w.x.toFixed(1)}px) scale(1.04)` : undefined }}>
        <Stage cam={cam} realistic>
          <World g={gs} cam={cam} />
        </Stage>
      </AbsoluteFill>
      {w.flash > 0.01 ? <AbsoluteFill style={{ background: "#ffffff", opacity: w.flash }} /> : null}
      {w.rewindLines ? <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 3px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 14px)" }} /> : null}
      {/* soft vignette like the reference's lens falloff */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 55%, rgba(0,20,40,0.28) 100%)" }} />
      {gl("B")}
      {gl("A")}
      {gl("C")}
      <RotArrow x={wrists.x} y={wrists.y + 40} r={Math.min(330, wrists.px * 0.2)} o={arrowO(gs)} draw={arrowDraw(gs)} />
      <Swoosh x={mid.x} y={mid.y} r={Math.min(380, mid.px * 0.26)} o={swooshO(gs)} g={gs} />
      <TwoSeconds o={twoO(g)} g={g} x={540} y={175} />
      <HookTitle g={g} />
      <Captions g={g} top={capTop} />
      {debugSync ? (
        <div style={{ position: "absolute", left: 20, bottom: 20, fontFamily: "monospace", fontSize: 26, color: "#0f0", background: "rgba(0,0,0,0.6)", padding: 8 }}>
          f{g} t={t.toFixed(2)} {(TL.words as { text: string; startFrame: number; endFrame: number }[]).find((w) => g >= w.startFrame && g <= w.endFrame)?.text ?? ""}{" "}
          {Object.entries(TL.events as Record<string, { contact: number }>).filter(([, e]) => Math.abs(e.contact - g) < 4).map(([k]) => k).join(" ")}
        </div>
      ) : null}
      {withAudio ? <Audio src={staticFile("shirt/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

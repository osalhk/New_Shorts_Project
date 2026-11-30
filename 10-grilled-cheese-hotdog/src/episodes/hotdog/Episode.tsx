/**
 * 10 grilled-cheese hot dog — one continuous kitchen scene: Niko cooks the hack, Mira reacts.
 * Our rules: one eased camera (no cuts), captions from timeline.json, the working hand solved on the real arm, held
 * things follow the hand, every frame gated by scripts/check-collisions.ts.
 */
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { clamp, easeInOut, easeOutBack } from "../../lib/anim";
import { ToyHand } from "../../huhly/ToyHand";
import { handSkin, LOOKS } from "../../three/Character";
import { fontFamily } from "../../overlay/fonts";
import { Character } from "../../three/Character";
import { Stage } from "../../three/Stage";
import {
  butterAt, camAt, cheeseAt, crustAt, dogAt, FPS, FRAMES, graterAt, handAt, ketchupAt, knifeAt, pressAt, sandAt, scoresAt,
  searAt, skirtAt, spatAt, stateAt, steamAt, bittenAt, feetAt, type SolvedHand,
} from "./build";
import { Bowl, Butter, FallingShreds, Grater, HotDog, Knife, Plate, Sandwich, Spatula, Steam } from "./Food";
import { Kitchen } from "./Kitchen";
import { BOWL, BT, BUN, ev, GRATER, GRATE_WIN, handQuat, HK, HOOK_PLATE, originFromWrist, SAND, SCALE, T, twistAt } from "./layout";
import TL from "./timeline.json";

export { FPS, FRAMES };
const INK = "#10202e";
const GOLD = "#ffc23d";

/** detailed hand riding the IK wrist */
const Hand: React.FC<{ h: SolvedHand }> = ({ h }) => {
  const hk = HK(SCALE.castNiko);
  const q = handQuat(h.F, h.B);
  return (
    <group position={originFromWrist(h.W, q, hk)} quaternion={q} scale={hk}>
      <ToyHand pose={h.pose} skin={handSkin(LOOKS.castNiko)} />
    </group>
  );
};

/* ---------------- captions (timeline pages) ---------------- */
const SPEAKER_COLOR: Record<string, string> = { mira: "#e6b3ef", narrator: "#fbf6ea" };
const normW = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const Captions: React.FC<{ g: number }> = ({ g }) => {
  const t = g / FPS;
  const p = TL.pages.find((x) => t >= x.start && t < x.end);
  if (!p) return null;
  const o = clamp((t - p.start) * 12) * clamp((p.end - t) * 12);
  const pop = 0.92 + 0.08 * easeOutBack(clamp((t - p.start) * 7));
  const words = TL.words.filter((w) => w.start >= p.start - 0.01 && w.start < p.end);
  return (
    <div style={{ position: "absolute", left: 70, right: 170, top: 1390, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${pop})` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 62, lineHeight: 1.14, color: "#fbf6ea", textAlign: "center", background: "rgba(24,28,32,0.82)", borderRadius: 22, padding: "10px 26px 14px", maxWidth: 840 }}>
        {p.speaker !== "narrator" ? <div style={{ fontSize: 28, fontWeight: 800, color: SPEAKER_COLOR[p.speaker], marginBottom: 2 }}>{p.speaker.toUpperCase()}</div> : null}
        {p.text.split(" ").map((w, i) => {
          const em = p.em.includes(normW(w));
          const spoken = words[i] && t >= words[i].start;
          return <span key={i} style={{ color: em ? GOLD : undefined, opacity: spoken || !words[i] ? 1 : 0.55 }}>{w} </span>;
        })}
      </div>
    </div>
  );
};

/** step chip: "STEP n/5" in the top-left safe area while the recipe runs */
const STEPS: [number, string][] = [[ev("score1") - 6, "SCORE"], [ev("grate") - 6, "CHEESE"], [ev("add") - 6, "STACK"], [ev("pack") - 6, "PACK + BUTTER"], [ev("flip") - 6, "FLIP IT"], [ev("dip") - 6, "DIP"]];
const StepChip: React.FC<{ g: number }> = ({ g }) => {
  const i = STEPS.filter(([f]) => g >= f).length - 1;
  if (i < 0 || g > ev("bite")) return null;
  const [f, label] = STEPS[i];
  const pop = easeOutBack(clamp((g - f) / 8));
  const out = 1 - clamp((g - ev("bite") + 8) / 8);
  return (
    <div style={{ position: "absolute", top: 150, left: 60, opacity: out, transform: `scale(${0.8 + 0.2 * pop})`, transformOrigin: "left center", display: "flex", alignItems: "center", gap: 14, fontFamily, fontWeight: 900 }}>
      <div style={{ width: 74, height: 74, borderRadius: 37, background: GOLD, color: INK, fontSize: 44, display: "flex", alignItems: "center", justifyContent: "center", border: `5px solid ${INK}` }}>{i + 1}</div>
      <div style={{ fontSize: 40, color: "#fbf6ea", background: "rgba(24,28,32,0.82)", borderRadius: 18, padding: "6px 18px" }}>{label}</div>
    </div>
  );
};

/* ---------------- the short ---------------- */
export const GrilledCheeseHotDog: React.FC<{ withAudio: boolean; frame?: number; captions?: boolean; wide?: boolean }> = ({ withAudio, frame, captions = true, wide = false }) => {
  const cur = useCurrentFrame();
  const g = frame ?? cur;
  const cam = wide ? { pos: [-2.2, 1.05, -0.1] as [number, number, number], target: [0.4, 0.7, 0.0] as [number, number, number], fov: 40, shot: "wide" } : camAt(g);
  const h = handAt(g);
  const nSt = stateAt("castNiko", g), mSt = stateAt("castMira", g);
  const dog = dogAt(g);
  const sand = sandAt(g);
  const [c1, c2] = cheeseAt(g);
  const knife = knifeAt(g), spat = spatAt(g), grater = graterAt(g), butter = butterAt(g);
  const heat = clamp((g - ev("griddle1") + 30) / 30);
  // grater mouth (bottom of the mill) → shreds fall to the bun top
  const gm = new THREE.Vector3(0, -GRATER.grip, 0).applyQuaternion(grater.q).add(new THREE.Vector3(...grater.p));
  const fall = Math.max(0.02, gm.y - (BT + BUN.h * 0.5 + (c2 > 0 ? 0.03 : 0)));
  const shredOn = GRATE_WIN.some(([a, b]) => g >= a + 2 && g <= b);
  // Niko's mouth: opens for the bite, then chews
  const bt = g - T.bite;
  const mouth = bt > -10 && bt <= 0 ? 0.25 + 0.6 * easeInOut(clamp((bt + 10) / 8)) : bt > 0 && bt < 70 ? 0.18 + 0.16 * Math.abs(Math.sin(bt * 0.42)) : 0;
  return (
    <AbsoluteFill style={{ background: "#2a5560" }}>
      <Stage cam={cam}>
        <Kitchen heat={heat} />
        {/* hook plate: the finished one */}
        <group position={HOOK_PLATE}>
          <Plate />
          <group position={[0, 0.016 + SAND.h / 2, 0]} rotation={[0, 0.35, 0]}>
            <Sandwich dog sear={1} c1={1} c2={1} press={1} crust={1} skirt={0.6} ketchup={1} bitten={false} />
          </group>
        </group>
        <group position={BOWL}><Bowl dipped={ketchupAt(g)} /></group>
        {/* the hot dog before it goes into the bun */}
        {!dog.inBun ? (
          <group position={dog.p} quaternion={dog.q}>
            <HotDog sear={searAt(g)} scores={scoresAt(g)} />
          </group>
        ) : null}
        <group position={sand.p} quaternion={sand.q}>
          <Sandwich dog={dog.inBun} sear={searAt(g)} c1={c1} c2={c2} press={pressAt(g)} crust={crustAt(g)} skirt={skirtAt(g)} ketchup={ketchupAt(g)} bitten={bittenAt(g)} />
        </group>
        <group position={butter.p} quaternion={butter.q}><Butter melt={butter.melt} /></group>
        <group position={knife.p} quaternion={knife.q}><Knife /></group>
        <group position={spat.p} quaternion={spat.q}><Spatula /></group>
        <group position={grater.p} quaternion={grater.q}><Grater turn={twistAt(g) * 3} /></group>
        <group position={gm}><FallingShreds g={g} fall={fall} on={shredOn} /></group>
        {steamAt(g).map((s, i) => <Steam key={i} g={g} at={s.at} k={s.k} seed={`st${i}`} />)}
        <Character id="castNiko" state={nSt} cameraPos={cam.pos} scale={SCALE.castNiko} mouthLevel={mouth} mouthSeed={g}
          reach={{ R: { a: h.W, b: h.W, u: 0, pole: h.pole } }} hideHands={{ R: true }} smoothArms feet={feetAt("castNiko", g)} t={g} />
        <Character id="castMira" state={mSt} cameraPos={cam.pos} scale={SCALE.castMira} mouthLevel={0} mouthSeed={g} smoothArms feet={feetAt("castMira", g)} t={g} />
        <Hand h={h} />
      </Stage>
      {frame === undefined ? <StepChip g={g} /> : null}
      {captions && frame === undefined ? <Captions g={g} /> : null}
      {withAudio ? <Audio src={staticFile("hotdog/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

/** YouTube cover: the golden crust reveal + a punchy line */
export const HotdogCover: React.FC = () => (
  <AbsoluteFill>
    <GrilledCheeseHotDog withAudio={false} frame={ev("reveal") + 10} captions={false} />
    <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", fontFamily, fontWeight: 900, lineHeight: 1.0, transform: "rotate(-3deg)" }}>
      <div style={{ fontSize: 120, color: GOLD, WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke", textShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>CHEESE SIDE</div>
      <div style={{ fontSize: 150, color: "#fbf6ea", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke", textShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>DOWN?! 🌭</div>
    </div>
  </AbsoluteFill>
);

/** Flag per-frame jumps in hand pose / coin position that aren't physical (outside real-speed flight). */
import { E, FRAMES, FPS, sceneAt } from "../../src/episodes/coin-toss/trick";
let prev = sceneAt(0), bad = 0;
const names = ["hop1", "hop1Land", "snap", "slow", "rewindEnd", "ghostPop", "wobblePop", "catch", "hop2", "hop2Land", "loopPop"];
for (let g = 1; g < FRAMES; g++) {
  const s = sceneAt(g / FPS);
  const dp = Math.hypot(s.coin.pos[0] - prev.coin.pos[0], s.coin.pos[1] - prev.coin.pos[1], s.coin.pos[2] - prev.coin.pos[2]);
  const pk = (["index", "middle", "ring", "pinky", "thumb", "thumbLift"] as const).map((k) => Math.abs(s.pose[k] - prev.pose[k]));
  const dpose = Math.max(...pk);
  const dw = Math.hypot(s.wrist[0] - prev.wrist[0], s.wrist[1] - prev.wrist[1], s.wrist[2] - prev.wrist[2]);
  const flying = (s.coin.airborne || prev.coin.airborne) && s.rate !== 0;
  const near = names.filter((n) => Math.abs(E(n) * FPS - g) < 3).join(",");
  if ((!flying && dp > 0.02) || dpose > 0.35 || dw > 0.02) {
    bad++;
    console.log(`f${g} t=${(g / FPS).toFixed(2)} coinΔ=${dp.toFixed(3)} poseΔ=${dpose.toFixed(2)} wristΔ=${dw.toFixed(3)} ${near}`);
  }
  prev = s;
}
console.log(bad ? `${bad} suspicious frames` : "continuity ok");

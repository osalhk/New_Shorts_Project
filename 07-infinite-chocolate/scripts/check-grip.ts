/**
 * Jo's knife hand: per frame, is the grip's wrist within arm reach of the real shoulder (no floating hand),
 * does the wrist jump (> 2.5 cm/frame), and does the hand stay above the table?
 * Usage: npx tsx scripts/check-grip.ts
 */
import * as THREE from "three";
import { toWorld } from "../src/fable/kit";
import { hipHeight } from "../src/lib/rig";
import { JK, track } from "../src/episodes/chocolate/acting";
import { FRAMES, TABLE } from "../src/episodes/chocolate/layout";
import { gripAt, HK, knifeAt } from "../src/episodes/chocolate/trick";

const REACH = (0.33 + 0.34) * 0.999;
let worst = 0, worstF = -1, bad = 0, jumps = 0, low = 0;
let prev: THREE.Vector3 | null = null;
for (let g = 0; g < FRAMES; g++) {
  const st = track("jo", JK, g);
  const { pose, expr } = st;
  const hipY = hipHeight(pose) - expr.recoil * 0.05;
  const S = new THREE.Vector3(-0.37, 0.6 + expr.shrug * 0.05, 0).applyEuler(new THREE.Euler(pose.lean + expr.lean - expr.recoil, pose.twist, 0));
  const sh = toWorld([S.x, S.y + hipY, S.z], st.pos, st.face);
  const gr = gripAt(knifeAt(g));
  const w = new THREE.Vector3(...gr.wrist);
  const d = w.distanceTo(new THREE.Vector3(...sh));
  if (d > worst) { worst = d; worstF = g; }
  if (d > REACH) bad++;
  if (prev && prev.distanceTo(w) > 0.025) { jumps++; if (prev.distanceTo(w) > 0.06) console.log(`jump f${g}: ${(prev.distanceTo(w) * 100).toFixed(1)} cm`); }
  prev = w;
  // palm underside ≈ origin − 0.45 hand units along the hand's up axis (curled fingers)
  const q = new THREE.Quaternion(...gr.quat);
  const bottom = new THREE.Vector3(...gr.pos).add(new THREE.Vector3(0, -0.62, -0.4).multiplyScalar(HK).applyQuaternion(q));
  if (bottom.y < TABLE.top + 0.006) { low++; if (low < 4) console.log(`low f${g}: fingers ${(1000 * (bottom.y - TABLE.top)).toFixed(0)} mm`); }
}
console.log(`reach: worst ${(worst * 100).toFixed(1)} cm at f${worstF} (max ${(REACH * 100).toFixed(1)}), frames out of reach: ${bad}; wrist jumps: ${jumps}; fingers into table: ${low}`);

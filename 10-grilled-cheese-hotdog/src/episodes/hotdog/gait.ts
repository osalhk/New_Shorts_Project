/**
 * 10 v2 legs (user: "make the hands and the legs more accurate to the humans"). Pure TS.
 * Feet are planted on the floor and only move in real steps: a move of the root becomes a two-foot side/forward step
 * (lead foot lifts first and lands at the new stance, the trailing foot follows), with the pelvis dipping a little as
 * the knees bend. Standing still, the weight drifts slowly from foot to foot (pelvis sway) on soft, unlocked knees.
 * The body offsets go into CharState.pos, so the arm solver, the renderer and the collision gate all agree.
 */
import { toLocal, toWorld } from "../../fable/kit";
import type { CharState } from "../../lib/rig";
import type { Vec3 } from "../../lib/types";

export type Feet = { L: Vec3; R: Vec3 };
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const STANCE = 0.165; // foot centre from the root, character-local x (unscaled)

export const plantFeet = (states: CharState[], scale: number, fps: number, phase = 0): { states: CharState[]; feet: Feet[] } => {
  const n = states.length;
  // movement windows of the root
  const wins: [number, number][] = [];
  for (let g = 1; g < n; g++) {
    const d = Math.hypot(states[g].pos[0] - states[g - 1].pos[0], states[g].pos[2] - states[g - 1].pos[2]);
    if (d > 2e-4) {
      const l = wins[wins.length - 1];
      if (l && g - l[1] <= 2) l[1] = g; else wins.push([g - 1, g]);
    }
  }
  const ideal = (g: number, s: 1 | -1): Vec3 => {
    const st = states[Math.min(n - 1, Math.max(0, g))];
    const w = toWorld([s * STANCE * scale, 0, 0.01 * scale], st.pos, st.face);
    return [w[0], st.pos[1], w[2]];
  };
  const footTrack = (s: 1 | -1): Vec3[] => {
    const out: Vec3[] = [];
    // swing windows for this foot
    const sw: { a: number; b: number; to: number }[] = [];
    for (const [a, b] of wins) {
      const st = states[a];
      const loc = toLocal(states[b].pos, st.pos, st.face);
      const lead = Math.sign(loc[0] || 1) === s; // side step toward this foot's side → it leads
      const len = b - a;
      sw.push(lead ? { a: a - 1, b: a + Math.round(len * 0.62), to: b } : { a: a + Math.round(len * 0.4), b: b + 3, to: b });
    }
    let plant = ideal(0, s);
    for (let g = 0; g < n; g++) {
      const w = sw.find((x) => g >= x.a && g <= x.b);
      if (!w) { out.push(plant); continue; }
      const from = ideal(w.a, s), to = ideal(w.to, s);
      const u = (g - w.a) / (w.b - w.a);
      const e = ease(u);
      const p: Vec3 = [from[0] + (to[0] - from[0]) * e, from[1] + 0.065 * scale * Math.sin(Math.PI * Math.min(1, u)), from[2] + (to[2] - from[2]) * e];
      out.push(p);
      if (g === w.b) plant = to;
    }
    return out;
  };
  const L = footTrack(1), R = footTrack(-1);
  // body: soft knees, slow weight shift, dip while stepping
  const period = 4.6 * fps;
  const next = states.map((st, g) => {
    let stepU = -1;
    for (const [a, b] of wins) if (g >= a - 3 && g <= b + 5) stepU = (g - (a - 3)) / (b + 5 - (a - 3));
    const calm = stepU < 0 ? 1 : 0.25;
    const sway = 0.011 * calm * Math.sin((2 * Math.PI * g) / period + phase);
    const dip = stepU < 0 ? 0 : 0.014 * Math.sin(Math.PI * stepU);
    const off = toWorld([sway * scale, 0, 0], [0, 0, 0], st.face);
    const pos: Vec3 = [st.pos[0] + off[0], st.pos[1] - (0.006 + dip + 0.002 * Math.abs(Math.sin((2 * Math.PI * g) / period + phase))) * scale, st.pos[2] + off[2]];
    return { ...st, pos };
  });
  return { states: next, feet: L.map((l, g) => ({ L: l, R: R[g] })) };
};

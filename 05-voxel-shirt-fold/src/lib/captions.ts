import type { SceneData } from "./types";

export type Phrase = { id: string; sceneId: string; text: string; start: number; end: number };

/**
 * PROVISIONAL caption timing: estimated from script text only (no recorded
 * narration exists yet). Each scene's narration is spread across its
 * narrationWindow, weighted by characters plus extra weight for pauses.
 * Regenerate from real audio timings once a recording is available.
 */
export const buildPhrases = (scenes: SceneData[]): Phrase[] => {
  const out: Phrase[] = [];
  for (const sc of scenes) {
    const words = sc.narration.replace(/\s+/g, " ").trim().split(" ");
    const groups: string[][] = [];
    let cur: string[] = [];
    words.forEach((w, i) => {
      cur.push(w);
      const punct = /[.?!:;,]$|\.\.\.$/.test(w);
      const next = words[i + 1];
      const len = cur.join(" ").length;
      if (
        cur.length >= 6 ||
        (punct && cur.length >= 2) ||
        (len > 26 && cur.length >= 3) ||
        (/[.?!]$/.test(w) && cur.length >= 1)
      ) {
        // avoid leaving a single dangling word for the next group
        if (next && i + 2 === words.length && !/[.?!]$/.test(w)) return;
        groups.push(cur);
        cur = [];
      }
    });
    if (cur.length) groups.push(cur);

    const weight = (g: string[]) => {
      const t = g.join(" ");
      let wgt = t.length + 4;
      if (/[,;:]$/.test(t)) wgt += 6;
      if (/[.?!]$/.test(t)) wgt += 12;
      return wgt;
    };
    const total = groups.reduce((a, g) => a + weight(g), 0);
    const [w0, w1] = sc.narrationWindow;
    let t = sc.startFrame + w0;
    const span = w1 - w0;
    groups.forEach((g, i) => {
      const dur = (weight(g) / total) * span;
      const start = Math.round(t);
      const end = Math.round(t + dur);
      out.push({ id: `${sc.id}-c${i + 1}`, sceneId: sc.id, text: g.join(" "), start, end });
      t += dur;
    });
  }
  return out;
};

const ts = (frame: number, fps: number, sep: "," | ".") => {
  const ms = Math.round((frame / fps) * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(h)}:${p(m)}:${p(s)}${sep}${p(r, 3)}`;
};

export const toSrt = (ph: Phrase[], fps: number) =>
  ph.map((p, i) => `${i + 1}\n${ts(p.start, fps, ",")} --> ${ts(p.end, fps, ",")}\n${p.text}\n`).join("\n");

export const toVtt = (ph: Phrase[], fps: number) =>
  "WEBVTT\n\nNOTE Provisional timing estimated from script text; regenerate from recorded narration.\n\n" +
  ph.map((p) => `${ts(p.start, fps, ".")} --> ${ts(p.end, fps, ".")}\n${p.text}\n`).join("\n");

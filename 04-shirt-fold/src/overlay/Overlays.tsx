import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { clamp, easeInOut, easeOutBack, seeded } from "../lib/anim";
import type { Phrase } from "../lib/captions";
import type { Label, TransitionType } from "../lib/types";
import { fontFamily } from "./fonts";

const INK = "#10202e";
const PAPER = "#fffaf0";

const pop = (frame: number, from: number, to: number) => {
  const inn = easeOutBack(clamp((frame - from) / 12));
  const out = 1 - clamp((frame - (to - 8)) / 8);
  return { s: 0.6 + 0.4 * inn, o: clamp(inn * 1.4) * out };
};

/* ------------------------------------------------------------------ */
export const Captions: React.FC<{ phrases: Phrase[]; frame: number }> = ({ phrases, frame }) => {
  const p = phrases.find((x) => frame >= x.start && frame < x.end);
  if (!p) return null;
  const local = frame - p.start;
  const o = clamp(local / 4) * clamp((p.end - frame) / 3);
  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 1290,
        display: "flex",
        justifyContent: "center",
        opacity: o,
      }}
    >
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 64,
          lineHeight: 1.18,
          color: "#ffffff",
          textAlign: "center",
          background: "rgba(10, 18, 28, 0.62)",
          borderRadius: 26,
          padding: "14px 30px 18px",
          maxWidth: 900,
          WebkitTextStroke: "0px",
          textShadow: "0 3px 0 rgba(0,0,0,0.35)",
          transform: `translateY(${(1 - clamp(local / 6)) * 10}px)`,
        }}
      >
        {p.text}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
export const Labels: React.FC<{ labels: Label[]; frame: number }> = ({ labels, frame }) => (
  <>
    {labels
      .filter((l) => frame >= l.from && frame < l.to)
      .map((l) => {
        const { s, o } = pop(frame, l.from, l.to);
        if (l.kind === "title") {
          return (
            <div key={l.id} style={{ position: "absolute", top: 200, left: 60, right: 60, textAlign: "center", opacity: o, transform: `scale(${s})` }}>
              <div
                style={{
                  display: "inline-block",
                  fontFamily,
                  fontWeight: 900,
                  fontSize: 92,
                  lineHeight: 1.02,
                  color: "#ffd23f",
                  textShadow: "0 6px 0 #10202e, 0 0 30px rgba(0,0,0,0.35)",
                  letterSpacing: -1,
                }}
              >
                {l.text}
              </div>
            </div>
          );
        }
        if (l.kind === "badge") {
          return (
            <div
              key={l.id}
              style={{
                position: "absolute",
                left: (l.x ?? 0.06) * 1080,
                top: (l.y ?? 0.1) * 1920,
                opacity: o,
                fontFamily,
                fontWeight: 800,
                fontSize: 34,
                color: INK,
                background: "#ffd23f",
                borderRadius: 999,
                padding: "8px 22px",
                border: `4px solid ${INK}`,
              }}
            >
              ✶ {l.text}
            </div>
          );
        }
        if (l.kind === "bubble") {
          const big = l.text.length <= 2;
          return (
            <div
              key={l.id}
              style={{
                position: "absolute",
                left: (l.x ?? 0.5) * 1080,
                top: (l.y ?? 0.3) * 1920,
                transform: `translateX(${l.x === 0.5 ? "-50%" : "0"}) scale(${s})`,
                opacity: o,
                fontFamily,
                color: INK,
                background: PAPER,
                border: `5px solid ${INK}`,
                borderRadius: 30,
                padding: big ? "6px 34px 12px" : "12px 26px 14px",
                boxShadow: "0 8px 0 rgba(16,32,46,0.25)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: big ? 110 : 56, fontWeight: 900, lineHeight: 1 }}>{l.text}</div>
              {l.sub ? <div style={{ fontSize: 32, fontWeight: 800, opacity: 0.75 }}>{l.sub}</div> : null}
            </div>
          );
        }
        if (l.kind === "end") {
          return (
            <AbsoluteFill key={l.id} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: o }}>
              <div
                style={{
                  transform: `scale(${s})`,
                  fontFamily,
                  textAlign: "center",
                  background: PAPER,
                  border: `6px solid ${INK}`,
                  borderRadius: 40,
                  padding: "30px 46px 34px",
                  maxWidth: 880,
                  boxShadow: "0 12px 0 rgba(16,32,46,0.25)",
                }}
              >
                <div style={{ fontSize: 88, fontWeight: 900, color: "#e4572e", lineHeight: 1.05 }}>{l.text}</div>
                <div style={{ fontSize: 52, fontWeight: 800, color: INK, marginTop: 12, lineHeight: 1.15 }}>{l.sub}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: INK, opacity: 0.6, marginTop: 22 }}>
                  Illustrations exaggerated for clarity · sources in description
                </div>
              </div>
            </AbsoluteFill>
          );
        }
        // card
        return (
          <div
            key={l.id}
            style={{
              position: "absolute",
              left: 540,
              top: (l.y ?? 0.12) * 1920,
              transform: `translateX(-50%) scale(${s})`,
              opacity: o,
              fontFamily,
              textAlign: "center",
              color: INK,
              background: PAPER,
              border: `5px solid ${INK}`,
              borderRadius: 32,
              padding: "16px 34px 20px",
              width: "max-content",
              maxWidth: 880,
              boxShadow: "0 10px 0 rgba(16,32,46,0.22)",
            }}
          >
            <div style={{ fontSize: 62, fontWeight: 900, lineHeight: 1.08 }}>{l.text}</div>
            {l.sub ? <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.15, marginTop: 6, color: "#2e5f7a" }}>{l.sub}</div> : null}
          </div>
        );
      })}
  </>
);

/* ------------------------------------------------------------------ */
export const PreviewBadge: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 40,
      top: 44,
      fontFamily,
      fontWeight: 800,
      fontSize: 24,
      color: "#ffffff",
      background: "rgba(200, 30, 40, 0.85)",
      borderRadius: 10,
      padding: "6px 14px",
      letterSpacing: 0.5,
    }}
  >
    SILENT PREVIEW · NO NARRATION · CAPTIONS PROVISIONAL
  </div>
);

/* ------------------------------------------------------------------ */
/** Heat shimmer: wavy translucent lines rising (deterministic). */
export const HeatShimmer: React.FC<{ frame: number; amount: number }> = ({ frame, amount }) => {
  if (amount <= 0.01) return null;
  const rnd = seeded("shimmer");
  const lines = Array.from({ length: 14 }).map(() => ({ x: rnd() * 1080, ph: rnd() * 6.28, sp: 0.8 + rnd() * 0.8, y0: rnd() * 1920 }));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.55 * amount, mixBlendMode: "screen" }}>
      {lines.map((l, i) => {
        const y = ((l.y0 - frame * 3 * l.sp) % 1920 + 1920) % 1920;
        let d = `M ${l.x} ${y}`;
        for (let k = 1; k <= 10; k++) {
          d += ` L ${l.x + Math.sin(l.ph + k * 0.9 + frame * 0.15) * 14} ${y - k * 26}`;
        }
        return <path key={i} d={d} stroke="#fff6d8" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.6} />;
      })}
    </svg>
  );
};

/** Sun glare vignette for hot scenes. */
export const Glare: React.FC<{ amount: number }> = ({ amount }) =>
  amount > 0.01 ? (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 85% 6%, rgba(255,240,180,0.85) 0%, rgba(255,210,120,0.25) 22%, rgba(255,200,100,0) 45%)",
        opacity: amount,
        pointerEvents: "none",
      }}
    />
  ) : null;

/* ------------------------------------------------------------------ */
/** Circular magnifier inset with jiggling atoms. heat 0..1 */
export const AtomsInset: React.FC<{ frame: number; heat: number; appear: number }> = ({ frame, heat, appear }) => {
  if (appear <= 0) return null;
  const R = 300;
  const cx = 540;
  const cy = 820;
  const rnd = seeded("atoms");
  const cols = 7;
  const rows = 6;
  const spacing = 62 + heat * 14;
  const amp = 3 + heat * 13;
  const atoms: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ph1 = rnd() * 6.28;
      const ph2 = rnd() * 6.28;
      const sp = 0.5 + rnd() * 0.4;
      const x = cx + (c - (cols - 1) / 2) * spacing + Math.sin(frame * sp + ph1) * amp;
      const y = cy + (r - (rows - 1) / 2) * spacing + Math.cos(frame * sp * 1.13 + ph2) * amp;
      const col = `rgb(${Math.round(interpolate(heat, [0, 1], [86, 255]))}, ${Math.round(interpolate(heat, [0, 1], [168, 112]))}, ${Math.round(interpolate(heat, [0, 1], [255, 60]))})`;
      atoms.push(
        <g key={`${r}-${c}`}>
          <circle cx={x} cy={y} r={20} fill={col} stroke={INK} strokeWidth={4} />
          <circle cx={x - 6} cy={y - 7} r={6} fill="#ffffff" opacity={0.7} />
        </g>,
      );
    }
  }
  const s = easeOutBack(appear);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id="lens">
          <circle cx={cx} cy={cy} r={R} />
        </clipPath>
      </defs>
      <g transform={`translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`}>
        <line x1={cx + R * 0.55} y1={cy + R * 0.85} x2={760} y2={1180} stroke={INK} strokeWidth={10} strokeDasharray="4 18" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={R + 16} fill={INK} />
        <circle cx={cx} cy={cy} r={R} fill="#e9f3fb" />
        <g clipPath="url(#lens)">
          <rect x={cx - R} y={cy - R} width={2 * R} height={2 * R} fill={`rgba(255,120,60,${heat * 0.25})`} />
          {atoms}
        </g>
        <text x={cx} y={cy + R + 80} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={44} fill={INK} stroke={PAPER} strokeWidth={10} paintOrder="stroke">
          {heat < 0.5 ? "cool steel" : "warm steel"}
        </text>
      </g>
    </svg>
  );
};

/** Vertical thermometer gauge. t: temperature in °C to display */
export const ThermoGauge: React.FC<{ t: number; min: number; max: number; x: number; y: number; label?: string; appear: number }> = ({
  t,
  min,
  max,
  x,
  y,
  label,
  appear,
}) => {
  if (appear <= 0) return null;
  const h = 420;
  const f = clamp((t - min) / (max - min));
  const col = `hsl(${interpolate(f, [0, 1], [200, 8])}, 85%, 55%)`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: appear }}>
      <rect x={x - 34} y={y - 10} width={68} height={h + 20} rx={34} fill={PAPER} stroke={INK} strokeWidth={6} />
      <rect x={x - 16} y={y + h - f * (h - 20) - 10} width={32} height={f * (h - 20) + 10} rx={16} fill={col} />
      <circle cx={x} cy={y + h + 40} r={52} fill={col} stroke={INK} strokeWidth={6} />
      <text x={x} y={y + h + 160} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={56} fill={INK} stroke={PAPER} strokeWidth={10} paintOrder="stroke">
        {Math.round(t)} °C
      </text>
      {label ? (
        <text x={x} y={y - 40} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={34} fill={INK} stroke={PAPER} strokeWidth={8} paintOrder="stroke">
          {label}
        </text>
      ) : null}
    </svg>
  );
};

/** Counter inset showing growth in cm for a 100 m rail. */
export const GrowthCounter: React.FC<{ cm: number; appear: number }> = ({ cm, appear }) => {
  if (appear <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 540,
        top: 1050,
        transform: `translateX(-50%) scale(${0.7 + 0.3 * easeOutBack(appear)})`,
        opacity: clamp(appear * 1.5),
        fontFamily,
        textAlign: "center",
        background: INK,
        color: "#ffd23f",
        borderRadius: 28,
        padding: "14px 40px 18px",
        border: `5px solid ${PAPER}`,
      }}
    >
      <div style={{ fontSize: 34, fontWeight: 800, color: PAPER }}>rail end moved</div>
      <div style={{ fontSize: 96, fontWeight: 900, lineHeight: 1 }}>+{cm.toFixed(1)} cm</div>
    </div>
  );
};

/** Horizontal neutral-temperature scale (S7). */
export const NeutralGauge: React.FC<{ frame: number; appear: number }> = ({ frame, appear }) => {
  if (appear <= 0) return null;
  const x0 = 110;
  const x1 = 970;
  const y = 760;
  const marker = 0.62; // "fairly warm" neutral point (schematic, no numbers)
  const mx = x0 + (x1 - x0) * marker * easeInOut(clamp(appear * 1.3));
  const wob = Math.sin(frame * 0.12) * 0.5 + 0.5;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: clamp(appear * 1.4) }}>
      <defs>
        <linearGradient id="tg" x1="0" x2="1">
          <stop offset="0" stopColor="#4aa3ff" />
          <stop offset="0.62" stopColor="#f6f1e4" />
          <stop offset="1" stopColor="#ff5a36" />
        </linearGradient>
      </defs>
      <rect x={x0 - 20} y={y - 150} width={x1 - x0 + 40} height={350} rx={34} fill={PAPER} stroke={INK} strokeWidth={6} />
      <rect x={x0} y={y} width={x1 - x0} height={46} rx={23} fill="url(#tg)" stroke={INK} strokeWidth={5} />
      <text x={x0} y={y - 80} fontFamily={fontFamily} fontWeight={900} fontSize={40} fill={INK}>
        rail temperature →
      </text>
      <line x1={mx} y1={y - 40} x2={mx} y2={y + 86} stroke={INK} strokeWidth={8} />
      <circle cx={mx} cy={y - 40} r={14} fill="#ffd23f" stroke={INK} strokeWidth={5} />
      <text x={mx} y={y - 66} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={34} fill="#b8860b">
        neutral: set fairly warm
      </text>
      <text x={x0 + 10} y={y + 110} fontFamily={fontFamily} fontWeight={800} fontSize={32} fill="#1f6fb5">
        cooler: gently stretched
      </text>
      <text x={x1 - 10} y={y + 110} textAnchor="end" fontFamily={fontFamily} fontWeight={800} fontSize={32} fill="#d1401f">
        hotter: squeezed
      </text>
      <text x={(x0 + x1) / 2} y={y + 168} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={28} fill={INK} opacity={0.65 + 0.2 * wob}>
        schematic · no temperatures implied
      </text>
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/** Boundary transition overlay. `t` runs 0→1 across the transition window. */
export const TransitionOverlay: React.FC<{ type: TransitionType; t: number }> = ({ type, t }) => {
  if (t <= 0 || t >= 1) return null;
  const peak = 1 - Math.abs(t * 2 - 1); // 0 → 1 → 0
  if (type === "dip-black") return <AbsoluteFill style={{ background: "#000", opacity: easeInOut(peak) }} />;
  if (type === "dip-white") return <AbsoluteFill style={{ background: "#fffaf0", opacity: easeInOut(peak) }} />;
  if (type === "weld-flash")
    return (
      <AbsoluteFill
        style={{
          background: "radial-gradient(circle at 50% 45%, #ffffff 0%, #fff2c0 35%, #ffb347 70%, rgba(255,140,40,0.6) 100%)",
          opacity: Math.pow(peak, 0.6),
        }}
      />
    );
  if (type === "train-wipe") {
    // a big original blocky carriage slides across, covering the cut
    const x = interpolate(t, [0, 1], [1150, -2300]);
    return (
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${x} 0)`}>
          <rect x={0} y={-40} width={2200} height={2000} rx={60} fill="#2a9d8f" />
          <rect x={0} y={1180} width={2200} height={70} fill="#f4d35e" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={160 + i * 520} y={560} width={360} height={420} rx={30} fill="#cfe8ff" stroke="#10202e" strokeWidth={10} />
          ))}
          <rect x={0} y={1600} width={2200} height={400} fill="#2c3540" />
        </g>
      </svg>
    );
  }
  return null;
};

export const useSpringIn = (frame: number, delay = 0) => {
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 14 } });
};

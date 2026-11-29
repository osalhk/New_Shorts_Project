# Handoff — where 09-chocolate stands (2026-11-29)

**Status: SHIPPED (final v1).** Earlier notes below.

**Previous next action:** audio approved ("a"). Blocking preview built (`src/episodes/rps/{layout,build,Episode}.tsx`) →
v1 rejected ("hands are going inside the human bodies") → restaged + `scripts/check-collisions.ts` (0 collisions). User reviews `out/rps-blocking-v2.mp4` (half-res; re-render on another machine with the README command) and answers
**A) approved → polish + final** or **B) change something**.

## Decided with the user
- Reference = rock-paper-scissors mind trick (WhatsApp video, copied to `reference/ref.mp4`, gitignored; analysis in `docs/reference-analysis.md`).
- "Play RPS for chocolate" — Niko vs Mira for the last chocolate bar, Niko wins 3–0 with the three tricks.
- "Curious + fun stakes" tone. "Our cartoon cast (08 style)" look.
- User wants it SEO-friendly for YouTube Shorts → SEO pack in `docs/plan.md` (title, description, tags, pinned comment, cover idea).

## Done
- Script (`src/episodes/rps/script.ts`), 9 v3 takes STT word-perfect, SFX + music, `timeline.json`, mix −14.05 LUFS / −1.11 dBTP, voice +11.1 dB. 40.7 s / 1222 f.

## To do after approval (docs/plan.md has the beat table)
1. Picture: port 08 set/cast (`src/episodes/_onion08/` = 08 code to port from; `src/ref07/` = 07 chocolate bar `Choc.tsx` + hands/grip code).
   Build `src/episodes/rps/` Episode + build (one continuous camera), MacroHands with rock/paper/scissors finger poses on IK arms
   (`.claude/skills/character-hands`), yellow additive glow on active hand/forearm, curved arrows, thought cloud, score chips, captions.
   Update `src/Root.tsx` (compositions `RPS` / `RPSDebug`) and `scripts/stills.sh` (still uses `OnionDebug`).
2. Checks: tsc, check-hands, stills contact sheet → half-res blocking render → user approval.
3. Polish → final 1080×1920 render + `.srt` (`scripts/audio/srt.ts`) + cover still → retro + promote learnings → commit/push.

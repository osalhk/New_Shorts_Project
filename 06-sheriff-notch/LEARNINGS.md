# 06-sheriff-notch — learnings

## Journal
- 2026-11-24 — user — "use the story in this video and try make the exact same video using characters in the coin toss video" → reference analysed (65 s, 3 cuts, 175 words at 2.7 w/s). User chose: own-words retelling (not word for word), full ~60 s, glides + soft transitions, Jo = farmer, Rafi = sheriff.
- 2026-11-24 — voice — Callum read 182 words in 91–99 s (≈2 w/s, even with no tags and no paragraph breaks); blank-line paragraphs in v3 text add ~1 s pauses each → story shorts that need ~2.7 w/s use Chris (173 words → 61.5 s, word-perfect).
- 2026-11-24 — tooling — no pip/venv on this laptop (python3.13 without ensurepip) → `uv venv ~/.venv-analysis` + `uv pip install opencv-python-headless numpy pillow`.
- 2026-11-24 — audio — music API 429 system_busy on the first try; a retry worked. The generated folk track has an ~8 s quiet intro (−27 vs −17 dBFS) → mix starts it 7.5 s in; its own fade (~68 s) lands on our outro. Mix −14.07 LUFS / −1.23 dBTP, voice 11.0 dB over music.
- 2026-11-24 — cues — `norm` now keeps digits so "1834" is addressable; count `the`/`a` occurrences with a script instead of by eye (5 caption anchors were wrong on the first pass).
- 2026-11-24 — user — "okay" to the audio mix (Chris take-chris-3, folk track, two drop→riser→boom reveals, laugh/"What?!" reactions) → blocking preview.
- 2026-11-24 — picture — multi-location story: each location is its own set at a far world origin (60 m apart, fog), camera = orbit keys per location with the Gaussian smoothing window clamped to the location; a 2D radial "puff" wipe (snow / parchment / smoke / embers, ±9 f) hides each jump. Only the current location is mounted (cheap renders).
- 2026-11-24 — framing — the blocky cast stands ~2.3 m (big heads): first camera distances (human-scale guesses) gave face-only crops everywhere → ~2× further (medium 3.4 m, two-shot 5.5–7.5 m, horse 4.5–5.5 m). Stick close-ups 0.85–1.3 m.
- 2026-11-24 — occlusion — hats are the new blocker: brims (±0.47 m) between camera and props on every court close-up; the judge's head behind the raised sticks filled the frame. Fixes: hand-off actors step aside (x ±0.95) once the judge holds the halves; shoot the raised sticks from below (el −38…−40) so the wall shows above the wig; never let a holder "gaze: camera" from below (head pitch pushes the wig into the props).
- 2026-11-24 — reach — standing cast reach = 0.67 m from a shoulder at y ≈ 1.51: a chopping block at 0.52 m was unreachable while leaning → workbench-height block (0.85 m), Jo 0.4 m off its centre; compute shoulder→target distance before keying a hold.
- 2026-11-24 — camera — orbit keys that change az by ~180° sweep the camera through whatever sits at the target's back (judge's wig). Keep consecutive keys on the same side, or route via a high mid key.
- 2026-11-24 — tooling — Character.tsx gained 06 costumes (hat: straw/sheriff/wig/top/cap/bonnet, coat, star badge, moustache) and rig `hipSpread` + poses ride/fold/huddle; blendPose now blends the union of keys.

- 2026-11-24 — approval — user on the half-res blocking: "no changes , give me the final one" → skipped the polish pass (MacroHands, collision/motion/hand checkers) at the user's request and rendered the final full-res + .srt straight from the blocking build.
- 2026-11-24 — tooling — `pkill -f "remotion render"; npx remotion render …` in one background command kills itself (pkill matches its own shell's command line) → exit 144. Kill stray renders in a separate call, or use `pgrep` to look first.
- 2026-11-24 — tooling — don't pass `--gl=` on the CLI: it overrides remotion.config.ts's ANGLE + NVIDIA EGL setup. Render with the config only.

## Retro
## Retro — v1 final, 2026-11-24

- **What the user approved / praised** (quotes): audio mix — "okay"; blocking preview — "no changes , give me the final one".
- **What the user rejected** (quotes → what changed): nothing; 0 revision rounds after the four up-front choices (own-words retelling, full ~60 s, glides + wipes, Jo farmer / Rafi sheriff).
- **What cost the most time** (symptom → root cause → fix): framing a 2.3 m-tall cast (first cameras ~2× too close); court occlusion (hat brims, the judge's wig vs the sticks → lift the sticks to 2.5 m, shoot from below, step the actors aside); Callum takes running 91–99 s (→ Chris, tighter text, 61.5 s).
- **Measured numbers worth keeping**: Chris v3 ≈ 2.7 w/s (matches the reference); 170 words → 63.3 s incl. 1.8 s outro; mix −14.07 LUFS / −1.23 dBTP, voice +11 dB over music; half-res render ≈ 6 min / 1900 f at concurrency 1.
- **Reusable code produced**: Character costumes (hat variants, coat, badge, moustache) + rig `hipSpread`/ride/fold/huddle poses; multi-location world (origins 60 m apart, per-location orbit keys, Gaussian smoothing clamped per location, radial wipe ±9 f); Props.tsx (horse, flames/campfire, instanced snow, gavel, shovel, quilt).
- **Do differently next time:** size the camera distance from the character height on the first pass (dist ≈ 2.2 × the framed height); plan prop heights for the 2.3 m cast before blocking (block 0.85 m, raised sticks 2.5 m); for long (~60 s) narrations pick the faster voice first.
- **Promoted to root LEARNINGS.md:** multi-location wipes for long stories; camera distance vs cast height; pkill self-match.


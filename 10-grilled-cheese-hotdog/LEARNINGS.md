# 10-grilled-cheese-hotdog — learnings

## Journal
- 2026-11-30 — user — "use this video and i want to create a my one for my channel … use user video quality and sound effects and video angles … upload into youtube shorts and it should be reach for audience quickly" → reference measured (28.1 s, 720×1280, 75 words at 2.7 w/s, 4 cuts but mostly 14 s / 10 s continuous drifting shots with roll, dense sizzle/knife/grater foley, no hook/drop/reactions). User picked "Cartoon cast" (09 style) for the look.
- 2026-11-30 — analysis — `~/.venv-analysis` has opencv (system python3 doesn't) → `~/.venv-analysis/bin/python -I scripts/analyze-reference.py …`; 28 s took < 1 min with OpenCL.
- 2026-11-30 — voice — Liam v3 hook with "..." ran 5.1 s; without ellipses still 4.3 s ([excited] read stretches the comma) → kept. All 11 takes word-perfect on STT (m2 "Mmm" heard as "Mm", same word). Total 37.3 s.
- 2026-11-30 — audio — music (40 s, 122 BPM) steady −13.5 dB RMS 4–38 s, no early fade. Second bed = griddle sizzle loop (RMS −34) automated from the "throw it on the griddle" cue. The drop under Mira's line lasts 4.7 s (wait → over) → riser resampled 0.72× (≈ 4.2 s) so it spans the whole drop. Limiter ceiling −1.7 gave −0.97 dBTP → −2.0 → mix −14.11 LUFS / −1.44 dBTP, voice +11.1 dB over music at music −25.6 dB. check-sync: turn/toast read "none" (masked by riser/boom), crispy −2 (under the hook hit), bite −3 (soft pre-crunch) — detector artefacts.

## Retro
(fill in when the short ships — templates/retro.md)

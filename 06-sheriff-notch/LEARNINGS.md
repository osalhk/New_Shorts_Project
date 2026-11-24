# 06-sheriff-notch — learnings

## Journal
- 2026-11-24 — user — "use the story in this video and try make the exact same video using characters in the coin toss video" → reference analysed (65 s, 3 cuts, 175 words at 2.7 w/s). User chose: own-words retelling (not word for word), full ~60 s, glides + soft transitions, Jo = farmer, Rafi = sheriff.
- 2026-11-24 — voice — Callum read 182 words in 91–99 s (≈2 w/s, even with no tags and no paragraph breaks); blank-line paragraphs in v3 text add ~1 s pauses each → story shorts that need ~2.7 w/s use Chris (173 words → 61.5 s, word-perfect).
- 2026-11-24 — tooling — no pip/venv on this laptop (python3.13 without ensurepip) → `uv venv ~/.venv-analysis` + `uv pip install opencv-python-headless numpy pillow`.
- 2026-11-24 — audio — music API 429 system_busy on the first try; a retry worked. The generated folk track has an ~8 s quiet intro (−27 vs −17 dBFS) → mix starts it 7.5 s in; its own fade (~68 s) lands on our outro. Mix −14.07 LUFS / −1.23 dBTP, voice 11.0 dB over music.
- 2026-11-24 — cues — `norm` now keeps digits so "1834" is addressable; count `the`/`a` occurrences with a script instead of by eye (5 caption anchors were wrong on the first pass).

## Retro
(after ship)

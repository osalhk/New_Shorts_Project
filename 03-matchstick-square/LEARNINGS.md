# 03-matchstick-square — learnings

## Journal
- 2026-11-18 — reference — the user supplied a frame-sampled breakdown of a matchstick-puzzle reel (`docs/reference-transcript.md`). It had ~40 jump cuts in 28 s and repeated, out-of-order caption fragments, so it could not be used as a story. We kept only the puzzle (plus → square; slide the bottom match one width to open a tiny centre square) and rebuilt it under LEARNINGS: continuous space, phrase captions, mechanism in a slow macro.
- 2026-11-18 — voice — Callum (puzzle = mystery/trick rule), 2 takes (stability 0.5 / 0.4): 32.2 s vs 31.8 s. Both were word-perfect by ElevenLabs scribe_v1 STT, which is a cheap check on v3 takes before building on them. Picked take 1.
- 2026-11-18 — mix — swells/risers must END on their word: added `endAt` to `place()`. Long continuous foley (the scrape) gets `until` = time to the next cue + fade, so it stops when the motion stops. The soft-onset scrape reads −3 f in check-sync (acceptable: it starts on the motion's anticipation frame).
- 2026-11-18 — mix — music at −26 dB gave a 9.9 dB voice gap; −28 dB → 11.9 dB (target ~12).

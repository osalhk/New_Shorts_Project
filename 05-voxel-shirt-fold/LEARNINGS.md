# 05-voxel-shirt-fold — learnings

## Journal
- 2026-11-23 — reference — user's reel = real-hands 2-second shirt fold (32 s); STT: "Lay your shirt flat and imagine a line across the middle… lay the loose sleeve down first and set the shirt over the sleeve so it forms a neat rectangle in two seconds."
- 2026-11-23 — user — "objects, hand or any solid materials cannot go through any solid materials… make these minecraft items into more real ones, but they should be minecraft" + chose "Voxel world, shader-real" → bend-fold cloth with radius > stack, hands driven by cloth anchors, check-collisions.ts gate.
- 2026-11-23 — user — "try to lower tokens" → fewer file dumps, compact code, fewer status messages.
- 2026-11-23 — voice — Liam take 1/2 both word-perfect by STT (31.0 / 31.1 s); "cross..." ellipsis stretched the word to 0.9 s → pinch cue on word start +0.15 s, not end.
- 2026-11-23 — cues — "mid-air" normalises to `midair`; "down" occurs earlier ("down to the hem") → count occ across the whole script.
- 2026-11-23 — audio — music API 429 system_busy again; 30 s retry loop worked. Soft fabric foley reads −2/−3 f in check-sync (quiet rustle pre-onset), same as 03's scrape. Music −26 dB → 12.5 dB voice gap; mix −14.1 LUFS / −1.2 dBTP.

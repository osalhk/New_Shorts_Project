# 08-onion-tears — learnings

## Journal
- 2026-11-28 — user — "i want to short this video's run time into the 30-40 s , and enhanced the video and the sound quality of this video more and more" (WhatsApp copy of the 60 s cartoon-explainer ep 04, 720×1280 25 fps ~430 kbps, burned-in captions) → found the source project on disk; offered rebuild vs MP4-only. User chose "Rebuild + new voices" and the "joke arc" cut (lines 1, 3, 5, 6, 7, 8, 12).
- 2026-11-28 — tooling — bundled ffmpeg has no denoise/sharpen/EQ filters (only scale/crop/loudnorm/atempo…), so "enhancing" a compressed MP4 in place has a low ceiling → re-render from source whenever the project exists.
- 2026-11-28 — script — dropping line 4 left Mira's "Were you crying before you cut it?" unanswered → added a 0.5 s Niko "[indignant] No!" (stability 0); cut "I was making dinner." so the short opens on the hook.
- 2026-11-28 — ElevenLabs — `mp3_44100_192` is Creator-tier only (403 output_format_not_allowed) → use `mp3_44100_128`.
- 2026-11-28 — voice — per-line v3 takes (Liam/Sarah/Callum) all word-perfect by STT except "onion's" heard as "onion" (inaudible, kept). `[crying]` added ~1.2 s of sobbing before Niko's first word → used as the audible hook (hit on the sob). 8 lines + gaps = 34.27 s.
- 2026-11-28 — audio — music RMS steady −16…−18 dB to ~37.5 s (no early fade, no offset); ambience −44 dB RMS as generated. Mix −14.21 LUFS / −1.59 dBTP, voice 11.0 dB over music. check-sync flags boom +2 f (riser ending on the same frame raises the floor; file onset is sample 0 → placed exactly), drip "none" (under the boom tail), waft/slide early (gradual attacks) — by ear.
- 2026-11-28 — user — audio mix: replied "no", clarified as "No changes — approved" → blocking preview. (A bare "no" to "does it work, or changes?" is ambiguous — ask.)
- 2026-11-28 — picture — source = 7 separate 5 s / 50 fps scenes with hard cuts → `build.ts` time-scales each scene onto its new span (keys can sit on a spoken word via `ev`), builds ONE camera path (20 f eased glide at each scene change + Gaussian σ 4 f) and ONE track per character (same-frame keys merged so blends start from the real previous pose; turns held then eased over 10 f). Diagram beats (cell cut, irritant tag, arrow, tear) keyed to the words, not source frames.
- 2026-11-28 — props — source SUSPECT card sat in the onion's slide path (s12) and the review card overlapped the board corner → moved both (no-interpenetration rule).
- 2026-11-28 — picture — consecutive diagram cards faded out then in → a ~14 f empty dip at 13.6 s in the first half-res render → cross-fade the outgoing card (frozen at its end) under the incoming one. Half-res render 1028 f ≈ 3 min at concurrency 1.
- 2026-11-28 — user — "shall we the characters more fair in skin colors" → castNiko skin #9a6240 → #f6bb90 (shade #de9c72), castMira #6f4127 → #fbbd9c (#e3a17f) in this short's Character.tsx. First pass (#e9b892/#f2c9a8) read grey-green under the set's teal fill, esp. Mira on the teal side → warmer/pinker values + a soft warm front fill (0.7, #ffd8bc) and teal fill 0.9 → 0.6 in Apartment.tsx. Light skin needs warm light: check faces on both sides of the set.
- 2026-11-28 — user — "okay" to the fair-skin blocking preview → final full-res render + .srt.

## Retro
## Retro — v1 final, 2026-11-28

- **What the user approved / praised** (quotes): rebuild + new voices and the joke-arc cut (chosen up front); audio mix — "No changes — approved"; fair-skin blocking — "okay".
- **What the user changed**: one request — "shall we the characters more fair in skin colors" (1 round).
- **What cost the most time**: porting a scene-per-shot source into one continuous scene (`build.ts`: time-scaling, camera glides, merged character tracks); getting light skin to read as skin under the teal fill (2 tries + light change).
- **Measured numbers worth keeping**: 60 s → 34.27 s by dropping 5 of 12 lines + one 0.5 s reaction line; 8 per-line v3 takes, 7/8 word-perfect first time (8th: inaudible possessive); mix −14.21 LUFS / −1.59 dBTP, voice +11.0 dB over music; half-res render 1028 f ≈ 3 min at concurrency 1.
- **Reusable code produced**: `src/episodes/onion/build.ts` (source scenes → one continuous camera + character tracks, keys on spoken words via `ev`), per-line multi-speaker `tts.ts` / `stt-check.ts` / `build-timeline.ts` (lines placed by measured sound extent + gap), diagram card cross-fade.
- **Do differently next time:** when asked to "enhance" an existing video, look for its source project first (it was on disk) — rebuilding beats filtering a WhatsApp copy; check light skin tones under every light in the set before the first render.
- **Promoted to root LEARNINGS.md:** 9 (mp3_44100_192 tier), 15l (light skin needs warm fill), 18d (re-cuts: rebuild from source, one continuous scene, multi-speaker per-line takes), 18e (ambiguous "no").

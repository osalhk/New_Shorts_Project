# 08-onion-tears — learnings

## Journal
- 2026-11-28 — user — "i want to short this video's run time into the 30-40 s , and enhanced the video and the sound quality of this video more and more" (WhatsApp copy of the 60 s cartoon-explainer ep 04, 720×1280 25 fps ~430 kbps, burned-in captions) → found the source project on disk; offered rebuild vs MP4-only. User chose "Rebuild + new voices" and the "joke arc" cut (lines 1, 3, 5, 6, 7, 8, 12).
- 2026-11-28 — tooling — bundled ffmpeg has no denoise/sharpen/EQ filters (only scale/crop/loudnorm/atempo…), so "enhancing" a compressed MP4 in place has a low ceiling → re-render from source whenever the project exists.
- 2026-11-28 — script — dropping line 4 left Mira's "Were you crying before you cut it?" unanswered → added a 0.5 s Niko "[indignant] No!" (stability 0); cut "I was making dinner." so the short opens on the hook.
- 2026-11-28 — ElevenLabs — `mp3_44100_192` is Creator-tier only (403 output_format_not_allowed) → use `mp3_44100_128`.
- 2026-11-28 — voice — per-line v3 takes (Liam/Sarah/Callum) all word-perfect by STT except "onion's" heard as "onion" (inaudible, kept). `[crying]` added ~1.2 s of sobbing before Niko's first word → used as the audible hook (hit on the sob). 8 lines + gaps = 34.27 s.
- 2026-11-28 — audio — music RMS steady −16…−18 dB to ~37.5 s (no early fade, no offset); ambience −44 dB RMS as generated. Mix −14.21 LUFS / −1.59 dBTP, voice 11.0 dB over music. check-sync flags boom +2 f (riser ending on the same frame raises the floor; file onset is sample 0 → placed exactly), drip "none" (under the boom tail), waft/slide early (gradual attacks) — by ear.

## Retro

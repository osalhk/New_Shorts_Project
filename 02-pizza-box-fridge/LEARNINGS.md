# 02-pizza-box-fridge — learnings

## Journal
- 2026-11-17 — reference — analysed the reference reel (ElevenLabs scribe_v1 STT for words+times, 1/3 fps grids): 18 s, ~9 cuts, 1–3 word captions, no hook/payoff → rebuilt per LEARNINGS (continuous space, phrase captions, hook + resolve).
- 2026-11-17 — user — chose 3D cartoon, ~25–30 s; for voice/music: "use the appropriate music used from the elevenlabs" → Callum v3 + ElevenLabs music (kitchen-hack bed).
- 2026-11-17 — voice — first script with many ellipses = 32.5 s of speech (6 s of pauses); cutting words (not speed) got 26.8 s.
- 2026-11-17 — sfx — ElevenLabs sound-generation rejects duration < 0.5 s (400 invalid_generation_settings); music API returned 429 "system_busy" → retry with 30 s backoff worked.
- 2026-11-17 — cues — "in"/"and"/"make" repeat in the script: always count occurrences (occ) across the whole narration, and keep cue order monotonic (a fridge-open cue landed after the slide → moved the fridge to be open from the hook).
- 2026-11-17 — bootstrap — `cp -al ../01-coin-toss/node_modules` (hard links) avoids a 1.3 GB copy on a nearly full disk.

## Retro
- (fill when approved)

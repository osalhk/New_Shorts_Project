---
name: sound-design
description: Use when making or fixing the sound of a short — narration takes, hooks, character reaction vocals, ElevenLabs SFX/music prompts, layering, levels, energy arc (drops, risers, booms), placement on cue words, ducking, mastering and sync checks. Recipe approved by the user on 04-shirt-fold v2 ("now sound is looking good"); reference implementation in 04-shirt-fold/scripts/audio/.
version: 1.0.0
---

# Sound that keeps people watching

The user's verdict on 04 v1 (calm VO + soft bed + light foley) was "boring vibe". v2 was approved. The difference is the **energy arc** and the **layers**, not the narrator. Code: `04-shirt-fold/scripts/audio/` (`tts.ts`, `stt-check.ts`, `splice-hook.ts`, `gen-sfx.ts`, `gen-reactions.ts`, `build-timeline.ts`, `mix.ts`, `check-sync.ts`, `ff.ts`).

## 1. Layers (every short has all of them)
| Layer | What | Source |
|---|---|---|
| Narrator | life hack → Liam, mystery → Callum (choose yourself) | v3 `/with-timestamps` |
| Hook line | a 2–3 s spoken hook *before* the first instruction ("Stop folding shirts the slow way! Watch this…") | `splice-hook.ts` (prepends to an approved take) |
| Character reactions | "Hmm?", "Huh?", "Wait… what?", "Whoa!" in a **second voice** (Chris) | v3 TTS with `[confused]`, `[surprised]`, `[amazed] [excited]` |
| Music | upbeat, consistent groove (04: 120 BPM, punchy drums, claps, slap bass, plucky synth hook) | `/v1/music`, `force_instrumental`, ~10% longer than the picture |
| Action foley | every contact: grab, pinch, drop, flap, pat (close-up "ASMR" prompts) | `eleven_text_to_sound_v2` |
| Motion | a whoosh on every big camera glide | sound generation |
| Excitement | hook hit, stopwatch tick, rewind zip, riser, boom, sparkle, success ding, digital beeps | sound generation |
| Room | a quiet ambience loop at RMS −44 dBFS | sound generation (`loop: true`) |

## 2. The energy arc (what made it "exciting")
1. **Hook (0–3.5 s):** music enters at full (gain 1.15) with a punchy hit on the first word. A stopwatch tick sits under "Watch this…" and a rewind zip lands on the hook→tutorial cut.
2. **Setup:** a steady drive (gain 0.9–0.95), foley on every action, a whoosh on each glide, a soft sparkle on each overlay.
3. **Confusion beat right before the reveal** ("Wait… what?"):
   - the **music drops out**: gain → 0.22 and lowpass → 500 Hz within 0.25 s;
   - a **riser builds** through the pause;
   - the confused reaction vocal sits on top of it.
4. **Reveal:** the riser **ends exactly** on a **boom**, and the music snaps back to full (1.25) on the same frame. A sparkle and "Whoa!" follow on the payoff word.
5. **Payoff + outro:** a success ding, then the music swells to 1.3 on the last line and fades in the final second.

## 3. Placement rules
- Every sound is a **cue on a word** in `script.ts` (`{name, word, occ, at, offset, sfx}`). No typed times. Change the voice → rebuild → everything follows.
- **Contact sounds land on the word that ENDS the action** ("…edge" for a grab, "…flat" for the drop), with offset −0.05 to −0.12 s.
- **Swells end on their target:** `place(id, t, dB, { endAt: true })`.
- **Reactions only go in measured narration pauses ≥ 0.3 s** (list them from `timeline.json` word gaps). Cap each with `until` + `fadeOut` so it ends before the narrator returns: hmm 0.42 s, huh 0.62 s, wait 1.0 s, whoa 0.66 s. Sync a matching face key and a look to camera on the same frame.
- **Camera whooshes start 0.22 s before** the glide's cue and alternate pan ±0.35.
- Pan small hand sounds toward the hand's side (±0.15–0.25), and reactions slightly off-centre (0.12).
- **Foley follows the whole motion, not just the contact** (05): a continuous close-up layer (palms smoothing, a carried strip fluttering, cloth dragging over wood, a hanging sway, a lowering swish) 4–6 dB under the one-shots, capped with `until` + `fadeOut` so it stops when the motion stops. Add tiny details 8–10 dB under: fingertip taps just before a pinch, a fabric snap, a table creak on a lean/pat.
- **Fewer, better whooshes:** pick the 5–6 biggest glides at −20…−21 and nudge each so no narration word starts within ±0.1 s of it (05 `camW`).

## 4. Levels that were approved (peak dBFS before mastering; voice normalised to −3 dBFS peak)
| Sound | dB | Sound | dB |
|---|---|---|---|
| hook hit, boom | −7 | reactions (hmm/huh/wait/whoa) | −10 … −8 |
| rewind zip | −11 | riser (endAt the boom) | −11 |
| flap / drop / flop / ding | −14 … −15 | sparkle | −14 |
| tick | −16 | grab / grip / pinch | −17 |
| cross / pat / sleeve touch | −18 … −20 | camera whoosh | −19 |
| overlay shimmers (outline, line draw, dot) | −21 … −22 | ambience | RMS −44 |
Music base: RMS −25.5 dBFS, ducked −9 dB under the speech mask (attack 40 ms, release 350 ms). Target **voice ≈ 11 dB over music** under speech; 10 dB read as too hot, 13.8 dB was the "boring" v1.
Master: −14 LUFS, ≤ −1 dBTP (TypeScript lookahead limiter + ffmpeg `loudnorm` measurement only). 04 v2: −14.08 LUFS / −1.43 dBTP.

## 5. ElevenLabs facts (measured)
- **Concurrency: 3 requests.** A 4th returns 429 `concurrent_limit_exceeded`. Run SFX with 2 workers + music, and reactions sequentially.
- `sound-generation` rejects `duration_seconds` < 0.5.
- v3 ignores `speed`, so change the text to change length. The "…" pauses add a lot (04: 36.1 s vs the reference's 31.4 s for the same words).
- **Verify every take with STT** (`stt-check.ts`, scribe_v1, LCS word diff) before building on it.
- **Keep an approved take; don't regenerate it.** To add a line, generate only that line with the same voice and settings and splice it (`splice-hook.ts`): trim at the last character's end + 0.12 s, add a 0.18 s gap, concatenate, merge the alignment with the time shift, then STT the result. The user had approved the voice ("this sounds good"), and a new take would have changed it.
- Reaction vocals: STT them too and retry on a mismatch (05: a "Hmm?" came back as Japanese "うん？"). Stability 0.0 gives the most expressive delivery. Prompts: `[confused] Hmm?` · `[confused] [surprised] Huh?` · `[confused] Wait... what?` · `[amazed] [excited] Whoa!`.

## 6. Prompts that worked (04)
- Music: "Upbeat, energetic and fun instrumental for a viral TikTok life hack video. Punchy drums with claps, funky slap bass, bright plucky synth hook, playful percussion, confident groove that keeps driving, exciting and catchy, 120 BPM, G major, no vocals, consistent energy all the way through so it can sit under a voice over"
  - "Consistent energy" matters: the mix does the arc, so the track must not have its own drops.
  - **Generated music can fade out early** even when the file is long enough (05: a 37 s track faded from ~31.5 s). Check its RMS across the full picture length; if it fades, re-splice a whole number of bars earlier with a 0.3 s crossfade (05 `mix.ts`).
- Room bed (05): "Sunny afternoon indoor room ambience recorded near an open window: steady warm room tone, songbirds chirping in the garden outside, a soft breeze moving through tree leaves, faint distant suburban neighbourhood sounds, peaceful, continuous, no music, no voices" (22 s, loop). Words like "quiet / very faint" gave a near-silent file (RMS −72) — measure every bed before use. Layer two loops of different length so the bed never audibly repeats.
- Hook hit: "Punchy modern trailer impact with a fast whoosh in, deep sub drop and bright snare crack, viral short video intro hit" (1.2 s).
- Riser: "Exciting rising synth riser with building white noise sweep and accelerating drum roll, tension build up before a drop" (3.0 s).
- Boom: "Big satisfying cinematic boom impact with a whoosh and sparkly shimmer tail, magic reveal moment, energetic" (1.6 s).
- Whoosh: "Fast clean camera whoosh swish pass by, smooth air movement, modern video transition" (0.6 s).
- Foley: describe the object, the action and the distance: "A hand grabbing the bottom hem of a cotton t-shirt, quick soft fabric rustle with a light tug, close up, ASMR".

## 7. Tooling notes
- There is no system ffmpeg on the Windows PC. `scripts/audio/ff.ts` finds Remotion's bundled ffmpeg for any OS. It has no `silenceremove`/`alimiter`/`scale`, so do DSP in TypeScript, and align SFX by the measured onset (25% of peak) instead of trimming.
- `check-sync.ts` measures the summed SFX stem. Overlapping layers (a whoosh 0.22 s early, a sound under a louder neighbour) show as −2/−3 f or "none". Judge those by ear. The key moments (riser→boom, reactions, hits) must read 0 f.
- Milestone: send an mp3 of the mix (`public/<ep>/mix-preview.mp3`) for approval before polishing the picture.

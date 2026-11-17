# Coin-toss Short: journey and learnings

A record of how the coin-toss YouTube Short was built, what failed, and what to reuse next time. It covers v1 (rejected) through v2 (the shipped 3D-cartoon version).

**Final v2 spec:** 1080×1920, 30 fps, **1238 frames (41.27 s)**. Voice is `take4-callum`. There are no cuts: it is one café-table scene. Audio is mastered to −14 LUFS / ≤ −1 dBTP. Composition `CoinToss` in `src/Root.tsx`.

**Spine of the story:** a real flip turns the coin over. The fake one only wobbles, so gold stays up the whole time.

---

## Top 15 learnings

1. **Viewers must always understand the space.** v1 had 11 hard cuts in 23 s and was rejected as stressful and unclear. v2 is one continuous scene with eased camera glides and holds of at least 0.8 s on key information. Viewers could follow it.
2. **Show the mechanism directly.** v1 hinted at the trick with abstract overlays. v2 shows a slow-motion side-by-side: a ghost real flip that lands silver, then the actual wobble that stays gold.
3. **Never guess word timings.** ElevenLabs `/with-timestamps` returns per-character alignment, so no Whisper pass and no letter-weight spreading are needed. Guessed timings (v1) cause visible audio/picture drift.
4. **One source of truth.** Cues reference *words* in `script.ts`, never times. `build-timeline.ts` resolves them into `timeline.json`. Picture, SFX, captions, music automation and lip-sync all read that file. If the voice changes, rebuild, and everything follows.
5. **Captions: one phrase per sentence, held ≥ 1 s (target 1.5 s).** Use active-word highlight and a few gold keywords. Flashing 1–3-word chunks every ~0.6 s (v1) is exhausting.
6. **The tone is curious and serious, not comedic.** The user rejected plucks, bonks, marimba, laughs and "ooh" walla as "funny". A D-minor investigation underscore and cinematic hits were approved. v3 audio tags (`[curious]`, `[whispers]`, …) set the voice tone.
7. **ElevenLabs v3 ignores `speed`.** On Callum, speed 1.1 gave 36.5 s and 1.2 gave 37.8 s, both *longer* than the 35.4 s default. To change length, edit the text.
8. **v3 has no `previous_text`.** To replace one line with matching prosody, generate it after the preceding sentence as spoken context, cut the context off, and splice the result onto the approved take (`splice-ending.ts`).
9. **9:16 is narrow.** Horizontal FOV is only ~56% of vertical, so two-shots and face shots framed by vertical-FOV intuition come out far too tight. Pull back or choose a more frontal azimuth.
10. **Hands read badly end-on.** Looking along the fingers turns them into tubes. Shoot from the thumb side, slightly above.
11. **Check the camera elevation against the physics.** In the slow-mo, a camera below the coin's apex showed the silver underside of a "gold-always-up" wobble and contradicted the story. The fix was wobble tilt 0.35 rad (~20°) and camera elevation ≥ 30°.
12. **Automate continuity checks.** `check-continuity.ts` flags per-frame pose, coin or wrist jumps outside physical flight. It found pops at segment boundaries that were hard to see in scrubbing.
13. **Verify audio sync numerically.** `check-sync.ts` confirms every SFX onset is within ±1 frame of its cue, the pre-reveal silence is truly silent, and the voice-to-music gap is about 12 dB.
14. **The bundled ffmpeg is minimal.** It has no `alimiter`, `fps` or `scale` filters. Do DSP (EQ, compression, limiter, ducking) in TypeScript and use ffmpeg only for decode and `loudnorm` measurement.
15. **GPU rendering needed env tricks, and it is latency-bound.** Forcing the NVIDIA EGL vendor plus Chrome for Testing plus `--gl=angle` took renders from 0.54 to 2.1 fps. Adding concurrency or processes does not help; only scene-level optimisation will.

---

## Timeline of the project

| Phase | Outcome | Key artefacts |
|---|---|---|
| v1 | Rejected ("no viral potential") | `production/archive/coin-toss-v1/` |
| Planning | Three parallel planners merged into one plan | `docs/coin-toss-v2-plan.md` |
| Voice | 8 takes; Callum chosen; tone re-take; ending splice | `scripts/coin/elevenlabs-tts.ts`, `splice-ending.ts`, `public/coin-toss/takes/` |
| Sound | 18 SFX + 45 s music; comedic set replaced by cinematic | `scripts/coin/gen-sfx.ts`, `mix.ts`, `check-sync.ts` |
| Sync | Word-referenced cues compiled to frames | `src/episodes/coin-toss/script.ts`, `scripts/coin/build-timeline.ts`, `timeline.json` |
| Picture v2 | One trick clock, one camera path, no cuts | `src/episodes/coin-toss/{CoinToss.tsx,trick.ts,Coin.tsx,CafeSet.tsx}` |
| Rendering | GPU path working, 3.9× faster | `remotion.config.ts`, `scripts/render-bench.sh` |

---

## 1. v1: what went wrong

v1 is archived in `production/archive/coin-toss-v1/` (`CoinToss.tsx.txt`, `coin-audio.ts.txt`, `timing.json`). It was 690 frames (23 s), with 11 entries in its `SHOTS` table.

- **Cut grammar:** a hard cut on every shot change, plus a 6% camera punch-in (`punch = 1 - 0.06 * …`) and a synthetic whoosh on every cut.
- **Disconnected space:** a disembodied macro hand, separate character face shots and an eyeball macro. Viewers could not tell who held the coin or where they were.
- **The trick was never shown.** The difference between a wobble and a real flip was implied by overlays, never demonstrated.
- **Timings were guessed.** `coin-audio.ts` took hand-typed segments, refined their edges by voice activity, then spread words inside each segment by letter count (+1.5 weight). Words drifted against the picture.
- **Captions:** 1–3-word chunks with a scale pop, roughly every 0.6 s.
- **User verdict:** "no viral potential". Viewers can't follow and feel stressed.

## 2. Planning

Three planning agents worked in parallel:
- script and retention
- camera and staging
- audio sync

Their output was merged into `docs/coin-toss-v2-plan.md`, which includes a v1-problem → v2-fix table and a beat table B1–B8.

Decisions the user locked in:
- one continuous scene: Rafi tosses for Jo at a café table, with eased glides and no cuts
- a new ElevenLabs take
- target length ~25–30 s, later relaxed to ~35–40 s (the final is 41.3 s)

**Learning:** splitting planning by discipline and then merging worked well. Each plan was deep, and the merge exposed conflicts early, such as captions colliding with the coin's flight path. The answer was to move captions to the top during the launch.

## 3. Voice (ElevenLabs v3)

Generate with `npx tsx scripts/coin/elevenlabs-tts.ts <voiceId> <takeName> [speed]`. The script:
- reads the key from gitignored `.env`
- calls `/v1/text-to-speech/{voice}/with-timestamps` with `eleven_v3`, stability 0.5 and similarity 0.75
- writes `<take>.mp3` and `<take>.align.json` (character alignment)

| Take | Length | Notes |
|---|---|---|
| take2-chris | 28.09 s | Fast, fit the original target |
| take2-will | 38.89 s | |
| take2-callum | 35.37 s | **User's preferred voice** (Callum, `N2lVS1w4EtoT3dr4eOWO`) |
| take2-callum-s110 / s120 | 36.49 / 37.77 s | `speed` 1.1/1.2 came out **longer**, so speed is unreliable on v3 |
| take3-callum-a / -b | 38.25 / 40.01 s | Re-take with v3 audio tags for a curious/serious tone; **-a approved** |
| take4-callum | 39.66 s | take3-a with a spliced complete ending |

**Audio tags used:** `[curious]`, `[intrigued]`, `[serious]`, `[mysteriously]`, `[whispers]`, `[softly]`, `[knowingly]`. The alignment includes the tag characters, so `build-timeline.ts` skips anything inside `[...]` when building words.

**The ending.** The loop line "…which is exactly why—" felt cut off. The user chose a complete line: "Jo calls tails again… and loses. [softly] Every single time." The splice works like this:
1. `splice-ending.ts` generates "Catch it… still gold." followed by the new line, so the voice has context.
2. It keeps audio from the `[knowingly]` tag onward.
3. It cuts the base take 60 ms before its old last line.
4. It concatenates the two with an 8 ms fade-in at the seam.
5. It rebases the tail's character timestamps.

The output is a normal take (`take4-callum.wav` + `.align.json`), so the rest of the pipeline is unchanged.

**Limits:** the account allows 4 concurrent requests. Scripts use 3 workers.

## 4. Sound design and mix

**Generation** (`npx tsx scripts/coin/gen-sfx.ts [ids…]`; it skips files that already exist, so delete a file to regenerate it):
- 18 sound-generation clips (`eleven_text_to_sound_v2`), including a 16 s looping café `ambience`. Clips are converted to 48 kHz WAV in `public/coin-toss/sfx/`.
- Music from `/v1/music` (`music_length_ms: 45000`, instrumental). This API worked on the current plan. Music was regenerated at 45 s once the video grew to 41.3 s, because it must outlast the picture.
- After the "funny" feedback, the comedic SFX were re-prompted as cinematic sounds. The IDs stayed for compatibility: `ding` is now a deep clock tick, `bonk` a low dissonant thud, and `sting` a deep boom with a metallic tail. `ooh` and `laugh` are no longer cued.
- The music prompt became a "mysterious, curious … investigation" underscore at 90 BPM in D minor, "not comedic, not playful".

**Mix** (`npx tsx scripts/coin/mix.ts`), all in TypeScript DSP. It reads only `timeline.json`.

| Bus | Processing |
|---|---|
| Voice | 80 Hz HPF → +2 dB peak at 3.2 kHz → 3:1 compressor (5 ms / 90 ms) → tiny comb/allpass room (~0.35 s, wet −19 dB) → peak −3 dBFS |
| Ambience | Crossfaded loop at RMS −41 dBFS; dips to 0.45× from "slow" until the catch |
| Music | RMS −27 dBFS base; ducks 9 dB under a speech mask built from aligned words (−80 ms / +120 ms, 40 ms attack, 350 ms release). Gain arc and 2-pole lowpass automation follow below. |
| SFX | Each file's onset (first sample above 25% of peak) is placed exactly on its cue's contact frame, with a per-ID level table |
| Master | Measure premix with ffmpeg `loudnorm` → gain to −14 LUFS → TS lookahead limiter (5 ms lookahead, 60 ms release, −1.3 dBFS ceiling on a 4× oversampled peak estimate) → `public/coin-toss/mix.wav` |

The music arc:
1. full level at the start
2. at the snap, drops to 0.62× with a 1.4 kHz lowpass (the rhythm falls away)
3. in slow motion, 0.42× with a 650 Hz lowpass (filtered)
4. at `musicCut`, **silence** before the catch
5. at `reveal`, full return
6. swell after the final line, then resolve and fade

Some sounds are placed by hand from events rather than cues:
- the launch stack: flick, ring and swish
- 4 slowed `flipWhoosh` sounds, one per ghost-coin revolution
- a slowed shimmer under the wobble
- a flick + ring at the loop seam, with the ring tail also placed at t = −0.09 s so it carries into frame 0
- a soft outro sting

**Verify** with `npx tsx scripts/coin/check-sync.ts`. It checks that every SFX onset is within ±1 frame of its cue, that the music is silent between `musicCut` and `reveal`, and that the voice-over-music gap is ~12 dB under speech. The user also listened to the audio-only mix before picture work went far.

## 5. Single source of truth: script → timeline

`src/episodes/coin-toss/script.ts` holds:
- `TAKE`, `OUTRO` (1.6 s of music after the last word)
- `FLIGHT` (`tau0` 0.12, `tauL` 0.51)
- `CUES`: `{name, word, occ, at, offset, lead, sfx}`
- `PAGES` (caption phrases and gold keywords)

`npx tsx scripts/coin/build-timeline.ts` then:
1. Turns character alignment into words, skipping audio tags.
2. Runs an **onset check**: after pauses of 0.12 s or more, it measures where energy actually rises. It applies a global shift only if at least 6 onsets were measured, their IQR is under 30 ms, and the median is over 15 ms. Breaths and whispers made per-word snapping unreliable, so the shift is all-or-nothing. On take4 it applies no shift (`voShift: 0`).
3. Resolves each cue to `{t, contact, anticip}`. `anticip = contact − lead` frames: physical actions lead by 3–5 frames, and their sound lands on contact.
4. Sets **`hookCatch` from physics**, not from a word: `tauL − tau0` = 0.39 s → frame 12. The coin is already airborne at frame 0, which is the loop seam. `loopPop` is placed so the last frame matches frame 0.
5. Builds caption pages, warns if any is held under 1 s, and builds a per-frame lip envelope (one frame early).
6. Sets `durationInFrames` = last word end + OUTRO. `Root.tsx` reads this value.

Final key events (frame numbers):

| Event | Frame |
|---|---|
| hookCatch | 12 |
| snap (launch) | 477 |
| slow (rewind) | 634 |
| ghostLand (silver) | 729 |
| wobbleLabel | 789 |
| musicCut | 888 |
| catch | 905 |
| reveal ("still gold") | 948 |
| finalHit | 1194 |
| loopPop | 1234 / 1238 |

## 6. Picture v2

Files:
- in `src/episodes/coin-toss/`: `CoinToss.tsx` (stage, camera, overlays, captions), `trick.ts` (all motion), `Coin.tsx`, `CafeSet.tsx`
- shared: `src/lib/anim.ts` (`sampleOrbit`), `src/three/Character.tsx` (`hideHands`), `src/huhly/MacroHand.tsx` (Rafi skin, glow highlight)

**One trick clock.** `sceneAt(t)` in `trick.ts` maps video time to a trick time τ, and τ drives the coin, the ghost coin and the hand together. Each segment is a remap of τ:
- real speed
- rewind (τ runs backwards from palm to finger, with desaturation)
- ghost real flip at 0.26×
- slowed wobble at about 0.06× until just before the catch, then real speed again

Two rules keep the physics honest:
- **Launch speed is solved** so the coin lands in the palm exactly at τ = `tauL`.
- **Wobble** uses a constant tilt (0.35 rad), 11 Hz precession and torque-free body spin, so gold never faces down. **Real flip** is 3.5 turns about Rafi's lateral axis and lands silver.

Picture fixes, roughly in the order they were found:

| Problem | Fix |
|---|---|
| Two-shots and faces too tight in 9:16 | Horizontal FOV ≈ 56% of vertical, so wide shots now sit at dist 3.6–3.7 with fov 35–36 |
| Hand looked like tubes | Grip camera on the thumb side (az −30, el 38 → 58–62 when craning up) |
| Thumb couldn't reach the coin | Solved the thumb pin numerically (a throwaway `_thumb` search over pose angles) and moved the coin rest point (`REST_N`) to where the thumb tip lands |
| Silver showed during the slow-mo wobble | Wobble tilt reduced to ~20°; analysis camera at el 34–35 (≥ 30°, above the apex) |
| Rafi's torso cluttered the analysis | Radial "spotlight" dim around the coins from "slow" until the catch |
| Captions over the coin | Captions at the top from `povGlide` to `rewindEnd`, otherwise at the bottom |
| Pose pops at segment boundaries | `npx tsx scripts/coin/check-continuity.ts` flags coin, pose or wrist deltas outside flight |
| Rafi and Jo identities mixed up | Read `LOOKS` in `Character.tsx` before writing staging; never trust memory for which ID looks like what |

The camera is a single list of `sampleOrbit` keys (target, azimuth, elevation, distance, fov, eased between keys), and every key time is an `E("cue")`. The shot list is HOOK → WIDE → GRIP → FACE_UP → Jo POV → ANALYSIS → PALM_TOP → JO_REACT → HOOK. A `debugCam` prop lets you tune a single frame in Studio.

**Discrepancies vs the v2 plan:** the plan's numbers were early estimates; trust the code.
- Wobble tilt is 0.35 rad in code (plan: 0.6).
- Characters sit at x = ±0.5 (plan: ±0.42).
- Slow-mo rates are 0.26× and 0.06× (plan: 0.2× and 0.12×).
- Music ducks 9 dB (plan and code comment: 7 dB).
- The ending no longer loops on "which is exactly why—". The visual loop seam is still there.

## 7. Rendering

- **Problem:** software `swangle` rendered at **0.54 fps**, so a full 1238-frame render took ~38 min.
- **Root cause:** user `osal` is not in the `render`/`video` groups, so Mesa can't open `/dev/dri`. The NVIDIA nodes (`/dev/nvidia*`) are mode 0666, though.
- **Fix:** `remotion.config.ts` now sets the following by default when the NVIDIA EGL JSON exists:
  - `__EGL_VENDOR_LIBRARY_FILENAMES=/usr/share/glvnd/egl_vendor.d/10_nvidia.json` plus the PRIME offload variables
  - Chrome for Testing
  - `angle` as the OpenGL renderer
  - concurrency 4

  Chrome inherits the environment variables from the CLI process. `--gl=egl` and `--gl=vulkan` still fail.
- **Result:** **2.1 fps (~3.9×)** on the benchmark range 680–739. Output is effectively identical (PSNR 38 dB, differences are grain only).
- **Ceiling:** throughput stays flat across concurrency 2–8, multiprocess mode, and 2–4 parallel render processes. It is per-frame latency bound at ~0.45 s/frame (React re-render + three.js draw + readback), with the GPU at ~20%. A likely next win is in `Character`: it rebuilds arm and leg geometry every frame because `Arm`/`Leg` are components defined inside render.
- **Benchmark:** `scripts/render-bench.sh "swangle|--gl=swangle" "angle|--gl=angle"`. Set `RANGE` and `SCALE` with environment variables. It renders the `build` bundle with `withAudio: false`.
- **Fallback:** `--gl=swangle` on machines without the NVIDIA driver. Check `npx remotion gpu` first if GPU init fails.

## Reusable recipe and checklist for the next Short

**Story and script**
- [ ] One-sentence spine (the "turns over vs wobbles" equivalent), plus the shot that *shows* it directly.
- [ ] One continuous space. No hard-cut montage. Holds of ≥ 0.8 s on key information.
- [ ] Hook in the first second, already in motion. Plan the last frame to match frame 0.
- [ ] Tone: curious and serious. Write v3 tags into the narration (`[curious]`, `[whispers]`, …).
- [ ] Every sentence must be able to end cleanly. Avoid dangling loop lines.

**Voice**
- [ ] `npx tsx scripts/<ep>/elevenlabs-tts.ts N2lVS1w4EtoT3dr4eOWO take1` (Callum, `eleven_v3`, with-timestamps).
- [ ] Control length with the text, not `speed`.
- [ ] To fix one line, splice with spoken context (`splice-ending.ts` pattern).
- [ ] Keep at most 3 parallel API workers (the account limit is 4).

**Timeline**
- [ ] Put cues in `script.ts` as words, with lead frames for physical actions. Captions are one phrase per sentence.
- [ ] Run `build-timeline.ts`. Read the event table and fix any "<6f after previous" or "page held <1s" warnings.
- [ ] Derive physics-driven events (airborne at frame 0, loop pop) from constants, not words.

**Sound**
- [ ] `gen-sfx.ts`: cinematic, not comedic. Make the music ≥ video length + 3 s.
- [ ] `mix.ts`: put the voice chain, speech-mask ducking and music arc (drop, filter, silence, return, resolve) in TS. Master to −14 LUFS / −1 dBTP.
- [ ] `check-sync.ts`: all SFX within ±1 frame, silence verified, ~12 dB voice over music.
- [ ] Get user sign-off on the audio-only mix **before** heavy picture work.

**Picture**
- [ ] Use one clock function `sceneAt(t)` for all motion, with time remaps for slow-mo and rewind.
- [ ] Camera is `sampleOrbit` keys tied to `E("cue")`. Remember 9:16 horizontal FOV ≈ 56% of vertical.
- [ ] Shoot hands from the thumb side. Keep the camera above the object when its top face is the story.
- [ ] Check character identity in `LOOKS` before staging.
- [ ] Make stills at each beat (`npx remotion still`), and run `check-continuity.ts`.

**Render**
- [ ] `npx remotion render CoinToss out/coin-toss.mp4`. GPU is on by default; don't add `--gl=swangle`.
- [ ] Iterate on frame ranges or `--scale=0.5`. Expect about 0.45 s/frame at full resolution.
- [ ] Do not rely on bundled ffmpeg filters such as `fps`, `scale` or `alimiter`; they are missing.

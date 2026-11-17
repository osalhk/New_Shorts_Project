# Coin Toss Short v2: merged production plan

These sources were merged:
- the script and retention plan
- the camera and staging plan
- the audio sync plan
- user decisions: one continuous scene, Callum ElevenLabs take, about 35 s, rich background sound design

**Voice:** `public/coin-toss/takes/take2-callum.mp3`
- Generated with ElevenLabs v3 `/with-timestamps`, so the character timings are exact.
- No whisper guessing is needed.
- Length is 35.37 s. The video is about 35.6 s, roughly **1068 frames at 30 fps** (final count comes from the timeline).

**Spine:** a real flip turns over. The fake one only wobbles, so gold stays up.

## What changes vs v1

| v1 problem | v2 fix |
|---|---|
| 11 hard cuts and a 6% camera punch | Zero cuts. One café-table scene with eased orbit glides between shots, and holds of at least 0.8 s on every key piece of information |
| Hand floats in empty space; face shots are disconnected | Detailed `MacroHand` attached to Rafi's arm through the existing two-bone IK. Jo's gaze tracks the coin every frame |
| Trick never shown | Slow-motion replay: a ghost "REAL FLIP" coin turns over, then the real coin "WOBBLE"s. A gold "your side" arrow traces a cone for the wobble and a full circle for the flip |
| Word timings guessed from letter counts | ElevenLabs character timestamps. Every cue references a script word and is resolved into a single `timeline.json` that the picture, sound effects and captions all read |
| Captions flash 1–3 words every 0.6 s with a scale pop | One phrase per sentence, held at least 1.5 s, with active-word highlight and 4 gold keywords. Captions move to the top while the coin crosses the lower band |
| Whoosh on every cut, flat voice, busy plucks | A layered but calm bed: café room tone, a warm music bed with a tension and release arc, sound effects only on physical actions, and transition sounds for the rewind and slow motion |
| Orange backdrop, gold coin hard to read | Slate-blue background, dark felt mat, saturated gold face vs cool silver face, and a cool rim light on the coin edge |
| No loop | Last frame matches frame 0. The line "...which is exactly why—" flows into "Jo's lost this toss..." |

## Master timeline (word times from the Callum take; frames = s × 30)

| Beat | Time (s) | Spoken (anchor words) | Picture / camera | Sound |
|---|---|---|---|---|
| **B1 Hook** | 0.0–3.4 | "Jo's **lost** this toss… **three** times." | K0 HOOK: coin already in the air (loop seam) and lands in Rafi's palm at about 0.4 s. Palm tilts to show gold on "three" (1.83). Score chip goes 2→3. Jo goes from curious to embarrassed. | Café room tone and soft music bed already running. Palm catch thud. Score tick and small "ding" on "three". |
| **B2 Gap** | 3.4–7.5 | "Because this coin… **never** actually flips." | Pull out to WIDE (3.4–4.6) and hold, showing who is who. Rafi hops the coin back onto his finger (about 4.9–5.4). On "never" (5.49), slow push-in toward the hand. Score chip fades. | Coin "place" tap. Music settles. Soft "hmm" riser under "never". |
| **B3 Grip** | 7.5–12.5 | "Coin on your **middle** finger. **Gold** side up. Thumb **pins** it." | GRIP close-up hold. Middle finger glows on "middle" (8.77). Crane up to FACE_UP on "Gold" (9.95) so the gold disc reads full. Thumb clamps and glows on "pins" (11.86). | Tiny skin/cloth foley on each pose change. Gold glint "shing" on "Gold". Thumb press click. |
| **B4 Launch** | 12.5–15.3 | "**Pop** it up… and **snap**." | Thumb preload and tension wiggle in close-up on "Pop" (12.74). Glide to Jo's POV over "up…" (13.5–14.4). **Launch on "snap" (14.53)**: flick plus snap, coin rises wobbling at real speed and lands at about 15.3. Jo's eyes track it. | Music rhythm drops to pad only (tension). Flick and snap transients. Coin ring with shimmer. Soft air swish on the coin's flight (diegetic, not a cut whoosh). |
| **B5 Illusion** | 15.3–18.5 | "To Jo, that's a **real** flip." | JO_POV hold. Rafi shows his palm (gold) to Jo. Jo is surprised on "real" (16.98). | Café murmur rises a little, like a small "ooh" walla. Light comedic pluck. |
| **B6a Rewind** | 18.5–20.4 | "**Slow** it down." | "REPLAY · SLOW-MO" chip. Time rewinds with slight desaturation and the coin runs backward to the finger, while the camera glides to the ANALYSIS angle (both coins in frame). | Tape-rewind "wrrp", then a low slow-mo drone/whoomp. Music filters down (low-pass) and room tone dips. |
| **B6b Real flip** | 20.4–23.4 | "A **real** flip **turns over**." | Ghost coin (white chip "REAL FLIP") pops from the finger at about 0.2× and tumbles end over end. Its arrow traces a full vertical circle. It lands silver-up on "over" (22.34) with a "50/50" chip, then fades. | Pitched-down whoosh-whoosh-whoosh synced to each flip rotation. Soft "wrong" bonk on landing silver. |
| **B6c Wobble** | 23.4–27.9 | "Yours only **wobbles**… gold side up, the **whole** time." | The real coin pops in slow motion at about 0.12×. A gold "FAKE: WOBBLE" chip appears on "wobbles" (24.41). The arrow traces a small upright cone and gold never dips. Hold through "whole time" (to 27.8) with no new information. | Slow metallic shimmer amplitude-modulated by the wobble phase. Warm pad swell. **Music cuts to silence at 27.8.** |
| **B7 Payoff** | 27.9–31.3 | "**Catch** it… **still** gold." | Ramp back to 1× just before "Catch" (28.02) and the coin lands in the palm at about 28.1. Crane to PALM_TOP over the dark felt. On "still" (29.59), a gold ring pulse and 2 s hold. Jo is confused. | Catch thud **in silence**, then on "still" a reveal sting (marimba B5-D6-G6) and the full music bed returns. |
| **B8 Loop** | 31.3–35.6 | "[laughs] Jo **calls** tails **again**… which is exactly why—" | Arc to JO_REACT over Rafi's shoulder. Jo points ("again!"). Rafi hops the coin back to the grip on "again" (32.95). Glide back to the K0 framing and hold from about 34.6. Pop at about 35.2, so the final frame matches frame 0. | Café laugh and walla. Playful bed continues at the **same level as frame 0** so the loop is seamless (no fade-out). Flick plus ring at the end matches the start. |

## Audio design: layered, never flat, never stressful

The voice stays king: bed and ambience sit **12–15 LU under the voice** and duck from the word timings.

1. **Voice processing** (TypeScript DSP):
   - 80 Hz high-pass
   - gentle compression (3:1, about 4 dB gain reduction)
   - small presence lift around 3 kHz
   - very short, quiet room reverb so Callum sits in the café rather than in a booth
2. **Ambience bed (ElevenLabs sound effects API):** 12 s seamless loops crossfaded.
   - Cosy café room tone: distant murmur, an occasional cup clink, no intelligible words. Sits at about -42 dBFS.
   - Swells slightly for the B5 "ooh" and the B8 laugh.
   - Dips during the slow-motion section (feels like time slowing).
3. **Music bed:** playful, warm, about 86–96 BPM, felt piano and pizzicato with a soft bass.
   - Generated with the ElevenLabs music API if the plan allows; otherwise synthesized in `coin-audio.ts`.
   - **Arc:**
     - light in B1–B3
     - **rhythm drops** at the snap (tension)
     - low-passed drone in slow motion
     - **silence** before the catch
     - **full return** on the "still gold" sting
     - same level at the end as at frame 0 for the loop
4. **Diegetic sound effects (ElevenLabs SFX, then trimmed and onset-aligned to cue frames):**
   - coin place tap
   - thumb press
   - flick
   - finger snap
   - coin ring/shimmer
   - air swish
   - palm catch
   - gold glint
5. **Transition and comedy sounds:**
   - tape rewind
   - slow-motion whoomp
   - pitched flip whooshes
   - "50/50" bonk
   - score tick
   - reveal sting
   - Each fires only on a story event, never on camera moves. At most one sound per 0.5 s, except where they stack on purpose (snap + ring).
6. **Master:** float premix, then gain to **-14 LUFS**, then a lookahead limiter at **≤ -1 dBTP**, writing `mix.wav`. Verified with the bundled ffmpeg `loudnorm` measure.

## Sync pipeline (single source of truth)

1. `script.ts`: the exact text plus `CUES`. Each cue is `{name, word, occ, offset, lead, sfx}`, for example `{name:"snap", word:"snap", lead:4, sfx:"snap"}`.
2. `build-timeline.ts`:
   - converts the ElevenLabs character alignment into words
   - snaps each word to the onset found in `dialog.wav`
   - resolves the cues into frames (`contact`, `anticip`)
   - builds the caption pages, music markers, lip envelope and `durationInFrames`
   - writes `timeline.json`
3. Lead rules:
   - Physical actions (flick, snap, catch) begin 3–6 frames before the word, and the sound lands on the contact frame.
   - Results lead by 8–12 frames.
   - Explanations land 0–2 frames after the word.
4. `coin-audio.ts`: reads `timeline.json`. No hard-coded times.
5. `check-sync.ts`:
   - word and event table
   - checks that every sound-effect onset is within ±1 frame of its cue
   - checks the silence window before the catch
   - writes a sync-sheet SVG
   - `debugSync` overlay in Studio
6. `Root.tsx`: takes `durationInFrames` from `timeline.json`.

## Picture build (from the staging plan)

- **Set:**
  - round café table, top y = 1.02, dark felt mat
  - Rafi (-0.42, 0, 0) facing Jo (0.42, 0, 0)
  - slate background `#2a3d50`
  - warm key light, cool rim light
- **Hand:** `MacroHand` (scale 0.14) placed in world space from the coin choreography. Rafi's arm IK reaches the wrist, and the `hideHands` prop hides his box hand.
- **One trick clock τ** drives coin, ghost and hand. The time remap τ(t) gives real speed, rewind, slow motion and the reset hops.
  - Wobble: constant tilt of 0.6 rad, precession at 11 rev/s, torque-free spin.
  - Real flip: 3.5 revolutions about Rafi's lateral axis.
- **Camera:** `sampleOrbit` (eased spherical arcs, which avoid passing through heads). Keys are HOOK, WIDE, GRIP_CU, FACE_UP, JO_POV, ANALYSIS, PALM_TOP, JO_REACT, HOOK, re-timed to the table above.
- **Overlays (only these):**
  - score chip
  - glows on the middle finger and thumb
  - gold "your side" arrow trails
  - REAL FLIP / FAKE: WOBBLE / 50/50 chips
  - REPLAY chip
  - gold ring pulse
- **Files:**
  - new: `Coin.tsx`, `CafeSet.tsx`, `trick.ts`
  - edited: `Character.tsx` (`hideHands`), `MacroHand.tsx` (rafi skin, `hl` glow, `WRIST_LOCAL`), `anim.ts` (`sampleOrbit`), `CoinToss.tsx` (rewritten as one Stage)
  - removed: SHOTS, punch, eye macro, RotArrows

## Build order and checkpoints

1. Timeline pipeline + `timeline.json` from the Callum take. **Check:** sync table.
2. Sound generation (ambience, sound effects, music) + mix + master. **Check:** LUFS / true peak and sound-effect onsets. **User listens to the audio-only mix.**
3. Set, hand rig, trick clock, camera. **Check:** stills at each beat (0, 5, 9, 11, 14.6, 17, 21, 25, 28.1, 29.7, 33, last frame vs frame 0).
4. Overlays + captions + full render at half resolution. **User review.**
5. Full-resolution render, sidecar `.srt`.

## Risks

- **Render cost:** about 1.5–2× per frame (two characters plus physical materials). Instance the coin dots and turn off reeds when the coin is small.
- **Thumb rig may not pin the coin believably:** add `thumbPitch` to `MacroHand`.
- **Ghost and real coin side by side may feel busy:** they already run one after the other (B6b, then B6c).
- **ElevenLabs music API may need a higher plan tier:** fall back to the synthesized bed.

# Reference analysis — "How To Fold A Shirt In 2 Seconds 😮" (2026-11-23)

Source: `samples-video/How To Fold A Shirt In 2 Seconds 😮.mp4` (outside the repo; copy in `reference/`, gitignored).
720×1280, 29.97 fps, 952 frames, **31.8 s**, AAC stereo 44.1 kHz.
Method: `scripts/analyze-reference.py` (every frame dumped, histogram-diff cut detection, Farneback optical flow on OpenCL/GPU,
LK + RANSAC similarity fit per frame for camera pan/zoom/roll, spectral-flux audio onsets) + ElevenLabs `scribe_v1` STT
(`reference/stt.json`) + viewing 1 / 3 / 10 fps grids (`reference/analysis/`).

## Style
- **Realistic 3D render** (AI-generated look): one man in a white T-shirt + jeans, a navy/black tee with a white logo,
  light-oak plank table, flat **sky-blue cyan background** (no room). Warm daylight, soft shadows, shallow depth of field.
- **One continuous shot — 0 cuts** (histogram diff never spiked). All "transitions" are camera glides: orbit + roll + dolly
  through the action, the scene re-framing every 1.5–3 s. Motion blur on the fast glides.
- Face shown only in the first ~1 s (looking down at the shirt, neutral-focused). After that everything is hands and cloth.
- **Overlays (the teaching layer):**
  - white/cyan **outline glow** that traces the shirt silhouette on "flat" (0.8–1.3 s);
  - **neon-green guide lines** that draw on: across the middle (2.0–3.6 s), then down from the shoulder (4.2–6.9 s); a white dot where they cross;
  - **cyan radial glow** under the fingertips on each grip ("pinch", "grip", "grab"), 9.5–17 s;
  - **curved green arrow** (rotation) on "uncross your arms" (18.7–20.5 s), turning into **cyan swoosh arcs** while the shirt flips in the air;
  - **glowing frame** around the finished rectangle (28.5–29.4 s);
  - payoff: big **digital/7-segment green "2 SECONDS"** that grows out of the shirt (30.5–31.8 s).
- **Captions:** white bold sans with a soft dark shadow, lower third (~78% height), 1–4 word phrase chunks matched to speech;
  no highlight colour, no box.

## Narration (VO, calm male instructional, ~2.6 words/s), word starts (s)
Lay@0.12 your shirt flat@0.86 · and imagine@1.52 a line@2.18 across@2.50 the middle@3.12 ·
Then@3.62 imagine another@4.24 line down@5.04 from the shoulder@5.64 to the bottom edge@6.84 ·
Now@7.40 pinch@7.64 where the two lines cross@9.08 with one hand@10.28 · and grip@11.00 the shoulder@11.40 with the other@12.28 ·
Without@12.80 letting go@13.46, cross@13.88 the same hand over@15.32 and grab@15.94 the bottom edge@16.80 on the same line@17.88 ·
Now@18.58 uncross@19.12 your arms@20.12 and the shirt folds@21.36 over itself@22.30 in the air@23.52 ·
Lay@24.10 the loose sleeve@24.70 down first@25.42 · and set@26.26 the shirt over@27.06 the sleeve@27.60 ·
so it forms@28.70 a neat rectangle@29.48 · in two seconds@30.86.  (End 31.4 s, then 0.4 s silence.)

## Beat table
| t (s) | Beat | Picture | Camera (measured) | Overlay |
|---|---|---|---|---|
| 0.0–0.8 | Lay it flat | man lowers the shirt onto the table, face visible | push-in 1.15×, roll −10°, then over-the-shoulder | — |
| 0.8–1.4 | "flat" | shirt flat, man leans out | rises to top-down | white outline glow traces the silhouette |
| 1.4–3.6 | line across the middle | top-down → low, raking table-level angle | fast orbit: roll −36°/0.5 s, zoom 1.37×, then rolls back +24° | green line draws on, shoulder→shoulder |
| 3.6–7.0 | line down from the shoulder | low glide across the chest; the 2nd line draws through the logo | slow push 1.4×, roll +13–19° | 2nd green line, white dot at the crossing |
| 7.0–9.5 | "pinch where they cross" | hand enters, pinches at the crossing | slow hold (flow 0.3–0.5) — **holds on the action** | lines stay |
| 9.5–12.4 | "grip the shoulder" | second hand grips the shoulder | glide 0.8× + roll 11° | cyan glow at the grip |
| 12.4–17.9 | cross over, grab the bottom edge | the pinching hand crosses over the other arm and grabs the hem on the same line | longest move: orbit roll +130° over 2 s with 0.6× pull-out, then hold | green line to the hem, cyan glow |
| 17.9–20.5 | "uncross your arms" | arms crossed, close-up on the wrists | slow push-out, roll +20° | green curved rotation arrow |
| 20.5–23.6 | "folds over itself in the air" | shirt lifted, flips and hangs as a folded rectangle; hands pull apart | camera rises to eye level, sky background, slight zoom | cyan swoosh arcs around the shirt |
| 23.6–25.5 | "lay the loose sleeve down first" | hanging shirt lowered, the sleeve touches the table | tilt-down push 1.5× into the sleeve | — |
| 25.5–28.5 | "set the shirt over the sleeve" | shirt folded down over the sleeve; flat hands smooth it | arc to top-down, roll +25° | — |
| 28.5–29.5 | "neat rectangle" | top-down folded rectangle | hold | glowing frame around the rectangle |
| 29.5–31.8 | "in two seconds" | rectangle, hands gone | slow push 1.37× | green 7-segment "2 SECONDS" grows from the shirt |

## Motion vocabulary (numbers)
- Camera glides last **0.5–2 s**. They ease in and out (flow ramps up and down over ~6–8 frames) and never stop dead for more than one beat.
- **Holds on hand actions** of 1–2 s (flow < 0.5 px/f): 8.0–9.0, 10.5–11.8, 16.0–17.3, 28.5–30 s. The camera moves *between* actions and holds *during* them.
- Roll is used as a style element: ±10–30° per 0.5 s during glides; total roll over the video ≈ +124°.
- Motion-energy peaks (s): 0.17, 1.87, 2.30, 5.64, 6.71, 9.64, 12.38, 12.95, 14.58, 15.22, 18.55, 23.82, 24.63, 25.93, 27.49. They sit on the beat changes, about 0.3–0.5 s *before* the matching word.
- Overlays draw on over **0.6–1.5 s** (lines) and fade in over **~0.3 s** (glows). They stay while the narration refers to them.
- Cloth: on the flip, the shirt rotates about the pinch line in ~1 s. It ends hanging and swaying, with a settle of ~0.5 s.

## Sound
- The VO is dominant (median −13 to −15 dBFS RMS, peaks −7).
- There is a **soft continuous bed** about 17 dB under the VO (floor −23 to −33 dB): a light, airy bed or room tone, with no clear beat.
- **No obvious SFX spikes**: the onsets match consonants (centroids 4–7 kHz). The overlays and the flip happen in silence.
- The VO ends at 31.4 s, followed by 0.4 s of silence.
- There are no expression sounds and there is no music sting. It is plain instructional VO.

## Our take (project rules + user decisions)
- **Keep:**
  - the story and the word-level beat timing;
  - one continuous camera (this matches our standing rule);
  - glides between actions and holds on the actions;
  - the green guide lines, cyan grip glows, rotation arrow, outline glows and the "2 SECONDS" payoff;
  - lower-third phrase captions.
- **Characters:** the reference is hands-only and realistic. We use our cartoon cast, so the face is part of the story: focused at the start, "hm?" curiosity on "imagine", concentration on the cross, surprise and delight on the in-air fold, a proud nod to camera on "two seconds".
- **Sound:** the user asked to follow the reference's tone and to make it more alive with ElevenLabs SFX. So we add, on top of the VO and a soft bed:
  - a light airy music bed;
  - cloth foley (lay, grip, pinch tug, flip whoosh, settle pat);
  - soft glow "shimmer" on line draws;
  - a "whoosh" on the in-air flip;
  - a short reaction ("ooh!") on the payoff;
  - a digital "beep-beep" plus a pop on "2 SECONDS".
- **Voice:** Liam (life-hack rule). The text is the same as the reference narration, which runs ~31 s.

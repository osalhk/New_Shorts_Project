# 09-chocolate — plan: "Win the last chocolate bar with rock-paper-scissors psychology"

## Brief
- **Topic:** three rock-paper-scissors psychology tricks (re-creation of the user's reference), played for the last chocolate bar.
- **Mechanism we SHOW:** hand close-ups — the flashed scissors, the opponent's tells (arm rotates + elbow out → paper; fist
  tightens + rises → rock) with yellow glow + curved arrows, then the winning throw side by side.
- **Hook (first 1.5 s):** Niko slaps the last chocolate bar on the table: "Last chocolate bar. Rock, paper, scissors for it!"
- **Loop seam:** ends on Niko biting the bar with the empty wrapper on the table → the opening slap of a "new" bar.
- **Tone / voice / length:** curious trick + fun stakes (user choice). Narrator Callum `[curious]/[intrigued]`, Niko = Liam,
  Mira = Sarah (08 voices). 40.7 s (1222 f).
- User decisions (2026-11-29): "Play RPS for chocolate", "Curious + fun stakes", "Our cartoon cast (08 style)".

## Script and beats (all takes word-perfect on STT)
| Beat | Line | Picture | Cue → SFX |
|---|---|---|---|
| hook 0–4.4 | NIKO "Last chocolate bar. Rock, paper, scissors for it!" · MIRA "Oh, you're on." | low table-height side shot, bar slapped down, push to Mira cracking knuckles | hook hit, wrapper slap, knuckles |
| flash 4.4–9.4 | "Quickly flash scissors with your hand, and that image sticks in their mind." | over-Mira's-shoulder close-up: Niko's scissors flash (yellow glow) → glide up to Mira, thought cloud with glowing scissors | flash sparkle, bubble pop |
| round 1 9.4–16.6 | "Now they're more likely to throw scissors without realizing it, so you throw rock." · MIRA "Hey!" | Mira's smile; 3 pumps; reveal low between the hands: Mira scissors (glow) vs Niko rock (glow) · Mira slaps the table | shimmer, pumps, slam, ding, thump |
| paper tell 16.6–28.2 | "Next, watch their arm. If it rotates while the elbow moves out, the hand has room to spread open. That's paper, so throw scissors." | glide to Mira's arm, glow on the forearm, curved arrows (rotate, elbow out), hand spreads flat (glow) → round 2: Niko scissors beats paper | panel-in, twist, swoosh, fan, pumps, slam, ding |
| rock tell 28.2–34.9 | "And if their hand tightens and rises, it's almost certainly rock. Throw paper." | music DROP; slow push on Mira's fist tightening (glow) + up arrow → round 3: Niko paper covers rock | squeeze, rise, riser → BOOM on "paper" |
| end 34.9–40.7 | MIRA "How do you keep winning?!" · NIKO "It's all in the hands." | Niko slides the bar over, snaps it, bites; Mira's frustrated face; orbit out to the two-shot | slide, choc snap, crunch, outro |

Score chips (0–0 → 3–0) on screen after each round.

## Staging & camera
- **Set:** 08 apartment kitchen (warm front fill, fair-skin cast), a small round table; Niko left, Mira right, facing across
  it. Chocolate bar (07 `Choc` geometry, foil + purple wrapper) in the middle; hands meet above it, never touch it until the end.
- **Hands:** MacroHands on IK arms (`character-hands` skill): rock = fist, paper = flat, scissors = index+middle out; pumps
  are forearm bobs. Glow = second additive yellow copy of the hand/forearm. Check with `check-hands.ts` before every render.
- **Camera:** one continuous path, eased glides (σ ≈ 7 f), push-ins on "flash", "mind", "elbow", "tightens"; a gentle roll on
  the reveals (reference style); low side angle for the reveals so both hands read from the thumb side.

## Audio (done)
- Ambience kitchen loop (−44), curious game-show groove 118 BPM A-minor at voice +11 dB, SFX on end-words (learning 20),
  pumps end on each reveal, riser ends on the final "paper" BOOM. Master −14.05 LUFS / −1.1 dBTP.

## Captions
- One phrase per sentence, speaker label for Niko/Mira, gold keyword per page; sit above the lower UI (top ≈ 1330), move
  up during the hand close-ups so they never cover the hands.

## YouTube Shorts SEO pack (final upload)
- **Title (≤ 60 chars):** `How to ALWAYS Win Rock Paper Scissors 🍫 (Psychology Trick)`
  - alt A: `Win Rock Paper Scissors EVERY Time (for the Last Chocolate)`
  - alt B: `3 Rock Paper Scissors Tricks Nobody Knows 🤯🍫`
- **Description:**
  ```
  The last chocolate bar is on the line 🍫 — here are 3 rock paper scissors psychology tricks to win it every time:
  1️⃣ Flash scissors first — they'll copy it without realizing, so throw ROCK.
  2️⃣ Arm rotates + elbow moves out = PAPER is coming → throw SCISSORS.
  3️⃣ Hand tightens and rises = ROCK → throw PAPER.
  Try it on your friends and tell me if it worked 👇

  #rockpaperscissors #psychologytricks #lifehacks #mindtricks #chocolate #shorts #animation #funfacts
  ```
- **Tags:** rock paper scissors, how to win rock paper scissors, rock paper scissors trick, rock paper scissors psychology,
  win every time, mind tricks, psychology facts, life hacks, chocolate, last piece of chocolate, animated shorts, 3d animation,
  brain tricks, game tricks, shorts
- **First comment (pin):** "Which trick are you trying first — 1, 2 or 3? 🍫"
- **Cover frame:** the round-1 reveal (glowing rock vs scissors over the bar, Mira's shocked face) + text "WIN EVERY TIME".
- Upload with the `.srt` (accessibility + search), category Education, language English.

## Milestones (approval at each)
1. Audio mix ← **now** (`out/rps-audio-mix.mp3`)  2. Blocking preview (half-res)  3. Polish (hands, glow, arrows)  4. Final 1080×1920 + `.srt` + cover

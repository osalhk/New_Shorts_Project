# Reference analysis — "The Crispy Grilled Cheese Hotdog Hack 😮"

Source: user's file (copied to `reference/ref.mp4`, gitignored). Measured with `scripts/analyze-reference.py`
(outputs in `reference/analysis/`) and ElevenLabs scribe_v1 (`reference/stt.json`).

## Specs
- 720×1280, 29.97 fps, 28.08 s, 839 frames, AAC stereo 127 kbps (a re-upload; low bitrate ~1 Mbps).
- Style: realistic 3D render (AI-video look): white counter, pale-blue plates, steel griddle, bright cyan sky backdrop,
  one cook in a black apron. Food scales up to fill the frame in the fry close-ups (macro, shallow depth of field).

## Cuts & camera
- 4 measured cuts (3.37 s hard cut, 17.5–18.2 s a 3-cut flicker) → mostly **long continuous shots with glides**:
  shot 1 (0–3.4 s) push-in with −13° roll; shot 2 (3.4–17.5 s) 14 s of continuous drift (pans + 27° roll swings);
  shot 3 (18.2–28 s) macro griddle → pull back to the cook (zoom 0.33 = big pull-out) and the eat.
- Camera moves **between** steps and pushes into the food on each action; a lot of Dutch-angle roll for energy.
- Motion peaks (energy) land on the action words: knife strokes 0.2–1.2 s, throw 3.3 s, grate 5.1–6.1 s,
  cheese layer 13.6 s, flip 15.2 s, turn over 21.7 s, dip 24–25 s.

## Captions
- One white bold word-group (2–4 words) centred low-middle, soft shadow, no highlight colour, swaps every ~1 s.

## Narration (Liam-like energetic US male, 75 words, 2.7 w/s, no pauses > 0.6 s)
Score@0.20 the hot dog on both sides@2.12 before throwing it on the griddle@4.34. Then grate cheese@5.62 into a hot dog
bun@7.16. Next@7.72, add the hot dog and another layer of cheese@10.84. Pack it down tight@12.34 before oiling the griddle
with butter@14.62. Then flip@15.66 the whole thing cheese side down@17.80 to fry it@18.84. Once the cheese is brown@20.20,
turn it over@21.30, toasting the back lightly@22.88, then dip@24.10 it in ketchup@24.60 for the perfect grilled cheese
hot dog@27.28.

## Sound
- Envelope stays −13…−20 dB the whole way (dense): a soft bed ~6–8 dB under the VO, plus foley onsets on knife (0.08,
  0.28, 1.0 s), sizzle (3.8 s), grater (5.5–6.2 s), sprinkle, press (12.0–12.7 s), flip/sizzle (17.2–18.3 s),
  spatula (21.8–22.5 s), dip (24.1 s), bite (26.0–26.9 s). No hook line, no music drop, no reactions.

## Beat table
| t (s) | Beat | Picture | Camera |
|---|---|---|---|
| 0.0–3.3 | Score | knife scores the hot dog on a plate | macro, push-in + roll |
| 3.3–4.8 | Throw on griddle | hot dog tossed onto the steel griddle, steam | hard cut, wide-ish, drift |
| 4.8–7.7 | Grate cheese into bun | cook grates cheddar over a split bun → close-up bun filled | tilt down, push in |
| 7.7–11.2 | Add dog + cheese layer | charred hot dog placed, second cheese layer rains down | macro low angle |
| 11.2–14.9 | Pack + butter | palm presses it down; butter dropped on griddle, melts | top-down, then griddle |
| 15.2–18.8 | Flip cheese side down | sandwich turned over in hand, slammed on griddle, big splatter | low macro at griddle level |
| 19.3–23.0 | Brown → turn over → toast | tongs lift a golden crust; back toasts | macro, slow |
| 23.7–25.4 | Dip in ketchup | dunk into ketchup bowl | medium |
| 25.4–28 | Eat + thumbs up | big bite, cook shows it to camera | pull back to waist shot |

## Our take
- **Keep:** the six steps in order, narration nearly word-for-word, energetic creator VO, close-up foley on every
  action, the push-in-on-each-action camera rhythm, low macro at griddle level for the flip, the bite + "show it to camera" ending.
- **Change (our rules / user's choice "Cartoon cast"):** our 3D cartoon cast (Niko cooks, Mira watches) in one
  continuous kitchen scene with eased glides (no hard cuts, no AI-flicker); spoken **hook** first ("A grilled cheese and
  a hot dog in one crispy bite!"); Mira's reaction "Wait… upside down?!" on the music **drop** + riser → **boom** on the
  golden-crust reveal ("turn it over"); crunch + "Mmm! Listen to that crunch!"; a comment-bait CTA "Would you try it?";
  gold-keyword captions (one phrase per sentence, ≥ 1 s) instead of 1-s word flashes. Roll kept small (≤ 6°) — big
  Dutch swings fight our "viewer understands the space" rule.

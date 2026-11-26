# 07-infinite-chocolate — learnings

## Journal
- 2026-11-26 — user — "make a new version of [the reference] using the characters in the coin toss video, use the appropriate sound effects and the video angles and camera angles" → reference measured (31.5 s, Zack-D-style top-down chocolate trick, 88 words at 2.8 w/s, 9 cuts). User chose: own-words retelling, kitchen-table duo (Jo cuts, Rafi reacts).
- 2026-11-26 — geometry — the trick only works honestly if the diagonal spans the full width (slope = 1 row / bar width) and the vertical cut stops on it: A slides 1 col right + ¼ down along D, B moves left + ¾ up → left column sticks up exactly 1 square, bar ends 4 × 5.75.
- 2026-11-26 — voice — Chris v3: 85 words → 29.4 s (2.9 w/s), word-perfect first take. Pauses ≥ 0.3 s only after "right?" (0.81) and after the reveal (1.17) → reactions go there; "Ooh, yes!" (2.0 s) and "Aww, no..." (1.7 s) were too long → one-word "Ooh!" / "Aww." (~0.7–0.8 s).
- 2026-11-26 — audio — generated music has a quieter first 2 s (−24 vs −15 dB RMS) and fades at ~34 s → start 1.6 s in. Kitchen ambience came out at RMS −62 → normalised to −44 in the mix. Mix −14.05 LUFS / −1.3 dBTP, voice 11.4 dB over music.
- 2026-11-26 — user — "okay" to the audio mix → blocking preview.
- 2026-11-26 — camera — a true overhead (el 80–86°) "reference" shot is impossible with this cast: Jo's head (0.64 m + puff hair) leans over a table-height bar, so it filled the frame at any camera height (tried 1.8 m, 2.8 m telephoto, 4.5 m telephoto — worse each time, the head just got bigger in a narrow lens). Fix: "top-down" = high 62° view from the front-left (az ≈ −22); both heads sit above the frame's top edge and Jo's knife arm enters from the right like the reference hand.
- 2026-11-26 — staging — a watcher standing behind the table pokes into high views (legs/hips at the top edge) → Rafi steps back to z −1.35 while the camera is high, and walks in for his reaction shots.
- 2026-11-26 — camera — glides from a close high view to a face shot went through Jo's head twice (f330, f830) → route via a key that first slides left (away from the actor), then a high mid key; straighten the actor before the camera lifts.
- 2026-11-26 — rig — `smoothArms` draws no hand at the IK end (only sleeve + cuff): with box hands for blocking, leave it off on the hand that holds a prop.
- 2026-11-26 — geometry — chocolate = per-piece base slab + one bevelled "pillow" per grid square, each clipped (Sutherland–Hodgman with inward offset) to the piece polygon → cuts slice squares honestly and every piece keeps a groove at the cut.
- 2026-11-26 — user — "no chnages" on the blocking preview → polish pass (coin-toss MacroHand chef's grip on Jo's knife, check-grip.ts) + final full-res + .srt.
- 2026-11-26 — hands — knife endpoints cross-faded between the diagonal and vertical cuts → the handle spun round the blade and the wrist jumped 52 cm in a frame → interpolate the grip point + blade angle; vertical cut's handle toward the camera (hand moves ~10 cm between cuts); fast rounds skip the vertical stroke.
- 2026-11-26 — reach — strokes near the bottom of the bar were up to 80 cm from Jo's shoulder → "cut" lean pose + a 24 cm step along the table during the rounds and the ending; check-grip: 0 frames out of reach (worst 64 / 66.9 cm), fingers never in the table (rocking chop: heel 5 cm above the tip).
- 2026-11-26 — geometry — a clipped chocolate square thinner than its 4.5 mm bevel inverted into a long spike → skip cells whose inradius (2·area/perimeter) < 1.3× bevel. (A second "spike" at f758 was Jo's head grazing the camera, found by re-rendering the frame from a wide camera and with Jo hidden.)

## Retro
## Retro — v1 final, 2026-11-26

- **What the user approved / praised** (quotes): audio mix — "okay"; blocking preview — "no chnages".
- **What the user rejected**: nothing; 0 revision rounds after the two up-front choices (own-words retelling, kitchen-table duo).
- **What cost the most time**: the overhead camera vs the cast's big heads (4 tries: overhead, 2× telephoto, 4× telephoto, then a 62° front-left view); camera glides through Jo's head (3 routes); knife grip reach/jump (check-grip.ts).
- **Measured numbers worth keeping**: Chris v3 85 words → 29.4 s (2.9 w/s), word-perfect first take; mix −14.05 LUFS / −1.3 dBTP, voice +11.4 dB over music; half-res blocking render ≈ 6 min / 949 f at concurrency 1.
- **Reusable code produced**: `src/episodes/chocolate/Choc.tsx` (convex-clipped bevelled grid pieces, knife, flat highlights/outlines), `trick.ts` (honest dissection rounds, knife keyframes about the hand, chef's grip solver), `scripts/check-grip.ts`, `scripts/stills.sh`.
- **Do differently next time:** plan the "reference angle" against the cast's head size before blocking; put the worker's hand path and the camera on opposite sides from the start; write check-grip before the first render.
- **Promoted to root LEARNINGS.md:** 13d (no overhead table shots with this cast), 15k (held tools: interpolate about the hand, per-frame reach check), 19b (route glides away from the actor first).

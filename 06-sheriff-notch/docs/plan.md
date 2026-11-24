# 06-sheriff-notch — plan

## Brief
- Topic: medieval tally sticks. A farmer's split stick proves the sheriff faked 3 notches. 600 years later the old sticks burn down Parliament (1834).
- Mechanism we SHOW: two halves of one stick pressed together. Real notches cross the jagged split on both halves, and the fake ones line up with nothing.
- Hook: "This farmer bet his whole farm on a stick." (hit on the first word, Jo holding the stick up to the camera)
- Ending: "Guess the sheriff was right. It was kindling." The campfire crackles, and the last frame returns to the opening stick/fire.
- Tone: energetic storybook (reference-matched): folk track, drops + risers → booms on the two reveals. Voice: Chris (take-chris-3, 61.5 s, STT word-perfect). Length 63.3 s.

## Scenes and beats (times = take-chris-3)
| # | t (s) | Line | Picture |
|---|-------|------|---------|
| S1 snowy farm, night | 0–12.4 | bet the farm · split it · "my farm is yours" · sheriff howls "kindling" | Jo by a campfire splits the stick. Rafi on a horse laughs (laugh vocal + whinny). |
| S1b close-up | 12.4–18.7 | a notch per coin across both halves · twelve | Close-up: the halves held together, a knife cuts across the split, coins clink, the notch counter reaches 12. |
| S2 farm, a year later | 18.7–30.3 | the sheriff's half has fifteen · "What?!" · three more coins or the farm · family in the snow | Glide to Rafi's half: 15 notches, push-in. Jo's "What?!" face. Jo's family huddled under a patchwork blanket in falling snow. |
| S3 courtroom | 30.3–42.3 | king's judge · pressed together · crack clicks shut · three match nothing · farm back, double | A gavel hits. The judge holds both halves up to the window, the halves lock, and 3 notches glow red with no partner. The crowd gasps, Rafi slumps, then the crowd cheers. |
| S4 explainer | 42.3–46.3 | wood never splits the same way · a fake notch has no twin | A side-by-side close-up: a real notch crosses both halves, and a fake one is on one half only (buzz). |
| S5 treasury | 46.3–50.9 | treasury on sticks for 600 years | A vault with shelves of sticks and pages flipping a "600 YEARS" counter. |
| S6 Parliament | 50.9–63.3 | 1834 · clerk feeds the stoves · Parliament on fire · "It was kindling." | A clock chimes and the clerk shovels sticks into a stove, which roars. Glide out to Parliament burning at night (boom). Rafi in the crowd shrugs at the camera. |

## Staging & camera
- 3D cartoon in the coin-toss look (`src/three/Character.tsx` rafi/jo + costume: Jo = straw hat, scarf, farm vest; Rafi = sheriff hat, star badge, red coat). The extras are new `LOOKS` entries.
- One continuous camera per location with eased glides (Gaussian-filtered path). Transitions are a fly-through with a snow/smoke wipe.
- Hands that hold the stick, the knife or the shovel follow `.claude/skills/character-hands`. Run `check-hands.ts` before every render.

## Audio (done — awaiting approval)
- Beds: winter wind + campfire → courtroom murmur → furnace fire. Music: an energetic medieval folk track (lute, fiddle, hand drums, 112 BPM), started 7.5 s in.
- Arc: hook hit. A music drop at the gavel, with a riser ending in a boom on "nothing". A second drop on "Then, in 1834", with a riser ending in a boom on "fire".
- Mix: −14.07 LUFS / −1.23 dBTP, voice 11.0 dB over music.

## Milestones
1. Audio mix (this) 2. Blocking preview (half-res) 3. Polish 4. Final full-res + .srt

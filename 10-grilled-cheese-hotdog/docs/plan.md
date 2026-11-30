# 10-grilled-cheese-hotdog — plan

## Brief
- Topic: the crispy grilled-cheese hot dog hack (re-creation of the user's reference, `docs/reference-analysis.md`).
- The one mechanism we SHOW: cheese packed into the bun, flipped **cheese side down** on the buttered griddle → it fries
  into a golden crispy cheese shell. Show the flip low at griddle level and the golden crust lifting on "turn it over".
- Hook (first 1.5 s): close-up of the finished golden crispy hot dog + hook hit + "A grilled cheese and a hot dog…" →
  then glide out to Niko at the counter with the raw ingredients (the payoff first, then how).
- Loop seam: the last shot (Niko holding the bitten hot dog to camera) matches the first frame's golden close-up.
- Tone / voice / length: energetic life hack (standing rule), narrator **Liam**, Mira = **Sarah** reactions; 37.3 s.

## Script and beats (timeline.json is the source of truth)
| t (s) | Scene | Line | Picture | SFX |
|---|---|---|---|---|
| 0.25–4.58 | hook | A grilled cheese and a hot dog in one crispy bite! | golden hot dog close-up, glide back to Niko + Mira at the counter | hook hit, crunch on "crispy" |
| 4.88–8.00 | score | Score the hot dog on both sides, then throw it on the griddle. | knife scores (2 strokes, over-the-shoulder), toss onto griddle | knife ×2, sizzle burst; sizzle bed starts |
| 8.30–10.70 | grate | Grate cheese right into a hot dog bun. | box grater over the open bun, shreds fall | grater rasps, sprinkle |
| 11.00–13.83 | add | Next, add the hot dog, and another layer of cheese. | tongs place scored dog in bun, second cheese layer | plop, grater, sprinkle |
| 14.13–16.15 | pack | Pack it down tight, and butter the griddle. | flat palm presses; butter pat melts on griddle | squish, butter melt |
| 16.45–19.11 | flip | Now flip the whole thing, cheese side down! | Niko flips the bun over onto the griddle — low griddle-level camera | flip whoosh, BIG sizzle |
| 19.46–21.09 | flip | (Mira) Wait... upside down?! | Mira leans in, confused face to camera | music DROP, riser starts |
| 21.44–26.00 | reveal | Trust me. Once the cheese is golden brown, turn it over, and toast the back lightly. | spatula lifts → golden crispy cheese crust (BOOM on "over"), slow orbit | spatula scrape, BOOM, soft sizzle |
| 26.30–30.54 | dip | Then dip it in ketchup, for the perfect crispy grilled cheese hot dog! | dunk in ketchup bowl, hold it up | squelch, ding on "perfect" |
| 30.7–33.8 | end | (crunch) (Mira) Mmm! Listen to that crunch! | Niko bites (show-then-pop), Mira amazed | bite crunch |
| 34.13–35.71 | end | Would you try it? | Niko holds it to camera, thumbs up; outro | music swell + fade |

## Staging & camera
- Set: kitchen counter (0.9 m, scaled to the cast per 15g) with a flat-top griddle on the right, cutting board + plate
  with bun/dog/cheese block/grater/butter/ketchup bowl on the left. Niko behind the counter facing camera; Mira at the
  counter end (camera-left), watching. Port the cast, rig, hands and collision gate from 09.
- Camera grammar (15j + reference): high side ~60° view for board work (13d), push-in on every action word, low
  griddle-level side angle for the flip, slow orbit on the golden reveal, pull back to a waist shot for the bite.
  One continuous camera, Gaussian-smoothed path (19b).
- Hands: knife + tongs + spatula are held tools (07 `check-grip.ts`), palm press is a contact hold (15n); every-frame
  `check-collisions.ts` must report 0 before any render (15e/15m).

## Audio (done — awaiting approval)
- Music: upbeat funky cooking groove, 122 BPM, F major, 40 s, steady −13.5 dB RMS (no early fade).
- Beds: kitchen room tone (RMS −44) + griddle sizzle bed (RMS −34, rises on butter/flip/reveal).
- Mix −14.11 LUFS / −1.44 dBTP, voice +11.1 dB over music.

## Captions
- One phrase per sentence, gold keywords (crispy, griddle, cheese, tight/butter, flip, down, golden, over, ketchup,
  crunch), lower third clear of the food; Mira's lines labelled.

## YouTube Shorts SEO pack (for upload)
- **Title (≤ 60 chars):** `Crispy Grilled Cheese Hot Dog Hack 🌭🧀 (You NEED to Try This)`
  - alt A: `Flip Your Hot Dog Cheese Side Down 🤯🌭`
  - alt B: `The Crispiest Hot Dog Ever (Grilled Cheese Hack) 🧀`
- **Description:**
  ```
  A grilled cheese AND a hot dog in one crispy bite 🌭🧀
  1️⃣ Score the hot dog and sear it on the griddle
  2️⃣ Grate cheese into the bun, add the dog + more cheese
  3️⃣ Pack it tight, butter the griddle, flip it CHEESE SIDE DOWN
  4️⃣ Fry until golden, toast the back, dip in ketchup 🔥
  Would you try it? Tell me below 👇

  #hotdog #grilledcheese #foodhack #lifehacks #cookinghacks #easyrecipe #snack #shorts #animation
  ```
- **Tags:** grilled cheese hot dog, hot dog hack, crispy hot dog, grilled cheese hack, food hack, cooking hacks,
  easy snack recipe, cheese hot dog, griddle recipe, life hacks, kitchen hacks, animated shorts, 3d animation, shorts
- **First comment (pin):** "Ketchup or mustard on this one? 🌭👇"
- **Cover frame:** the golden crispy cheese crust lifting off the griddle (reveal) + Mira's shocked face + text "CHEESE SIDE DOWN?!"
- Post at your audience's peak hour, upload the `.srt`, category Howto & Style, language English. Reply to the first
  comments within the first hour (early engagement drives Shorts reach).

## Milestones (approval at each)
1. Audio mix ← **now** (`out/hotdog-audio-mix.mp3`)  2. Blocking preview (half-res)  3. Polish  4. Final 1080×1920 + `.srt` + cover

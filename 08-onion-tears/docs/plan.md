# 08-onion-tears — plan

## Brief
- **Source:** the user's earlier 60 s video "Onion Interrogation" (`~/cartoon-explainer`, episode `04_onion_interrogation`;
  WhatsApp copy 720×1280 25 fps ~430 kbps). User: "short this video's run time into the 30-40 s, and enhanced the video and
  the sound quality of this video more and more". User chose **rebuild + new voices** and the **joke-arc cut**.
- Topic: why cutting an onion makes you cry. Mechanism shown with the three diagram cards (cells → irritant → eyes).
- Hook (first 1.5 s): Niko sobbing "Why is this onion making it… personal?!" with a trailer hit on the sob.
- Ending: "Fine. But it's definitely not invited to dessert." + onion slid away + comic tap + music outro.
- Tone: playful detective / interrogation comedy, curious not slapstick. Length 34.3 s.
- Voices (chosen, not asked): narrator Callum `[curious]`, Niko Liam, Mira Sarah.

## Script (original line numbers) and beats
| # | Speaker | Line | Picture (from source scene) | SFX |
|---|---------|------|-----------------------------|-----|
| 1 | Niko | [crying] Why is this onion making it… personal?! | s01 tight on Niko, cartoon tear | hook hit on the sob |
| 3 | Mira | [skeptical] Were you crying before you cut it? | s03 Mira points at onion → pieces | knife tap on "cut" |
| + | Niko | [indignant] No! | s03 | counter thump |
| 5 | Narr | Cutting damages the onion's cells, bringing chemicals and enzymes together. | s05 cells diagram | panel, crunchy cut, fizz |
| 6 | Narr | Those reactions make a volatile chemical that drifts up… and irritates your eyes. | s06 irritant diagram | panel, rising waft |
| 7 | Mira | Your eyes respond the only way they can. They make tears. | s07 eye diagram, tear | music DROP + riser → BOOM on "tears", drip |
| 8 | Narr | So the tears are a reflex… not a restaurant review. | s08 one-star review card hidden | ding, paper flip |
| 12 | Niko | Fine. But it's definitely not invited to dessert. | s12 onion slid away from dessert plate | slide, comic tap |
Dropped: 2 (evidence), 4 (getting along), 9 (criticism), 10 (simplified), 11 (suspect quiet). Line 1 lost "I was making dinner."

## Picture
- Port the source kitchen set, Niko/Mira, props and diagrams; re-render natively at **1080×1920, 30 fps** (the WhatsApp
  copy was 720p and heavily compressed).
- Standing rule: no hard cuts → one continuous camera that **glides** (eased, ~0.6 s) between the source scenes' framings;
  character tracks merged into one continuous track per character (blended pose/expression changes, no pops).
- Source animation keys are authored for 5 s scenes at 50 fps → time-scaled per scene to the new line lengths.
- New captions from the measured timeline (one phrase per sentence, speaker label, gold keyword) + `.srt`.

## Audio
- Music: playful detective groove (walking bass, brushes, snaps, pizzicato, vibraphone; 112 BPM, D minor), 40 s.
- Room: evening kitchen ambience at −44 dB RMS. Whoosh on each scene glide. Master −14 LUFS / −1 dBTP.

## Milestones (approval at each)
1. Audio mix (mp3) ← **now**  2. Blocking preview (half-res)  3. Polish  4. Final full-res + `.srt`

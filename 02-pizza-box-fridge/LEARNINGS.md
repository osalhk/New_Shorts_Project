# 02-pizza-box-fridge — learnings

## Journal
- 2026-11-17 — reference — analysed the reference reel (ElevenLabs scribe_v1 STT for words+times, 1/3 fps grids): 18 s, ~9 cuts, 1–3 word captions, no hook/payoff → rebuilt per LEARNINGS (continuous space, phrase captions, hook + resolve).
- 2026-11-17 — user — chose 3D cartoon, ~25–30 s; for voice/music: "use the appropriate music used from the elevenlabs" → Callum v3 + ElevenLabs music (kitchen-hack bed).
- 2026-11-17 — voice — first script with many ellipses = 32.5 s of speech (6 s of pauses); cutting words (not speed) got 26.8 s.
- 2026-11-17 — sfx — ElevenLabs sound-generation rejects duration < 0.5 s (400 invalid_generation_settings); music API returned 429 "system_busy" → retry with 30 s backoff worked.
- 2026-11-17 — cues — "in"/"and"/"make" repeat in the script: always count occurrences (occ) across the whole narration, and keep cue order monotonic (a fridge-open cue landed after the slide → moved the fridge to be open from the hook).
- 2026-11-17 — bootstrap — `cp -al ../01-coin-toss/node_modules` (hard links) avoids a 1.3 GB copy on a nearly full disk.

- 2026-11-17 — user — "use the appropriate voices and sound effects for the video" → Callum's mysterious read doesn't suit a kitchen hack: content type decides the voice. Generated Liam / Will / Chris / Matilda with bright tags ([casual] [excited] [cheerful] [satisfied] [warmly]); default Liam (energetic creator). Same text: Liam 23 s, Chris 21.5 s, Matilda 23.4 s, Will 26.8 s — voice choice changes length a lot.
- 2026-11-17 — sfx — rebuilt the library as close-up ASMR cardboard foley + clean modern accents (pop, success chime); one sound per visible action (4 plate taps, 2 rips, 2 folds, slices per stack beat).
- 2026-11-17 — mix — transient-heavy foley loses ~0.8 LU in the limiter → mix.ts now iterates makeup gain until −14 LUFS (±0.3).
- 2026-11-17 — elevenlabs — concurrency limit is now **3** (was 4): run at most 2–3 requests at once.
- 2026-11-17 — user — approved `mix-liam.mp3` ("use this voice") and: "you want to choose appropriate voices instead of asking from me" → Claude picks the voice from the content type and goes straight to the next milestone; offer alternates only if the user rejects the pick.
- 2026-11-18 — cues — SFX on the *start* of "tuck"/"slides" fired before the motion it belongs to → put the click on the word that ends the action (`over` end, `in`), keep the start word as a motion cue without sfx.
- 2026-11-18 — rig — box = hinged panel tree (group per hinge, rotation = fold progress) reads as a real fold; the wedge layout (A floor, side flaps, W→F→T chain, gussets riding W/F/T) gives a 0.28×0.14 footprint = ¼ of the 0.4² box, matching the narration.
- 2026-11-18 — staging — Rafi standing square in front of the fridge blocked every fridge shot (frames were all shirt) → stand beside the opening (fridge-local x −0.52), camera ~30° off the fridge normal. An open fridge door swings into front cameras: open it ~140° (edge-on) and pull the camera back *before* it closes.
- 2026-11-18 — staging — counter depth 1.1 m with the lid/plates zone in FRONT of the base (not beside it): 9:16 frames depth (vertical) much better than width.
- 2026-11-18 — workflow — `npx remotion bundle` once + `remotion still build … --scale=0.4` for ~10 key frames + contact sheet = fast framing loop before any full render.
- 2026-11-18 — bug — custom ease `(x) => x*x` passed to `p()` isn't clamped: before the window (x<0) it squares to a huge value → fridge door snapped shut at 0.7 s. Always `clamp(x)` inside custom eases.
- 2026-11-18 — render — half-res at `--concurrency=2` gave split/duplicated tiles on 3 frames (2 GB MX550); `--concurrency=1` clean, 734 frames half-res ≈ 1 m 50 s.
- 2026-11-18 — camera — glides between distant keys (fridge ↔ counter) cut through the walking character; add a wide midpoint key (dist ~3.6, el ~30) that frames him carrying the box.
- 2026-11-18 — user — approved the blocking preview ("yes") → polish: Rafi's hands drive the reachable folds (tear, side flaps, tuck), thick gold ghost outline, full-res render + .srt.
- 2026-11-18 — user — final v1 render: "no changes" → approved as shipped.

## Retro — v1 (Liam, blocking approved → polish + full render), 2026-11-18

- **What the user approved / praised** (quotes): Liam mix — "use this voice"; blocking preview — "yes"; final v1 — "no changes" (approved first pass after blocking).
- **What the user rejected** (quotes → what changed): being asked to pick a voice — "you want to choose appropriate voices instead of asking from me" → Claude now chooses the voice from the content type (CLAUDE.md standing rule).
- **What cost the most time** (symptom → root cause → fix):
  - fridge shots all shirt/white → Rafi stood between camera and fridge, door swung into camera → stand beside the opening, door ~140°, camera ~30° off the fridge normal, pull back before the door closes.
  - door snapped shut at 0.7 s → unclamped custom ease `x*x` → clamp inside eases.
  - split/doubled frames → `--concurrency=2` on 2 GB VRAM → `--concurrency=1`.
- **Measured numbers worth keeping:** take 23 s + 1.5 s outro = 24.5 s (734 f); mix −14.3 LUFS / −1.6 dBTP; half-res render ≈ 1 m 50 s (concurrency 1); stills at `--scale=0.4` ≈ 3–4 s each.
- **Reusable code produced:** `src/episodes/pizza-box/BoxRig.tsx` (hinged-panel tree: Board/Wall/Glow + fold chains), `beats.ts` pattern (all motion = pure functions of frame keyed to `F(cue)`), `scripts/audio/srt.ts` (SRT from timeline pages).
- **Do differently next time:** pick the voice without asking; do a stills contact-sheet pass on hook + payoff framing before writing all the beats; design character reach (counter depth vs arm length) at layout time.
- **Promoted to root LEARNINGS.md:** 6, 6b (earlier), 13b, 16b, 17b, 20.

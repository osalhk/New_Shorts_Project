# Production pipeline (as proven on 01-coin-toss)

## 0. Plan
- Brief: topic, the one mechanism to *show*, tone, length (35–41 s), voice.
- Parallel planning by discipline (script/retention, camera/staging, audio sync), then merge into `docs/plan.md`.
- Get user approval before building; work in milestones.

## 1. Script & voice — `scripts/coin/elevenlabs-tts.ts`
- Write narration with v3 audio tags (`[curious]`, `[whispers]`, …). Voice: Callum `N2lVS1w4EtoT3dr4eOWO`.
- `POST /v1/text-to-speech/{voice}/with-timestamps`, model `eleven_v3`, stability 0.5, similarity 0.75
  → `<take>.mp3` + `<take>.align.json`. Generate a few takes; user picks.
- Replace a single line: `splice-ending.ts` (speak previous sentence as context, cut, splice).

## 2. Timeline — `scripts/coin/build-timeline.ts`
- `script.ts`: `TAKE`, `OUTRO`, `CUES` (anchored to words: `{name, word, occ, at, offset, lead, sfx}`), caption `PAGES`.
- Output `src/episodes/<short>/timeline.json` (event contact frames, caption pages). Everything reads this.

## 3. Sound — `gen-sfx.ts`, `gen-reactions.ts`, `splice-hook.ts`, `mix.ts`, `check-sync.ts`
- **Follow `.claude/skills/sound-design`** (layers, energy arc, placement, approved levels, prompts; proven on 04).
- SFX via `eleven_text_to_sound_v2`, ambience loop, music via `/v1/music` (instrumental, ~10% longer than video).
- TypeScript DSP mix: voice processing, speech-mask ducking, music automation, SFX at onsets, limiter,
  −14 LUFS / ≤ −1 dBTP. Run `check-sync.ts`. Send the user an mp3 preview for approval.

## 4. Picture
- One trick/time clock (τ) per action driving prop, hands and ghosts; remap τ for rewind/slow-mo.
- Camera keys interpolated in log space for distance/focal length; eased glides; mid keys to steer arcs.
- Captions/overlays from `timeline.json`. Run `check-continuity.ts`.
- Characters touching props or gesturing: follow the `character-hands` skill (`.claude/skills/character-hands`). Run `scripts/check-hands.ts` before every preview render.
- Framing loop: `remotion bundle` once → `remotion still build … --scale=0.4` at each beat → contact sheet → fix → only then a video render.

## 5. Review & render
- Half-res preview render → 2 fps contact sheets (`scripts/contact_sheet.py`) → user review.
- Final full-res render (see `rendering.md`) + `.srt` sidecar from caption pages.

## 6. Retro
- Fill `NN-slug/LEARNINGS.md` Retro, promote general rules to root `LEARNINGS.md`, commit + push.

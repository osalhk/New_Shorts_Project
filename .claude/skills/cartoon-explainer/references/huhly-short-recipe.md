# Huhly-style vertical short: proven recipe (latest: "He Hired a Coach to Help Him Relax", 2026-11-10)

Use this for any Huhly / Niko & Mira short that comes from a shot-by-shot prompt (12 shots × 3 s, 1080×1920, 30 fps).
Project root: `~/cartoon-explainer`. Copy the latest episode as the template:

| Piece | Template file |
|---|---|
| Shot data (lines, cameras, character keys, SFX cues, A/B/C keys) | `src/episodes/huhly-relaxation-coach/data.ts` |
| Renderer (scenes, 2D inserts, captions, film look) | `src/episodes/huhly-relaxation-coach/Episode.tsx` |
| Realistic set (sofa, window light shaft, plant, props) | `src/episodes/huhly-relaxation-coach/Set.tsx` |
| Audio (voice placement, music, SFX, ducking, stems, lip, SRT/VTT) | `scripts/relax-audio.ts` |
| Voice line list | `tools/tts/relax-lines.json`, `tools/tts/relax-parts.json` |
| Register | `src/Root.tsx` → `<Composition id=… durationInFrames={1080} fps={30}>` |

## Pipeline (in order)
1. **Read the prompt.** Copy its exact lines, shot frames and A/B/C keys into a new `data.ts` (`DEFS[]`, one per shot, `start` = shot frame; end = next start).
2. **Voices first. Kokoro is local and free; keep the cast voices fixed across episodes:**
   - narrator `af_heart`
   - Niko `am_michael` (speed 0.9–0.95)
   - Mira `af_bella` (speed 0.95–0.98)
   - tiny coach `am_puck` (speed 1.08; slower for vulnerable lines)

   Run `cd tools/tts && node gen.mjs <lines.json> ../../public/<ep>/vo af_heart 1` (run it in the background; ~2 min).
   - **Kokoro ignores "…".** For a hesitation, record the line in parts (`p04a`, `p04b`) and join them with real gaps: `parts: [{file, gap: 0.3–0.4}]` in data.ts.
   - Measure trimmed durations (threshold 0.01, +0.11 s pad) and set each line's `at` so it ends inside its shot. The audio script throws on overrun or overlap. The narrator may J-cut up to 0.3 s; laughs use `overlap: true, gain: 0.45, caption: false`.
   - Use ElevenLabs only if the user explicitly allows paid credits (see reference-rebuild.md).
3. **Audio:** run `npx tsx scripts/<ep>-audio.ts`, then `ADIR=public/<ep> TARGET=-15 scripts/ep2-mix.sh`, which gives about -15 LUFS / -1.5 dBTP.
   - The music bed is sparse 100 BPM plucks with a bass pulse. Remove it where the story turns emotional (cut with `cutTail`, then hard zero). Bring it back on soft mallets. Add one felt-piano note on the emotional beat.
   - SFX are small and synced to actions: paper snap, couch compression, sneaker taps, watch ticks, pen tap, rustle, napkin, paper land, two-note resolve. They stay 8–16 dB under speech. Run continuous room tone at -46 dB. Never a laugh track or harsh whistle.
   - Outputs: dialog, music_ducked, sfx, premix, mix.wav, `lip.json` per speaker (`castNiko`, `castMira`, `coach`), `audio-timing.json` phrases, and the SRT/VTT files.
4. **Picture: the quality stack that worked:**
   - `<Stage cam={cam} realistic>` gives a PMREM RoomEnvironment, soft shadows, ACES (not flat) and exposure 1.05. Keep floors at `envMapIntensity` ≈0.1–0.4 or they wash out.
   - Lighting: a warm key from the window (`#ffbf73`, 2.8, shadow radius 5, 2048 map), a teal bounce at 0.55 and a rim from behind at 0.7. Add an additive shader light-shaft from the window, plus distance fog.
   - Materials: `meshPhysicalMaterial` everywhere visible. Fabric: roughness 0.92 plus sheen. Wood: clearcoat 0.3. Mugs: clearcoat 0.6. Metal: metalness 1, roughness 0.2–0.3.
   - FilmLook overlay: a radial vignette (0.32) and SVG `feTurbulence` grain at 8% opacity, overlay blend, seed = frame % 97.
   - Punch-in (scale 0.95 → 1 over 7 frames) only on energetic cuts (`punch: true`). Emotional shots stay steady, and their captions don't bounce.
5. **Cameras:** use the `o(f, target, yawDeg, pitchDeg, dist, fov)` orbit helper. Distances that frame correctly with this rig (heads are big):
   - seated close-up of Niko: target head `[x, 1.70, z]`, dist **3.0**, fov 28–30
   - 3/4 profile: yaw ±38°, dist 3.7–3.9, fov 27. Yaw toward the side the character faces, or you get the back of his head.
   - medium frontal: dist 3.5 → pullback to 5.8 (fov 34–36)
   - two/three-shot on the sofa: dist 4.3–5.3, pitch 5–7°
   - over-the-shoulder: camera ~2.9 units from the subject, raised 0.3, behind the other character's shoulder
   - tiny coach (scale 0.2, head ≈ `SEAT_Y + 0.33`): eye level dist 0.7–0.75; heroic low from below `[+0.2, 0.68, +0.9]`
   - Vary every shot: low macro → pullback, heroic low, profile push, top-down 2D insert, cut to eye-edge, slow reveal pullback, OTS, gentle 2% push, sideways dolly, eye-level-with-small-character, OTS of the small character, close → cut to final wide.
6. **Characters:**
   - Seated characters use `seated()` to map poses to `sitHold`/`sitExplain`/`sitPress`/`sitPinch`. The sofa cushion top is 0.6 (the rig's sit seat is 0.62).
   - Small characters use `scale` plus `track.ground` (standing on a cushion). A seat for a scaled sitter must be `0.62 × scale` high (napkin pad 0.12 for scale 0.2).
   - Hide position changes behind a camera cut with `jump: true`.
   - The coach Look (`coach`) has `trim` (gold zip/stripes/collar plus whistle). The `clipboard` prop is in Props.tsx.
   - Keep props from being hidden behind Niko's resting hand (x ≈ -0.2 when he sits at -0.62).
7. **Text:** checklists, progress bars and labels are editable 2D SVG/HTML: full-frame inserts or `project()`-pinned chips. Never bake text into 3D.
   - Captions: 2–6 words, off-white 900 weight on rgba(28,30,34,.84), speaker label (NIKO teal / MIRA lilac / COACH gold), one yellow emphasis word, top 1360.
8. **Check stills** before rendering: `npx remotion bundle src/index.ts --out-dir build-stills`, then `scripts/stills-ep.sh <Comp> <scratch> 0.4 <frames…>`, then a PIL sheet. Check one frame per shot plus every cut. Expect 2–3 framing passes.
9. **Final render:** `scripts/render-ep.sh <Comp> <ep>` takes **~22 min for 1080 realistic frames**. Run it in the background and don't block on a 10-min wait. Afterwards:
   - ffprobe: 1080 frames, 36.0 s, h264 yuv420p, aac 48k
   - contact sheet via `-ss` seeks
   - cover.png
   - stems (dialog plus amix of music+sfx)
   - `production/storyboard.json` (dump SCENES and assert the frames are contiguous)
   - quality-report.md
   - youtube-metadata.md
   - open with `xdg-open`

## Gotchas
- Rendering is GPU-accelerated by default via `remotion.config.ts` (Chrome for Testing + ANGLE on the NVIDIA MX550, ~4× faster than software). Pass `--gl=swangle` (or `GL=swangle` for the scripts) to force software rendering. The bundled ffmpeg needs `LD_LIBRARY_PATH=node_modules/@remotion/compositor-linux-x64-gnu` and lacks fps/scale/select/tile filters.
- Never render stills from `build/` while a final render is using it. Use `build-stills`.
- tsc runs with noUnusedLocals, so delete helpers you copied but no longer use.
- Be honest in the report: the voices and the watch-through need a human listen. Say which steps were not verified.

---

# v2: Shared Huhly engine (2026-11-11, five-episode pack: Apology Printer, Spontaneous Hangout, Sandwich Committee, Argument Trophies, Pancake Photo)

Use this for every new 40 s / 12-scene Huhly prompt. Each episode is now about 4 thin files; the shared engine does the rest.

| Piece | File |
|---|---|
| Scene types, voices, camera helpers (`o`, `c`, `hold`, `mm(focal)`), `seatedTrack`, `standTrack`, `lineMaker`, `cue(t,id,note,"gap")` | `src/huhly/kit.ts` |
| Renderer: realistic Stage, punch-in, sentence-case outlined captions, film grain, macro/main world switch (`shot` starting `"m:"` = macro world) | `src/huhly/Engine.tsx` |
| Sets: `Apartment` (table / island / windowSeat / sunny / pendant), `Park` bench, `MacroTable` (1 unit ≈ 9 cm), `TextPlane` (crisp canvas text), `LightShaft`, PBR material helpers | `src/huhly/Sets.tsx` |
| Detailed macro hands: `HandAt tip yaw pitch roll pose who left` (fingertip lands on the target) | `src/huhly/MacroHand.tsx` |
| Audio engine: line placement + overrun/overlap guard, music by style, F/P/W/G/R effect library, auto-moves "gap" stings out of speech, ducking, stems, lip, captions, SRT/VTT, cue sheet, script-actual | `scripts/huhly/audio-engine.ts` (+ `ep-audio.ts`) |
| TTS export (splits " \| " pauses into part files) / measure | `scripts/huhly/make-lines.ts`, `scripts/huhly/measure.ts` |
| Serialised renders (flock) / verify + deliverables | `scripts/huhly/queue-render.sh`, `scripts/huhly/finalize.sh <ep> "<Title>"` |

## Per-episode files (copy the closest one)
- `lines.ts`: the exact script as a LINES table. `" | "` marks a real recorded pause; `gaps` sets its length; `speed` overrides the voice speed.
- `data.ts`: `DEFS` (12 scenes) with `L(id, at)`, chars, cams (sub-shots), `cue()` times in absolute seconds from the prompt, plus `MUSIC`.
  - `MUSIC` has `{ style: brushPluck | tickPizz | marimba | brass | shutterKeys, bpm, dropAt, warmAt, busyFrom, busyUntil }`.
- `Props.tsx`: props in macro units, scaled into the main set with `MAIN_SCALE` ≈ 0.1–0.14.
- `Episode.tsx`: `Macro` (switch on shot name), `Main` (state from scene index `i` and local frame `f`), and optional 2D `overlay`.

## Order of work
1. `lines.ts` for all episodes, then `make-lines` and Kokoro TTS. Run every episode's TTS in one background batch.
2. Run `measure`. Any line longer than its 3 s window: re-record brisker (speed 1.05–1.15) or tighten gaps.
3. Write `data.ts` + `Props` + `Episode`, then `ep-audio.ts <ep> [indoor|park]`, `ep2-mix.sh` at TARGET −15, and register the composition in Root.
4. Check stills (one per sub-shot), fix, then `queue-render.sh`. Build the next episode while the queue renders.
5. `finalize.sh` for each finished episode.

## Hard-won rules
- Name a seat's line-of-sight before choosing yaw. A close-up camera must not have the other character's head on the lens line. Across-the-table pairs (x = ±0.72): use yaw ±45° at dist 2.8 for 85 mm, or ±64° at dist ≤ 3.0.
- Macro hands: the sleeve must point away from the camera. With a front camera (+z), use yaw ≈ π ± 0.5 (fingers toward the lens). Overhead shots are fine with any yaw.
- Never name a component prop `key` (React reserves it).
- Turn off the pendant lamp (`pendant={false}`) when it sits above a head and confuses a hat or prop gag.
- A hat on a standing head rests at y ≈ 2.6; a seated head is ≈ 1.7.
- Render timeout: `render-ep.sh` uses `--timeout=240000`. The default 30 s fails when stills render at the same time.
- Never `pkill -f` with a pattern that matches your own shell. Kill the specific PIDs, including orphaned `chrome-headless-shell`.
- ffmpeg loudness on an mp4 needs `-vn`.
- Render time is about 25 min per 1200 frames alone, about 45 min while stills render alongside.

---

# v3: Narrated animal fable, 2.5D storybook (2026-11-12, "The Fox Who Sold Daylight", 72 s / 18 scenes / 2160 frames)

Use for any Huhly prompt with a **single narrator and an animal cast** (no Niko/Mira). This is a different visual system from v2: toon shading with ink outlines, not realistic PBR.

| Piece | File |
|---|---|
| Animal rig: 6 species (fox, squirrel, rabbit, hedgehog, deer, badger), inked toon shapes, ellipsoid eyes, **two-bone IK arms to world targets**, stepping legs from travelled distance, seated hips, gaze with the head lagging the eyes by 3 frames | `src/fable/Animal.tsx` |
| Toon/ink primitives (`P`, `Limb`, `Flat`), pixel-stable outline width (`inkFor`) | `src/fable/Ink.tsx` |
| Global-seconds keyframe tracks (`num/vec/step/opt`, `"cut"` jumps), IK, `toLocal`, toon gradient | `src/fable/kit.ts` |
| Storybook stage (flat colour, no ACES, soft shadows) | `src/fable/FableStage.tsx` |
| Model sheet comp (landscape) | `src/fable/ModelSheet.tsx` → `FableModelSheet` |
| Episode: `lines.ts`, `data.ts` (scenes, A/B cameras via `sh`/`shc`, cues with pan), **`timeline.ts`** (the whole world on one clock: canopy state, counts, holders, every character's blocking), `Set.tsx`, `Episode.tsx` | `src/episodes/huhly-fox-daylight/` |
| Audio: one script per fable (custom score arc, stereo ambience crossfaded by a world track, panned foley, measured level relationships) | `scripts/fox-audio.ts` |
| **Camera checker**: camera outside closed walls, inside a body, within 0.6 m of a head, occluders on the lens line | `scripts/fable/fox-shotcheck.ts` |
| Render captioned and clean versions serially / package | `scripts/fable/fox-render-all.sh`, `scripts/fable/fox-finalize.sh` |

## Hard-won rules (fable)
- **Author continuity on one global timeline** (`timeline.ts`), not per scene. Jar counts, basket counts, who holds which lantern (`"fox:L"`, `"slot"`, `"ground"`), curtain/roof state and lighting are tracks. Cameras only look at it. Time jumps are `"cut"` keys at a camera cut.
- **Interiors are small. Run the shot checker before every stills pass.** The first pass had 12 cameras outside closed curtains or inside bodies. The brief's lens values are full-frame guides: inside a 4×3 m set, use 30–45 mm at 0.8–1.7 m instead of 90 mm at 3 m.
- A character facing a wall can never show its face to an inside camera. **Stage the character facing the room** and have them look back over the shoulder (head yaw ≤ 1 rad plus the eyes).
- Hands: decide which paw holds what before blocking. Left = world −z when facing +x. A paw holding a lantern can't pull a cord; put the item down first (a `HOLD` key plus a reach-down arm key).
- The table must sit between the seller and the customer so both are in profile from the front camera. Keep handoff points within arm reach + lean (fox ≈ 0.5 + 0.2 m, rabbit ≈ 0.35 + 0.15 m).
- Lantern point lights near faces blow out toon shading: intensity ≈ 1.4, distance 2.6. Light through a seam: a spotlight at 1.5–5.5 plus an additive cone at ≤ 0.18 opacity.
- Enclosed interior: hemisphere 1.0 with a light violet (`#b0a8d8`) keeps the space dim but readable, never night.
- Audio levels that met the brief: dialog −3.2 dB headroom, music RMS −21.6 dB under speech, ambience −29 dB, foley peaks −12.5 dB. Then `ep2-mix.sh` at TARGET −15 gives −15.1 LUFS / −1.5 dBTP.
- Render time is about 2160 frames per 60–70 min. The clean (no-caption) version is a second composition with `captions:false` (the bundled ffmpeg has no overlay filter).

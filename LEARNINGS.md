# Cross-short learnings

Distilled rules that apply to every short. Each entry: rule — why (source short).
Update by merging/editing, not appending duplicates. Per-short detail lives in `NN-slug/LEARNINGS.md`.

## Project skills (our proven recipes — load the skill when its trigger applies)
- **`character-hands`** — any character whose hands touch props or gesture (pinch, point, tap, slide, grip a tool). MacroHands on IK arms, reach/wrist limits, smoothed tracks, `smoothArms`; gate with `check-hands.ts` (+ `check-grip.ts` for held tools, 07). Proven 01, 03, 05, 07. See 15b, 15h, 18b.
- **`sound-design`** — every short's audio: hook take, reaction vocals, ElevenLabs SFX/music prompts, layering + levels, drop/riser → boom, cue-word placement, ducking, mastering. Approved on 04 v2 ("now sound is looking good"); reference code `04-shirt-fold/scripts/audio/`.
- **`reference-analysis`** — whenever the user gives a reference video to study or re-create: frame-by-frame breakdown (cuts, camera, easing, faces, captions, VO, music, SFX) → beat table that drives the plan. Proven 04, reused on 07 (`07-infinite-chocolate/scripts/analyze-reference.py`).
- Everything else in `.claude/skills/` (`remotion-*`, `shorts-master`, `short-form-video`, `caption-animation`, `explainer-video`, `threejs-animation`) is a generic reference: when it conflicts with this file, this file wins.

## Story, retention, staging
1. **Viewers must always understand the space.** One continuous scene with eased glides; hold key info ≥ 0.8 s. — 11 hard cuts in 23 s was rejected as stressful/unclear (01-coin-toss v1).
2. **Show the mechanism directly** (slow-mo, ghost side-by-side comparison), not via abstract overlays. (01)
3. **Characters present, voice narrates.** No lip-sync/talking heads; characters act, react and look at the object on the voice beats. Talking-head lip-sync makes it boring. (01)
4. **Captions: one phrase per sentence, held ≥ 1 s (target 1.5 s)**, active-word highlight, a few gold keywords. 1–3 word flashes every 0.6 s are exhausting. Keep captions clear of the action's path. (01)
5b. **End how-to shorts with a real-speed replay** of the whole action in the claimed time (05: 2.2 s) — proves the claim and invites rewatches. One shared `REPLAY` constant maps picture frames and the mix. (05)
5c. **Long stories (~60 s, several places) = separate sets + soft wipes.** Build each location at its own world origin (60 m apart), keep orbit keys per location with smoothing clamped inside it, and join them with a ±9-frame radial wipe tinted to the next set (snow/parchment/smoke/ember). This still counts as "no hard cuts"; approved without changes on 06.
5. **Loop the ending** into the opening beat, but give the last line a complete sentence + short music outro — a cut-off "which is exactly why—" felt unfinished. (01)

## Audio
6. **Tone matches the content type.** Mystery/trick (01): curious/serious — plucks, bonks, marimba, laughs were rejected as "funny"; D-minor underscore + cinematic hits, Callum with `[curious] [intrigued] [whispers]`. Life hack (02): bright creator read (Liam, `[casual] [excited] [cheerful] [satisfied]`), close-up ASMR cardboard foley + clean pop/chime accents. (01, 02)
6b. **Choose the voice yourself — don't ask the user to pick.** User: "you want to choose appropriate voices instead of asking from me". Render the fitting voice and move on; alternates only if rejected. Voice changes length a lot (same text: Chris 21.5 s … Will 26.8 s). (02)
7. **Never guess word timings.** Use ElevenLabs `/with-timestamps` character alignment. (01)
8. **One source of truth.** Cues reference *words* in `script.ts`; `build-timeline.ts` → `timeline.json`; picture, SFX, captions, music automation read it. Change the voice → rebuild → everything follows. (01)
9. **ElevenLabs v3 ignores `speed`** (longer takes at 1.1/1.2) — edit text to change length. **No `previous_text`** — speak preceding line as context, cut it, splice. **Concurrency is 3** (a 4th → 429): SFX with 2 workers + music, reactions sequential. `sound-generation` needs ≥ 0.5 s. (01, 02, 04)
9b. **Never regenerate an approved take to add a line** — generate only the new line in the same voice/settings and splice it with merged, time-shifted alignment (`04/scripts/audio/splice-hook.ts`), then STT the result. (04)
10. **Music must outlast the picture** — generate ~10% longer (45 s for a 41 s short). (01)
11. **Bundled ffmpeg is minimal** (no alimiter/fps/scale): do DSP in TypeScript; ffmpeg only for decode + loudnorm measurement. Master −14 LUFS / ≤ −1 dBTP. (01)
12a. **Energy arc beats a flat bed.** 04 v1 (calm VO, soft bed, light foley, voice 13.8 dB over music) = "boring vibe". v2 was approved ("now sound is looking good") with the same voice plus:
  - a spoken hook with a hit;
  - an upbeat consistent-energy track at voice ≈ 11 dB over music;
  - a whoosh on every camera glide;
  - **a music drop** (gain 0.22 + lowpass 500 Hz) on the confusion beat while a **riser builds and ends on a boom** at the reveal, with the full music snapping back on that frame;
  - a sparkle/ding on the payoff.
  Full recipe, levels and prompts: `.claude/skills/sound-design`. (04)
12b. **Character reaction vocals** ("Hmm?", "Huh?", "Wait… what?", "Whoa!") in a second voice, only in measured narration pauses ≥ 0.3 s, length-capped, each with a matching face + look to camera. User asked for them for engagement. (04)
12. **Verify sync numerically** (`check-sync.ts`: SFX onsets ±1 frame, silences truly silent, voice ~12 dB over music) and let the user approve the audio-only mix before deep picture work. (01)

## Camera & picture
13. **9:16 is narrow** — horizontal FOV ≈ 56% of vertical; pull back / go more frontal than intuition says. (01)
13c. **Size the camera from the cast height:** the standing cast is ~2.3 m tall, so first-pass framings at "human" distances were ~2× too tight (inside hats and torsos). Start at dist ≈ 2.2 × the framed height, put work surfaces at reach (block 0.85 m), and lift anything the camera must see past hats and wigs (06: sticks at 2.5 m, shot from below). (06)
13d. **No true overhead shots of table work with this cast:** the big heads (0.64 m + hair) lean over a 0.85 m table, so an overhead camera at any height (incl. 4.5 m telephoto) looked straight into Jo's hair. Use a high ~62° view from the side opposite the worker (az ≈ −30): heads fall above the frame's top edge and the working arm enters from the side like a reference hand. Watchers step back (~1.35 m) while the camera is high. (07)
13b. **Lay out for 9:16 depth, not width:** put the second work zone in front of/behind the first (vertical in frame), not beside it; check that nothing (character, open doors) sits between camera and subject at every key, and route long glides through a wide midpoint key instead of through a character. (02)
14. **Hands read badly end-on** — shoot from the thumb side, slightly above. (01)
15. **Check camera elevation against the physics** the story claims (a low camera showed the silver underside of a "gold-always-up" wobble). (01)
15b. **Hands: solve against the real arm, smooth in time, aim gestures at the lens.** Floating hands, stop-start keys and box-seam joints were rejected as "fake" ("hands move without arm… not smooth"). The full recipe is the `character-hands` skill: shoulder-based reach clamp, 50° wrist limit, forearm-aimed contacts, Gaussian-filtered tracks, staggered and living fingers, `smoothArms`. (03)
15k. **Held tools: interpolate the tool about the hand, check reach every frame.** Cross-fading a knife's endpoints spun the handle (52 cm wrist jump); interpolating the grip point + blade angle (shortest way) turns the wrist instead. Let actors take a small step along the table to keep every stroke within 0.67 m of the shoulder (`07/scripts/check-grip.ts`: reach, wrist jumps, fingers-in-table). Skip tool moves the fast-forward beats don't need. (07)
15d. **Hands and faces follow the cast style in `../sample images for animations/`** (clay/vinyl-toy look): chunky soft fingers that are one smooth tapered tube each, fingers close together, thick palm, matte skin, no crease/tendon/knuckle decals; eyes = soft rounded whites + round dark-brown iris with catch-lights + dark upper lid line, thick sculpted brows. Thin segmented fingers were called "very abnormal". Compare stills with those images before every render. (04)
15f. **Elbow IK pole by hand height** (same function in Character.tsx and hands.ts `ARM_POLE`): back/down `[0.4, −0.5, −1]` for table work (elbow up/back, forearm slopes down), blending to mostly-down `[0.5, −1, −0.3]` for raised hands. A two-bone IK flips the elbow when the hand points opposite the pole; a fixed back pole broke hands held up in front, a fixed down pole put elbows under the table, a fixed out pole broke cross-body reaches. Check `poleAngle` < ~160° on every beat. (04)
15e. **Nothing may ever pass through anything else — user's absolute rule** ("never at any time make one object pass through another"). Hands vs hands/forearms (`check-hands` `overlap`), fingers vs table/props (`keepAboveTable`: fingers curl onto the surface, then the hand lifts), cloth vs face/body/arms (lift carried cloth over an arm, let flaps hang with gravity, keep held cloth below the face). Fix by staging and contact, never by hiding it with the camera. Check every beat numerically, then on full-res crops. (04)
15h. **Enforce no-interpenetration by construction + every-frame gates.** Cloth = thick sheet folded by a chain of bend folds (radius > stack) so layers can't cross; contact hands placed from fingertip targets on the cloth's outer faces; elbow-swivel and grip-roll 1-DOF clearance solvers smoothed with a *circular* mean + graded fallback (linear mean → 85 mm overlaps, hard fallback → 5–20 cm wrist pops). Gate renders on `check-collisions.ts` + `check-motion.ts`; keep them strict (user rejected loosening the grip exemption 3 → 4 cm) and give solvers the *same* tolerance rules as the checker, or they chase noise and pop. Recipe: `character-hands` skill. (05)
15i. **Toy-block style (05, from the channel thumbnails):** chunky square blocks with *softly bevelled* edges — not raw pixel voxels and NOT round ("they are square type but not round ones. they are smooth in square"). `RoundedBoxGeometry` r ≈ 10–14 % of the smallest side (≤ 1.4 cm), smooth painted wood/fabric, ~1.3× head, toy face (big eyes + highlights, thick brows, blush), chunky close fingers + thick palm. Keep visual shapes inside the collision boxes so checks stay valid. (05)
15g. **Scale the furniture to the cast.** A seated cartoon cast needs the table ≥ ~20 cm below the shoulders, or the elbows sink into the table and every forearm rises to the work (hands lie flat, fingers sink). 04: TOP 0.78 → 0.72 for CS 0.8. (04)
15c. **Cartoon cast vs small props:** at scale 1 the cast's heads were 2× a match's length and blocked the puzzle on every lean → cast at 0.7 scale, set beside the front cameras, no leaning over the subject during push-ins. (03)
15j. **Camera grammar for how-to shorts:** low table-height side hook; over-the-shoulder POV for the "how-to" steps; low side angle when arms cross (shows the clearance); slow orbit around the money shot; short push-ins on key words; warm rim light from the window to separate the cast. Dress the room (plants, shelf, basket) but outside the work zone so nothing can collide. User approved all of it for 05 v3. (05)
16. **Automate continuity checks** for per-frame jumps of pose/prop/wrist (`check-continuity.ts`). (01)

## Rendering
16b. **Physical props = hinged panel trees** (one group per hinge, rotation = fold progress, children ride along); motion as pure functions of frame keyed to timeline cues; clamp inside every custom ease. (02)
17. GPU: Chrome for Testing + `--gl=angle` + forced NVIDIA EGL vendor (user not in render/video groups) → ~3.9× faster. Latency-bound: more concurrency doesn't help. (01)

17a. **GPU frames can be captured half-drawn** (last-drawn meshes missing at random; swangle renders them correctly). `Stage.tsx` runs `GpuFinish`: `scene.onAfterRender = () => gl.getContext().finish()`. Keep it in every short. (03)
17c. **Don't pass `--gl=` on the CLI** (it overrides the config's ANGLE + NVIDIA EGL), and never `pkill -f "remotion render"` in the same command as a render: it kills its own shell (exit 144). (06)
17b. **2 GB VRAM: always `--concurrency=1`** for 3D (concurrency 2 produced split/duplicated tiles even at half-res). Framing loop: `remotion bundle` once → `remotion still build … --scale=0.4` on ~10 key frames → contact sheet. (02)

## Process
18. Split planning by discipline (script/retention, camera/staging, audio sync) with separate agents, then merge — the merge surfaces conflicts early. (01) **Execution too:** the user asked for parallel agents per discipline (audio, picture, docs), each owning separate files so they never edit the same file. (05)
18c. **Run long checks in the background, in parallel with renders** — a full every-frame collision check takes 11–19 min for ~1000 f; CPU is the bottleneck, so expect renders to slow while it runs. (05)
18b. **Plan for 3 rounds of animation feedback on character work** unless the `character-hands` skill is followed from the start. In 03 the hands needed v2 → v4 (detail, then attachment and smoothness, then joints and gestures). Show stills of hands at contact and gesture beats early. (03)
19. Keep the previous approved version archived before a big rework; work in milestones with user approval at each. (01)
19b. **Camera paths: filter in time too** — eased orbit keys stop dead at each key; a Gaussian over the sampled path (σ ≈ 7 f) keeps glides flowing. Route glides above heads with a mid key, and make the last frame equal frame 0 for a seamless loop. (03) Route glides *away from the actor first* (slide the camera to the far side, then up); straighten a leaning actor before the camera lifts off a close view. (03, 07)
19c. **Verify v3 takes with STT** (ElevenLabs scribe_v1) before building on them: it's cheap, and v3 can drop or alter words. **Risers/swells must END on their word** (`place(..., {endAt:true})`). (03)
20. **Put each SFX on the word that *ends* its action** ("…over" for a tuck click, "in" for a slide), not the word that starts it; keep the start word as a motion-only cue. (02)

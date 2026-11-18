# Cross-short learnings

Distilled rules that apply to every short. Each entry: rule — why (source short).
Update by merging/editing, not appending duplicates. Per-short detail lives in `NN-slug/LEARNINGS.md`.

## Story, retention, staging
1. **Viewers must always understand the space.** One continuous scene with eased glides; hold key info ≥ 0.8 s. — 11 hard cuts in 23 s was rejected as stressful/unclear (01-coin-toss v1).
2. **Show the mechanism directly** (slow-mo, ghost side-by-side comparison), not via abstract overlays. (01)
3. **Characters present, voice narrates.** No lip-sync/talking heads; characters act, react and look at the object on the voice beats. Talking-head lip-sync makes it boring. (01)
4. **Captions: one phrase per sentence, held ≥ 1 s (target 1.5 s)**, active-word highlight, a few gold keywords. 1–3 word flashes every 0.6 s are exhausting. Keep captions clear of the action's path. (01)
5. **Loop the ending** into the opening beat, but give the last line a complete sentence + short music outro — a cut-off "which is exactly why—" felt unfinished. (01)

## Audio
6. **Tone matches the content type.** Mystery/trick (01): curious/serious — plucks, bonks, marimba, laughs were rejected as "funny"; D-minor underscore + cinematic hits, Callum with `[curious] [intrigued] [whispers]`. Life hack (02): bright creator read (Liam, `[casual] [excited] [cheerful] [satisfied]`), close-up ASMR cardboard foley + clean pop/chime accents. (01, 02)
6b. **Choose the voice yourself — don't ask the user to pick.** User: "you want to choose appropriate voices instead of asking from me". Render the fitting voice and move on; alternates only if rejected. Voice changes length a lot (same text: Chris 21.5 s … Will 26.8 s). (02)
7. **Never guess word timings.** Use ElevenLabs `/with-timestamps` character alignment. (01)
8. **One source of truth.** Cues reference *words* in `script.ts`; `build-timeline.ts` → `timeline.json`; picture, SFX, captions, music automation read it. Change the voice → rebuild → everything follows. (01)
9. **ElevenLabs v3 ignores `speed`** (longer takes at 1.1/1.2) — edit text to change length. **No `previous_text`** — speak preceding line as context, cut it, splice. Account concurrency limit is now **3** (was 4) — run ≤ 3 requests at once. (01, 02) (01)
10. **Music must outlast the picture** — generate ~10% longer (45 s for a 41 s short). (01)
11. **Bundled ffmpeg is minimal** (no alimiter/fps/scale): do DSP in TypeScript; ffmpeg only for decode + loudnorm measurement. Master −14 LUFS / ≤ −1 dBTP. (01)
12. **Verify sync numerically** (`check-sync.ts`: SFX onsets ±1 frame, silences truly silent, voice ~12 dB over music) and let the user approve the audio-only mix before deep picture work. (01)

## Camera & picture
13. **9:16 is narrow** — horizontal FOV ≈ 56% of vertical; pull back / go more frontal than intuition says. (01)
13b. **Lay out for 9:16 depth, not width:** put the second work zone in front of/behind the first (vertical in frame), not beside it; check that nothing (character, open doors) sits between camera and subject at every key, and route long glides through a wide midpoint key instead of through a character. (02)
14. **Hands read badly end-on** — shoot from the thumb side, slightly above. (01)
15. **Check camera elevation against the physics** the story claims (a low camera showed the silver underside of a "gold-always-up" wobble). (01)
15b. **Hands: solve against the real arm, smooth in time, aim gestures at the lens.** Floating hands, stop-start keys and box-seam joints were rejected as "fake" ("hands move without arm… not smooth"). The full recipe is the `character-hands` skill: shoulder-based reach clamp, 50° wrist limit, forearm-aimed contacts, Gaussian-filtered tracks, staggered and living fingers, `smoothArms`. (03)
15c. **Cartoon cast vs small props:** at scale 1 the cast's heads were 2× a match's length and blocked the puzzle on every lean → cast at 0.7 scale, set beside the front cameras, no leaning over the subject during push-ins. (03)
16. **Automate continuity checks** for per-frame jumps of pose/prop/wrist (`check-continuity.ts`). (01)

## Rendering
16b. **Physical props = hinged panel trees** (one group per hinge, rotation = fold progress, children ride along); motion as pure functions of frame keyed to timeline cues; clamp inside every custom ease. (02)
17. GPU: Chrome for Testing + `--gl=angle` + forced NVIDIA EGL vendor (user not in render/video groups) → ~3.9× faster. Latency-bound: more concurrency doesn't help. (01)

17a. **GPU frames can be captured half-drawn** (last-drawn meshes missing at random; swangle renders them correctly). `Stage.tsx` runs `GpuFinish`: `scene.onAfterRender = () => gl.getContext().finish()`. Keep it in every short. (03)
17b. **2 GB VRAM: always `--concurrency=1`** for 3D (concurrency 2 produced split/duplicated tiles even at half-res). Framing loop: `remotion bundle` once → `remotion still build … --scale=0.4` on ~10 key frames → contact sheet. (02)

## Process
18. Split planning by discipline (script/retention, camera/staging, audio sync) with separate agents, then merge — the merge surfaces conflicts early. (01)
18b. **Plan for 3 rounds of animation feedback on character work** unless the `character-hands` skill is followed from the start. In 03 the hands needed v2 → v4 (detail, then attachment and smoothness, then joints and gestures). Show stills of hands at contact and gesture beats early. (03)
19. Keep the previous approved version archived before a big rework; work in milestones with user approval at each. (01)
19b. **Camera paths: filter in time too** — eased orbit keys stop dead at each key; a Gaussian over the sampled path (σ ≈ 7 f) keeps glides flowing. Route glides above heads with a mid key, and make the last frame equal frame 0 for a seamless loop. (03)
19c. **Verify v3 takes with STT** (ElevenLabs scribe_v1) before building on them: it's cheap, and v3 can drop or alter words. **Risers/swells must END on their word** (`place(..., {endAt:true})`). (03)
20. **Put each SFX on the word that *ends* its action** ("…over" for a tuck click, "in" for a slide), not the word that starts it; keep the start word as a motion-only cue. (02)

# 01-coin-toss — learnings

Full narrative: `docs/coin-toss-journey.md` (v1 → v2, with top-15 learnings). This file holds the
running journal and retros; general rules are promoted to `../LEARNINGS.md`.

## Journal
- 2026-11-?? — v1 — 11 hard cuts in 23 s, guessed word timings, 1–3 word captions → user: "no viral potential", stressful/unclear → full v2 rework.
- 2026-11-17 — audio — ElevenLabs v3 `speed` 1.1/1.2 made takes *longer* → keep default, edit text for length.
- 2026-11-17 — audio — user: background "is like funny" → re-prompted SFX/music as cinematic D-minor investigation bed.
- 2026-11-17 — audio — user: "the mix audio is like over without completing" → complete final line + 1.6 s music outro.
- 2026-11-17 — render — GPU unusable (not in render group) → forced NVIDIA EGL vendor + Chrome for Testing + ANGLE: 0.54 → 2.1 fps.

- 2026-11-17 — render — verification render in the new repo vs the approved preview: audio bit-identical; code identical. GPU video render at concurrency 4 → ~20 broken frames (tiled/garbled, missing heads); at concurrency 1 → 7 frames with a missing mesh (arm piece, eyelids), while single-frame `remotion still` of the same frames matches the old project exactly (PSNR 46–68 dB). → Video renders can drop meshes sporadically: always PSNR/SSIM-compare against a reference and re-render bad frames before delivering.

## Retro — v2 cartoon (approved)
- Approved: continuous café scene, Callum take, cinematic mix, complete ending + outro.
- Rejected: hard cuts, comedic SFX, cut-off ending.
- Promoted: root LEARNINGS 1–19.


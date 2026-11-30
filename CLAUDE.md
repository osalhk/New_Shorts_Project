# New Shorts Project — instructions for Claude

This repo is the home for every YouTube Short / Reel we make. Each short lives in its own numbered,
self-contained folder (`NN-slug/`), and the knowledge from each one feeds the next.

## Repo layout

```
New_Shorts_Project/
├── CLAUDE.md              ← this file (rules + learning protocol)
├── LEARNINGS.md           ← cross-short learnings, distilled. READ FIRST before planning any short.
├── README.md              ← human overview + index of shorts
├── playbook/              ← how-to guides (pipeline, rendering, machine)
├── templates/             ← plan.md / retro.md / short README skeletons
├── .claude/skills/        ← project skills (character-hands = our hand/arm recipe; remotion-*, short-form-video, … are generic refs)
└── NN-slug/               ← one short = one self-contained Remotion project
    ├── README.md          ← status, how to run, compositions, asset locations
    ├── LEARNINGS.md       ← this short's journal + retro (append-only while working)
    ├── docs/              ← plans, research, journey; docs/archive/ = superseded versions
    ├── src/               ← Remotion/React/three code (Root.tsx registers this short's compositions)
    ├── scripts/           ← audio/TTS/timeline/mix/asset pipelines for this short
    ├── public/            ← audio, fonts, assets (staticFile root)
    └── package.json, remotion.config.ts, tsconfig.json, .env.example
```

## Starting a new short

1. Read `LEARNINGS.md` and the `playbook/` guides. Skim the newest `NN-*/LEARNINGS.md`.
2. Create `NN-slug/` with the next number (`04-…`, `05-…`). Bootstrap it by copying the reusable
   skeleton from the most recent short (10 is the latest: one-hand cooking with held tools, grip frames + every-frame collision gate; 07 has check-grip.ts): `package.json`, `remotion.config.ts`, `tsconfig.json`,
   `.gitignore`, `.env.example`, `src/index.ts`, `src/lib/`, `src/overlay/`, `src/three/` (Stage has `GpuFinish`,
   Character has `smoothArms`), `src/huhly/`, `src/fable/`, `src/shorts/`, `scripts/audio/` and `scripts/contact_sheet.py`.
   If the cast touches props or gestures, also copy `hands.ts` + `acting.ts` + `scripts/check-hands.ts` from 03 and follow
   `.claude/skills/character-hands`. Use `cp -al ../03-*/node_modules` (hard links) to save disk. Do not import across short
   folders — each short must build and render on its own.
3. Copy `templates/plan.md` → `NN-slug/docs/plan.md` and `templates/short-README.md` → `NN-slug/README.md`.
   Plan before building; ask the user about tone, length and style when unclear. **Choose the voice yourself** (see below) — don't ask.
4. Add the short to the index table in `README.md`.

## Learning protocol (mandatory)

The goal is that every short is better than the last. Capture learnings **while working**, not only at the end.

- **During work:** append to `NN-slug/LEARNINGS.md` (Journal section) whenever any of these happen:
  - the user gives feedback, approves or rejects something (quote their words, then the change made);
  - a bug / dead end costs real time (symptom → root cause → fix);
  - a number is found by measurement (render speed, VRAM limit, timing, loudness, framing values);
  - a tool/API behaves unexpectedly (limits, ignored params, workarounds).
  Format: `- YYYY-MM-DD — <area> — <what happened> → <what we do now>`.
- **When a short ships (or a version is approved):** fill the Retro section of `NN-slug/LEARNINGS.md`
  using `templates/retro.md`, then **promote** anything that generalises into the root `LEARNINGS.md`
  (edit/merge existing entries rather than duplicating; delete entries proven wrong). Update the
  relevant `playbook/` guide if a procedure changed.
- Keep root `LEARNINGS.md` short and actionable: rules with a one-line *why* and the short they came from.
- Never write secrets (API keys) into any learnings or docs.

## Standing rules (from user feedback so far)

- One continuous scene, eased camera glides, no hard-cut montage; the viewer must always understand the space.
- Show the mechanism directly (slow-mo, side-by-side), don't imply it with abstract overlays.
- Tone: mystery/trick shorts stay curious / serious (no comedic SFX). Life hacks and reference re-creations follow the reference and go **energetic**: hook hit, upbeat track, whooshes, a music drop + riser → boom on the reveal, character reaction vocals (04, approved). Recipe: `.claude/skills/sound-design`.
- Hands and faces must look attached, smooth and alive (coin-toss is the bar): follow `.claude/skills/character-hands`.
- Toy-block look (channel thumbnails): chunky square blocks with softly bevelled edges — not raw voxels, not round (05).
- Nothing may pass through anything (hands, arms, cloth, props, table): verify with `check-collisions.ts` + `check-motion.ts` (and `check-hands.ts`) before every render; fix geometry, never loosen the checker (05).
- Narration is voice-over (ElevenLabs v3); characters *present* the action — no lip-sync.
- **Pick the voice to fit the content, don't ask the user to choose:** mystery/trick → Callum (husky, `[curious]`); life-hack/kitchen/DIY → Liam (energetic creator, `[casual] [excited] [cheerful]`). Render with your pick; offer alternates only if the user rejects it.
- Audio sync from measured timestamps only; one source of truth (`script.ts` → `timeline.json`). Verify each voice take with ElevenLabs STT before building on it.
- Voice alone is flat: always layer ambience + music + action SFX + camera whooshes; open with a spoken hook; give the ending a complete line + music outro.
- 9:16, 1080×1920, 30 fps; 25–41 s has been approved (02 24.5 s, 03 32.2 s, 01 ~41 s).
- Milestones with user approval: audio mix → blocking preview (half-res) → polish → final full-res + `.srt`. Before each video render: stills contact sheet at every beat, then `check-hands.ts` if hands are animated.
- Commit and push to GitHub at meaningful milestones (the user moves between laptops via this repo). Renders in `out/` are not in git; tell the user to re-render or copy them.

## Practicalities

- Generic skills in `.claude/skills/` (remotion-*, short-form-video, caption-animation, …) are references only.
  When a skill conflicts with `LEARNINGS.md` or the standing rules above, **the learnings win**.
- First render on a fresh clone downloads Chrome for Testing (~150 MB) into `node_modules/.remotion/` — slow once, then cached.

- Secrets: `ELEVENLABS_API_KEY` in each short's gitignored `.env` (see `.env.example`). Never commit or echo it.
- Run a short: `cd NN-slug && npm install && npx remotion studio`. **Render outputs go in `NN-slug/out/`** (gitignored), e.g. `npx remotion render src/index.ts <Comp> out/<name>.mp4`.
- GPU rendering setup and limits: see `playbook/rendering.md`.
- Large/regenerable files (renders, bundles, raw downloads) stay out of git; keep `public/` assets
  needed to render in git (single files must be < 100 MB).

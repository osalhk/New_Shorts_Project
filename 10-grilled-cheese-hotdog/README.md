# 10-grilled-cheese-hotdog — The crispy grilled-cheese hot dog hack

**Status:** v2 rendered for review — `out/grilled-cheese-hotdog-v2.mp4` (human-like limbs: toy hands that grow out of the sleeves on every arm, planted-feet legs with real steps + weight shift, torso follows the hand). v1 final: `out/grilled-cheese-hotdog.mp4` + `.srt` + cover (audio "A", blocking "A").
**Spec:** 1080×1920, 30 fps, 1119 frames (37.3 s). Voices: narrator Liam, Mira = Sarah (ElevenLabs v3, per-line takes, STT word-perfect).
Re-creation of the user's reference (`reference/`, gitignored) with our cartoon cast — see `docs/reference-analysis.md`, `docs/plan.md` (incl. SEO pack).

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/` plans · `scripts/` pipelines + gates · `src/episodes/hotdog/` script, timeline, layout (grips + hand keys), build (camera, solved hand, props), Kitchen, Food, Episode · `public/hotdog/` takes, sfx, mix

## Compositions
| Id | What |
|----|------|
| `Hotdog` | the short (with mix) |
| `HotdogDebug` | same, silent (stills) |
| `HotdogWide` | dev: floor-level side camera to check legs/steps |
| `HotdogCover` | 1-frame YouTube cover (golden crust reveal + "CHEESE SIDE DOWN?!") |

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts [lineId ...] && npx tsx scripts/audio/stt-check.ts
npx tsx scripts/audio/gen-sfx.ts
npx tsx scripts/audio/build-timeline.ts && npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Checks before a render
```bash
npx tsx scripts/check-collisions.ts && npx tsx scripts/check-hands.ts && npx tsc --noEmit -p . && npx remotion bundle --out-dir build
scripts/stills.sh 10 160 300 437 548 600 726 812 922 1100   # → out/sheet-all.jpg
```

## Render
```bash
npx remotion render build Hotdog out/hotdog-blocking.mp4 --scale=0.5 --concurrency=1   # preview
npx remotion render build Hotdog out/grilled-cheese-hotdog.mp4 --concurrency=1        # final
npx tsx scripts/audio/srt.ts out/grilled-cheese-hotdog.srt
npx remotion still build HotdogCover out/hotdog-cover.jpg
```

## Upload pack
Title, description, tags, pinned comment: `docs/plan.md` → "YouTube Shorts SEO pack".

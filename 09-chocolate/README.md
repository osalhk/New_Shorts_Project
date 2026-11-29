# 09-chocolate — Win the last chocolate bar with rock-paper-scissors psychology

**Status:** final v1 rendered — `out/rps-chocolate.mp4` + `out/rps-chocolate.srt` + cover `out/rps-cover.jpg` (audio "a", blocking v2 "A")
**Spec:** 1080×1920, 30 fps, 1222 frames (40.7 s). Voices: narrator Callum, Niko = Liam, Mira = Sarah (ElevenLabs v3, per-line takes).
Re-creation of the user's RPS mind-trick reference (`reference/`, gitignored) — see `docs/reference-analysis.md`, `docs/plan.md` (incl. SEO pack).

## Run
```bash
npm install && npx remotion studio
```

## Layout
- `docs/` plans · `scripts/` pipelines · `src/episodes/rps/` script + timeline + picture · `public/rps/` takes, sfx, mix

## Compositions
| Id | What |
|----|------|
| `RPS` | the short (with mix) |
| `RPSDebug` | same, silent (stills) |
| `RPSCover` | 1-frame YouTube cover (round-1 reveal + "WIN EVERY TIME") |

## Regenerating audio
```bash
npx tsx scripts/audio/tts.ts [lineId ...] && npx tsx scripts/audio/stt-check.ts
npx tsx scripts/audio/gen-sfx.ts
npx tsx scripts/audio/build-timeline.ts && npx tsx scripts/audio/mix.ts && npx tsx scripts/audio/check-sync.ts
```

## Checks before a render
```bash
npx tsx scripts/check-collisions.ts && npx tsx scripts/check-hands.ts && npx tsc --noEmit -p . && npx remotion bundle --out-dir build
scripts/stills.sh 10 160 280 456 615 720 822 935 1028 1195   # → out/sheet-all.jpg
```

## Render
```bash
npx remotion render build RPS out/rps-blocking.mp4 --scale=0.5 --concurrency=1   # preview
npx remotion render build RPS out/rps-chocolate.mp4 --concurrency=1               # final
npx tsx scripts/audio/srt.ts out/rps-chocolate.srt
```

## Upload pack
Title, description, tags, pinned comment: `docs/plan.md` → "YouTube Shorts SEO pack". Cover: `npx remotion still build RPSCover out/rps-cover.jpg`.

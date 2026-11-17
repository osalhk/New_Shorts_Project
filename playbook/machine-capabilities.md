# Capability report (2026-11-10)

Machine: Linux 6.17, 12 CPU threads, 14 GiB RAM, Intel Iris Xe + NVIDIA MX550, ~22 GB free disk at start.

| Capability | Status | Decision |
|---|---|---|
| Node.js / npm | v22.14.0 / 10.9.2 | used |
| Python | 3.13.7 (Pillow 11.3 available, no numpy) | contact sheets only |
| System FFmpeg / ffprobe | **not installed** | used Remotion's bundled ffmpeg/ffprobe (`node_modules/@remotion/compositor-linux-x64-gnu`) |
| Remotion | 4.0.542 (+ @remotion/three, transitions, captions) | renderer and timeline |
| Three.js / R3F / drei | 0.187.0 / 9.8.2 / 10.7.9 | 3D characters and sets |
| WebGL in headless Chrome | `--gl=angle` and `--gl=egl` **failed** to create a context; `--gl=swangle` (software) works | all renders use swangle; measured ~0.45 s/frame at 1080×1920, concurrency 6 |
| Blender | not installed | not needed; all geometry is procedural |
| Local speech engine (piper, espeak, festival…) | none found | silent preview |
| Local aligner / transcriber (whisper…) | none found | captions timed provisionally from text |
| Web research | WebSearch/WebFetch available; FRA 2026 course PDF blocked (403); eCFR blocked by bot check | used FRA/Volpe report, LII mirror of 49 CFR 213.119, OpenStax |

## MCP servers configured in Claude Code (`claude mcp list`)
| Server | Status | Use in this project |
|---|---|---|
| claude.ai Claude Docs | connected | not used |
| plugin:vercel | connected | not relevant |
| elevenlabs (hosted voice/image/video) | connected | **disabled**: paid hosted service; not selected; voice licence and credit cost unverified |
| design plugins (Slack, Figma, Linear, Atlassian, Notion, Intercom) | need authentication | not relevant |
| Higgsfield skills (user-level) | present as skills | **disabled**: hosted paid generation |

No connector was invoked, no upload was made, no money was spent. Generative video (e.g. any "Seedance" route) remained disabled; no such MCP is configured here.

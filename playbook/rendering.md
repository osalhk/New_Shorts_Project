# Rendering

## GPU setup (Linux + NVIDIA, user not in `render`/`video` groups)
`remotion.config.ts` in each short forces the NVIDIA EGL vendor and Chrome for Testing + ANGLE when
`/usr/share/glvnd/egl_vendor.d/10_nvidia.json` and `/dev/nvidiactl` exist:

```ts
process.env.__EGL_VENDOR_LIBRARY_FILENAMES ??= "/usr/share/glvnd/egl_vendor.d/10_nvidia.json";
process.env.__NV_PRIME_RENDER_OFFLOAD ??= "1";
process.env.__GLX_VENDOR_LIBRARY_NAME ??= "nvidia";
Config.setChromeMode("chrome-for-testing");
Config.setChromiumOpenGlRenderer("angle");
```
On a machine without NVIDIA, pass `--gl=swangle` (software).

**Half-drawn frames:** with ANGLE+NVIDIA, a still or frame was sometimes captured before the GPU finished, so the last-drawn meshes were missing. `src/three/Stage.tsx` includes `<GpuFinish />` (`scene.onAfterRender = () => gl.getContext().finish()`). Keep it. If a mesh "randomly disappears", compare with `--gl=swangle` first. (03)

## Measured numbers (MX550, 2 GB VRAM)
- Cartoon v2: 0.54 → 2.1 fps with GPU (~3.9×). Latency-bound: extra concurrency/processes don't help.
- Heavy 3D scenes on a 2 GB GPU: use `--concurrency=1` (higher can overflow VRAM → tiled garbage frames — seen even at half-res in 02).
- 02 pizza-box: half-res 734 frames ≈ 1 m 50 s at concurrency 1.
- 03 matchstick (2 chars, 4 MacroHands, GpuFinish): half-res 966 frames ≈ 3 m at concurrency 1.

## Framing loop (fast, before any full render)
```bash
npx remotion bundle src/index.ts --out-dir build
for f in 0 30 120 300 600; do npx remotion still build <CompDebug> out/stills/f$f.jpg --frame=$f --scale=0.4; done
python3 scripts/contact_sheet.py out/sheet.jpg 5 260 out/stills/*.jpg
```
Bundled ffmpeg lacks `select`/`fps` filters: extract frames with `npx remotion ffmpeg -i in.mp4 -t 3 -r 4 out/sheet/f%03d.jpg`.

## Commands
```bash
npx remotion render CoinToss out/final.mp4
npx remotion render CoinToss out/half.mp4 --scale=0.5   # preview
npx remotion still CoinToss out/f600.jpg --frame=600
mkdir -p out/sheet && ffmpeg -i out/half.mp4 -vf fps=2 out/sheet/f%04d.jpg   # (system ffmpeg)
python3 scripts/contact_sheet.py out/sheet.jpg 8 180 out/sheet/*.jpg   # OUT COLS THUMB_W imgs…
```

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

## Measured numbers (MX550, 2 GB VRAM)
- Cartoon v2: 0.54 → 2.1 fps with GPU (~3.9×). Latency-bound: extra concurrency/processes don't help.
- Heavy 3D scenes on a 2 GB GPU: use `--concurrency=1` (higher can overflow VRAM → tiled garbage frames).

## Commands
```bash
npx remotion render CoinToss out/final.mp4
npx remotion render CoinToss out/half.mp4 --scale=0.5   # preview
npx remotion still CoinToss out/f600.jpg --frame=600
mkdir -p out/sheet && ffmpeg -i out/half.mp4 -vf fps=2 out/sheet/f%04d.jpg   # (system ffmpeg)
python3 scripts/contact_sheet.py out/sheet.jpg 8 180 out/sheet/*.jpg   # OUT COLS THUMB_W imgs…
```

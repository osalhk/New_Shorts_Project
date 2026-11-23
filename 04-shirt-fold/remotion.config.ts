/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import fs from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

/*
 * GPU-accelerated rendering (benchmarked 2026-11-17 on the coin-toss short: 0.54 → 2.1 fps, ~3.9×).
 * Chrome for Testing + ANGLE, with the NVIDIA EGL vendor forced: this user is not in the
 * `render`/`video` groups, so Mesa can't open /dev/dri, but the NVIDIA nodes (/dev/nvidia*) are 0666.
 * Chrome inherits these env vars from the CLI process. Override per command with --gl=swangle
 * (software, always works) if a machine has no NVIDIA driver.
 */
const NVIDIA_EGL = "/usr/share/glvnd/egl_vendor.d/10_nvidia.json";
if (fs.existsSync(NVIDIA_EGL) && fs.existsSync("/dev/nvidiactl")) {
  process.env.__EGL_VENDOR_LIBRARY_FILENAMES ??= NVIDIA_EGL;
  process.env.__NV_PRIME_RENDER_OFFLOAD ??= "1";
  process.env.__GLX_VENDOR_LIBRARY_NAME ??= "nvidia";
  Config.setChromeMode("chrome-for-testing");
  Config.setChromiumOpenGlRenderer("angle");
  // one browser serialises frames through its GPU process; more tabs don't add throughput
  Config.setConcurrency(4);
}

/*
 * Windows (this PC: Intel Arc iGPU, no NVIDIA). Chrome for Testing + ANGLE → Direct3D 11 on the GPU.
 * Benchmarked 2026-11-23 against --gl=swangle / vulkan (see playbook/rendering.md). Override per command with --gl=...
 */
if (process.platform === "win32") {
  Config.setChromeMode("chrome-for-testing");
  Config.setChromiumOpenGlRenderer("angle");
}

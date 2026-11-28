/**
 * Cross-platform path to Remotion's bundled ffmpeg/ffprobe (Linux, Windows, macOS).
 * Windows build has d3d11va/dxva2 hwaccel (decode on the Intel Arc); Linux needs LD_LIBRARY_PATH.
 */
import { spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const CANDIDATES = [
  "compositor-win32-x64-msvc",
  "compositor-linux-x64-gnu",
  "compositor-linux-x64-musl",
  "compositor-linux-arm64-gnu",
  "compositor-darwin-arm64",
  "compositor-darwin-x64",
];
const dir = CANDIDATES.map((c) => path.join(root, "node_modules/@remotion", c)).find((d) => fs.existsSync(d));
if (!dir) throw new Error("Remotion compositor (bundled ffmpeg) not found — run npm install");
const exe = (name: string) => path.join(dir, process.platform === "win32" ? `${name}.exe` : name);
const env = { ...process.env, LD_LIBRARY_PATH: dir, DYLD_LIBRARY_PATH: dir };

export const FFMPEG = exe("ffmpeg");
export const FFPROBE = exe("ffprobe");
/** run ffmpeg, throw on failure */
export const ffmpeg = (args: string[]) => execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { env });
/** run ffmpeg, return stderr (for loudnorm/astats reports) */
export const ffmpegReport = (args: string[]) => spawnSync(FFMPEG, ["-hide_banner", "-nostats", ...args], { env, encoding: "utf8" }).stderr;

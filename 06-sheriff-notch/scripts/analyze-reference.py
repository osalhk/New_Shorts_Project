"""Frame-by-frame reference analysis (reusable across shorts).

Usage:  python scripts/analyze-reference.py reference/ref.mp4 reference/analysis [audio.wav]

Outputs in <outdir>:
  frames/f0000.jpg ...   every frame, 360 px wide (for close viewing)
  grid_1fps.jpg, grid_3fps.jpg, grid_10fps_<n>.jpg   labelled contact grids
  cut_<n>.jpg            the 6 frames around each detected cut / transition
  frames.csv             per-frame metrics: hist diff, flow energy, camera tx/ty/scale/rot
  summary.json           cuts, shots with camera-move summary, motion-energy peaks, audio onsets
GPU: optical flow runs through OpenCV T-API (cv2.UMat -> OpenCL on the Intel Arc / any GPU).
"""
import csv
import json
import math
import os
import sys
import wave

import cv2
import numpy as np
from PIL import Image, ImageDraw

cv2.ocl.setUseOpenCL(True)


def label(img, text):
    im = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 8 * len(text) + 8, 18], fill=(0, 0, 0))
    d.text((4, 3), text, fill=(255, 255, 0))
    return im


def grid(images, cols, out):
    if not images:
        return
    w, h = images[0].size
    rows = math.ceil(len(images) / cols)
    sheet = Image.new("RGB", (cols * w, rows * h), (20, 20, 20))
    for i, im in enumerate(images):
        sheet.paste(im, ((i % cols) * w, (i // cols) * h))
    sheet.save(out, quality=88)


def camera_motion(prev_g, g):
    """Global similarity transform between frames -> (tx, ty, scale, rot_deg, inlier ratio)."""
    pts = cv2.goodFeaturesToTrack(prev_g, 300, 0.01, 6)
    if pts is None or len(pts) < 12:
        return 0.0, 0.0, 1.0, 0.0, 0.0
    nxt, st, _ = cv2.calcOpticalFlowPyrLK(prev_g, g, pts, None)
    good = st.reshape(-1) == 1
    if good.sum() < 12:
        return 0.0, 0.0, 1.0, 0.0, 0.0
    m, inl = cv2.estimateAffinePartial2D(pts[good], nxt[good], method=cv2.RANSAC, ransacReprojThreshold=2.0)
    if m is None:
        return 0.0, 0.0, 1.0, 0.0, 0.0
    s = math.hypot(m[0, 0], m[1, 0])
    rot = math.degrees(math.atan2(m[1, 0], m[0, 0]))
    return float(m[0, 2]), float(m[1, 2]), float(s), float(rot), float(inl.mean())


def audio_onsets(wav_path, fps):
    with wave.open(wav_path) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if ch > 1:
        x = x.reshape(-1, ch).mean(1)
    hop, win = int(sr * 0.01), int(sr * 0.04)
    frames = [x[i:i + win] * np.hanning(win) for i in range(0, len(x) - win, hop)]
    spec = np.abs(np.fft.rfft(np.array(frames), axis=1))
    rms = np.sqrt((np.array(frames) ** 2).mean(1))
    db = 20 * np.log10(rms + 1e-9)
    flux = np.maximum(0, np.diff(np.log1p(spec), axis=0)).sum(1)
    flux = np.concatenate([[0], flux])
    thr = np.median(flux) + 2.5 * flux.std()
    freqs = np.fft.rfftfreq(win, 1 / sr)
    onsets = []
    for i in range(1, len(flux) - 1):
        if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]:
            if onsets and i * 0.01 - onsets[-1]["t"] < 0.08:
                continue
            seg = spec[i:i + 8].mean(0)
            centroid = float((seg * freqs).sum() / (seg.sum() + 1e-9))
            onsets.append({"t": round(i * 0.01, 2), "frame": round(i * 0.01 * fps),
                           "strength": round(float(flux[i] / thr), 2),
                           "peak_db": round(float(db[i:i + 15].max()), 1),
                           "centroid_hz": round(centroid)})
    env = [{"t": round(i * 0.25, 2), "db": round(float(db[int(i * 25):int(i * 25) + 25].max()), 1)}
           for i in range(int(len(db) / 25))]
    return onsets, env


def main():
    src, out = sys.argv[1], sys.argv[2]
    wav = sys.argv[3] if len(sys.argv) > 3 else None
    os.makedirs(os.path.join(out, "frames"), exist_ok=True)
    cap = cv2.VideoCapture(src)
    fps = cap.get(cv2.CAP_PROP_FPS)
    rows, thumbs, prev_hist, prev_g, prev_u = [], [], None, None, None
    i = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        small = cv2.resize(fr, (360, int(fr.shape[0] * 360 / fr.shape[1])))
        cv2.imwrite(os.path.join(out, "frames", f"f{i:04d}.jpg"), small, [cv2.IMWRITE_JPEG_QUALITY, 85])
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [32, 32], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        g = cv2.cvtColor(cv2.resize(fr, (180, 320)), cv2.COLOR_BGR2GRAY)
        u = cv2.UMat(g)
        row = {"frame": i, "t": round(i / fps, 3)}
        if prev_hist is not None:
            row["hist_diff"] = round(1 - cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL), 4)
            flow = cv2.calcOpticalFlowFarneback(prev_u, u, None, 0.5, 3, 15, 3, 5, 1.2, 0).get()
            mag = np.linalg.norm(flow, axis=2)
            row["flow_mean"] = round(float(mag.mean()), 3)
            row["flow_p95"] = round(float(np.percentile(mag, 95)), 3)
            tx, ty, s, rot, inl = camera_motion(prev_g, g)
            row.update(tx=round(tx * 4, 2), ty=round(ty * 4, 2), scale=round(s, 4), rot=round(rot, 3), inliers=round(inl, 2))
        else:
            row.update(hist_diff=0, flow_mean=0, flow_p95=0, tx=0, ty=0, scale=1, rot=0, inliers=1)
        rows.append(row)
        thumbs.append(small)
        prev_hist, prev_g, prev_u = hist, g, u
        i += 1
    n = len(rows)

    with open(os.path.join(out, "frames.csv"), "w", newline="") as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[1].keys()))
        wr.writeheader()
        wr.writerows(rows)

    # cuts: hist diff spike vs local median, or flow blow-up with inliers collapse (whip)
    hd = np.array([r["hist_diff"] for r in rows])
    fm = np.array([r["flow_mean"] for r in rows])
    cuts = []
    for k in range(1, n):
        lo, hi = max(1, k - 8), min(n, k + 8)
        local = np.median(hd[lo:hi])
        if hd[k] > 0.25 and hd[k] > 4 * (local + 0.01):
            kind = "hard cut" if fm[k] < 6 else "whip/fast transition"
            cuts.append({"frame": k, "t": rows[k]["t"], "hist_diff": float(hd[k]), "kind": kind})
    merged = []
    for c in cuts:
        if merged and c["frame"] - merged[-1]["frame"] <= 3:
            merged[-1]["kind"] = "multi-frame transition"
            merged[-1]["end_frame"] = c["frame"]
        else:
            merged.append(c)
    cuts = merged

    # shots and camera summary
    bounds = [0] + [c["frame"] for c in cuts] + [n]
    shots = []
    for a, b in zip(bounds[:-1], bounds[1:]):
        seg = rows[a + 1:b] if b - a > 1 else rows[a:b]
        txs = sum(r["tx"] for r in seg)
        tys = sum(r["ty"] for r in seg)
        zoom = float(np.prod([r["scale"] for r in seg]))
        rot = sum(r["rot"] for r in seg)
        energy = [r["flow_mean"] for r in seg]
        shots.append({"start": a, "end": b - 1, "t0": rows[a]["t"], "t1": rows[b - 1]["t"],
                      "dur_s": round((b - a) / fps, 2),
                      "cam_pan_px": [round(txs, 1), round(tys, 1)], "cam_zoom": round(zoom, 3),
                      "cam_roll_deg": round(rot, 2),
                      "motion_mean": round(float(np.mean(energy)), 2) if energy else 0,
                      "motion_peak_frame": a + 1 + int(np.argmax(energy)) if energy else a})

    # motion-energy peaks (action accents)
    peaks = []
    sm = np.convolve(fm, np.ones(3) / 3, mode="same")
    for k in range(2, n - 2):
        if sm[k] > 2.5 and sm[k] == sm[max(0, k - 6):k + 7].max():
            peaks.append({"frame": k, "t": rows[k]["t"], "energy": round(float(sm[k]), 2)})

    # grids
    def lab(k):
        return label(thumbs[k], f"f{k} {rows[k]['t']:.2f}s")
    small_l = [lab(k).resize((180, 320)) for k in range(0, n, max(1, round(fps)))]
    grid(small_l, 8, os.path.join(out, "grid_1fps.jpg"))
    g3 = [lab(k).resize((180, 320)) for k in range(0, n, max(1, round(fps / 3)))]
    grid(g3, 12, os.path.join(out, "grid_3fps.jpg"))
    step = 3
    chunk = 60
    ks = list(range(0, n, step))
    for c0 in range(0, len(ks), chunk):
        grid([lab(k).resize((180, 320)) for k in ks[c0:c0 + chunk]], 10, os.path.join(out, f"grid_10fps_{c0 // chunk:02d}.jpg"))
    for j, c in enumerate(cuts):
        fr0 = c["frame"]
        grid([lab(k) for k in range(max(0, fr0 - 3), min(n, fr0 + 3))], 6, os.path.join(out, f"cut_{j:02d}.jpg"))

    summary = {"source": os.path.basename(src), "fps": fps, "frames": n,
               "size": [int(cap.get(3)), int(cap.get(4))], "opencl": cv2.ocl.useOpenCL(),
               "cuts": cuts, "shots": shots, "motion_peaks": peaks}
    if wav:
        onsets, env = audio_onsets(wav, fps)
        summary["audio_onsets"] = onsets
        summary["audio_env_db_250ms"] = env
    with open(os.path.join(out, "summary.json"), "w") as f:
        json.dump(summary, f, indent=1)
    print(f"{n} frames @ {fps:.3f} fps, {len(cuts)} cuts, {len(shots)} shots, {len(peaks)} motion peaks,"
          f" {len(summary.get('audio_onsets', []))} audio onsets, OpenCL={cv2.ocl.useOpenCL()}")


if __name__ == "__main__":
    main()

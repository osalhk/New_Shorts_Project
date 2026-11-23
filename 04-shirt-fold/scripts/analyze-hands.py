"""Hand/cloth motion analysis of the reference (04 shirt fold). Writes crops, sheets and tracks to
reference/analysis/hands/. Usage: python -I scripts/analyze-hands.py <step>"""
import sys, os, csv, json
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VID = os.path.join(ROOT, "reference", "shirt-ref.mp4")
OUT = os.path.join(ROOT, "reference", "analysis", "hands")
os.makedirs(OUT, exist_ok=True)
_cap = cv2.VideoCapture(VID)
_cache = {}
def frame(i):
    if i in _cache: return _cache[i]
    _cap.set(cv2.CAP_PROP_POS_FRAMES, i); ok, im = _cap.read()
    if len(_cache) > 400: _cache.clear()
    _cache[i] = im; return im
def label(im, t):
    cv2.rectangle(im, (0, 0), (len(t) * 13 + 8, 26), (0, 0, 0), -1)
    cv2.putText(im, t, (4, 19), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 1, cv2.LINE_AA)
    return im
def sheet(frames, name, crop=None, cols=6, w=300):
    tiles = []
    for f in frames:
        im = frame(f).copy()
        if crop: x, y, cw, ch = crop; im = im[y:y + ch, x:x + cw]
        h = int(im.shape[0] * w / im.shape[1]); im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
        tiles.append(label(im, f"f{f} {f/29.97:.2f}s"))
    h = max(t.shape[0] for t in tiles)
    tiles += [np.zeros_like(tiles[0])] * ((-len(tiles)) % cols)
    rows = [np.hstack([cv2.copyMakeBorder(t, 0, h - t.shape[0], 0, 0, cv2.BORDER_CONSTANT) for t in tiles[r:r + cols]]) for r in range(0, len(tiles), cols)]
    cv2.imwrite(os.path.join(OUT, name), np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print("wrote", name)

if __name__ == "__main__":
    step = sys.argv[1]
    if step == "keys":
        sheet([236, 262, 300, 318, 330, 366], "keys_pinch_grip.jpg", crop=(0, 200, 720, 760), cols=3, w=420)
        sheet([395, 420, 445, 465, 480, 520], "keys_cross_grab.jpg", crop=(0, 300, 720, 760), cols=3, w=420)
        sheet([580, 600, 612, 622, 640, 670], "keys_lift_flip.jpg", crop=(0, 0, 720, 900), cols=3, w=420)
        sheet([735, 760, 790, 815, 830, 850], "keys_lay_set_pat.jpg", crop=(0, 0, 720, 1280), cols=3, w=360)
    if step == "range":
        a, b, s = int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); name = sys.argv[5]
        crop = tuple(int(v) for v in sys.argv[6].split(",")) if len(sys.argv) > 6 else None
        sheet(list(range(a, b + 1, s)), name, crop=crop, cols=int(sys.argv[7]) if len(sys.argv) > 7 else 6, w=int(sys.argv[8]) if len(sys.argv) > 8 else 300)
    if step == "gridimg":
        fs = [int(v) for v in sys.argv[2].split(",")]; tiles = []
        for f in fs:
            im = frame(f).copy()
            for x in range(0, 720, 50): cv2.line(im, (x, 0), (x, 1280), (0, 255, 255) if x % 100 == 0 else (0, 120, 120), 1)
            for y in range(0, 1280, 50): cv2.line(im, (0, y), (720, y), (0, 255, 255) if y % 100 == 0 else (0, 120, 120), 1)
            for x in range(0, 720, 100):
                for y in range(0, 1280, 100): cv2.putText(im, f"{x},{y}", (x + 2, y + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (255, 255, 255), 1)
            tiles.append(label(cv2.resize(im, (540, 960)), f"f{f}"))
        cv2.imwrite(os.path.join(OUT, sys.argv[3]), np.hstack(tiles), [cv2.IMWRITE_JPEG_QUALITY, 85]); print("ok")
    if step == "track":
        # hand speed relative to the scene: LK features inside the hand box vs outside (minus ignore boxes);
        # the scene's per-frame similarity (camera) is removed from the hand features' motion.
        a, b = int(sys.argv[2]), int(sys.argv[3]); name = sys.argv[4]
        hb = [int(v) for v in sys.argv[5].split(",")]
        ign = [[int(v) for v in s.split(",")] for s in sys.argv[6:]]
        g0 = cv2.cvtColor(frame(a), cv2.COLOR_BGR2GRAY)
        pts = cv2.goodFeaturesToTrack(g0, 1500, 0.005, 6).reshape(-1, 2)
        inb = lambda p, r: (p[:, 0] >= r[0]) & (p[:, 0] <= r[2]) & (p[:, 1] >= r[1]) & (p[:, 1] <= r[3])
        hand = inb(pts, hb); scene = ~hand
        for r in ign: scene &= ~inb(pts, r)
        H, S = pts[hand].astype(np.float32), pts[scene].astype(np.float32)
        print(f"{name}: {len(H)} hand pts, {len(S)} scene pts")
        rows = []; prev = g0; cum = np.zeros(2); scale = 1.0; vis = frame(a).copy()
        for f in range(a + 1, b + 1):
            g = cv2.cvtColor(frame(f), cv2.COLOR_BGR2GRAY)
            lk = dict(winSize=(31, 31), maxLevel=4, criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 30, 0.01))
            def tr(P):
                if len(P) == 0: return P, P, np.zeros(0, bool)
                N, st, _ = cv2.calcOpticalFlowPyrLK(prev, g, P, None, **lk)
                Bk, st2, _ = cv2.calcOpticalFlowPyrLK(g, prev, N, None, **lk)
                ok = (st.ravel() == 1) & (st2.ravel() == 1) & (np.linalg.norm(Bk - P, axis=1) < 1.0)
                return P[ok], N[ok], ok
            H0, H1, _ = tr(H); S0, S1, _ = tr(S)
            M = None
            if len(S0) >= 8: M, _ = cv2.estimateAffinePartial2D(S0, S1, method=cv2.RANSAC, ransacReprojThreshold=2.0)
            if M is None: M = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
            s = float(np.hypot(M[0, 0], M[1, 0])); scale *= s
            if len(H0) >= 3:
                pred = H0 @ M[:, :2].T + M[:, 2]
                d = np.median(H1 - pred, axis=0) / scale  # in start-frame pixels
            else: d = np.array([np.nan, np.nan])
            cum = cum + np.nan_to_num(d)
            for p in H1[:40]: cv2.circle(vis, tuple(int(v) for v in (p if False else p)), 1, (0, 0, 255), -1) if f == b else None
            rows.append([f, round(float(d[0]), 2), round(float(d[1]), 2), round(float(np.hypot(*d)), 2), round(float(cum[0]), 1), round(float(cum[1]), 1), len(H1), round(scale, 3)])
            prev, H, S = g, H1.reshape(-1, 2), S1.reshape(-1, 2)
            if len(S) < 30:
                S = cv2.goodFeaturesToTrack(g, 800, 0.005, 6).reshape(-1, 2).astype(np.float32)
                # drop new scene points near the hand features
                if len(H): S = S[np.min(np.linalg.norm(S[:, None] - H[None], axis=2), axis=1) > 40]
        with open(os.path.join(OUT, f"track_{name}.csv"), "w", newline="") as fh:
            w = csv.writer(fh); w.writerow(["frame", "dx", "dy", "speed", "cumx", "cumy", "nhand", "camscale"]); w.writerows(rows)
        sp = np.array([r[3] for r in rows]); fr = [r[0] for r in rows]
        print(" frame:speed(px/f, start-frame px)  " + " ".join(f"{f}:{v:.1f}" for f, v in zip(fr, sp)))
        print(f" total path {np.nansum(sp):.0f}px, net ({rows[-1][4]},{rows[-1][5]}), peak {np.nanmax(sp):.1f} at f{fr[int(np.nanargmax(sp))]}")
    if step == "cloth":
        a, b = int(sys.argv[2]), int(sys.argv[3]); name = sys.argv[4]
        rows = []; tiles = []
        for f in range(a, b + 1):
            im = frame(f); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
            m = ((hsv[..., 2] < 75)).astype(np.uint8) * 255
            m[1000:1280] = 0  # captions band
            m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
            n, lab, st, _ = cv2.connectedComponentsWithStats(m)
            if n < 2: continue
            k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); mm = (lab == k).astype(np.uint8)
            ys, xs = np.nonzero(mm); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
            mo = cv2.moments(mm, True)
            ang = 0.5 * np.degrees(np.arctan2(2 * mo["mu11"], mo["mu20"] - mo["mu02"]))  # principal axis vs +x
            # width at 30 % of the height below the top (just under the hands)
            r = int(y0 + 0.3 * (y1 - y0)); row = np.nonzero(mm[r])[0]; w30 = (row.max() - row.min()) if len(row) else 0
            rows.append([f, int(x0), int(y0), int(x1 - x0), int(y1 - y0), int(w30), round((x1 - x0) / max(1, y1 - y0), 3), round(float(ang), 1), int(mo["m00"]), round(mo["m10"] / mo["m00"]), round(mo["m01"] / mo["m00"])])
            if (f - a) % 6 == 0:
                v = im.copy(); v[mm > 0] = (v[mm > 0] * 0.4 + np.array([0, 0, 150])).astype(np.uint8)
                tiles.append(label(cv2.resize(v, (180, 320)), f"f{f}"))
        with open(os.path.join(OUT, f"cloth_{name}.csv"), "w", newline="") as fh:
            w = csv.writer(fh); w.writerow(["frame", "x0", "y0", "w", "h", "w30", "aspect", "axis_deg", "area", "cx", "cy"]); w.writerows(rows)
        tiles += [np.zeros_like(tiles[0])] * ((-len(tiles)) % 10)
        cv2.imwrite(os.path.join(OUT, f"cloth_{name}.jpg"), np.vstack([np.hstack(tiles[i:i + 10]) for i in range(0, len(tiles), 10)]))
        for r in rows[::2]: print(*r)
    if step == "list":
        fs = [int(v) for v in sys.argv[2].split(",")]; crop = tuple(int(v) for v in sys.argv[4].split(","))
        sheet(fs, sys.argv[3], crop=crop, cols=int(sys.argv[5]), w=int(sys.argv[6]))
    if step == "pairs":
        # our stills (out/<dir>/fNNNN.jpg) next to the matching reference frames: pairs "ours:ref,..."
        d = sys.argv[2]; prs = [tuple(int(v) for v in p.split(":")) for p in sys.argv[3].split(",")]; name = sys.argv[4]
        tiles = []
        for o, r in prs:
            ours = cv2.imread(os.path.join(ROOT, "out", d, f"f{o:04d}.jpg")); ref = frame(r).copy()
            if ours is None: continue
            h = 480
            a = cv2.resize(ref, (int(ref.shape[1] * h / ref.shape[0]), h)); b = cv2.resize(ours, (int(ours.shape[1] * h / ours.shape[0]), h))
            tiles.append(np.hstack([label(a, f"ref f{r}"), label(b, f"v3 f{o}")]))
        cols = 3; tiles += [np.zeros_like(tiles[0])] * ((-len(tiles)) % cols)
        cv2.imwrite(os.path.join(OUT, name), np.vstack([np.hstack(tiles[i:i + cols]) for i in range(0, len(tiles), cols)]), [cv2.IMWRITE_JPEG_QUALITY, 85]); print("wrote", name)

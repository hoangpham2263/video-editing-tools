#!/usr/bin/env python3
"""Remove the visible Google four-point star(s) from the bottom-right corner of a generated VIDEO.

Works on the start still (.png) and on clips. Same idea as the hoangpham-local skill remove-watermark (google sparkle),
which only looks at the usual corner of a still and misses video and 9:16 stills: the star is a white veil of a fixed shape,
shown = bg*(1-a) + 255*a, so it is undone, not painted over or cropped (only the thin rim is refilled). For video the star sits still on every frame:
it is located on the temporal mean (shape fit), then undone on all frames with one strength per star.

  unsparkle_video.py IN OUT [--report r.json] [--detect]
Only the visible mark on videos the user generated; nothing about metadata or hidden marks.
"""
import json, subprocess, sys
import numpy as np

CURVE = 0.66  # curved sides of the star (from the skill's measurement)


def probe(path):
    s = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', path])
    s = json.loads(s)['streams'][0]
    return s['width'], s['height'], s['r_frame_rate']


def frames(path, w, h, extra=()):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, *extra, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.wait()


def cover(r, ox, oy, size):
    """Coverage 0..1 of a star of radius r centred at (ox, oy) inside a size x size patch."""
    y, x = np.mgrid[0:size, 0:size] + 0.5
    f = (np.abs(x - ox) / r) ** CURVE + (np.abs(y - oy) / r) ** CURVE
    return np.clip((1 - f) * r * 0.45 / 1.6 + 0.5, 0, 1)


def smooth_bg(patch, mask, passes=400):
    """Background guessed under the star by diffusing from around it."""
    bg = patch.copy()
    bg[mask] = patch[~mask].mean(axis=0)
    for _ in range(passes):
        avg = (np.roll(bg, 1, 0) + np.roll(bg, -1, 0) + np.roll(bg, 1, 1) + np.roll(bg, -1, 1)) / 4
        bg[mask] = avg[mask]
    return bg


# Fixed overlay the video model stamps (1080x1920 frame). A star baked into the start still moves with the camera: remove it
# from the still first (remove-watermark skill). Centres: Checked first: on a near-white wall the shape search misses them.
KNOWN = [(900, 1740)]


def fit_at(mean, k, cx, cy):
    """Fit one star near a known centre; None when there is no white veil there."""
    best = None
    for r in [int(round(v * k)) for v in (34, 37, 39, 41, 44)]:
        size = 2 * r + 36
        x, y = int(cx * k - size / 2), int(cy * k - size / 2)
        patch = mean[y:y + size, x:x + size]
        if patch.shape[:2] != (size, size):
            return None
        for dx in range(-14, 15, 2):
            for dy in range(-14, 15, 2):
                c = cover(r, size / 2 + dx, size / 2 + dy, size)
                mask = cover(r + 5, size / 2 + dx, size / 2 + dy, size) > 0.02
                bg = smooth_bg(patch, mask, 150)
                d = (255.0 - bg) * c[..., None]
                a = float(np.clip(((patch - bg) * d)[mask].sum() / ((d * d)[mask].sum() + 1e-6), 0, 0.85))
                base = float((((patch - bg) ** 2)[mask]).mean())
                explained = 1 - float((((patch - bg - a * d) ** 2)[mask]).mean()) / (base + 1e-6)
                if best is None or explained > best['explained']:
                    best = {'x': x, 'y': y, 'size': size, 'r': r, 'dx': dx, 'dy': dy, 'alpha': round(a, 3), 'explained': round(explained, 2)}
    return best if best and best['alpha'] >= 0.1 and best['explained'] >= 0.5 else None


def fit(mean, k, max_stars=3):
    """Stars in the bottom-right corner of the mean frame (k = width / 1080): shape search, then veil fit."""
    H, W = mean.shape[:2]
    gray = mean @ np.array([0.299, 0.587, 0.114])
    x0, y0 = int(W * 0.66), int(H * 0.74)
    found = []
    work = mean.copy()
    for cx, cy in KNOWN:
        star = fit_at(work, k, cx, cy)
        if star:
            found.append(star)
            y, x, n = star['y'], star['x'], star['size']
            work[y:y + n, x:x + n] = unveil(work[y:y + n, x:x + n], star)
    # shape search only when the fixed spot is empty (the start still carries its star elsewhere)
    for _ in range(0 if found else max_stars):
        gray = work @ np.array([0.299, 0.587, 0.114])
        best = None
        for r in [int(round(v * k)) for v in (26, 30, 34, 38, 42, 46)]:
            size = 2 * r + 12
            c = cover(r, size / 2, size / 2, size)
            cn = c - c.mean()
            cn /= np.linalg.norm(cn)
            win = np.lib.stride_tricks.sliding_window_view(gray[y0:H, x0:W], (size, size))[::2, ::2]
            hp = win - win.mean(axis=(2, 3), keepdims=True)
            score = (hp * cn).sum(axis=(2, 3)) / (np.sqrt((hp ** 2).sum(axis=(2, 3))) + 8.0)
            i = np.unravel_index(np.argmax(score), score.shape)
            if best is None or score[i] > best[0]:
                best = (float(score[i]), x0 + i[1] * 2, y0 + i[0] * 2, r, size)
        score, x, y, r, size = best
        patch = work[y:y + size, x:x + size]
        mask = cover(r + 5, size / 2, size / 2, size) > 0.02
        bg = smooth_bg(patch, mask)
        head = 255.0 - bg
        pick = None
        for rr in range(r - 4, r + 5):
            for dx in range(-4, 5):
                for dy in range(-4, 5):
                    c = cover(rr, size / 2 + dx, size / 2 + dy, size)[..., None]
                    d = head * c
                    a = float(np.clip(((patch - bg) * d)[mask].sum() / ((d * d)[mask].sum() + 1e-6), 0, 0.85))
                    err = float((((patch - bg - a * d) ** 2)[mask]).mean())
                    if pick is None or err < pick[0]:
                        pick = (err, a, rr, dx, dy)
        err, a, rr, dx, dy = pick
        base = float((((patch - bg) ** 2)[mask]).mean())
        explained = 1 - err / (base + 1e-6)
        if score < 0.7 or a < 0.1 or explained < 0.85:  # a false hit darkens a star shape into the picture
            break
        star = {'x': int(x), 'y': int(y), 'size': int(size), 'r': int(rr), 'dx': int(dx), 'dy': int(dy),
                'alpha': round(a, 3), 'shape': round(score, 3), 'explained': round(explained, 2)}
        found.append(star)
        work[y:y + size, x:x + size] = unveil(patch, star)
    return found


def unveil(patch, s):
    """Undo one star on a patch (float RGB); the soft edge is blended with its clean neighbours."""
    size = s['size']
    c = cover(s['r'], size / 2 + s['dx'], size / 2 + s['dy'], size)
    a = (s['alpha'] * c)[..., None]
    out = np.clip((patch - 255.0 * a) / (1 - a), 0, 255)
    edge = (c > 0.02) & (c < 0.98)
    pad = np.pad(out, ((2, 2), (2, 2), (0, 0)), mode='edge')
    blur = sum(pad[2 + i:2 + i + size, 2 + j:2 + j + size] for i in range(-2, 3) for j in range(-2, 3)) / 25.0
    out[edge] = out[edge] * 0.35 + blur[edge] * 0.65
    # The rim of the star still reads as a shape: refill only that thin band (a few px) from its two sides, every frame;
    # on a flat surface refill the whole star, keeping the surface grain.
    hard = c > 0.5
    grown, shrunk = hard.copy(), hard.copy()
    for g in range(1, 4):
        grown |= np.roll(hard, g, 0) | np.roll(hard, -g, 0) | np.roll(hard, g, 1) | np.roll(hard, -g, 1)
        shrunk &= np.roll(hard, g, 0) & np.roll(hard, -g, 0) & np.roll(hard, g, 1) & np.roll(hard, -g, 1)
    rim = grown & ~shrunk
    out[rim] = smooth_bg(out, rim, 40)[rim]
    around = patch[~grown]
    if around.std(axis=0).max() < 7:
        fill = smooth_bg(out, grown)
        grain = np.random.default_rng(1).normal(0, 1.1, (size, size, 1))
        out[grown] = np.clip(fill + grain, 0, 255)[grown]
    return out


def badge(img):
    """The opaque 'AI' pill some accounts stamp on stills (bottom right). Returns the box or None."""
    H, W = img.shape[:2]
    y0, x0 = H - int(H * 0.11), W - int(W * 0.2)
    g = img[y0:, x0:].mean(axis=2)
    mask = g > np.median(g) + 30
    if mask.sum() < 80:
        return None
    ys, xs = np.where(mask)
    box = (x0 + xs.min(), y0 + ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)
    return box if 20 <= box[2] <= W * 0.15 and 10 <= box[3] <= H * 0.06 and box[2] > box[3] else None


def clone_fill(img, box, pad=8):
    """Fill a box with the texture just left of it, feathered, so the start still carries no badge into the video."""
    x, y, w, h = box
    x, y, w, h = x - pad, y - pad, w + 2 * pad, h + 2 * pad
    src = img[y:y + h, x - w:x].copy()
    f = np.ones((h, w))
    for i in range(pad):
        a = (i + 1) / (pad + 1)
        f[i, :] *= a; f[-1 - i, :] *= a; f[:, i] *= a; f[:, -1 - i] *= a
    img[y:y + h, x:x + w] = img[y:y + h, x:x + w] * (1 - f[..., None]) + src * f[..., None]


def mean_frame(path, w, h, count=40):
    acc, n = np.zeros((h, w, 3)), 0
    for i, f in enumerate(frames(path, w, h)):
        if i % 4 == 0:
            acc += f
            n += 1
            if n >= count * 3:
                break
    return acc / max(n, 1)


def main():
    args = sys.argv[1:]
    report = None
    if '--report' in args:
        i = args.index('--report')
        report = args[i + 1]
        del args[i:i + 2]
    detect = '--detect' in args
    args = [a for a in args if a != '--detect']
    src = args[0]
    w, h, rate = probe(src)
    if src.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):  # the start still, before it goes to video
        img = next(frames(src, w, h)).astype(np.float64)
        stars = fit(img, w / 1080)
        print(json.dumps({'input': src, 'stars': stars}))
        if report:
            open(report, 'w').write(json.dumps({'input': src, 'stars': stars}, indent=2))
        if detect:
            return
        for st in stars:
            y, x, n = st['y'], st['x'], st['size']
            img[y:y + n, x:x + n] = unveil(img[y:y + n, x:x + n], st)
        b = badge(img)
        if b:
            clone_fill(img, b)
            print(json.dumps({'badge': [int(v) for v in b]}))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-i', '-', '-frames:v', '1', args[1]],
                       input=np.clip(img + 0.5, 0, 255).astype(np.uint8).tobytes(), check=True)
        return
    stars = fit(mean_frame(src, w, h), w / 1080)
    info = {'input': src, 'stars': stars}
    print(json.dumps(info))
    if report:
        open(report, 'w').write(json.dumps(info, indent=2))
    if detect:
        return
    out = args[1]
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', rate, '-i', '-',
                            '-an', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for f in frames(src, w, h):
        g = f.astype(np.float64)
        for s in stars:
            y, x, n = s['y'], s['x'], s['size']
            g[y:y + n, x:x + n] = unveil(g[y:y + n, x:x + n], s)
        enc.stdin.write(np.clip(g + 0.5, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit('ffmpeg encode failed')


if __name__ == '__main__':
    main()

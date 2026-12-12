"""Meteo.lt radaro kompozito apdorojimas: spalvos -> dBZ, judėjimas, ekstrapoliacija.

Visos funkcijos be tinklo, kad būtų galima išbandyti atskirai.
"""
import io
import math

import numpy as np
from PIL import Image, ImageDraw

# Kompozito ribos (lat/lon): šiaurės vakarų ir pietryčių kampai
N_LAT, W_LON = 59.701667, 15.618611
S_LAT, E_LON = 49.876389, 34.313611
IMG_W, IMG_H = 4000, 3669

# meteo.lt legenda: spalva -> apatinė dBZ riba
PALETTE = [
    ((0, 60, 255), 2), ((0, 199, 199), 7), ((0, 168, 172), 12), ((0, 130, 97), 18),
    ((0, 150, 55), 21), ((0, 192, 39), 23), ((0, 232, 10), 28), ((36, 255, 36), 34),
    ((255, 255, 30), 37), ((255, 230, 0), 39), ((255, 188, 0), 44), ((255, 152, 0), 50),
    ((255, 94, 0), 53), ((243, 15, 0), 55), ((187, 0, 58), 60), ((255, 0, 255), 66),
]
NODATA = 255  # už radarų aprėpties (permatoma)
KRYPTYS = ["Š", "ŠR", "R", "PR", "P", "PV", "V", "ŠV"]


def merc(lat):
    """Web Mercator Y (meteo.lt vaizdas uždedamas ant Leaflet žemėlapio, todėl eilutės tiesinės Mercator Y)."""
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


def km_per_px(lat):
    kx = (E_LON - W_LON) / IMG_W * 111.32 * math.cos(math.radians(lat))
    ky = (merc(N_LAT) - merc(S_LAT)) / IMG_H * math.cos(math.radians(lat)) * 180 / math.pi * 111.32
    return kx, ky


def home_px(lat, lon):
    x = (lon - W_LON) / (E_LON - W_LON) * IMG_W
    y = (merc(N_LAT) - merc(lat)) / (merc(N_LAT) - merc(S_LAT)) * IMG_H
    return x, y


def decode_crop(png_bytes, lat, lon, half_km=90):
    """PNG -> dBZ masyvas (float32, 0 = kritulių nėra, NaN = nėra duomenų) apie namus."""
    img = Image.open(io.BytesIO(png_bytes))
    img = img.convert("RGBA")
    kx, ky = km_per_px(lat)
    hx, hy = home_px(lat, lon)
    rx, ry = int(round(half_km / kx)), int(round(half_km / ky))
    cx, cy = int(round(hx)), int(round(hy))
    box = (cx - rx, cy - ry, cx + rx + 1, cy + ry + 1)
    a = np.asarray(img.crop(box), dtype=np.uint8)
    return rgba_to_dbz(a), (cx - rx, cy - ry)


def rgba_to_dbz(a):
    rgb = a[..., :3].astype(np.int32)
    key = (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2]
    out = np.zeros(key.shape, dtype=np.float32)
    uniq = np.unique(key)
    pal = np.array([p[0] for p in PALETTE], dtype=np.int32)
    for k in uniq:
        c = np.array([(k >> 16) & 255, (k >> 8) & 255, k & 255])
        d = np.abs(pal - c).sum(axis=1)
        i = int(d.argmin())
        if d[i] <= 40:
            out[key == k] = PALETTE[i][1]
    out[a[..., 3] == 0] = np.nan
    return out


def pool(dbz, f=4):
    """Sumažina raiškos f kartų (vidurkis), NaN -> 0. Laukas judėjimui: 0..1."""
    h, w = dbz.shape
    h2, w2 = h // f, w // f
    z = np.nan_to_num(dbz[: h2 * f, : w2 * f], nan=0.0)
    z = np.clip((z - 5.0) / 40.0, 0, 1)
    return z.reshape(h2, f, w2, f).mean(axis=(1, 3))


def shift_between(a, b, max_shift):
    """Kiek pasislinko laukas b, palyginti su a (dx, dy langeliais) ir patikimumas 0..1."""
    if a.sum() < 3 or b.sum() < 3:
        return None
    h, w = a.shape
    win = np.outer(np.hanning(h), np.hanning(w))
    A = np.fft.fft2((a - a.mean()) * win)
    B = np.fft.fft2((b - b.mean()) * win)
    R = B * np.conj(A)
    R /= np.abs(R) + 1e-9
    c = np.fft.ifft2(R).real
    c = np.fft.fftshift(c)
    cy, cx = h // 2, w // 2
    m = int(max_shift)
    sub = c[cy - m: cy + m + 1, cx - m: cx + m + 1]
    iy, ix = np.unravel_index(int(sub.argmax()), sub.shape)
    peak = sub[iy, ix]

    def par(v0, v1, v2):
        den = v0 - 2 * v1 + v2
        return 0.0 if abs(den) < 1e-12 else 0.5 * (v0 - v2) / den

    fx = par(sub[iy, ix - 1], peak, sub[iy, ix + 1]) if 0 < ix < sub.shape[1] - 1 else 0.0
    fy = par(sub[iy - 1, ix], peak, sub[iy + 1, ix]) if 0 < iy < sub.shape[0] - 1 else 0.0
    dx, dy = ix - m + fx, iy - m + fy
    rest = np.sort(sub.ravel())[-20:-1].mean() if sub.size > 20 else 0
    conf = float(max(0.0, min(1.0, (peak - rest) / (abs(peak) + 1e-9))))
    return dx, dy, conf


def motion(frames, lat, f=4, max_kmh=110):
    """frames: [(laikas_min, dbz_masyvas)] nuo seniausio iki naujausio.
    Grąžina (vx, vy) km/min (x – į rytus, y – į pietus) ir patikimumą, arba None."""
    if len(frames) < 2:
        return None
    kx, ky = km_per_px(lat)
    t0, z0 = frames[-1]
    p0 = pool(z0, f)
    est = []
    for t, z in frames[:-1]:
        dt = t0 - t
        if dt <= 0 or dt > 40:
            continue
        max_cells = max(2, int(max_kmh / 60 * dt / (kx * f)) + 1)
        r = shift_between(pool(z, f), p0, max_cells)
        if not r:
            continue
        dx, dy, conf = r
        if conf < 0.05:
            continue
        est.append((dx * kx * f / dt, dy * ky * f / dt, conf * dt))
    if not est:
        return None
    wsum = sum(e[2] for e in est)
    vx = sum(e[0] * e[2] for e in est) / wsum
    vy = sum(e[1] * e[2] for e in est) / wsum
    conf = min(1.0, wsum / (len(est) * 15))
    return vx, vy, conf


def sample(dbz, cx, cy, r_px_x, r_px_y, thr):
    """Kritulių dalis ir vidutinis dBZ apskritime (elipsė pikseliais)."""
    h, w = dbz.shape
    x0, x1 = int(math.floor(cx - r_px_x)), int(math.ceil(cx + r_px_x)) + 1
    y0, y1 = int(math.floor(cy - r_px_y)), int(math.ceil(cy + r_px_y)) + 1
    if x1 <= 0 or y1 <= 0 or x0 >= w or y0 >= h:
        return None
    xs = np.arange(max(0, x0), min(w, x1))
    ys = np.arange(max(0, y0), min(h, y1))
    X, Y = np.meshgrid(xs, ys)
    mask = ((X - cx) / r_px_x) ** 2 + ((Y - cy) / r_px_y) ** 2 <= 1.0
    vals = dbz[Y[mask], X[mask]]
    vals = vals[~np.isnan(vals)]
    if vals.size < mask.sum() * 0.5:
        return None  # beveik nėra duomenų
    wet = vals[vals >= thr]
    frac = wet.size / max(1, vals.size)
    return frac, float(wet.mean()) if wet.size else 0.0, float(vals.max()) if vals.size else 0.0


def forecast(dbz, lat, v, leads_min, radius_km=2.0, thr=7, min_frac=0.12):
    """Kiekvienam laikui nuo radaro kadro (min) – reikšmė 0..1 (0 – sausa), dBZ ir ar trūksta duomenų."""
    kx, ky = km_per_px(lat)
    h, w = dbz.shape
    hx, hy = (w - 1) / 2, (h - 1) / 2
    rx, ry = radius_km / kx, radius_km / ky
    out = []
    for L in leads_min:
        if v:
            sx = hx - v[0] * L / kx
            sy = hy - v[1] * L / ky
        else:
            sx, sy = hx, hy
        s = sample(dbz, sx, sy, rx, ry, thr)
        if s is None:
            out.append((None, 0.0))
            continue
        frac, mean_dbz, _ = s
        if frac < min_frac:
            out.append((0.0, 0.0))
        else:
            val = max(0.2, min(1.0, 0.2 + (mean_dbz - thr) / 35.0))
            out.append((round(val, 2), mean_dbz))
    return out


def nearest_rain(dbz, lat, thr=7):
    """Atstumas (km) ir kryptis nuo namų iki artimiausių kritulių kadre."""
    kx, ky = km_per_px(lat)
    h, w = dbz.shape
    wet = np.argwhere(np.nan_to_num(dbz, nan=0) >= max(thr, 12))
    if wet.size == 0:
        return None
    dy = (wet[:, 0] - (h - 1) / 2) * ky
    dx = (wet[:, 1] - (w - 1) / 2) * kx
    d = np.hypot(dx, dy)
    i = int(d.argmin())
    return float(d[i]), compass(dx[i], -dy[i])


def compass(east, north):
    ang = (math.degrees(math.atan2(east, north)) + 360) % 360
    return KRYPTYS[int((ang + 22.5) // 45) % 8]


def preview_png(dbz, lat, v=None, radius_km=2.0, half_km=45, size=320, ring_km=None):
    """Nedidelis paveikslėlis: radaras aplink namus, namų taškas ir judėjimo rodyklė."""
    kx, ky = km_per_px(lat)
    h, w = dbz.shape
    cx, cy = (w - 1) / 2, (h - 1) / 2
    rx, ry = half_km / kx, half_km / ky
    sub = dbz[int(cy - ry): int(cy + ry) + 1, int(cx - rx): int(cx + rx) + 1]
    rgb = np.zeros(sub.shape + (3,), dtype=np.uint8)
    rgb[:] = (38, 42, 48)
    rgb[np.isnan(sub)] = (20, 20, 22)
    for col, val in PALETTE:
        rgb[sub == val] = col
    im = Image.fromarray(rgb, "RGB").resize((size, size), Image.NEAREST)
    d = ImageDraw.Draw(im)
    sx, sy = size / (2 * rx), size / (2 * ry)
    c = size / 2
    for km in (10, 25, 40):
        if km < half_km:
            d.ellipse((c - km / kx * sx, c - km / ky * sy, c + km / kx * sx, c + km / ky * sy), outline=(90, 96, 104))
    rr = max(3, radius_km / kx * sx)
    d.ellipse((c - rr, c - rr, c + rr, c + rr), outline=(255, 255, 255), width=2)
    d.ellipse((c - 3, c - 3, c + 3, c + 3), fill=(255, 255, 255))
    if v and math.hypot(*v) > 0.02:
        # iš kur ateina: rodyklė nuo 30 min atgal (prieš vėją) iki namų
        L = 30
        ox, oy = c - v[0] * L / kx * sx, c - v[1] * L / ky * sy
        d.line((ox, oy, c, c), fill=(79, 195, 247), width=3)
        ang = math.atan2(c - oy, c - ox)
        for s in (2.6, -2.6):
            d.line((c, c, c + 12 * math.cos(ang + s), c + 12 * math.sin(ang + s)), fill=(79, 195, 247), width=3)
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return buf.getvalue()

# -*- coding: utf-8 -*-
"""힉스필드로 만든 여러 칸 이미지(raw/<id>.png)를 칸별 프레임으로 나눠 앱용 사진(img/)으로 만든다.
- 칸 사이 흰 줄을 찾아 나누고, 사람(과 소품)이 있는 범위를 프레임 전체 공통으로 잘라 4:3으로 맞춘다.
- img/<id>-<n>-<해시>.webp(1024x768), img/<id>-t-<해시>.webp(320x240 목록용), img/index.json
  python tools/make_frames.py              # 전체
  python tools/make_frames.py squat plank  # 일부
  python tools/make_frames.py --sheet      # 검수용 한눈에 보기(contact sheet)도 만든다"""
import sys, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = Path.home() / "Documents" / "maenmom-assets"
RAW = ASSETS / "raw"
OUT = ROOT / "img"
sys.path.insert(0, str(ROOT / "tools"))
from photo_spec import S, LAYOUT

ANIM = json.loads((ROOT / "tools" / "ex_anim.json").read_text(encoding="utf-8"))
GRID = {'h2': (1, 2), 'h3': (1, 3), 'v2': (2, 1), 'v3': (3, 1), 'g4': (2, 2), 'one': (1, 1)}

def find_cuts(a, axis, n):
    """axis=1: 세로 줄(열) 찾기. n칸이면 n-1개 경계 [(시작,끝)]"""
    L = a.shape[1] if axis == 1 else a.shape[0]
    g = a.mean(axis=2)
    prof_m = g.mean(axis=0) if axis == 1 else g.mean(axis=1)
    prof_s = g.std(axis=0) if axis == 1 else g.std(axis=1)
    white = (prof_m > 238) & (prof_s < 14)
    cuts = []
    for k in range(1, n):
        c = int(L * k / n); w = int(L * 0.09)
        idx = np.where(white[c - w:c + w])[0]
        if len(idx):
            # 기대 위치에 가장 가까운 연속 구간
            # 흰 줄이 두 겹(사이에 회색 띠)인 경우가 있어, 60px 안쪽으로 붙은 흰 구간은 하나로 묶는다
            runs = np.split(idx, np.where(np.diff(idx) > 60)[0] + 1)
            best = min(runs, key=lambda r: abs((r[0] + r[-1]) / 2 - w))
            cuts.append((c - w + best[0] - 4, c - w + best[-1] + 5))
        else:
            cuts.append((c - int(L * 0.006), c + int(L * 0.006)))
    return cuts

def split(img, lay):
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    rows, cols = GRID[lay]
    H, W = a.shape[:2]
    xs = [0] + [v for c in find_cuts(a, 1, cols) for v in c] + [W] if cols > 1 else [0, W]
    ys = [0] + [v for c in find_cuts(a, 0, rows) for v in c] + [H] if rows > 1 else [0, H]
    xb = [(xs[i], xs[i + 1]) for i in range(0, len(xs), 2)]
    yb = [(ys[i], ys[i + 1]) for i in range(0, len(ys), 2)]
    panels = []
    for (y0, y1) in yb:
        for (x0, x1) in xb:
            p = img.crop((x0, y0, x1, y1))
            # 가장자리 흰 줄 잔여 제거
            m = max(2, int(min(p.size) * 0.006))
            panels.append(p.crop((m, m, p.size[0] - m, p.size[1] - m)))
    return panels

def person_mask(p):
    a = np.asarray(p.convert("RGB")).astype(np.float32) / 255
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    return (sat > 0.16) | (mx < 0.36) | ((a[:, :, 0] - a[:, :, 2]) > 0.12)

def anchor_x(p):
    """바닥에 닿는 부분(사람 범위 맨 아래 7%)의 가로 중심. 프레임끼리 이 점을 맞추면 사람이 옆으로 튀지 않는다."""
    m = person_mask(p)
    H, W = m.shape
    r = np.where(m.sum(axis=1) > max(3, W * 0.006))[0]
    if not len(r): return None
    y1 = r[-1]; y0 = max(r[0], y1 - int((y1 - r[0]) * 0.07) - 2)
    xs = np.where(m[y0:y1 + 1].any(axis=0))[0]
    return float(xs.mean()) if len(xs) else None

def medline(v, k=121):
    """가장자리 색 줄을 세로로 길게 중앙값으로 걸러 팔·다리 같은 물체 색을 빼고 배경색만 남긴다."""
    from numpy.lib.stride_tricks import sliding_window_view as sw
    h = k // 2; vp = np.pad(v, ((h, h), (0, 0)), mode="edge")
    return np.median(sw(vp, k, axis=0), axis=-1).astype(np.uint8)

def bg_line(a, mask, side, frac=0.18):
    """가장자리 띠(폭 frac)에서 사람·소품(mask)을 뺀 배경 픽셀만으로 줄마다 배경색을 구한다.
    side: 'l','r'(세로 줄 → 행마다), 't','b'(가로 줄 → 열마다)"""
    H, W = mask.shape
    if side in 'lr':
        w = max(8, int(W * frac)); sl = slice(0, w) if side == 'l' else slice(W - w, W)
        px, mk = a[:, sl].astype(np.float32), ~mask[:, sl]
        n = mk.sum(axis=1); out = np.zeros((H, 3), np.float32)
        ok = n > 2
        out[ok] = (px[ok] * mk[ok][:, :, None]).sum(axis=1) / n[ok][:, None]
    else:
        h = max(8, int(H * frac)); sl = slice(0, h) if side == 't' else slice(H - h, H)
        px, mk = a[sl].astype(np.float32), ~mask[sl]
        n = mk.sum(axis=0); out = np.zeros((W, 3), np.float32)
        ok = n > 2
        out[ok] = (px[:, ok] * mk[:, ok][:, :, None]).sum(axis=0) / n[ok][:, None]
    idx = np.arange(len(out))
    if ok.any() and not ok.all():
        for c in range(3): out[:, c] = np.interp(idx, idx[ok], out[ok, c])
    elif not ok.any():
        out[:] = a.reshape(-1, 3).mean(axis=0)
    return medline(out.clip(0, 255).astype(np.uint8), 61)

def shift_x(p, dx):
    """그림을 가로로 dx만큼 옮기고 드러난 쪽은 가장자리 배경색으로 채운다."""
    if dx == 0: return p
    a = np.asarray(p.convert("RGB"))
    H, W = a.shape[:2]
    out = np.empty_like(a)
    if dx > 0:
        out[:, dx:] = a[:, :W - dx]
        col = bg_line(a, person_mask(p), 'l')
        out[:, :dx] = col[:, None, :]
    else:
        d = -dx
        out[:, :W - d] = a[:, d:]
        col = bg_line(a, person_mask(p), 'r')
        out[:, W - d:] = col[:, None, :]
    return Image.fromarray(out)

def person_box(p):
    a = np.asarray(p.convert("RGB")).astype(np.float32) / 255
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    mask = (sat > 0.16) | (mx < 0.36) | ((a[:, :, 0] - a[:, :, 2]) > 0.12)
    H, W = mask.shape
    r = np.where(mask.sum(axis=1) > max(3, W * 0.006))[0]
    c = np.where(mask.sum(axis=0) > max(3, H * 0.006))[0]
    if not len(r) or not len(c):
        return (0, 0, W, H)
    return (int(c[0]), int(r[0]), int(c[-1]) + 1, int(r[-1]) + 1)

def crop43(p, box, W0, H0):
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    m = int(max(bw, bh) * 0.08)
    x0 -= m; x1 += m; y0 -= m; y1 += int(m * 0.8)
    bw, bh = x1 - x0, y1 - y0
    if bw / bh < 4 / 3:
        nw = int(bh * 4 / 3); x0 -= (nw - bw) // 2; x1 = x0 + nw
    else:
        nh = int(bw * 3 / 4); cy = (y0 + y1) // 2; y0 = cy - nh // 2; y1 = y0 + nh
    a = np.asarray(p.convert("RGB"))
    pl, pt = max(0, -x0), max(0, -y0)
    pr, pb = max(0, x1 - W0), max(0, y1 - H0)
    if pl or pt or pr or pb:
        # 모자란 가장자리는 배경을 늘려 채우고, 줄무늬가 보이지 않게 그 부분만 흐리게
        from PIL import ImageFilter
        H, W = a.shape[:2]
        # 가장자리 한 줄을 그대로 늘리면 팔·다리가 줄무늬로 번지므로, 가장자리 색을 길게 중앙값으로 걸러 배경색만 늘린다
        a = a.copy(); mk = person_mask(p)
        L = bg_line(a, mk, 'l'); R = bg_line(a, mk, 'r'); T = bg_line(a, mk, 't'); B = bg_line(a, mk, 'b')
        pad = np.pad(a, ((pt, pb), (pl, pr), (0, 0)), mode="edge")
        if pl: pad[pt:pt + H, :pl] = L[:, None, :]
        if pr: pad[pt:pt + H, pl + W:] = R[:, None, :]
        if pt: pad[:pt, pl:pl + W] = T[None, :, :]
        if pb: pad[pt + H:, pl:pl + W] = B[None, :, :]
        blur = np.asarray(Image.fromarray(pad).filter(ImageFilter.GaussianBlur(max(12, min(H, W) // 25)))).astype(np.float32)
        m = np.ones(pad.shape[:2], np.float32); m[pt:pt + H, pl:pl + W] = 0
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(8))).astype(np.float32)[:, :, None] / 255
        a = (pad * (1 - m) + blur * m).clip(0, 255).astype(np.uint8)
        x0 += pl; x1 += pl; y0 += pt; y1 += pt
    return Image.fromarray(a[y0:y1, x0:x1])

def h8(path):
    return hashlib.sha1(path.read_bytes()).hexdigest()[:8]

def process(eid, d, idx):
    src = ASSETS / d['done'] if d.get('done') else RAW / f"{eid}.png"
    if not src.exists():
        return None
    img = Image.open(src)
    panels = split(img, d['L'])
    W0 = min(p.size[0] for p in panels); H0 = min(p.size[1] for p in panels)
    panels = [p.resize((W0, H0), Image.LANCZOS) if p.size != (W0, H0) else p for p in panels]
    # 같은 동작의 프레임끼리 발(바닥 닿는 곳) 위치를 가로로 맞춘다(최대 패널 폭의 12%)
    if len(panels) > 1 and not d.get('noalign'):
        ax = [anchor_x(p) for p in panels]
        if all(v is not None for v in ax):
            tgt = float(np.median(ax))
            panels = [shift_x(p, int(round(max(-0.12 * W0, min(0.12 * W0, tgt - v))))) for p, v in zip(panels, ax)]
    boxes = [person_box(p) for p in panels]
    ub = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for old in OUT.glob(f"{eid}-*.webp"):
        old.unlink()
    files = []
    frames = []
    for k, p in enumerate(panels):
        f = crop43(p, ub, W0, H0).resize((1024, 768), Image.LANCZOS)
        frames.append(f)
        tmp = OUT / f"{eid}-{k}.webp"
        f.save(tmp, "WEBP", quality=80, method=6)
        name = f"{eid}-{k}-{h8(tmp)}.webp"; tmp.rename(OUT / name); files.append(name)
    an = ANIM[eid]
    tk = an['th'] if an['th'] is not None else (1 if an['nk'] > 1 else 0)
    tf = d['map'][min(tk, len(d['map']) - 1)]
    t = frames[tf[0]].resize((320, 240), Image.LANCZOS)
    if tf[1]: t = t.transpose(Image.FLIP_LEFT_RIGHT)
    tmp = OUT / f"{eid}-t.webp"; t.save(tmp, "WEBP", quality=72, method=6)
    tn = f"{eid}-t-{h8(tmp)}.webp"; tmp.rename(OUT / tn)
    idx[eid] = {"f": files, "t": tn, "map": d['map']}
    return frames

def sheet(all_frames):
    """검수용: 동작마다 한 줄(프레임들)."""
    rows = [(k, v) for k, v in all_frames.items() if v]
    cw, ch = 240, 180
    W = cw * 4 + 180; H = ch * len(rows)
    im = Image.new("RGB", (W, H), "white"); dr = ImageDraw.Draw(im)
    try: font = ImageFont.truetype("malgun.ttf", 16)
    except Exception: font = None
    for r, (k, fr) in enumerate(rows):
        dr.text((6, r * ch + 8), k, fill="black", font=font)
        for i, f in enumerate(fr[:4]):
            im.paste(f.resize((cw, ch)), (180 + i * cw, r * ch))
    return im

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    OUT.mkdir(exist_ok=True)
    ip = OUT / "index.json"
    idx = json.loads(ip.read_text(encoding="utf-8")) if ip.exists() else {}
    allf = {}
    for eid, d in S.items():
        if args and eid not in args: continue
        fr = process(eid, d, idx)
        if fr is None:
            print("없음:", eid); continue
        allf[eid] = fr
        print(f"{eid}: {len(fr)}프레임")
    ip.write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size = sum(f.stat().st_size for f in OUT.glob("*.webp"))
    print(f"완료 {len(idx)}개 동작, {size / 1e6:.1f}MB")
    if "--sheet" in sys.argv and allf:
        names = list(allf)
        for i in range(0, len(names), 14):
            part = {k: allf[k] for k in names[i:i + 14]}
            p = ASSETS / f"sheet_{i // 14 + 1}.jpg"; sheet(part).save(p, quality=85); print("검수:", p)

if __name__ == "__main__":
    main()

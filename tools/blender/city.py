"""Cây, cột điện, chi tiết mặt nhà, ruột cửa hàng và đồ đạc trên phố.
Mặt trước hướng +z (ra lòng đường), x chạy dọc mặt nhà, gốc ở mặt đất hoặc điểm gắn vào tường.
Dùng: blender --background --factory-startup --python tools/blender/city.py
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

SIDES, O = (-1, 1), (0, 0, 0)
WOOD, WOOD2, CREAM, RED, BLUE, GREEN, LEAF = 0x8a6238, 0x5f4228, 0xf0e8d6, 0xc8342b, 0x2f6fd0, 0x3a8a4a, 0x4f8d3a
BARK, CONCRETE = 0x6e5a48, 0xa8a59c
rnd = random.Random(11)
U = rnd.uniform

FAR = dict(seg=6, leaves=16, size=0.5)  # tán nhìn từ xa: ít lá nhưng to

def crown(p, clumps, seg=9, flowers=0, leaves=165, size=0.2, lift=0.0):
    """Tán lá: lõi sần tối màu, bên ngoài phủ lá. Lá trên cao sáng và ngả vàng, lá dưới thấp sẫm. seg=0 thì bỏ lõi."""
    lo, hi = min(c[1] - c[3] for c in clumps), max(c[1] + c[3] for c in clumps); n = len(clumps)
    cx, cy, cz = sum(c[0] for c in clumps) / n, sum(c[1] for c in clumps) / n - 0.6, sum(c[2] for c in clumps) / n
    golden = math.pi * (3 - math.sqrt(5))
    def tone(y, k=1.0):
        t = max(0, min(1, (y - lo) / (hi - lo))); k *= 0.6 + 0.4 * t
        return (int(255 * min(1, k * (0.86 + 0.14 * t))) << 16) | (int(255 * min(1, k)) << 8) | int(255 * min(1, k * 0.8))
    for x, y, z, r in clumps:
        if seg: p.ball(r * 0.86, (x, y, z), tone(y, 0.72), 'cloth', 'body', scale=(1, 0.78, 1), seg=seg, lump=0.35)
        m = int(leaves * r * r)
        for i in range(m):
            v = 1 - 2 * (i + 0.5) / m; h = math.sqrt(1 - v * v); q = i * golden + x * 7
            d = (h * math.cos(q), v, h * math.sin(q)); k = r * U(0.88, 1.06); at = (x + d[0] * k, y + d[1] * k * 0.8, z + d[2] * k)
            if any((at[0] - c[0]) ** 2 + ((at[1] - c[1]) / 0.8) ** 2 + (at[2] - c[2]) ** 2 < (c[3] * 0.84) ** 2 for c in clumps if c[:3] != (x, y, z)): continue
            soft = (d[0] * 0.6 + (at[0] - cx) * 0.45, d[1] * 0.6 + (at[1] - cy) * 0.45 + lift, d[2] * 0.6 + (at[2] - cz) * 0.45)
            if flowers and d[1] > 0 and rnd.random() < flowers: p.leaf(at, d, size * 0.8, rnd.choice([0xe8442a, 0xf0603a, 0xd8301e, 0xf4784a]), soft, rnd, 'fixed', 0.8)
            else: p.leaf(at, d, size * U(0.75, 1.2), tone(at[1], U(0.84, 1.1)), soft, rnd)

def trunk(p, pts, limewash=True, low=False):
    p.loft(pts, BARK, 'cloth', n=5 if low else 9, sub=0 if low else 2, cap=False)
    if low:
        if limewash: p.loft([(0, 0.0, 0, 0.24, 0.24), (0, 1.05, 0, 0.21, 0.21)], 0xe6e2d6, 'cloth', n=5, cap=False)
        return
    x, y, z, r, _ = pts[0]
    for i in range(5):
        q = i * 1.257 + 0.4; p.loft([(math.cos(q) * r * 0.6, 0.3, math.sin(q) * r * 0.6, r * 0.4, r * 0.4), (math.cos(q) * r * 1.7, 0.0, math.sin(q) * r * 1.7, r * 0.22, r * 0.22)], BARK, 'cloth', n=6)
    if limewash: p.loft([(0, 0.25, 0, r * 1.06, r * 1.06), (0, 1.05, 0, r * 0.99, r * 0.99)], 0xe6e2d6, 'cloth', n=9, cap=False)

def tree_tall(low=False):
    p = Part('TreeTall')  # dáng cây dầu, cây sao: thân cao để không che biển hiệu
    trunk(p, [(0, 0, 0, 0.21, 0.21), (0, 1.2, 0, 0.185, 0.185), (0.05, 3.2, 0.03, 0.15, 0.15), (0, 5.4, 0, 0.09, 0.09)], low=low)
    for x, y, z in () if low else ((0.9, 5.3, 0.3), (-0.8, 5.0, 0.4), (0.1, 5.5, -0.9), (-0.3, 5.9, -0.2)): p.loft([(0.03, 3.8, 0, 0.08, 0.08), (x, y, z, 0.035, 0.035)], BARK, 'cloth', n=6)
    crown(p, [(0, 5.2, 0, 1.3), (0.8, 5.2, 0.5, 1.1), (-0.8, 5.2, -0.4, 1.1), (0, 6.4, 0, 1.2)] if low else [(0, 5.2, 0, 1.3), (1.0, 5.3, 0.3, 1.0), (-1.0, 5.1, 0.35, 1.0), (0.1, 5.3, -1.05, 1.0), (0.25, 5.0, 1.05, 0.9), (0.4, 6.3, 0.2, 1.05), (-0.55, 6.2, -0.3, 1.05), (0, 7.1, 0, 0.8)], **(FAR if low else {}))
    if not low: p.box((1.1, 0.08, 1.1), (0, 0.0, 0), 0x5a4636, 'cloth', r=0.02, seg=1); p.low = tree_tall(True)
    return p

def tree_wide(name, flowers, low=False):
    p = Part(name)  # bàng, phượng: tán rộng
    trunk(p, [(0, 0, 0, 0.27, 0.27), (0.03, 1.2, 0, 0.22, 0.22), (0.1, 2.6, 0.05, 0.17, 0.17), (0.1, 4.0, 0, 0.1, 0.1)], low=low)
    for i in range(0 if low else 6):
        q = i * 1.047; p.loft([(0.09, 2.5, 0.03, 0.1, 0.1), (math.cos(q) * 1.1, 3.4, math.sin(q) * 1.1, 0.07, 0.07), (math.cos(q) * 2.0, 3.9, math.sin(q) * 2.0, 0.03, 0.03)], BARK, 'cloth', n=6)
    if low: crown(p, [(math.cos(i * 1.57) * 1.5, 4.0, math.sin(i * 1.57) * 1.5, 1.35) for i in range(4)] + [(0, 4.9, 0, 1.5)], flowers=flowers, **FAR)
    else: crown(p, [(math.cos(i * 0.9) * 1.75, 3.95 + 0.25 * (i % 2), math.sin(i * 0.9) * 1.75, 1.15) for i in range(7)] + [(0, 4.5, 0, 1.4), (0.8, 5.0, 0.4, 1.0), (-0.8, 4.95, -0.3, 1.05), (0, 5.5, 0, 0.9)], flowers=flowers); p.low = tree_wide(name, flowers, True)
    return p

def bush(name, flowers, low=False):
    p = Part(name)
    if low: crown(p, [(0, 0.42, 0, 0.72)], seg=5, leaves=36, size=0.3, flowers=flowers); return p
    crown(p, [(0, 0.45, 0, 0.62), (0.5, 0.32, 0.12, 0.45), (-0.48, 0.34, -0.1, 0.48), (0.08, 0.3, 0.42, 0.42), (-0.05, 0.32, -0.42, 0.42)], seg=7, leaves=150, size=0.15, flowers=flowers)
    p.low = bush(name, flowers, True); return p

def hedge(low=False):
    """Hàng rào cây cắt vuông dài 3 m theo trục x, có bệ xi măng."""
    p = Part('Hedge'); p.box((3.0, 0.16, 0.62), (0, 0.08, 0), 0xb8b2a4, 'cloth', r=0 if low else 0.02, seg=1)
    p.box((2.92, 0.62, 0.46), (0, 0.45, 0), 0x93a38a, 'cloth', 'body', r=0 if low else 0.06, seg=1)
    if low: return p
    for i in range(330):
        side = rnd.random(); x = U(-1.46, 1.46)
        at, d = ((x, 0.78, U(-0.24, 0.24)), (0, 1, 0)) if side < 0.4 else ((x, U(0.2, 0.76), 0.25), (0, 0.25, 1)) if side < 0.8 else ((x, U(0.2, 0.76), -0.25), (0, 0.25, -1))
        k = U(0.72, 1.05) * (0.75 + 0.3 * at[1]); p.leaf(at, d, U(0.07, 0.11), (int(235 * k) << 16) | (int(255 * min(1, k)) << 8) | int(190 * k), (d[0], d[1] + 0.35, d[2]), rnd)
    p.low = hedge(True); return p

def tuft(low=False):
    """Bụi cỏ cao cỡ 30 cm."""
    p = Part('Tuft')
    for i in range(5 if low else 16):
        q, r = i * 2.4, U(0.02, 0.3); x, z = math.cos(q) * r, math.sin(q) * r; h, w = U(0.2, 0.36), 0.05 if low else 0.028; a = (math.cos(q + 1.57) * w, math.sin(q + 1.57) * w); lean = U(0.05, 0.2)
        k = U(0.75, 1.0); tip = (int(250 * k) << 16) | (int(255 * k) << 8) | int(170 * k)
        vs = [p.bm.verts.new(V(v)) for v in ((x - a[0], -0.02, z - a[1]), (x + a[0], -0.02, z + a[1]), (x + math.cos(q) * lean, h, z + math.sin(q) * lean))]
        for v, c in zip(vs, (0x8a9a70, 0x8a9a70, tip)): v[p.col] = (*linear(c), 1); v[p.nrm] = V((0, 1, 0.15)).normalized()
        back = [p.bm.verts.new(v.co) for v in vs]  # mặt sau cần đỉnh riêng
        for v, o in zip(back, vs): v[p.col] = o[p.col]; v[p.nrm] = o[p.nrm]
        for tri in (vs, back[::-1]):
            f = p.bm.faces.new(tri); f.smooth = True
            for l in f.loops: l[p.uv].uv = (0.5 / len(FINISH), 1 - 1.5 / len(TINT))
    if not low: p.low = tuft(True)
    return p

def palm():
    p = Part('Palm')
    p.loft([(0, 0, 0, 0.2, 0.2), (0.02, 0.6, 0, 0.14, 0.14), (0.1, 3.0, 0.05, 0.12, 0.12), (0.3, 6.0, 0.1, 0.1, 0.1)], 0x9a8c78, 'cloth', n=9, sub=4)
    for i in range(9): p.loft([(0.02 + i * 0.03, 0.8 + i * 0.6, 0.01 * i, 0.145, 0.145), (0.02 + i * 0.03, 0.84 + i * 0.6, 0.01 * i, 0.145, 0.145)], 0x7a6c58, 'cloth', n=9, cap=False)
    for i in range(13):
        q, up = i * 2.4, 0.9 - (i % 4) * 0.33; cx, cz = math.cos(q), math.sin(q); L = U(1.7, 2.1)
        pts = [(0.3 + cx * L * t, 6.05 + up * L * t * 0.9 - 1.15 * L * t * t, 0.1 + cz * L * t) for t in (0.02, 0.25, 0.5, 0.75, 1)]
        p.loft([(*a, w, 0.02) for a, w in zip(pts, (0.05, 0.26, 0.3, 0.2, 0.02))], 0xf0ffd8, 'cloth', 'body', n=6, sub=1, sharp=70)
    for i in range(5): p.ball(0.13, (0.3 + math.cos(i * 1.257) * 0.2, 5.85, 0.1 + math.sin(i * 1.257) * 0.2), 0x7a8a34, 'plastic', seg=8)
    return p

def pole(name, wires):
    p = Part(name)
    p.loft([(0, 0, 0, 0.17, 0.17), (0, 8.7, 0, 0.1, 0.1)], CONCRETE, 'cloth', n=8, cap=False)
    # tay đèn vươn ra đường
    p.tube([(0, 8.0, 0.08), (0, 8.5, 0.5), (0, 8.62, 1.3), (0, 8.55, 1.9)], 0.045, 0x8a9094, 'plastic', n=7, sub=2)
    p.loft([(0, 8.56, 1.75, 0.12, 0.06), (0, 8.54, 2.1, 0.17, 0.07), (0, 8.5, 2.5, 0.1, 0.04)], 0x6d7478, 'plastic', n=10, sub=1)
    p.box((0.24, 0.04, 0.5), (0, 8.47, 2.12), 0xfff0c8, 'headlamp', r=0.015, seg=1)
    if not wires: return p
    for y in (7.42, 6.75):
        p.box((0.09, 0.09, 1.5), (0, y, 0), 0x6a665c, 'cloth', r=0.01, seg=1)
        for i in range(6): p.loft([(0, y + 0.05, -0.66 + i * 0.264, 0.035, 0.035), (0, y + 0.17, -0.66 + i * 0.264, 0.045, 0.045)], 0x8a4a34, 'plastic', n=7)
    # búi dây rối đặc trưng
    for i in range(9):
        a, r = U(0, 6.28), U(0.18, 0.34); y = U(5.9, 6.5)
        p.tube([(math.cos(a + k * 1.05) * r, y + 0.09 * math.sin(k * 2 + a), 0.12 + math.sin(a + k * 1.05) * r) for k in range(7)], 0.014, 0x18181b, 'rubber', n=4)
    p.box((0.34, 0.5, 0.24), (0, 5.4, 0.2), 0x6d7478, 'plastic', r=0.02, seg=1); p.box((0.26, 0.36, 0.2), (0.02, 4.75, 0.2), 0x3a3c42, 'plastic', r=0.02, seg=1)
    p.tube([(0.1, 7.3, 0.12), (0.13, 5.6, 0.16), (0.1, 3.2, 0.16), (0.13, 0.2, 0.18)], 0.022, 0x18181b, 'rubber', n=4)
    p.box((0.34, 0.24, 0.015), (0, 2.1, 0.17), 0xf2c230, 'paint', r=0.004, seg=1); p.box((0.3, 0.42, 0.012), (0.02, 1.6, 0.175), 0xf4f4ee, 'cloth', rot=(0, 0, 0.06), r=0)
    return p

def ac():
    p = Part('AC')
    p.box((0.86, 0.6, 0.32), (0, 0, 0.22), 0xe6e6e0, 'plastic', r=0.03)
    p.disc(0.24, 0.02, (-0.12, 0, 0.385), 0x3a3c42, 'plastic', axis=(0, 0, 1), n=16)
    for r in (0.08, 0.15, 0.22): p.loft([(-0.12 + math.cos(i * 0.628) * r, math.sin(i * 0.628) * r, 0.402, 0.007, 0.007) for i in range(10)], 0xd8d8d2, 'plastic', n=4, closed=True, cap=False)
    for k in SIDES: p.box((0.04, 0.05, 0.42), (k * 0.32, -0.33, 0.2), STEEL, r=0)
    p.tube([(0.36, -0.2, 0.1), (0.46, -0.3, 0.06), (0.46, -1.6, 0.05)], 0.02, 0xd8d8d2, 'plastic', n=5)
    return p

def tank():
    p = Part('Tank')  # bồn inox nằm ngang
    for x in (-0.6, 0.6):
        for z in (-0.35, 0.35): p.box((0.06, 0.6, 0.06), (x, 0.3, z), STEEL, r=0)
        p.box((0.06, 0.06, 0.8), (x, 0.6, 0), STEEL, r=0)
    p.loft([(-0.86, 1.1, 0, 0.3, 0.3), (-0.8, 1.1, 0, 0.5, 0.5), (0.8, 1.1, 0, 0.5, 0.5), (0.86, 1.1, 0, 0.3, 0.3)], 0xd8dce0, 'chrome', n=18, cap=False)
    for x in (-0.5, 0, 0.5): p.loft([(x - 0.03, 1.1, 0, 0.515, 0.515), (x + 0.03, 1.1, 0, 0.515, 0.515)], 0xc0c4c8, 'chrome', n=18, cap=False)
    p.disc(0.14, 0.1, (0, 1.63, 0), METAL, 'chrome', axis=(0, 1, 0), n=12)
    p.tube([(0.7, 0.65, 0), (0.7, 0.1, 0), (0.7, 0.1, 0.9)], 0.025, 0xd8d8d2, 'plastic', n=5)
    return p

def pots(p, xs, y, z):
    for i, x in enumerate(xs):
        c = rnd.choice([0xa8523a, 0x8a4a34, 0xd8d2c4]); h = U(0.22, 0.3)
        p.loft([(x, y, z, 0.1, 0.1), (x, y + h, z, 0.14, 0.14)], c, 'cloth', n=9, cap=False)
        kind = i % 3
        if kind == 0:
            for k in range(3): p.ball(U(0.15, 0.2), (x + U(-0.09, 0.09), y + h + 0.12 + k * 0.08, z + U(-0.06, 0.06)), rnd.choice([0x4f8d3a, 0x6aa046, 0x3f7d38]), 'cloth', seg=7, lump=0.6)
        elif kind == 1:
            for k in range(7):
                q = k * 0.9; p.loft([(x, y + h, z, 0.02, 0.01), (x + math.cos(q) * 0.13, y + h + 0.3, z + math.sin(q) * 0.13, 0.035, 0.01), (x + math.cos(q) * 0.27, y + h + 0.36, z + math.sin(q) * 0.27, 0.008, 0.005)], 0x5a9a40, 'cloth', n=4, sub=1, cap=False)
        else:
            p.ball(0.18, (x, y + h + 0.13, z), 0x4f8d3a, 'cloth', seg=8, lump=0.6)
            for k in range(8): p.ball(0.045, (x + math.cos(k * 0.8) * 0.15, y + h + 0.17 + 0.05 * (k % 3), z + math.sin(k * 0.8) * 0.15), rnd.choice([0xe35d9a, 0xf0457a, 0xf2c230]), 'cloth', seg=5)

def balcony(name, style):
    """Rộng 4 m, kéo theo chiều ngang nhà; gốc ở mép tường, đáy ban công."""
    p = Part(name); W, D = 4.0, 0.85
    p.box((W, 0.14, D), (0, 0.07, D / 2), 0xe8e2d4, 'cloth', r=0.02, seg=1)
    p.box((W + 0.08, 0.06, D + 0.04), (0, 0.15, D / 2), 0xf4efe2, 'cloth', r=0.015, seg=1)
    top = 1.0
    if style == 'iron':
        for y in (0.28, 0.72, top): p.box((W, 0.035, 0.035), (0, y, D - 0.05), WHITE, 'paint', 'body', r=0)
        for i in range(21): p.box((0.02, top - 0.18, 0.02), (-W / 2 + 0.05 + i * (W - 0.1) / 20, 0.18 + (top - 0.18) / 2, D - 0.05), WHITE, 'paint', 'body', r=0)
        for i in range(10): p.loft([(-W / 2 + 0.25 + i * 0.39 + math.cos(q * 0.785) * 0.09, 0.5 + math.sin(q * 0.785) * 0.09, D - 0.05, 0.009, 0.009) for q in range(8)], WHITE, 'paint', 'body', n=4, closed=True, cap=False)
        for k in SIDES:
            for y in (0.28, top): p.box((0.035, 0.035, D), (k * (W / 2 - 0.02), y, D / 2), WHITE, 'paint', 'body', r=0)
            for i in range(4): p.box((0.02, top - 0.18, 0.02), (k * (W / 2 - 0.02), 0.6, 0.1 + i * 0.2), WHITE, 'paint', 'body', r=0)
    else:
        p.box((W, 0.09, 0.16), (0, top, D - 0.08), 0xf0eadc, 'cloth', r=0.02, seg=1)
        for i in range(13):
            x = -W / 2 + 0.16 + i * (W - 0.32) / 12
            p.loft([(x, 0.18, D - 0.08, 0.05, 0.05), (x, 0.34, D - 0.08, 0.075, 0.075), (x, 0.6, D - 0.08, 0.035, 0.035), (x, 0.95, D - 0.08, 0.055, 0.055)], 0xf0eadc, 'cloth', n=7, sub=1, cap=False)
        for k in SIDES: p.box((0.16, 0.95, 0.16), (k * (W / 2 - 0.08), 0.62, D - 0.08), 0xf0eadc, 'cloth', r=0.02, seg=1); p.box((0.1, 0.8, D), (k * (W / 2 - 0.05), 0.55, D / 2), 0xe8e2d4, 'cloth', r=0.01, seg=1)
    pots(p, [-1.6, -1.2, 0.9, 1.55] if style == 'iron' else [-1.5, 0.4, 1.4], 0.18, D - 0.3)
    if style == 'iron':  # dây phơi quần áo
        p.tube([(-1.0, 1.75, 0.45), (0.8, 1.75, 0.45)], 0.01, STEEL, n=3)
        for i, c in enumerate((0xf0ead8, 0x59b8c4, 0xe35d9a, 0xf2c230)): p.box((0.3, 0.42, 0.025), (-0.75 + i * 0.44, 1.53, 0.45), c, 'cloth', r=0.01, seg=1); p.box((0.46, 0.13, 0.025), (-0.75 + i * 0.44, 1.67, 0.45), c, 'cloth', r=0.01, seg=1)
    return p

def cage():
    """Chuồng cọp: khung sắt bao cửa sổ, có chậu cây. Rộng 1,7 m, cao 1,9 m, gốc giữa mép dưới cửa."""
    p = Part('Cage'); w, h, d = 0.85, 1.9, 0.5
    p.box((w * 2, 0.04, d), (0, -0.1, d / 2), STEEL, r=0)
    for i in range(9): p.box((0.018, h, 0.018), (-w + i * w / 4, h / 2 - 0.1, d), WHITE, 'paint', 'body', r=0)
    for y in (0.35, 0.9, 1.4, h - 0.1): p.box((w * 2, 0.025, 0.025), (0, y, d), WHITE, 'paint', 'body', r=0)
    for k in SIDES:
        for i in range(3): p.box((0.018, h, 0.018), (k * w, h / 2 - 0.1, 0.08 + i * 0.19), WHITE, 'paint', 'body', r=0)
        for y in (0.35, h - 0.1): p.box((0.025, 0.025, d), (k * w, y, d / 2), WHITE, 'paint', 'body', r=0)
    p.box((w * 2 + 0.1, 0.03, d + 0.15), (0, h - 0.05, d / 2 + 0.05), 0x8a9aa0, 'plastic', rot=(0.2, 0, 0), r=0)
    pots(p, [-0.55, -0.1, 0.45], -0.07, 0.28)
    return p

def shutters():
    """Hai cánh cửa lá sách mở áp vào tường, cửa rộng 1,5 m cao 1,6 m."""
    p = Part('Shutters')
    for k in SIDES:
        x = k * 1.02
        p.box((0.5, 1.62, 0.04), (x, 0.8, 0.05), WHITE, 'paint', 'body', r=0.008, seg=1)
        for i in range(12): p.box((0.38, 0.05, 0.03), (x, 0.16 + i * 0.117, 0.085), WHITE, 'paint', 'body', rot=(0.6, 0, 0), r=0)
        for d in SIDES: p.box((0.06, 1.62, 0.05), (x + d * 0.22, 0.8, 0.08), WHITE, 'paint', 'body', r=0.006, seg=1)
    return p

def shop_goods():
    """Tạp hóa. Ruột cửa hàng rộng 4,2 m, sâu 2 m về phía -z."""
    p = Part('ShopGoods')
    for y in (0.45, 0.95, 1.45, 1.95):
        p.box((4.0, 0.04, 0.42), (0, y, -1.72), CREAM, 'plastic', r=0)
        x = -1.9
        while x < 1.85:
            w, h = U(0.12, 0.26), U(0.2, 0.36); c = rnd.choice([RED, BLUE, GREEN, 0xf2c230, 0xe87a2a, 0xf4f4f0, 0x8a4fb0, 0x59b8c4])
            if rnd.random() < 0.6: p.box((w, h, 0.26), (x + w / 2, y + 0.02 + h / 2, -1.66), c, 'plastic', r=0.01, seg=1)
            else: p.disc(w / 2, h, (x + w / 2, y + 0.02 + h / 2, -1.62), c, 'plastic', axis=(0, 1, 0), n=8)
            x += w + 0.03
    p.box((1.7, 0.85, 0.5), (-0.95, 0.43, -0.42), WHITE, 'paint', 'body', r=0.02, seg=1); p.box((1.78, 0.05, 0.58), (-0.95, 0.88, -0.42), CREAM, 'plastic', r=0.01, seg=1)
    p.box((1.6, 0.3, 0.02), (-0.95, 0.5, -0.16), GLASS, 'glass', r=0)
    for i in range(6): p.disc(0.09, 0.24, (-1.6 + i * 0.24, 1.03, -0.42), rnd.choice([RED, 0xf2c230, GREEN, 0xe87a2a]), 'glass', axis=(0, 1, 0), n=9); p.disc(0.095, 0.05, (-1.6 + i * 0.24, 1.17, -0.42), RED, 'plastic', axis=(0, 1, 0), n=9)
    for i in range(4):  # thùng nước, bia xếp chồng
        for k in range(1 + i % 3): p.box((0.42, 0.28, 0.34), (0.55 + i * 0.44, 0.14 + k * 0.29, -0.4 - (i % 2) * 0.2), rnd.choice([RED, BLUE, 0x3a8a4a, 0xf2c230]), 'plastic', r=0.015, seg=1)
    for i in range(9): p.box((0.12, 0.34, 0.02), (-1.8 + i * 0.45, 2.25, -0.2), rnd.choice([RED, 0xf2c230, BLUE, 0xe35d9a]), 'plastic', rot=(0, U(-0.4, 0.4), 0), r=0)
    p.box((1.2, 0.05, 0.1), (0, 2.6, -0.9), 0xffffff, 'headlamp', r=0)
    return p

def shop_food():
    """Quán ăn: xe nước lèo inox, bàn ghế thấp."""
    p = Part('ShopFood')
    p.box((1.5, 0.8, 0.6), (-1.15, 0.45, -0.35), 0xd0d4d8, 'chrome', r=0.03); p.box((1.56, 0.04, 0.66), (-1.15, 0.87, -0.35), METAL, 'chrome', r=0.01, seg=1)
    for x, r in ((-1.6, 0.24), (-1.05, 0.2)): p.loft([(x, 0.88, -0.35, r, r), (x, 1.28, -0.35, r, r), (x, 1.32, -0.35, r * 1.08, r * 1.08)], 0xc8ccd0, 'chrome', n=14, cap=False); p.disc(r * 0.9, 0.03, (x, 1.33, -0.35), 0x9a5a2a, 'glass', axis=(0, 1, 0), n=14)
    p.box((0.5, 0.46, 0.5), (-0.6, 1.12, -0.35), 0xbcd4dc, 'glass', r=0.01, seg=1); p.box((0.54, 0.04, 0.54), (-0.6, 1.37, -0.35), RED, 'paint', r=0.01, seg=1)
    for i in range(4): p.ball(0.06, (-0.75 + i * 0.1, 1.2, -0.08), 0xc8783a, 'cloth', scale=(1, 1.7, 1), seg=6)
    for x, z in ((0.35, -0.5), (1.45, -0.5), (0.35, -1.5), (1.45, -1.5), (-1.2, -1.5)):
        p.box((0.8, 0.04, 0.55), (x, 0.62, z), 0xd4d8dc, 'chrome', r=0.01, seg=1)
        for k in SIDES: p.box((0.04, 0.6, 0.4), (x + k * 0.32, 0.31, z), STEEL, r=0)
        p.disc(0.05, 0.14, (x, 0.71, z), RED, 'plastic', axis=(0, 1, 0), n=8); p.disc(0.1, 0.07, (x + 0.2, 0.68, z + 0.08), 0xf4f4f0, 'plastic', axis=(0, 1, 0), n=9)
        for k in SIDES: p.loft([(x + k * 0.22, 0, z + 0.42, 0.14, 0.14), (x + k * 0.22, 0.38, z + 0.42, 0.12, 0.12)], WHITE, 'plastic', 'body', n=8, e=3.5, cap=False)
    p.box((1.5, 0.6, 0.03), (0.9, 1.75, -1.95), 0x7a2a1e, 'cloth', r=0.01, seg=1); p.box((1.4, 0.5, 0.03), (0.9, 1.75, -1.93), 0xf2d9a0, 'cloth', r=0)
    p.disc(0.02, 0.3, (0.6, 2.62, -1.0), STEEL, axis=(0, 1, 0), n=5)
    for i in range(3): q = i * 2.094; p.box((0.6, 0.015, 0.12), (0.6 + math.cos(q) * 0.36, 2.48, -1.0 + math.sin(q) * 0.36), CREAM, 'plastic', rot=(0, q, 0), r=0)
    p.box((1.2, 0.05, 0.1), (-0.6, 2.62, -0.9), 0xffffff, 'headlamp', r=0)
    return p

def shop_cloth():
    """Quần áo, vải vóc: sào treo và ma nơ canh."""
    p = Part('ShopCloth')
    P = [0xe35d9a, 0xf0ead8, 0x59b8c4, 0xf2c230, 0x8a4fb0, RED, 0x6fae3a, 0x2d3550, 0xe87a2a]
    for z, y, x0, x1 in ((-0.35, 1.5, 0.2, 2.0), (-1.5, 1.35, -2.0, 2.0), (-1.75, 2.35, -2.0, 2.0)):
        p.tube([(x0, y, z), (x1, y, z)], 0.018, METAL, n=5)
        if y < 2: 
            for x in (x0, x1): p.tube([(x, 0, z), (x, y, z)], 0.018, METAL, n=5)
        x = x0 + 0.08
        while x < x1 - 0.05:
            h = U(0.55, 0.9); c = rnd.choice(P); p.loft([(x, y - 0.06, z, 0.015, 0.05), (x, y - 0.13, z, 0.028, 0.2), (x, y - h, z, 0.03, 0.19)], c, 'cloth', n=6, e=3, cap=False); x += U(0.07, 0.11)
    for x, c in ((-1.6, 0xe35d9a), (-0.95, 0x59b8c4), (-0.3, 0xf4f4f0)):
        p.disc(0.17, 0.03, (x, 0.02, -0.4), STEEL, 'chrome', axis=(0, 1, 0), n=12); p.tube([(x, 0, -0.4), (x, 0.8, -0.4)], 0.02, METAL, n=5)
        p.loft([(x, 0.3, -0.4, 0.2, 0.15), (x, 0.8, -0.4, 0.15, 0.11), (x, 1.02, -0.4, 0.12, 0.09), (x, 1.25, -0.4, 0.17, 0.11), (x, 1.4, -0.4, 0.14, 0.08), (x, 1.46, -0.4, 0.05, 0.05)], c, 'cloth', n=10, sub=1)
        p.ball(0.1, (x, 1.6, -0.4), CREAM, 'plastic', scale=(0.9, 1.15, 1), seg=9)
    p.box((1.6, 0.05, 0.1), (0, 2.62, -0.8), 0xffffff, 'headlamp', r=0)
    return p

def lantern():
    """Dây lồng đèn đỏ của khu Chợ Lớn, dài 6 m theo trục x."""
    p = Part('Lantern')
    pts = [(-3 + i * 0.6, -0.55 * (1 - ((i - 5) / 5) ** 2), 0) for i in range(11)]
    p.tube(pts, 0.012, 0x3a1a14, 'cloth', n=3)
    for x, y, z in pts[1:-1:2]:
        p.ball(0.27, (x, y - 0.36, z), 0xe02a1a, 'taillamp', scale=(1, 0.8, 1), seg=12)
        for d in (-1, 1): p.disc(0.12, 0.05, (x, y - 0.36 + d * 0.21, z), 0xf2c230, 'paint', axis=(0, 1, 0), n=10)
        p.loft([(x, y - 0.6, z, 0.03, 0.03), (x, y - 0.92, z, 0.045, 0.045)], 0xf2b01e, 'cloth', n=6)
        for i in range(6): q = i * 1.047; p.loft([(x + math.cos(q) * 0.1, y - 0.15, z + math.sin(q) * 0.1, 0.008, 0.008), (x + math.cos(q) * 0.277, y - 0.36, z + math.sin(q) * 0.277, 0.008, 0.008), (x + math.cos(q) * 0.1, y - 0.57, z + math.sin(q) * 0.1, 0.008, 0.008)], 0xf2c230, 'paint', n=3, sub=1, cap=False)
    return p

def bench():
    p = Part('Bench')
    for i in range(4): p.box((1.7, 0.04, 0.1), (0, 0.45, -0.18 + i * 0.12), WOOD, 'cloth', r=0.01, seg=1)
    for i in range(3): p.box((1.7, 0.1, 0.035), (0, 0.6 + i * 0.13, -0.26 - i * 0.03), WOOD, 'cloth', rot=(-0.2, 0, 0), r=0.01, seg=1)
    for k in SIDES: p.box((0.07, 0.45, 0.45), (k * 0.65, 0.22, 0), CONCRETE, 'cloth', r=0.015, seg=1); p.box((0.05, 0.5, 0.05), (k * 0.65, 0.7, -0.27), CONCRETE, 'cloth', rot=(-0.2, 0, 0), r=0)
    return p

def bin_():
    p = Part('Bin')
    p.loft([(0, 0.08, 0, 0.24, 0.26), (0, 0.85, 0, 0.29, 0.33)], WHITE, 'plastic', 'body', n=12, e=5, cap=False); p.box((0.62, 0.07, 0.7), (0, 0.9, 0), WHITE, 'plastic', 'body', rot=(0.08, 0, 0), r=0.025)
    for k in SIDES: p.disc(0.09, 0.05, (k * 0.24, 0.09, -0.22), DARK, 'rubber', n=10)
    p.ball(0.2, (0.55, 0.16, 0.05), 0x2a2c33, 'glass', scale=(1, 0.8, 1), seg=9, lump=0.4); p.ball(0.15, (0.5, 0.12, 0.35), 0xd8d8d4, 'plastic', scale=(1, 0.8, 1), seg=8, lump=0.4)
    return p

def planter():
    p = Part('Planter'); pots(p, [-0.75, -0.35, 0.05, 0.45, 0.8], 0, 0); return p

def rail():
    """Lan can cầu dài 5 m theo trục x."""
    p = Part('Rail')
    for x in (-2.5, 0): p.loft([(x, 0, 0, 0.09, 0.07), (x, 1.05, 0.05, 0.07, 0.05)], 0xdfe3e4, 'paint', n=8, e=4)
    p.box((5.0, 0.22, 0.34), (0, 0.1, 0), 0xb8b5ac, 'cloth', r=0.02, seg=1)
    p.tube([(-2.5, 1.12, 0.05), (2.5, 1.12, 0.05)], 0.055, 0x3f8fb0, 'paint', n=8)
    for y in (0.4, 0.62, 0.84): p.tube([(-2.5, y, 0.03), (2.5, y, 0.03)], 0.028, 0x3f8fb0, 'paint', n=6)
    return p

def antenna():
    p = Part('Antenna')
    p.tube([(0, 0, 0), (0, 2.6, 0)], 0.022, METAL, n=4); p.tube([(-0.7, 2.4, 0), (0.7, 2.4, 0)], 0.014, METAL, n=4)
    for i in range(7): p.tube([(-0.65 + i * 0.21, 2.4, -0.42 + i * 0.03), (-0.65 + i * 0.21, 2.4, 0.42 - i * 0.03)], 0.009, METAL, n=3)
    p.loft([(0.55, 0.9, 0.0, 0.42, 0.42), (0.55, 0.93, 0.05, 0.3, 0.3)], 0xe4e4e0, 'plastic', n=14, cap=False); p.tube([(0.55, 0, 0), (0.55, 0.9, 0)], 0.03, STEEL, n=5)
    return p

trees = [tree_tall(), tree_wide('TreeWide', None), tree_wide('TreeFlame', 0.4), palm(), bush('Bush', 0), bush('BushRed', 0.3), hedge(), tuft()]
def simple(kind):
    """Bản nhìn từ xa: chỉ hộp và vài thanh, khoảng 100 đến 200 tam giác."""
    p = Part(kind + '_low'); B = dict(finish='paint', tint='body', r=0)
    def green(xs, y, z):
        for x in xs: p.box((0.2, 0.24, 0.2), (x, y + 0.12, z), 0xa8523a, 'cloth', r=0); p.ball(0.2, (x, y + 0.38, z), 0x4f8d3a, 'cloth', seg=5)
    if kind.startswith('Balcony'):
        W, D = 4.0, 0.85; p.box((W + 0.08, 0.18, D + 0.04), (0, 0.09, D / 2), 0xece6d8, 'cloth', r=0)
        if kind == 'BalconyIron':
            for y in (0.28, 1.0): p.box((W, 0.05, 0.04), (0, y, D - 0.05), WHITE, **B)
            for i in range(9): p.box((0.035, 0.8, 0.03), (-1.95 + i * 0.4875, 0.6, D - 0.05), WHITE, **B)
            for k in SIDES: p.box((0.04, 0.05, D), (k * 1.98, 1.0, D / 2), WHITE, **B)
            for i, c in enumerate((0xf0ead8, 0x59b8c4, 0xe35d9a, 0xf2c230)): p.box((0.36, 0.48, 0.02), (-0.75 + i * 0.44, 1.52, 0.45), c, 'cloth', r=0)
            green([-1.4, 1.2], 0.18, D - 0.3)
        else:
            p.box((W, 0.1, 0.16), (0, 1.0, D - 0.08), 0xf0eadc, 'cloth', r=0)
            for i in range(9): p.box((0.12, 0.8, 0.1), (-1.92 + i * 0.48, 0.58, D - 0.08), 0xf0eadc, 'cloth', r=0)
            for k in SIDES: p.box((0.1, 0.85, D), (k * 1.95, 0.58, D / 2), 0xe8e2d4, 'cloth', r=0)
            green([0.4], 0.18, D - 0.3)
    elif kind == 'Cage':
        w, h, d = 0.85, 1.9, 0.5; p.box((w * 2, 0.05, d), (0, -0.1, d / 2), STEEL, r=0)
        for i in range(5): p.box((0.03, h, 0.025), (-w + i * w / 2, h / 2 - 0.1, d), WHITE, **B)
        for y in (0.35, 0.9, h - 0.1): p.box((w * 2, 0.035, 0.03), (0, y, d), WHITE, **B)
        p.box((w * 2 + 0.1, 0.03, d + 0.15), (0, h - 0.05, d / 2 + 0.05), 0x8a9aa0, 'plastic', rot=(0.2, 0, 0), r=0); green([-0.35], -0.07, 0.28)
    else:
        p.box((0.86, 0.6, 0.32), (0, 0, 0.22), 0xe6e6e0, 'plastic', r=0); p.disc(0.23, 0.02, (-0.12, 0, 0.39), 0x3a3c42, 'plastic', axis=(0, 0, 1), n=8)
    return p

props = [pole('Pole', True), pole('Lamp', False), ac(), tank(), balcony('BalconyIron', 'iron'), balcony('BalconyStone', 'stone'), cage(), shutters(),
         shop_goods(), shop_food(), shop_cloth(), lantern(), bench(), bin_(), planter(), rail(), antenna()]
for p in props:
    if p.name in ('BalconyIron', 'BalconyStone', 'Cage', 'AC'): p.low = simple(p.name)
shade([[(p, O)] for p in trees[:4]] + [[(p.low, O)] for p in trees[:3]], rays=16, reach=1.1, strength=0.75)
shade([[(p, O)] for p in trees[4:7]], rays=12, reach=0.35, strength=0.6)
shade([[(p, O)] for p in props], rays=12, reach=0.4, strength=0.6)
export('city.glb', [(p, O) for p in trees + props])
if '--preview' in sys.argv: preview(sys.argv[-1], {'TreeTall': [(-6, 0, 0)], 'TreeTall_far': [(-2.5, 0, 0)], 'TreeWide': [(2, 0, 0)], 'TreeFlame': [(7, 0, 0)], 'TreeFlame_far': [(12, 0, 0)], 'Bush': [(-4, 0, 4)], 'BushRed': [(-1.5, 0, 4)], 'Bush_far': [(-6.5, 0, 4)], 'Hedge': [(2, 0, 4)], 'Tuft': [(4.5, 0, 4), (5, 0, 4.2), (5.6, 0, 4)]}, eye=(2, 4, 24), look=(2.5, 3, 0), lens=45)

"""Xe cộ, vật cản và người đi bộ. Kích thước theo VEHICLES và HAZARDS trong src/data.ts.
Dùng: blender --background --factory-startup --python tools/blender/street.py
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

SIDES, O = (-1, 1), (0, 0, 0)
WOOD, WOOD2, CREAM, RED, BLUE, GREEN = 0x8a6238, 0x6b4a2a, 0xf0e8d6, 0xc8342b, 0x2f6fd0, 0x3a8a4a
rnd = random.Random(7)

def tire(p, r, w, at, hub=METAL, spokes=5):
    t = w * 0.42
    p.ring(r - t, t, at, TIRE, 'rubber', n=20, k=6, squash=w / (2 * t))
    p.disc(r - t * 1.7, w * 0.7, at, 0x3a3c42, 'plastic', n=16)
    for k in SIDES:
        x = at[0] + k * w * 0.37
        p.disc(r * 0.3, 0.02, (x, at[1], at[2]), hub, 'chrome', n=10)
        for i in range(spokes):
            q = 2 * math.pi * i / spokes
            p.box((0.02, r * 0.62, r * 0.17), (x, at[1] + math.cos(q) * r * 0.38, at[2] + math.sin(q) * r * 0.38), hub, 'chrome', rot=(q, 0, 0), r=0)

def umbrella(p, y, r, color, trim=CREAM, at=(0, 0)):
    x, z = at
    p.tube([(x, 0, z), (x, y + 0.42, z)], 0.025, METAL, n=6)
    p.disc(0.22, 0.08, (x, 0.05, z), 0x77736c, axis=(0, 1, 0), n=10)
    p.loft([(x, y, z, r, r), (x, y + 0.1, z, r * 0.9, r * 0.9), (x, y + 0.3, z, r * 0.45, r * 0.45), (x, y + 0.42, z, 0.03, 0.03)], color, 'cloth', n=16, cap=False, sharp=15)
    p.loft([(x, y - 0.1, z, r * 1.0, r * 1.0), (x, y + 0.012, z, r * 1.012, r * 1.012)], trim, 'cloth', n=16, cap=False, sharp=15)

def cargo():
    p = Part('Load')
    p.box((0.5, 0.05, 0.75), (0, 0.87, 0.72), STEEL, 'chrome', r=0.01)
    for k in SIDES:
        p.box((0.36, 0.62, 0.62), (k * 0.42, 0.72, 0.74), WHITE, 'cloth', 'body', r=0.05)
        p.box((0.38, 0.08, 0.64), (k * 0.42, 0.98, 0.74), 0xe8e8e4, 'cloth', r=0.02)
        p.box((0.385, 0.04, 0.66), (k * 0.42, 0.7, 0.74), BLUE, 'plastic', r=0.005, seg=1)
    p.box((1.15, 0.5, 0.72), (0, 1.3, 0.76), WHITE, 'cloth', 'body', r=0.05)
    p.box((1.18, 0.09, 0.75), (0, 1.54, 0.76), 0xf4f2ea, 'cloth', r=0.03)
    p.box((0.52, 0.42, 0.6), (-0.27, 1.8, 0.78), 0xb98a55, 'cloth', rot=(0, 0.08, 0), r=0.015, seg=1)
    p.box((0.53, 0.02, 0.09), (-0.27, 2.01, 0.78), 0xdcc79a, 'plastic', rot=(0, 0.08, 0), r=0)
    p.loft([(0.27, 1.6, 0.76, 0.24, 0.28), (0.29, 1.78, 0.76, 0.27, 0.3), (0.26, 1.98, 0.76, 0.2, 0.22), (0.27, 2.08, 0.76, 0.06, 0.06)], 0xe9dfc8, 'cloth', n=12, sub=1)
    for z in (0.58, 0.95): p.tube([(-0.6, 1.02, z), (-0.6, 1.6, z), (-0.5, 2.03, z), (0.45, 2.03, z), (0.6, 1.58, z), (0.6, 1.02, z)], 0.012, RED, 'plastic', n=4)
    return p

def bagac():
    p = Part('Bagac')
    for k in SIDES: tire(p, 0.33, 0.1, (k * 0.62, 0.33, -0.8), spokes=8)
    tire(p, 0.33, 0.1, (0, 0.33, 1.15), spokes=8)
    p.tube([(-0.62, 0.33, -0.8), (0.62, 0.33, -0.8)], 0.03, STEEL)
    p.box((1.14, 0.07, 1.5), (0, 0.6, -0.8), WOOD2, 'cloth', r=0.01, seg=1)
    for y in (0.72, 0.86, 1.0):
        for k in SIDES:
            p.box((0.035, 0.115, 1.5), (k * 0.56, y, -0.8), WHITE, 'paint', 'body', r=0.01, seg=1)
            p.box((1.14, 0.115, 0.035), (0, y, -0.8 + k * 0.74), WHITE, 'paint', 'body', r=0.01, seg=1)
    for k in SIDES:
        for z in (-1.5, -0.8, -0.1): p.box((0.05, 0.5, 0.05), (k * 0.585, 0.83, z), STEEL, 'plastic', r=0.008, seg=1)
        p.tube([(k * 0.35, 0.58, -0.1), (k * 0.1, 0.55, 0.5), (k * 0.07, 0.33, 1.15)], 0.024, 0x2f6b58, 'paint')
        p.tube([(k * 0.07, 0.33, 1.15), (k * 0.09, 0.86, 1.0)], 0.018, 0x2f6b58, 'paint')
        p.tube([(k * 0.1, 0.41, 0.52), (k * 0.27, 0.41, 0.52)], 0.018, DARK, 'rubber')
        p.tube([(k * 0.2, 1.13, 0.27), (k * 0.36, 1.13, 0.33)], 0.022, DARK, 'rubber')
    p.tube([(0, 0.6, 0.2), (0, 1.12, 0.24)], 0.024, 0x2f6b58, 'paint'); p.tube([(-0.35, 1.13, 0.32), (0, 1.13, 0.22), (0.35, 1.13, 0.32)], 0.016, METAL, sub=1)
    p.box((0.28, 0.24, 0.34), (0, 0.55, 0.55), 0x4a4c52, r=0.04)
    p.tube([(0, 0.55, 0.3), (0, 0.8, 0.85)], 0.035, 0x2f6b58, 'paint')
    p.loft([(0, 0.93, 0.72, 0.08, 0.03), (0, 0.94, 0.95, 0.14, 0.05), (0, 0.94, 1.15, 0.13, 0.045)], 0x1c1c20, 'cloth', n=10, sub=1, e=2.6)
    p.arc((0, 0.33, 1.15), 0.37, -1.2, 0.7, 0.06, 0.012, 0x2f6b58)
    p.box((0.12, 0.06, 0.03), (0, 0.72, 1.44), 0xff2a1a, 'taillamp'); p.disc(0.075, 0.06, (0, 1.0, -1.58), 0xfff3c8, 'headlamp', axis=(0, 0, 1), n=12)
    # rau củ chất đống
    p.box((1.06, 0.1, 1.42), (0, 0.98, -0.8), 0x4f6a34, 'cloth', r=0.03, seg=1)
    for i in range(34):
        x, z = rnd.uniform(-0.45, 0.45), rnd.uniform(-1.4, -0.2)
        y = 1.08 + 0.3 * max(0, 1 - (abs(x) / 0.6) ** 2 - ((z + 0.8) / 0.85) ** 2)
        c = 0xe8892e if z > -0.65 else rnd.choice([0x6fae3a, 0x8cc152, 0x4f8d3a])
        p.ball(0.11 if z > -0.65 else 0.15, (x, y, z), c, 'cloth', seg=8)
    return p

def car():
    p = Part('Car')
    P = dict(finish='paint', tint='body')
    p.loft([(0, 0.6, -2.08, 0.76, 0.2), (0, 0.61, -1.9, 0.87, 0.27), (0, 0.63, -1.2, 0.92, 0.33), (0, 0.65, 0, 0.93, 0.35), (0, 0.67, 1.3, 0.92, 0.36), (0, 0.69, 1.9, 0.87, 0.33), (0, 0.69, 2.06, 0.78, 0.26)], WHITE, n=24, e=4.5, sub=2, **P)
    p.loft([(0, 0.34, -2.05, 0.8, 0.09), (0, 0.33, 0, 0.9, 0.09), (0, 0.34, 2.05, 0.8, 0.09)], 0x26272b, 'plastic', n=16, e=4)
    p.loft([(0, 0.93, 0.32, 0.83, 1.42), (0, 1.2, 0.36, 0.77, 1.17), (0, 1.47, 0.42, 0.66, 0.82)], GLASS, 'glass', n=28, e=5.5, cap=False)
    # cột cửa ôm sát bốn góc kính, viền chân kính liền với thân
    p.loft([(0, 0.93, 0.32, 0.84, 1.43), (0, 1.2, 0.36, 0.78, 1.18), (0, 1.47, 0.42, 0.67, 0.83)], WHITE, n=28, e=5.5, cap=False, only=lambda q: abs(q % 90 - 45) < 10, **P)
    p.loft([(0, 0.9, 0.32, 0.86, 1.47), (0, 0.98, 0.33, 0.835, 1.4)], WHITE, n=28, e=5.5, cap=False, only=lambda q: True, **P)
    p.loft([(0, 1.44, 0.42, 0.68, 0.86), (0, 1.5, 0.43, 0.66, 0.82), (0, 1.535, 0.44, 0.5, 0.6)], WHITE, n=28, e=5, cap=False, **P)
    for k in SIDES:
        p.box((0.03, 0.56, 0.08), (k * 0.755, 1.2, 0.36), WHITE, 'paint', 'body', rot=(0, 0, k * 0.3), r=0.01, seg=1)
        for z in (-0.72, 0.37, 1.38): p.box((0.012, 0.44, 0.014), (k * 0.927, 0.7, z), 0x1a1a1c, r=0)
        for z in (0.12, 1.12): p.box((0.03, 0.03, 0.16), (k * 0.935, 0.86, z), METAL, 'chrome', r=0.01, seg=1)
        p.box((0.02, 0.035, 2.5), (k * 0.94, 0.52, 0.1), METAL, 'chrome', r=0.006, seg=1)
        for z in (-1.35, 1.32):
            p.disc(0.4, 0.05, (k * 0.915, 0.4, z), 0x121214, 'cloth', n=20)
            tire(p, 0.33, 0.2, (k * 0.88, 0.33, z), hub=0xd0d3d8)
        p.box((0.16, 0.12, 0.1), (k * 0.93, 1.02, -0.72), WHITE, 'paint', 'body', r=0.035)
        p.ball(0.13, (k * 0.64, 0.74, -2.06), 0xfff3c8, 'headlamp', scale=(1.35, 0.62, 0.8), seg=12)
        p.box((0.36, 0.13, 0.12), (k * 0.62, 0.8, 2.1), 0xff2a1a, 'taillamp', rot=(0, k * 0.25, 0), r=0.045, seg=3)
    p.box((0.7, 0.12, 0.05), (0, 0.7, -2.19), 0x16171a, r=0.02)
    for y in (0.67, 0.72): p.box((0.68, 0.014, 0.02), (0, y, -2.215), METAL, 'chrome', r=0)
    for z in (-2.2, 2.2): p.box((0.42, 0.12, 0.02), (0, 0.5, z), 0xf4f4ee, r=0.006, seg=1)
    p.box((0.46, 0.13, 0.17), (0, 1.6, 0.3), 0xf5d863, 'headlamp', r=0.035)
    p.box((0.5, 0.03, 0.19), (0, 1.535, 0.3), DARK, r=0.01, seg=1)
    return p

def bus():
    p = Part('Bus')
    B = dict(finish='paint', tint='body')
    p.box((2.4, 1.25, 9.3), (0, 1.0, 0), WHITE, r=0.14, seg=3, **B)
    p.box((2.34, 1.2, 9.18), (0, 2.1, 0), GLASS, 'glass', r=0.1)
    p.box((2.4, 0.4, 9.3), (0, 2.8, 0), WHITE, r=0.14, seg=3, **B)
    p.box((2.42, 0.2, 9.0), (0, 1.32, 0), CREAM, 'paint', r=0.02, seg=1)
    p.box((2.36, 0.16, 9.34), (0, 0.42, 0), 0x2a2b30, r=0.05)
    for k in SIDES:
        for i in range(8): p.box((0.05, 1.0, 0.12), (k * 1.17, 2.12, -4.2 + i * 1.2), WHITE, r=0.015, seg=1, **B)
        for z in (-4.5, 4.5): p.box((0.12, 1.05, 0.16), (k * 1.1, 2.12, z), WHITE, r=0.04, **B)
        p.box((0.03, 0.03, 8.2), (k * 1.19, 2.3, 0), METAL, 'chrome', r=0)
        for z in (-3, 3):
            p.disc(0.56, 0.05, (k * 1.18, 0.57, z), 0x121214, 'cloth', n=20)
            tire(p, 0.48, 0.28, (k * 1.12, 0.48, z), hub=0xd0d3d8, spokes=6)
        p.tube([(k * 1.1, 2.55, -4.55), (k * 1.24, 2.5, -4.85), (k * 1.24, 2.2, -4.88)], 0.02, DARK, 'plastic')
        p.box((0.16, 0.36, 0.08), (k * 1.2, 2.05, -4.88), DARK, r=0.03)
        for x in (0.62, 0.92): p.disc(0.11, 0.06, (k * x, 0.82, -4.66), 0xfff3c8, 'headlamp', axis=(0, 0, 1), n=14)
        p.box((0.2, 0.42, 0.05), (k * 1.0, 1.15, 4.66), 0xff2a1a, 'taillamp', r=0.02)
        p.box((0.2, 0.12, 0.05), (k * 1.0, 0.82, 4.66), 0xff9a1a, r=0.02)
    for z in (-3.95, 0.3):  # cửa lên xuống bên phải
        p.box((0.03, 1.95, 1.0), (1.2, 1.55, z), GLASS, 'glass', r=0.01, seg=1)
        for d in (-0.5, 0, 0.5): p.box((0.05, 1.98, 0.05), (1.2, 1.55, z + d), 0xd8d8d4, 'plastic', r=0.01, seg=1)
    p.box((1.7, 0.3, 0.05), (0, 2.78, -4.66), 0xffb21a, 'headlamp', r=0.02)
    p.box((1.0, 0.24, 0.05), (0, 2.78, 4.66), 0xffb21a, 'headlamp', r=0.02)
    p.box((1.2, 0.3, 0.04), (0, 0.78, -4.66), 0x1a1b1f, r=0.03)
    for i in range(4): p.box((1.15, 0.02, 0.03), (0, 0.69 + i * 0.06, -4.69), METAL, 'chrome', r=0)
    p.box((1.3, 0.5, 0.04), (0, 0.98, 4.66), 0x3a3c42, r=0.03)
    for i in range(5): p.box((1.2, 0.03, 0.03), (0, 0.8 + i * 0.09, 4.69), 0x1a1b1f, r=0)
    p.box((1.5, 0.22, 2.2), (0, 3.06, 1.6), 0xe4e4e0, 'plastic', r=0.07)
    p.box((1.1, 0.14, 1.2), (0, 3.02, -2), 0xe4e4e0, 'plastic', r=0.05)
    for z in (-4.68, 4.68): p.box((0.42, 0.14, 0.02), (0, 0.5, z), 0xf4f4ee, r=0.006, seg=1)
    for x in (-0.5, 0.55): p.tube([(x, 1.62, -4.62), (x + 0.42, 2.2, -4.62)], 0.012, DARK, 'plastic', n=4)
    return p

def pothole():
    p = Part('pothole')
    ring = lambda r, y, j: [p.loft([(0.02, y - 0.015, 0, r * j, r), (0.02, y, 0, r * j * 0.97, r * 0.97)], c, f, n=13, cap=False) for c, f in [(0x3f3d3a, 'cloth')]]
    ring(0.7, 0.022, 0.95)
    p.loft([(0, 0.01, 0.02, 0.55, 0.52), (0, 0.03, 0.02, 0.54, 0.5)], 0x1b1a19, 'cloth', n=11, cap=False)
    p.loft([(0.05, 0.02, -0.04, 0.36, 0.3), (0.05, 0.036, -0.04, 0.35, 0.29)], 0x2a3038, 'glass', n=10, cap=False)
    for i in range(16):
        q = i * 0.393 + rnd.uniform(-0.1, 0.1); r = rnd.uniform(0.5, 0.66); s = rnd.uniform(0.05, 0.1)
        p.box((s * 1.4, s * 0.7, s), (math.cos(q) * r, 0.04, math.sin(q) * r), rnd.choice([0x55524d, 0x46433f, 0x6a665f]), 'cloth', rot=(rnd.uniform(-0.3, 0.3), q, 0.2), r=0.012, seg=1)
    return p

def cone(p, x, z, y=0):
    p.box((0.4, 0.04, 0.4), (x, y + 0.02, z), 0x2a2a2d, 'rubber', r=0.01, seg=1)
    p.loft([(x, y + 0.03, z, 0.15, 0.15), (x, y + 0.7, z, 0.03, 0.03)], 0xff6a1a, 'plastic', n=12, cap=False)
    for a, b in ((0.25, 0.36), (0.46, 0.55)): p.loft([(x, y + a, z, 0.155 - a * 0.172, 0.155 - a * 0.172), (x, y + b, z, 0.155 - b * 0.172, 0.155 - b * 0.172)], 0xf6f6f2, 'plastic', n=12, cap=False)

def barrier():
    p = Part('barrier')
    for y in (0.62, 1.05):
        for i in range(8): p.box((0.295, 0.26, 0.05), (-1.03 + i * 0.295, y, 1.38), RED if i % 2 else 0xf6f6f2, 'paint', r=0.008, seg=1)
    for k in SIDES:
        p.box((0.08, 1.3, 0.08), (k * 1.0, 0.65, 1.32), 0xd8a02a, 'paint', r=0.01, seg=1)
        p.box((0.1, 0.07, 0.6), (k * 1.0, 0.04, 1.2), 0xd8a02a, 'paint', r=0.01, seg=1)
        p.ball(0.085, (k * 1.0, 1.38, 1.32), 0xffa01a, 'headlamp', seg=10)
    p.loft([(0, 0.0, -0.2, 1.12, 1.2), (0, 0.16, -0.2, 1.06, 1.12), (0, 0.34, -0.2, 0.88, 0.95), (0, 0.52, -0.2, 0.62, 0.7), (0, 0.68, -0.2, 0.34, 0.4), (0, 0.76, -0.2, 0.12, 0.15)], 0x8a6f4e, 'cloth', n=14, cap=False, sharp=20)
    for i in range(26):
        q, r = rnd.uniform(0, 6.28), rnd.uniform(0.5, 1.05); s = rnd.uniform(0.08, 0.2)
        p.box((s, s * 0.8, s), (math.cos(q) * r, max(0.05, 0.75 - r * 0.62), -0.2 + math.sin(q) * r), rnd.choice([0x9a8263, 0x77603f, 0x8f8b84]), 'cloth', rot=(q, r * 5, q), r=0.02, seg=1)
    cone(p, 0.85, 0.85); cone(p, -0.8, -1.2)
    p.tube([(0.5, 0.5, 0.2), (0.75, 1.5, 0.45)], 0.018, WOOD, 'cloth'); p.box((0.2, 0.28, 0.02), (0.47, 0.42, 0.17), STEEL, 'chrome', rot=(0.25, 0, -0.2), r=0.005, seg=1)
    p.tube([(-0.45, 0, 0.7), (-0.45, 0.95, 0.7)], 0.02, METAL)
    p.box((0.6, 0.6, 0.02), (-0.45, 1.25, 0.72), 0xf2c230, 'paint', rot=(0, 0, math.pi / 4), r=0.01, seg=1)
    p.box((0.05, 0.24, 0.03), (-0.45, 1.3, 0.735), DARK, r=0); p.box((0.05, 0.06, 0.03), (-0.45, 1.09, 0.735), DARK, r=0)
    return p

def banhmi():
    p = Part('banhmi')
    p.box((0.86, 0.62, 1.66), (0, 0.72, 0), 0xf2bd2e, 'paint', r=0.04)
    p.box((0.88, 0.16, 1.68), (0, 0.62, 0), RED, 'paint', r=0.02, seg=1)
    p.box((0.94, 0.05, 1.76), (0, 1.05, 0), METAL, 'chrome', r=0.015)
    for k in SIDES:
        for z in (-0.78, 0.0, 0.78): p.box((0.035, 0.6, 0.035), (k * 0.39, 1.36, z), METAL, 'chrome', r=0.005, seg=1)
        tire(p, 0.26, 0.07, (k * 0.54, 0.26, 0.45), spokes=6)
        p.tube([(k * 0.35, 0.7, 0.8), (k * 0.33, 0.95, 1.0)], 0.018, METAL)
        p.box((0.05, 0.42, 0.05), (k * 0.35, 0.21, -0.65), STEEL, r=0.008, seg=1)
    p.tube([(-0.33, 0.95, 1.0), (0.33, 0.95, 1.0)], 0.018, METAL)
    p.box((0.86, 0.07, 1.7), (0, 1.69, 0), RED, 'paint', r=0.025)
    p.box((0.74, 0.02, 1.5), (0, 1.36, 0), 0xcfdfe2, 'chrome', r=0)
    for y, n in ((1.42, 7), (1.13, 7)):
        for i in range(n):
            z = -0.66 + i * 0.22
            for k in SIDES: p.ball(0.075, (k * 0.18, y, z), rnd.choice([0xd6923f, 0xc67f30, 0xe0a24d]), 'cloth', scale=(2.3, 0.85, 1.05), seg=8)
    for k in SIDES: p.box((0.02, 0.24, 1.5), (k * 0.41, 1.84, 0), 0xfff2c4, 'headlamp', r=0.005, seg=1)
    p.ball(0.07, (0.2, 1.12, -0.86), RED, 'plastic', scale=(1, 1.5, 1), seg=8); p.ball(0.07, (0.02, 1.12, -0.86), 0x3a2414, 'plastic', scale=(1, 1.5, 1), seg=8)
    umbrella(p, 2.35, 1.1, RED, at=(0, 0.3))
    return p

def stool(p, x, z, c, h=0.3):
    p.loft([(x, 0.0, z, 0.17, 0.17), (x, h - 0.04, z, 0.135, 0.135), (x, h, z, 0.15, 0.15)], c, 'plastic', n=12, e=3.5, cap=False)

def cafe():
    p = Part('cafe')
    p.loft([(0, 0, 0, 0.3, 0.3), (0, 0.42, 0, 0.26, 0.26)], BLUE, 'plastic', n=12, e=5, cap=False)
    p.box((0.72, 0.05, 0.72), (0, 0.45, 0), BLUE, 'plastic', r=0.02)
    for x, z in ((0.15, 0.15), (-0.18, 0.05), (0.05, -0.2)):
        p.loft([(x, 0.475, z, 0.04, 0.04), (x, 0.58, z, 0.048, 0.048)], 0x3a1e0e, 'glass', n=10, cap=False)
        p.loft([(x, 0.58, z, 0.05, 0.05), (x, 0.64, z, 0.054, 0.054)], 0xdcc7a0, 'glass', n=10, cap=False)
    p.disc(0.05, 0.05, (-0.18, 0.68, 0.05), METAL, 'chrome', axis=(0, 1, 0), n=10)
    for x, z, c in ((-0.68, 0.2, RED), (0.68, -0.2, RED), (0.05, 1.09, GREEN), (0.1, -1.05, RED), (-0.62, -0.75, BLUE)): stool(p, x, z, c)
    # thùng đá và xe pha cà phê nhỏ
    p.box((0.42, 0.42, 0.56), (0.6, 0.21, 0.82), 0xe8622e, 'plastic', r=0.05); p.box((0.44, 0.07, 0.58), (0.6, 0.45, 0.82), CREAM, 'plastic', r=0.025)
    p.box((0.05, 0.75, 0.5), (-0.78, 0.38, 0.95), WOOD, 'cloth', rot=(0, 0.3, 0.12), r=0.01, seg=1); p.box((0.02, 0.6, 0.4), (-0.745, 0.4, 0.94), 0x1f3a2c, 'cloth', rot=(0, 0.3, 0.12), r=0)
    umbrella(p, 2.3, 1.25, 0x2f8a5a, at=(0, 0))
    return p

def stall_low():
    p = Part('stall_low')
    p.box((1.6, 0.06, 2.3), (0, 0.6, 0), WOOD, 'cloth', r=0)
    for x in (-0.7, 0.7):
        for z in (-1.0, 1.0): h = 2.35 if x < 0 else 2.6; p.box((0.06, h, 0.06), (x, h / 2, z), STEEL, r=0)
    p.box((1.5, 0.36, 2.1), (0, 0.22, 0), WOOD2, 'cloth', r=0)
    for i, c in enumerate((0xd8412f, 0xe8902e, 0x6fae3a, 0xf0c53a, 0x4f8d3a, 0x8a3a7a, 0xb8d060, 0xe0563a, 0xf2d25a)):
        x, z = (i % 3 - 1) * 0.52, (i // 3 - 1) * 0.74
        p.box((0.48, 0.16, 0.66), (x, 0.71, z), 0xb98a55, 'cloth', r=0); p.ball(0.25, (x, 0.78, z), c, 'plastic', scale=(0.9, 0.5, 1.2), seg=6)
    for i in range(8): p.box((1.95, 0.025, 0.325), (0, 2.5, -1.14 + i * 0.325), BLUE if i % 2 else CREAM, 'cloth', rot=(0, 0, 0.17), r=0)
    return p

def stall():
    p = Part('stall'); p.low = stall_low()  # chợ có hàng chục sạp trong tầm nhìn
    p.box((1.6, 0.06, 2.3), (0, 0.6, 0), WOOD, 'cloth', r=0.01, seg=1)
    for x in (-0.7, 0.7):
        for z in (-1.0, 1.0):
            p.box((0.07, 0.6, 0.07), (x, 0.3, z), WOOD2, 'cloth', r=0.01, seg=1); p.tube([(x, 0.6, z), (x, 2.35 if x < 0 else 2.6, z)], 0.02, METAL)
    p.box((1.5, 0.05, 2.1), (0, 0.18, 0), WOOD2, 'cloth', r=0.01, seg=1)
    kinds = [(0xd8412f, 0.07), (0xe8902e, 0.075), (0x6fae3a, 0.085), (0xf0c53a, 0.07), (0x4f8d3a, 0.1), (0x8a3a7a, 0.065), (0xb8d060, 0.08), (0xe0563a, 0.075), (0xf2d25a, 0.085)]
    for i, (c, r) in enumerate(kinds):
        x, z = (i % 3 - 1) * 0.52, (i // 3 - 1) * 0.74
        p.box((0.48, 0.16, 0.66), (x, 0.71, z), rnd.choice([0xb98a55, 0xa97a45, 0x3a6fc4]), 'cloth', r=0.015, seg=1)
        for a in range(3):
            for b in range(4): p.ball(r, (x - 0.14 + a * 0.14 + rnd.uniform(-0.02, 0.02), 0.8 + (0.06 if a == 1 else 0), z - 0.22 + b * 0.15), c, 'plastic', seg=7)
    for z in (-0.6, 0.1, 0.7): p.box((0.42, 0.3, 0.5), (0.3, 0.35, z), rnd.choice([0xb98a55, GREEN, BLUE]), 'cloth', r=0.02, seg=1)
    # bạt che sọc
    for i in range(8): p.box((1.95, 0.025, 0.325), (0, 2.5, -1.14 + i * 0.325), BLUE if i % 2 else CREAM, 'cloth', rot=(0, 0, 0.17), r=0.004, seg=1)
    p.ball(0.07, (0.1, 2.25, 0), 0xfff0c0, 'headlamp', seg=8); p.tube([(0.1, 2.3, 0), (0.1, 2.5, 0)], 0.006, DARK, n=3)
    p.disc(0.16, 0.05, (-0.62, 0.98, 1.02), METAL, 'chrome', axis=(0, 1, 0.2), n=12)
    return p

def person(name, woman):
    """Người đứng, không có chân: chân là node riêng để bước."""
    p = Part(name); S = dict(finish='cloth', tint='shirt')
    if woman: p.loft([(0, 0.62, 0, 0.2, 0.13), (0, 0.85, 0, 0.17, 0.115), (0, 1.05, 0, 0.14, 0.1), (0, 1.22, -0.01, 0.17, 0.115), (0, 1.33, 0, 0.15, 0.09), (0, 1.38, 0, 0.07, 0.06)], WHITE, n=14, sub=2, **S)
    else: p.loft([(0, 0.76, 0, 0.165, 0.11), (0, 0.98, 0, 0.165, 0.11), (0, 1.2, 0, 0.19, 0.12), (0, 1.35, 0, 0.18, 0.1), (0, 1.41, 0, 0.08, 0.065)], WHITE, n=14, sub=2, **S)
    top = 1.36 if woman else 1.4
    p.tube([(0, top - 0.02, 0), (0, top + 0.1, -0.005)], 0.05, SKIN, 'cloth', n=8)
    p.ball(0.125, (0, top + 0.19, -0.01), SKIN, 'cloth', scale=(0.9, 1.1, 1), seg=12)
    p.ball(0.137, (0, top + 0.205, 0.008), 0x17120f, 'cloth', scale=(0.93, 1.08, 1.02), seg=12, keep=lambda x, y, z: y > 0.35 or z > 0.1)
    if woman:
        p.loft([(0, top + 0.18, 0.11, 0.09, 0.04), (0, top - 0.05, 0.14, 0.07, 0.03), (0, top - 0.25, 0.14, 0.03, 0.02)], 0x17120f, 'cloth', n=8)
        p.loft([(0, top + 0.27, 0, 0.29, 0.29), (0, top + 0.28, 0, 0.285, 0.285), (0, top + 0.46, 0, 0.01, 0.01)], 0xe8d59a, 'cloth', n=16, cap=False)
    for k in SIDES:
        a, z = (0.42 if woman and k > 0 else 0.0), 0.06 * k
        p.loft([(k * 0.17, top - 0.07, 0, 0.055, 0.06), (k * 0.225, top - 0.2, 0.01, 0.052, 0.055), (k * 0.245, top - 0.33, z * 0.3, 0.046, 0.048)], WHITE, n=8, sub=1, **S)
        p.loft([(k * 0.245, top - 0.31, z * 0.3, 0.035, 0.036), (k * 0.25, top - 0.5, z - 0.05, 0.03, 0.03), (k * 0.245, top - 0.62, z - 0.09, 0.034, 0.024)], SKIN, 'cloth', n=8, sub=1)
    if not woman: p.box((0.2, 0.28, 0.05), (-0.27, 0.72, -0.08), 0xe8e2d0, 'plastic', r=0.02)
    else: p.loft([(0.3, 0.58, -0.09, 0.05, 0.12), (0.3, 0.72, -0.09, 0.07, 0.15)], RED, 'plastic', n=10)
    return p

def yoke():
    p = Part('Yoke')
    p.loft([(0.17, 1.32, -0.95, 0.02, 0.014), (0.17, 1.42, 0, 0.032, 0.016), (0.17, 1.32, 0.95, 0.02, 0.014)], 0xb08a4a, 'cloth', n=8, sub=3)
    for z in (-0.88, 0.88):
        p.loft([(0.17, 0.32, z, 0.2, 0.2), (0.17, 0.5, z, 0.3, 0.3), (0.17, 0.54, z, 0.31, 0.31)], 0xb98a4a, 'cloth', n=14, cap=False)
        for i in range(4):
            q = i * math.pi / 2 + 0.78; p.tube([(0.17 + math.cos(q) * 0.29, 0.53, z + math.sin(q) * 0.29), (0.17, 1.33, z)], 0.006, 0x8a6a3c, 'cloth', n=3)
        for i in range(11):
            q, r = i * 2.4, 0.07 * math.sqrt(i); p.ball(0.075, (0.17 + math.cos(q) * r, 0.62 - r * 0.25, z + math.sin(q) * r), 0xe8702e if z < 0 else 0x8cbf3f, 'plastic', seg=8)
    return p

def leg():
    p = Part('WalkLeg')  # gốc ở hông
    p.loft([(0, 0.02, 0, 0.085, 0.09), (0, -0.2, 0, 0.078, 0.082), (0, -0.42, -0.005, 0.062, 0.066), (0, -0.72, 0.01, 0.05, 0.054)], 0x2c3040, 'cloth', n=10, sub=1)
    p.loft([(0, -0.765, 0.05, 0.04, 0.03), (0, -0.765, -0.05, 0.045, 0.032), (0, -0.775, -0.15, 0.038, 0.02)], 0x7a4a2c, 'cloth', n=8, sub=1)
    return p

parts = [cargo(), bagac(), car(), bus(), pothole(), barrier(), banhmi(), cafe(), stall(), person('WalkerA', False), person('WalkerB', True), yoke(), leg()]
shade([[(p, O)] for p in parts], rays=16, reach=0.35, strength=0.65)
export('street.glb', [(p, O) for p in parts], far=0.1)

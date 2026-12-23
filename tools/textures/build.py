"""Tải ảnh CC0 từ Poly Haven và xử lý thành texture của game.
Dùng: python tools/textures/build.py <thư mục tạm>   (cần Pillow, numpy)
"""
import json, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageFilter

TMP, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), '../../public/assets/textures')

def get(url, name):
    path = os.path.join(TMP, name)
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'})
        data = urllib.request.urlopen(req, timeout=60).read()
        with open(path, 'wb') as f: f.write(data)
    return path

def files(slug):
    return json.load(open(get(f'https://api.polyhaven.com/files/{slug}', f'{slug}.json'), encoding='utf8'))

def save(img, name, q=82):
    img.save(os.path.join(OUT, name), quality=q, method=6)
    print(name, img.size, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')

def surface(slug, name, contrast, size=1024):
    """Ảnh màu đổi thành ảnh xám sáng, vì màu thật lấy từ màu đỉnh; kèm ảnh pháp tuyến."""
    f = files(slug)
    g = np.asarray(Image.open(get(f['Diffuse']['1k']['jpg']['url'], f'{name}.jpg')).convert('L').resize((size, size)), float)
    low = np.asarray(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(size // 8)), float)
    g = g - (low - low.mean()) * 0.6  # bớt mảng sáng tối lớn để khỏi lộ chỗ lặp
    g = (g - g.mean()) / g.std() * contrast + 0.86
    save(Image.fromarray((np.clip(g, 0.25, 1) * 255).astype('uint8')).convert('RGB'), f'{name}.webp')
    save(Image.open(get(f['nor_gl']['1k']['jpg']['url'], f'{name}_n.jpg')).convert('RGB').resize((size // 2, size // 2)), f'{name}_n.webp', 85)

def sky(slug, name, horizon, ground, lift=1.0):
    """Chỉ giữ nửa trên, hòa chân trời vào màu sương của game."""
    im = Image.open(get(files(slug)['tonemapped']['url'], f'{name}.jpg')).convert('RGB').resize((2048, 1024), Image.LANCZOS)
    a = np.asarray(im, float) * lift
    y = np.arange(1024)[:, None, None] / 1024
    hz, gd = np.array(horizon, float), np.array(ground, float)
    k = np.clip((y - 0.40) / 0.09, 0, 1); k = k * k * (3 - 2 * k)
    a = a * (1 - k) + hz * k
    k = np.clip((y - 0.51) / 0.06, 0, 1)
    a = a * (1 - k) + gd * k
    save(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), f'{name}.webp', 80)

def puddles(name, size=512, seed=3):
    """Bản đồ độ nhám của đường ướt: 0 là vũng nước bóng loáng. Ghép được liền mạch."""
    rng, a = np.random.default_rng(seed), np.zeros((size, size))
    fx = np.fft.fftfreq(size)[:, None]; fy = np.fft.fftfreq(size)[None, :]
    r = np.hypot(fx, fy) * size
    a = np.fft.ifft2(np.fft.fft2(rng.standard_normal((size, size))) * np.where((r > 1) & (r < 40), 1 / np.maximum(r, 1) ** 1.6, 0)).real
    a = (a - a.min()) / np.ptp(a)
    k = np.clip((a - 0.40) / 0.12, 0, 1)
    save(Image.fromarray(((0.08 + 0.92 * k) * 255).astype('uint8')).convert('RGB'), f'{name}.webp', 85)

surface('aerial_asphalt_01', 'road', 0.09)
surface('pavement_03', 'walk', 0.13)
surface('white_plaster_02', 'wall', 0.07)
surface('leafy_grass', 'grass', 0.16)
sky('kloofendal_48d_partly_cloudy_puresky', 'sky-morning', (243, 220, 180), (138, 116, 88), 1.12)
sky('overcast_soil_puresky', 'sky-rain', (141, 154, 165), (76, 85, 96), 0.95)
puddles('wet')

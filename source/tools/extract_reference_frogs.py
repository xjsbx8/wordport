"""从清除文字后的参考形象提取透明角色；不改写五官、身体或光影。"""
from pathlib import Path
from urllib.request import urlopen
import io
import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
CLEAN = ROOT / 'assets' / 'frog' / 'clean'
OUT = ROOT / 'assets' / 'frog' / 'ref'
CLEAN.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
SOURCES = {
    'laugh': 'https://aka.doubaocdn.com/s/SFP8nM1UaR',
    'yawn': 'https://aka.doubaocdn.com/s/zkVzdYXDFo',
    'point': 'https://aka.doubaocdn.com/s/PVewTtU7HM',
    'hug': 'https://aka.doubaocdn.com/s/QO9ARYN69O',
    'proud': 'https://aka.doubaocdn.com/s/EWxGEVL7bk',
    'scream': 'https://aka.doubaocdn.com/s/3THl2b6wl2',
    'calm': 'https://aka.doubaocdn.com/s/ITwmRcuUHs',
    'sad': 'https://aka.doubaocdn.com/s/sO2xAKxiI6',
}

for pose, url in SOURCES.items():
    path = CLEAN / f'{pose}.png'
    if not path.exists():
        path.write_bytes(urlopen(url, timeout=60).read())
    rgb = np.array(Image.open(path).convert('RGB'))
    # 背景已经由文字清除步骤还原为白色，这里只提取与边缘相连的白底。
    dist = np.linalg.norm(rgb.astype(np.float32) - 255, axis=2)
    candidate = (dist < 72).astype(np.uint8)
    _, labels = cv2.connectedComponents(candidate, 8)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    connected = np.isin(labels, border[border != 0])
    soft = np.clip((dist - 6) / 42 * 255, 0, 255).astype(np.uint8)
    alpha = np.where(connected, soft, 255).astype(np.uint8)
    # 腿脚之间可能是封闭白底，无法通过边缘连通标记；仅清除下半部的纯白色。
    floor_white = np.clip((245 - rgb.min(axis=2).astype(np.float32)) / 20 * 255, 0, 255).astype(np.uint8)
    lower = np.arange(alpha.shape[0])[:, None] > alpha.shape[0] * .54
    alpha = np.where(lower, np.minimum(alpha, floor_white), alpha).astype(np.uint8)
    # 主体是唯一的大连通区域，去除孤立的小阴影或噪点。
    n, lab, stats, _ = cv2.connectedComponentsWithStats((alpha > 96).astype(np.uint8), 8)
    if n > 1:
        largest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        keep = (lab == largest).astype(np.uint8)
        alpha = np.where(cv2.dilate(keep, np.ones((7, 7), np.uint8)) > 0, alpha, 0).astype(np.uint8)
    ys, xs = np.where(alpha > 12)
    pad = 10
    xa, xb = max(0, xs.min() - pad), min(alpha.shape[1], xs.max() + pad + 1)
    ya, yb = max(0, ys.min() - pad), min(alpha.shape[0], ys.max() + pad + 1)
    rgba = np.dstack([rgb, alpha])[ya:yb, xa:xb]
    im = Image.fromarray(rgba)
    if im.height > 768:
        im = im.resize((round(im.width * 768 / im.height), 768), Image.Resampling.LANCZOS)
    im.save(OUT / f'{pose}.webp', quality=95, method=6)
    print(pose, im.size)

# 没有独立挥手参考，沿用同一原始角色的站姿，游戏里再做轻微摇摆。
Image.open(OUT / 'point.webp').save(OUT / 'wave.webp', quality=95, method=6)

sheet = Image.new('RGB', (3 * 360, 3 * 410), '#263346')
dr = ImageDraw.Draw(sheet)
for i, pose in enumerate(['wave', 'laugh', 'yawn', 'point', 'hug', 'proud', 'scream', 'calm', 'sad']):
    im = Image.open(OUT / f'{pose}.webp').convert('RGBA')
    im.thumbnail((330, 365), Image.Resampling.LANCZOS)
    x = (i % 3) * 360 + (360 - im.width) // 2
    y = (i // 3) * 410 + 8
    sheet.paste(im, (x, y), im)
    dr.text(((i % 3) * 360 + 12, (i // 3) * 410 + 385), pose, fill='white')
sheet.save(OUT / '_reference_sheet.png')

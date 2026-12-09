"""把 assets/frog/ref/*.webp 内联成 src/js/14-frog-assets.js（data URI）。
用法：python3 tools/build_frog_assets.py
"""
from pathlib import Path
import base64

ROOT = Path(__file__).resolve().parents[1]
POSES = ['wave', 'laugh', 'yawn', 'point', 'hug', 'proud', 'scream', 'calm', 'sad']

lines = ['/* 向导姿势素材：透明底 WebP，由 tools/build_frog_assets.py 生成，请勿手改 */', 'const FROG_IMG = {']
total = 0
for pose in POSES:
    data = (ROOT / 'assets' / 'frog' / 'ref' / f'{pose}.webp').read_bytes()
    total += len(data)
    lines.append(f"  {pose}: 'data:image/webp;base64,{base64.b64encode(data).decode()}',")
lines.append('};')
out = ROOT / 'src' / 'js' / '14-frog-assets.js'
out.write_text('\n'.join(lines) + '\n', encoding='utf-8')
print(out, out.stat().st_size, 'bytes; raw', total, 'bytes')

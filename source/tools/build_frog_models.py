"""从透明参考形象提取轮廓及边缘颜色，生成可挤出厚度的 3D 网格数据。"""
from pathlib import Path
import json
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
POSES = ['wave', 'laugh', 'yawn', 'point', 'hug', 'proud', 'scream', 'calm', 'sad']
models = {}
for pose in POSES:
    bgr = cv2.imread(str(ROOT / 'assets' / 'frog' / 'ref' / f'{pose}.webp'), cv2.IMREAD_UNCHANGED)
    if bgr is None or bgr.shape[2] != 4:
        raise RuntimeError(pose)
    h, w = bgr.shape[:2]
    mask = (bgr[:, :, 3] > 70).astype(np.uint8) * 255
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    paths = []
    for contour in contours:
        if cv2.contourArea(contour) < 45:
            continue
        approx = cv2.approxPolyDP(contour, 1.35, True).reshape(-1, 2)
        path = []
        for x, y in approx:
            x = min(w - 1, max(0, int(x))); y = min(h - 1, max(0, int(y)))
            b, g, r = [int(v) for v in bgr[y, x, :3]]
            # 少量提亮补偿侧壁光照，保留手、脚和眼睛的原有颜色。
            path.append([round(x / w - .5, 5), round(.5 - y / h, 5), round(r / 255, 3), round(g / 255, 3), round(b / 255, 3)])
        if len(path) >= 3:
            paths.append(path)
    models[pose] = {'aspect': round(w / h, 6), 'paths': paths}
    print(pose, w, h, 'contours', len(paths), 'points', sum(map(len, paths)))

out = '/* 参考形象轮廓与边缘色，由 tools/build_frog_models.py 生成，请勿手改 */\nconst FROG_MODEL = ' + json.dumps(models, ensure_ascii=False, separators=(',', ':')) + ';\n'
(ROOT / 'src' / 'js' / '15-frog-models.js').write_text(out)
print('written', len(out), 'bytes')

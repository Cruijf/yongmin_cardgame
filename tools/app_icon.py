# 홈 화면 아이콘 생성(관우 초상화) → assets/icon/. 사용: python3 -I tools/app_icon.py
import os
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = 512
bg = Image.new('RGB', (W, W))
for y in range(W):
    t = y // 32 / 15  # 도트 느낌의 계단식 배경
    bg.paste(tuple(round(a + (b - a) * t) for a, b in zip((186, 52, 32), (74, 16, 14))), (0, y, W, y + 1))
p = Image.open(os.path.join(root, 'assets/portraits_lobby/shu_023.png')).convert('RGBA')
p = p.resize((p.width * 4, p.height * 4), Image.NEAREST)
bg.paste(p, ((W - p.width) // 2, W - p.height), p)
out = os.path.join(root, 'assets/icon')
os.makedirs(out, exist_ok=True)
for s in (180, 192, 512):
    bg.resize((s, s), Image.LANCZOS).save(os.path.join(out, f'icon-{s}.png'))

"""기병 초상화 아래 구석에 말 머리(귀·갈기·굴레)를 작게 덧그림(얼굴·복장·무기는 그대로).
사용: python3 -I tools/horse_portrait.py <원본 초상화 폴더> [출력폴더=assets/portraits]
말 그림은 기병 병사(wei_903)의 말 머리에서 따오고, 장수마다 털·갈기·굴레 색을 바꾼다.
원본은 말을 그리기 전 초상화여야 한다(이미 그린 그림에 다시 돌리면 말이 겹친다)."""
import os, sys
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '../assets/portraits')
# 털·갈기 색: 어두운 색 → 밝은 색
COAT = {
    'red': ['#4a1210', '#7e2418', '#a83826', '#cc5a3c'], 'white': ['#5c606c', '#a3a8b4', '#d6d9e0', '#f4f5f8'],
    'bay': ['#3e1f14', '#6e3b22', '#985a34', '#bf7f50'], 'dark': ['#1f1512', '#3c2820', '#5a3e30', '#7c5a46'],
    'black': ['#121219', '#262732', '#3d404e', '#5d6172'], 'grey': ['#33323a', '#5d5c66', '#86858e', '#b0afb6'],
    'gold': ['#4e2e12', '#8c5a22', '#c08a3c', '#e2b769'], 'chest': ['#40170f', '#74301c', '#a14c2a', '#c87345'],
}
MANE = {'black': ['#120e12', '#241c20', '#3a3034'], 'brown': ['#1e100c', '#3a2016', '#553222'], 'silver': ['#4a4d58', '#7d818d', '#a9adb8'],
        'cream': ['#5e4526', '#a88752', '#dcc48e'], 'red': ['#2e0a0a', '#5a1614', '#7e241c']}
REIN = {'red': ['#5a1414', '#a82a22', '#d8553c'], 'blue': ['#16264e', '#2f56a0', '#5c88cc'], 'green': ['#123a22', '#23713f', '#4ba765'],
        'gold': ['#5c3a10', '#b07c22', '#e8c058'], 'purple': ['#2e1846', '#623a8e', '#9468c0'], 'leather': ['#2e1a10', '#5e3a22', '#8c5e38'],
        'orange': ['#5e2a0c', '#b8581a', '#ec9140']}
# id: (털, 갈기, 굴레, 쪽, 오른쪽·왼쪽으로 넓힐 칸, 아래로 내릴 칸)
RIDERS = {
    'qun_024': ('red', 'red', 'leather', 'R', 14, 3), 'shu_008': ('white', 'silver', 'red', 'R', 18, 5), 'qun_009': ('white', 'silver', 'blue', 'R', 22, 5),
    'qun_006': ('dark', 'black', 'gold', 'R', 16, 5), 'wu_011': ('bay', 'black', 'red', 'R', 12, 0), 'wei_012': ('chest', 'brown', 'leather', 'R', 12, 0),
    'wei_003': ('bay', 'brown', 'blue', 'L', 0, 0), 'wei_001': ('white', 'silver', 'leather', 'R', 16, 0), 'wei_010': ('gold', 'cream', 'leather', 'R', 16, 0),
    'wei_098': ('black', 'black', 'green', 'R', 16, 0), 'shu_000': ('gold', 'brown', 'green', 'R', 14, 0), 'shu_085': ('chest', 'black', 'green', 'R', 12, 0),
    'qun_096': ('dark', 'brown', 'red', 'R', 14, 0), 'qun_002': ('grey', 'black', 'leather', 'R', 18, 0), 'wu_005': ('chest', 'red', 'gold', 'R', 20, 0),
    'wu_086': ('black', 'brown', 'red', 'R', 18, 5), 'wu_153': ('white', 'cream', 'gold', 'R', 16, 0), 'shu_004': ('bay', 'cream', 'green', 'R', 18, 5),
    'wei_097': ('black', 'silver', 'purple', 'R', 20, 3), 'qun_099': ('gold', 'black', 'orange', 'R', 18, 0),
}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
lum = lambda p: (p[0] * 3 + p[1] * 5 + p[2]) / 9
pick = (lambda ramp, t: rgb(ramp[max(0, min(len(ramp) - 1, int(t * len(ramp))))]))


def head():
    """병사 초상화에서 말 머리만 떼어 냄(창과 어깨 제외). 왼쪽을 봄"""
    h = Image.open(os.path.join(HERE, '../assets/portraits/wei_903.png')).convert('RGBA').crop((0, 40, 38, 92)); p = h.load()
    for y in range(h.height):
        for x in range(h.width):
            if x > (20 if y < 9 else 23 if y < 12 else 23 + (y - 12) * .45): p[x, y] = (0, 0, 0, 0)
    return h


def paint(h, coat, mane, rein):
    o = h.copy(); p = h.load(); q = o.load(); W, H = h.size
    for y in range(H):
        for x in range(W):
            r, g, b, a = p[x, y]
            if not a: continue
            L = lum((r, g, b))
            edge = any(not (0 <= x + i < W and 0 <= y + j < H) or not p[x + i, y + j][3] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if r > 1.9 * g and r > 90 and y > 14: c = pick(REIN[rein], (L - 40) / 60)
            elif edge: c = tuple(int(v * .55) for v in rgb(COAT[coat][0]))
            elif L < 58: c = pick(MANE[mane], (L - 22) / 36)
            else: c = pick(COAT[coat], (L - 55) / 95)
            q[x, y] = c + (255,)
    return o


if __name__ == '__main__':
    base = head()
    for cid, (coat, mane, rein, side, ext, low) in RIDERS.items():
        a = Image.open(os.path.join(SRC, cid + '.png')).convert('RGBA')
        m = paint(base, coat, mane, rein).crop((0, 0, 38, 45 - low))
        m = m.crop(m.getbbox())
        if side == 'R': m = ImageOps.mirror(m)
        if cid == 'wei_003':  # 조홍: 손에 든 두루마리는 지우고 그 자리를 말이 가림
            p = a.load()
            for y in range(66, a.height):
                for x in range(0, 33):
                    if x < 22 + max(0, (y - 88) * .4) or y > 88: p[x, y] = (0, 0, 0, 0)
                    elif x < 26 and p[x, y][0] > 150: p[x, y] = p[27, y]  # 두루마리를 쥔 손끝
        o = Image.new('RGBA', (a.width + ext, a.height))
        o.alpha_composite(a, (ext if side == 'L' else 0, 0))
        o.alpha_composite(m, (3 if side == 'L' else o.width - m.width, a.height - m.height))
        o.save(os.path.join(OUT, cid + '.png'))
    print(len(RIDERS), '장')

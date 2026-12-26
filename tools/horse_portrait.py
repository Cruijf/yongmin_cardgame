"""초상화 방향 통일 + 기병 말 머리.
1) 왼쪽을 보던 장수를 뒤집어 모두 오른쪽을 보게 함  2) 기병은 앞쪽 구석에 말 머리와 목을 덧그림(몸통·다리·안장 없음)
사용: python3 -I tools/horse_portrait.py <원본 초상화 폴더> [출력폴더=assets/portraits]
원본은 말을 그리기 전 초상화(커밋 d933df0의 assets/portraits). 이미 고친 그림에 다시 돌리면 겹치거나 도로 뒤집힌다."""
import os, sys
from PIL import Image, ImageDraw, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
# 원본이 왼쪽을 보는 장수: 마대·손권·관평·악진·육손·제갈량·서서·장소·간옹·법정·만총·관흥·황개·요화
LEFT = ['shu_000', 'wu_011', 'shu_018', 'wei_030', 'wu_041', 'shu_054', 'wei_112', 'wu_117', 'shu_095', 'shu_092', 'wei_101', 'shu_085', 'wu_029', 'shu_019']
# 털·갈기·굴레 색: 어두운 색 → 밝은 색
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
# id: (털, 갈기, 굴레, 오른쪽으로 넓힐 칸)
RIDERS = {
    'qun_024': ('red', 'red', 'leather', 20), 'shu_008': ('white', 'silver', 'red', 20), 'qun_009': ('white', 'silver', 'blue', 22),
    'qun_006': ('dark', 'black', 'gold', 20), 'wu_011': ('bay', 'black', 'red', 20), 'wei_012': ('chest', 'brown', 'leather', 20),
    'wei_003': ('bay', 'brown', 'blue', 24), 'wei_001': ('white', 'silver', 'leather', 24), 'wei_010': ('gold', 'cream', 'leather', 20),
    'wei_098': ('black', 'black', 'green', 22), 'shu_000': ('gold', 'brown', 'green', 20), 'shu_085': ('chest', 'black', 'green', 20),
    'qun_096': ('dark', 'brown', 'red', 22), 'qun_002': ('grey', 'black', 'leather', 24), 'wu_005': ('chest', 'red', 'gold', 26),
    'wu_086': ('black', 'brown', 'red', 20), 'wu_153': ('white', 'cream', 'gold', 22), 'shu_004': ('bay', 'cream', 'green', 20),
    'wei_097': ('black', 'silver', 'purple', 26), 'qun_099': ('gold', 'black', 'orange', 24),
}
HW, HH, HX, HY = 66, 54, 27, 4  # 말 그림 크기, 그 안에서 머리 위치
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
lum = lambda p: (p[0] * 3 + p[1] * 5 + p[2]) / 9
pick = lambda ramp, t: rgb(ramp[max(0, min(len(ramp) - 1, int(t * len(ramp))))])
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def head(coat, mane, rein):
    """기병 병사(wei_903) 초상화의 말 머리를 떼어 색을 바꿈. 결과는 오른쪽을 봄"""
    h = Image.open(os.path.join(HERE, '../assets/portraits/wei_903.png')).convert('RGBA').crop((0, 40, 38, 92)); p = h.load(); W, H = h.size
    for y in range(H):
        for x in range(W):
            if x > (20 if y < 9 else 23 if y < 12 else 23 + (y - 12) * .45): p[x, y] = (0, 0, 0, 0)
    o = h.copy(); q = o.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = p[x, y]
            if not a: continue
            L = lum((r, g, b)); gone = lambda i, j: not (0 <= x + i < W and 0 <= y + j < H) or not p[x + i, y + j][3]
            edge = any(gone(i, j) for i, j in N4 if not (y > 12 and x > 18 and i == 1) and j < 1 or (j == 1 and x < 16))  # 목과 이어지는 쪽은 외곽선 없음
            if r > 1.9 * g and r > 90 and y > 14: c = pick(REIN[rein], (L - 40) / 60)
            elif edge: c = tuple(int(v * .55) for v in rgb(COAT[coat][0]))
            elif L < 58: c = pick(MANE[mane], (L - 22) / 36)
            else: c = pick(COAT[coat], (L - 55) / 95)
            q[x, y] = c + (255,)
    return ImageOps.mirror(o)


def curve(pts, n=10):
    o = []; P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n
            o.append(tuple(.5 * (2 * P[i][j] + (P[i + 1][j] - P[i - 1][j]) * t + (2 * P[i - 1][j] - 5 * P[i][j] + 4 * P[i + 1][j] - P[i + 2][j]) * t * t
                                 + (3 * P[i][j] - P[i - 1][j] - 3 * P[i + 1][j] + P[i + 2][j]) * t ** 3) for j in (0, 1)))
    return o + [pts[-1]]


def shape(poly, ramp, light):
    """다각형을 도트로 채움: 외곽선 1칸 + 명암"""
    m = Image.new('L', (HW, HH)); ImageDraw.Draw(m).polygon(poly, fill=255); p = m.load(); im = Image.new('RGBA', (HW, HH)); q = im.load()
    for y in range(HH):
        for x in range(HW):
            if not p[x, y]: continue
            edge = any(0 <= x + i < HW and 0 <= y + j < HH and not p[x + i, y + j] for i, j in N4)
            q[x, y] = (tuple(int(v * .5) for v in rgb(ramp[0])) if edge else pick(ramp, light(x, y))) + (255,)
    return im


def horse(coat, mane, rein):
    x0, y0, B = HX, HY, HH + 3; o = Image.new('RGBA', (HW, HH))
    neck = curve([(x0 + 9, y0 + 5), (x0 + 1, y0 + 11), (x0 - 7, y0 + 23), (x0 - 13, y0 + 38), (x0 - 16, B)]) + curve([(x0 + 25, B), (x0 + 22, y0 + 44), (x0 + 22, y0 + 32)])
    o.alpha_composite(shape(neck, COAT[coat], lambda x, y: .3 + (x - x0 + 18) / 62 - (y - y0) / 200))
    back = curve([(x0 + 10, y0 + 4), (x0, y0 + 9), (x0 - 8, y0 + 22), (x0 - 14, y0 + 37), (x0 - 18, B)], 12)
    front = [(x + 8 + (3 if i // 4 % 2 else 0), y + 4 + (2 if i // 4 % 2 else 0)) for i, (x, y) in enumerate(reversed(back))]
    o.alpha_composite(shape(back + front, MANE[mane], lambda x, y: .15 + ((x * 2 - y + (y // 7) * 3) % 9) / 11))
    o.alpha_composite(head(coat, mane, rein).crop((0, 0, 38, HH - y0)), (x0, y0))
    return o


def no_scroll(a):
    """조홍: 두루마리를 든 팔을 지우고 반대쪽 팔·망토를 뒤집어 채움"""
    o = a.copy(); p = a.load(); q = o.load(); axis = 95
    for y in range(64, a.height):
        for x in range(0, 32):
            inside = x < 24 + max(0, (y - 86) * .3) or not p[x, y][3] or p[x, y][0] > 120
            if inside: s = axis - x; q[x, y] = p[s, y] if 0 <= s < a.width else (0, 0, 0, 0)
    for y in range(60, 68):
        for x in range(22, 33): q[x, y] = (0, 0, 0, 0)  # 남은 두루마리 끝
    return o


def despeck(a):
    """본체와 떨어진 작은 얼룩(20칸 미만) 지우기"""
    p = a.load(); W, H = a.size; seen = set()
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or not p[x, y][3]: continue
            st = [(x, y)]; seen.add((x, y)); c = []
            while st:
                u, v = st.pop(); c.append((u, v))
                for i in (-1, 0, 1):
                    for j in (-1, 0, 1):
                        n = (u + i, v + j)
                        if 0 <= n[0] < W and 0 <= n[1] < H and n not in seen and p[n][3]: seen.add(n); st.append(n)
            if len(c) < 20:
                for n in c: p[n] = (0, 0, 0, 0)
    return a


if __name__ == '__main__':
    src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '../assets/portraits')
    for cid in sorted(set(LEFT) | set(RIDERS)):
        a = Image.open(os.path.join(src, cid + '.png')).convert('RGBA')
        if cid == 'wei_003': a = no_scroll(a)
        a = despeck(a)
        if cid in LEFT: a = ImageOps.mirror(a)
        if cid in RIDERS:
            *col, ext = RIDERS[cid]; w = min(144, a.width + ext); up = 6
            o = Image.new('RGBA', (w, a.height + up)); o.alpha_composite(a, (0, up)); o.alpha_composite(horse(*col), (w - HW, o.height - HH)); a = o
        a.save(os.path.join(out, cid + '.png'))
    print('방향', len(LEFT), '기병', len(RIDERS))

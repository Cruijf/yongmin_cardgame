"""AI 생성 '크게 늘린 도트' 이미지 → 원본 도트 해상도 투명 PNG.
사용: python3 tools/pixelize.py 입력.png [...] -o 출력폴더 [--colors 48]
1) 색 경계 간격으로 도트 한 칸 크기·격자 위치 추정  2) 칸마다 중앙부 중앙값 색 샘플
3) 테두리와 이어진 흰 배경을 투명 처리  4) 팔레트 축소  5) 여백 잘라 저장"""
import sys, os, argparse
from collections import Counter
import numpy as np
from PIL import Image

def cell_size(a):
    g = a.astype(np.int16)
    dx = (np.abs(np.diff(g, axis=1)).sum(2) > 60)
    dy = (np.abs(np.diff(g, axis=0)).sum(2) > 60)
    gaps = Counter()
    for row in dx[::7]:
        xs = np.nonzero(row)[0]
        for d in np.diff(xs): 
            if 4 <= d <= 64: gaps[int(d)] += 1
    for col in dy.T[::7]:
        ys = np.nonzero(col)[0]
        for d in np.diff(ys):
            if 4 <= d <= 64: gaps[int(d)] += 1
    # 칸 크기의 배수도 섞이므로, 후보 s에 대해 배수 간격 지지도를 합산
    best, bs = None, -1
    for s in range(6, 40):
        sc = sum(c for d, c in gaps.items() if abs(d / s - round(d / s)) * s <= 1.0 and round(d / s) >= 1) / (1 + 0.02 * s)
        sc *= s ** 0.35
        if sc > bs: best, bs = s, sc
    # 소수 보정: 실제 칸은 정수가 아닐 수 있음 → 이미지 폭/칸 수
    edges = np.nonzero(dx.any(0))[0]
    return best, edges, np.nonzero(dy.any(1))[0]

def offset(pos, s):
    c = Counter(int(round(p + 1)) % s for p in pos)
    return c.most_common(1)[0][0]

def pixelize(path, colors=48, cell=0):
    src = Image.open(path).convert('RGBA'); A0 = np.asarray(src)[:, :, 3]; hasA = A0.min() < 128
    a = np.asarray(src.convert('RGB')).copy()
    if hasA: a[A0 < 128] = 255
    s, ex, ey = cell_size(a)
    if cell: s = cell
    ox, oy = offset(ex, s), offset(ey, s)
    W, H = (a.shape[1] - ox) // s, (a.shape[0] - oy) // s
    out = np.zeros((H, W, 3), np.uint8); m = s // 4; ca = np.zeros((H, W), np.uint8)
    for j in range(H):
        for i in range(W):
            blk = a[oy + j * s + m: oy + (j + 1) * s - m, ox + i * s + m: ox + (i + 1) * s - m].reshape(-1, 3)
            out[j, i] = np.median(blk, 0)
            if hasA: ca[j, i] = 255 if np.median(A0[oy + j * s + m: oy + (j + 1) * s - m, ox + i * s + m: ox + (i + 1) * s - m]) >= 128 else 0
    # 배경(밝은 무채색) 중 테두리와 이어진 영역 → 투명
    bg = (out.min(2) > 225) & (out.max(2) - out.min(2) < 18)
    alpha = np.full((H, W), 255, np.uint8); seen = np.zeros((H, W), bool)
    st = [(y, x) for y in range(H) for x in (0, W - 1)] + [(y, x) for x in range(W) for y in (0, H - 1)]
    if hasA: st = []; alpha = ca
    while st:
        y, x = st.pop()
        if 0 <= y < H and 0 <= x < W and not seen[y, x] and bg[y, x]:
            seen[y, x] = True; alpha[y, x] = 0; st += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    # 작은 외딴 조각(워터마크 반짝이 등) 제거
    lab = np.zeros((H, W), np.int32); n = 0
    for y0 in range(H):
        for x0 in range(W):
            if alpha[y0, x0] and not lab[y0, x0]:
                n += 1; comp = []; st2 = [(y0, x0)]
                while st2:
                    y, x = st2.pop()
                    if 0 <= y < H and 0 <= x < W and alpha[y, x] and not lab[y, x]:
                        lab[y, x] = n; comp.append((y, x)); st2 += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
                if len(comp) < 40:
                    for y, x in comp: alpha[y, x] = 0
    q = Image.fromarray(out).quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    rgba = np.dstack([np.asarray(q), alpha]); res = Image.fromarray(rgba, 'RGBA')
    bb = res.getbbox(); res = res.crop(bb) if bb else res
    return res, s

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('inp', nargs='+'); ap.add_argument('-o', default='.'); ap.add_argument('--colors', type=int, default=48); ap.add_argument('--cell', type=int, default=0, help='도트 한 칸 크기(px) 강제 지정')
    A = ap.parse_args(); os.makedirs(A.o, exist_ok=True)
    for p in A.inp:
        r, s = pixelize(p, A.colors, A.cell); name = os.path.splitext(os.path.basename(p))[0] + '.png'
        r.save(os.path.join(A.o, name), optimize=True)
        print(f'{os.path.basename(p)}: 칸 {s}px → {r.size[0]}x{r.size[1]}, {os.path.getsize(os.path.join(A.o, name))//1024}KB')

"""제미나이 시트(마젠타 배경, 2×2 또는 1×2) → 도트 초상화. 배경을 지우고 칸마다 도트 크기로 줄인 뒤, 말 등이 살짝 보이는 맨 아래 줄을 잘라 말 머리와 목만 남긴다.
사용: python3 -I tools/sheet_portrait.py <시트.png> <도트 하나의 픽셀 수> <출력폴더> <id 왼쪽 위> <오른쪽 위> [<왼쪽 아래> <오른쪽 아래>] [--cut 자를 줄 수=6]
카드의 초상화 자리는 144×151칸이라 이보다 크게 만들지 않는다. 모든 장수는 오른쪽을 봐야 한다."""
import sys
import numpy as np
from PIL import Image


def largest(m):
    """가장 큰 덩어리에 딸린 것만 남김(워터마크·얼룩 제거)"""
    H, W = m.shape; lab = np.zeros((H, W), int); size = [0]
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n = len(size); st = [(y, x)]; lab[y, x] = n; c = 0
        while st:
            v, u = st.pop(); c += 1
            for j in (-1, 0, 1):
                for i in (-1, 0, 1):
                    q, r = v + j, u + i
                    if 0 <= q < H and 0 <= r < W and m[q, r] and not lab[q, r]: lab[q, r] = n; st.append((q, r))
        size.append(c)
    return lab == int(np.argmax(size))


def portrait(cell, step, cut):
    a = cell.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = np.minimum(r, b) - g < 72  # 마젠타와 섞인 가장자리까지 배경으로 봄(보라색 옷은 이보다 옅음)
    ys, xs = np.nonzero(fg & (np.minimum(r, b) < 235)); y1 = np.nonzero(fg.sum(1) > 60)[0].max() + 1
    H, W = int(y1 / step), int(cell.shape[1] / step); out = np.zeros((H, W, 4), np.uint8); y0 = y1 - H * step
    for j in range(H):
        for i in range(W):
            s = np.s_[round(y0 + j * step):round(y0 + (j + 1) * step), round(i * step):round((i + 1) * step)]
            m = fg[s]
            if m.mean() < .5: continue
            p = a[s][m]; q = p[np.abs(p - np.median(p, 0)).sum(1).argsort()[:max(1, len(p) // 2)]]  # 칸의 대표색
            out[j, i] = (*q.mean(0).round().astype(int), 255)
    keep = largest(out[..., 3] > 0); out[~keep] = 0
    out = out[:H - cut]; ys, xs = np.nonzero(out[..., 3])
    return Image.fromarray(out[ys.min():, xs.min():xs.max() + 1])


if __name__ == '__main__':
    v = sys.argv[1:]; cut = 6
    if '--cut' in v: k = v.index('--cut'); cut = int(v[k + 1]); del v[k:k + 2]
    im = np.asarray(Image.open(v[0]).convert('RGB')); step, out, ids = float(v[1]), v[2], v[3:]
    h, w = im.shape[0] // (len(ids) // 2), im.shape[1] // 2
    for k, cid in enumerate(ids):
        p = portrait(im[k // 2 * h:(k // 2 + 1) * h, k % 2 * w:(k % 2 + 1) * w], step, cut)
        assert p.width <= 144 and p.height <= 151, (cid, p.size)
        p.save(f'{out}/{cid}.png'); print(cid, p.size)

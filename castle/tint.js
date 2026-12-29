// 영입한 장수의 카드에서 테두리·띠·나라 표시만 새 나라 색으로 바꿈. TINT(h, 나라) → 그림 주소(같은 나라이거나 준비 전이면 '')
const TINT = (() => {
  const F = { wei: ['1e2c58', '3a5aa8', '6a8cdc'], shu: ['183e24', '2f8a4a', '5cbc6e'], wu: ['4e1612', 'b03a30', 'e0685a'], qun: ['4a3608', 'b08a22', 'dcb448'] }, COL = 14, W = 168, H = 235;
  const rgb = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)), done = {}; let img = null, ok = false, wait = [];
  /** 그림을 읽음. 다 읽으면 f를 부름 */
  const load = (src, f) => { if (f) wait.push(f); if (ok) return fire(); if (img) return; img = new Image(); img.onload = () => { ok = true; fire(); }; img.src = src; }, fire = () => wait.splice(0).forEach(g => g());
  const inside = (x, y) => x >= 4 && y >= 4 && x < 106 && y < 150 && (x < 7 || x >= 103 || y < 7 || y >= 108 || x >= 90 && y < 20 || x < 27 && y < 28);
  /** 그림 a의 칸 r을 w×h로 그리면서 from 나라 색을 to 색으로. b의 칸 rb에서 나라 표시를 가져옴 → 그림 주소 */
  const paint = (a, b, r, rb, w, h, from, to) => {
    const U = 110 / w, x = document.createElement('canvas'); x.width = w; x.height = h; const q = x.getContext('2d', { willReadFrequently: true }); q.drawImage(a, ...r, 0, 0, w, h);
    const d = q.getImageData(0, 0, w, h), p = d.data, A = F[from].map(rgb), B = F[to].map(rgb);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!inside(x * U, y * U)) continue; const i = (y * w + x) * 4, v = [p[i], p[i + 1], p[i + 2]]; let best = 2600, o = null;
      for (let s = 0; s < 2; s++) { const a = A[s], e = A[s + 1].map((n, j) => n - a[j]), t = Math.max(0, Math.min(1, v.reduce((m, n, j) => m + (n - a[j]) * e[j], 0) / e.reduce((m, n) => m + n * n, 0))), g = v.reduce((m, n, j) => m + (n - a[j] - e[j] * t) ** 2, 0); if (g < best) { best = g; o = B[s].map((n, j) => n + (B[s + 1][j] - n) * t); } }
      if (o && best < (v[0] - 42) ** 2 + (v[1] - 28) ** 2 + (v[2] - 18) ** 2) [p[i], p[i + 1], p[i + 2]] = o; }
    q.putImageData(d, 0, 0); const m = [90, 6, 14, 14].map(n => Math.round(n / U)); q.drawImage(b, rb[0] + m[0], rb[1] + m[1], m[2], m[3], ...m); // 오른쪽 위 나라 표시
    return x.toDataURL('image/webp', .9); };
  const at = k => [k % COL * W, (k / COL | 0) * H, W, H], make = (h, to) => paint(img, img, at(h.k), at(HEROES.find(z => z.f === to).k), W, H, h.f, to);
  const get = (h, to) => !ok || !F[to] || !F[h.f] || h.f === to || h.k == null ? '' : done[h.id + to] ??= make(h, to);
  return Object.assign(get, { load, paint });
})();

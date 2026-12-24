// 도트 틀·버튼·인장 SVG 만들기 → ui/skin/*.svg. 1칸 = 1도트(화면에서 2px). node tools/pixel_skin.mjs
import fs from 'fs';
const G = (w, h) => { const a = Array.from({ length: h }, () => Array(w).fill(null)); return { w, h, a, px(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) a[y][x] = c; }, r(x, y, W, H, c) { for (let j = y; j < y + H; j++) for (let i = x; i < x + W; i++) this.px(i, j, c); }, box(x, y, W, H, cut, c) { for (let j = 0; j < H; j++) { const k = j < cut ? cut - j : j >= H - cut ? j - (H - cut) + 1 : 0; this.r(x + k, y + j, W - 2 * k, 1, typeof c === 'function' ? c(j) : c); } } }; };
const save = (n, g, ar = '') => {
  const by = {}; g.a.forEach((row, y) => { for (let x = 0; x < g.w;) { const c = row[x]; if (!c) { x++; continue; } let e = x; while (e < g.w && row[e] === c) e++; (by[c] ??= []).push(`M${x} ${y}h${e - x}v1h${x - e}z`); x = e; } });
  fs.writeFileSync(new URL(`../ui/skin/${n}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="${g.w}" height="${g.h}" viewBox="0 0 ${g.w} ${g.h}" shape-rendering="crispEdges"${ar}>${Object.entries(by).map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('')}</svg>\n`);
};
// 버튼 24x24, 9조각 6: 바깥 어둠 → 밝은 테 → 어두운 테 → 속
const btn = (n, o, hi, rim, lo, inn, top, mid, bot) => { const g = G(24, 24); g.box(0, 0, 24, 24, 3, o); g.box(1, 1, 22, 22, 3, j => j < 3 ? hi : j > 18 ? lo : rim); g.box(2, 2, 20, 20, 2, inn); g.box(3, 3, 18, 18, 2, j => j < 3 ? top : j > 14 ? bot : mid); save(n, g); };
btn('btn', '#140c08', '#e9c786', '#a87a3c', '#6e4a20', '#20140c', '#523a26', '#38271a', '#281a10');
btn('gold', '#2e1604', '#fff6cf', '#ffdf8e', '#a86a1c', '#8a5216', '#ffd884', '#e3ac48', '#c08428');
btn('red', '#1c0604', '#ffd98a', '#d99a48', '#8a5420', '#4a0c08', '#d8503a', '#b02c1e', '#84190f');
{ // 틀 30x30, 9조각 10: 3도트 줄 + 귀퉁이 장식
  const g = G(30, 30), d = '#1a0f06', h = '#f0d092', m = '#a87a3c', l = '#6e4a20';
  g.r(0, 0, 30, 30, d); g.r(1, 1, 28, 28, m); g.r(1, 1, 28, 1, h); g.r(1, 1, 1, 28, h); g.r(1, 28, 28, 1, l); g.r(28, 1, 1, 28, l); g.r(2, 2, 26, 26, d); g.r(3, 3, 24, 24, null);
  const C = ['dddddddd..', 'dhhhhhhd..', 'dhmmmmld..', 'dhmdddddd.', 'dhmdhhhd..', 'dhmdhmld..', 'dhmdhlld..', 'dlldddd...', 'dddd......', '...d......'], P = { d, h, m, l };
  C.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; for (const [X, Y] of [[x, y], [29 - x, y], [x, 29 - y], [29 - x, 29 - y]]) g.px(X, Y, P[c]); }));
  save('frame', g);
}
{ // 칸 24x24, 9조각 8: 귀퉁이 꺾쇠만
  const g = G(24, 24), h = '#e2b56a', l = '#7a5426';
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = (x, y, c) => g.px(sx ? 23 - x : x, sy ? 23 - y : y, c); for (let i = 1; i < 7; i++) { p(i, 0, h); p(0, i, h); p(i, 1, l); p(1, i, l); } p(1, 1, h); p(0, 0, null); }
  save('slot', g);
}
{ // 붓 자국 80x16: 들쭉날쭉한 붉은 띠(가로로 늘여 씀)
  const g = G(80, 16), R = [[7, 60], [3, 72], [5, 75], [1, 74], [2, 78], [0, 79], [1, 77], [0, 80], [2, 79], [1, 78], [4, 80], [0, 76], [3, 78], [6, 73], [2, 66], [12, 48]];
  R.forEach(([a, b], y) => { g.r(a, y, b - a, 1, y < 3 ? '#b83a28' : y > 12 ? '#6a120e' : '#96211a'); if (y % 3 === 1) g.r(b - 9, y, 4, 1, null); if (y % 4 === 2) g.r(a + 2, y, 3, 1, null); if (y % 5 === 3) g.r(20 + y * 2, y, 9, 1, '#7c1a14'); });
  save('brush', g, ' preserveAspectRatio="none"');
}
const seal = (n, c) => { // 점수판 32x32
  const g = G(32, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const dx = x - 15.5, dy = y - 15.5, q = Math.hypot(dx, dy); if (q > 16) continue; g.px(x, y, q > 14.8 ? '#140c08' : q > 13 ? (dy + dx < -6 ? '#ffe7a6' : dy + dx > 9 ? '#6a4218' : '#b8803a') : q > 12 ? '#140c08' : q > 10.6 ? c[dy < 0 ? 0 : 2] : dy < -4 ? c[1] : dy < 5 ? c[2] : c[3]); }
  save(n, g);
};
seal('sealred', ['#ff8a5c', '#c8402c', '#a82a1e', '#821a12']); seal('sealblue', ['#8ab8f4', '#3a72c0', '#2a5a9e', '#1c427c']); seal('sealdark', ['#6a5a48', '#40342a', '#32281f', '#241c16']);

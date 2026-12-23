// 지도자 칸 배경: 나라마다 다른 도트 풍경. 위=눈 덮인 궁성, 촉=험산과 잔도, 오=노을 진 장강의 전선, 군웅=황야의 군영
// nationScene(f, H) → 96×H 캔버스. 아래쪽 기준으로 그리므로 H만 바꿔 세로(300)·가로(140)에 함께 씀
window.nationScene = function (f, H) {
  const W = 96, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  let s = 97 + f.charCodeAt(0) * 131 + f.length; const R = () => { s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; s ^= s >>> 13; s = Math.imul(s, 3266489909) >>> 0; return s / 4294967296; };
  const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const at = (a, fn) => { g.globalAlpha = a; fn(); g.globalAlpha = 1; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const tall = H > 200, hz = H - (tall ? 92 : 42); // 지평선
  /** 도트 디더 하늘 */
  const sky = (cols, y1) => { for (let y = 0; y < y1; y++) { const k = y / y1 * (cols.length - 1) * 5, n = Math.floor(k), d = k - n; for (let x = 0; x < W; x += 1) { const th = [[.2, .7], [.95, .45]][y % 2][x % 2], q = Math.min(n + (d > th ? 1 : 0), (cols.length - 1) * 5), i = Math.min(Math.floor(q / 5), cols.length - 2); r(x, y, 1, 1, mix(cols[i], cols[i + 1], (q - i * 5) / 5)); } } };
  const disc = (cx, cy, R0, col) => { for (let y = -R0; y <= R0; y++) { const h = Math.round(Math.sqrt(R0 * R0 - y * y)); r(cx - h, cy + y, h * 2 + 1, 1, col); } };
  const cloud = (x, y, w, col, a) => at(a, () => { r(x, y, w, 2, col); r(x + w * .2, y - 2, w * .5, 2, col); r(x + w * .35, y - 3, w * .2, 1, col); r(x - 4, y + 2, w * .7, 1, col); });
  /** 봉우리: 왼쪽은 빛, 오른쪽은 그늘 */
  const peak = (cx, top, half, base, lit, dark, cap) => { let j = 0; for (let y = top; y < base; y++) { const k = (y - top) / (base - top), h = 1 + half * Math.pow(k, .72); if (y % 3 === 0) j = Math.round(R() * 2 - 1); r(cx - h + j, y, h - j, 1, lit); r(cx, y, h + j, 1, dark); if (R() < .5) r(cx - h * R(), y, 2, 1, dark); if (R() < .4) r(cx + h * R() * .8, y, 2, 1, mix(dark, '#000000', .2)); if (cap && y - top < cap) r(cx - h + j, y, h * (1.5 - (y - top) / cap), 1, '#e8f0ff'); } };
  /** 기와지붕: 처마 끝이 들리고 용마루가 있음 */
  const roof = (cx, y, w, h, tile, edge, ridge, snow) => { for (let j = 0; j < h; j++) { const hw = Math.round(w * (.52 + .48 * Math.pow(j / (h - 1), 1.7))); r(cx - hw, y + j, hw * 2, 1, j === h - 1 ? edge : tile); if (snow && j < h - 1) for (let x = -hw; x < hw; x++) if ((x * 7 + j * 3) % 5 < (j < h * .5 ? 4 : 2)) r(cx + x, y + j, 1, 1, snow); if (j < h - 1 && !snow) for (let x = -hw + 1; x < hw; x += 3) r(cx + x, y + j, 1, 1, mix(tile, '#000000', .25)); } const e = w; r(cx - e - 2, y + h - 3, 2, 2, edge); r(cx + e, y + h - 3, 2, 2, edge); r(cx - e - 3, y + h - 5, 1, 2, edge); r(cx + e + 2, y + h - 5, 1, 2, edge); r(cx - w * .5 - 1, y - 1, w + 2, 1, ridge); r(cx - w * .5 - 2, y - 3, 2, 3, ridge); r(cx + w * .5, y - 3, 2, 3, ridge); };
  const hall = (cx, y, w, h, wall, post, win) => { r(cx - w, y, w * 2, h, wall); for (let x = -w; x <= w - 1; x += 5) { r(cx + x, y, 1, h, post); if (win && x + 2 < w - 2) r(cx + x + 2, y + 2, 2, h - 4, win); } r(cx - w, y, w * 2, 1, post); };
  const flag = (x, y, h, col, hi, w = 9) => { r(x, y, 1, h, '#1a1210'); r(x, y - 1, 1, 1, '#ffe08a'); for (let i = 0; i < w; i++) { const d = Math.round(Math.sin(i * .8) * 1); r(x + 1 + i, y + 1 + d, 1, 7 - (i > w - 3 ? 2 : 0), i % 4 === 1 ? hi : col); } };
  if (f === 'wei') { // 눈 내리는 밤, 겹겹의 누각과 성벽
    sky(['#0e1636', '#1c2f66', '#3d62a8', '#8fb0dc'], hz + 4); const my = tall ? 70 : 16; disc(76, my, 8, '#dfeaff'); disc(73, my - 2, 7, '#f6faff'); at(.18, () => disc(75, my, 13, '#cfe0ff'));
    cloud(8, tall ? 96 : 30, 30, '#9db8e6', .35); cloud(58, tall ? 118 : 44, 34, '#9db8e6', .3);
    peak(12, hz - 40, 30, hz, '#5c7fba', '#3a5890', 9); peak(86, hz - 34, 28, hz, '#5c7fba', '#3a5890', 8);
    const cx = 48, T = '#24407c', E = '#e0b04a', G = '#f4d078', SN = '#dce8fb', WL = '#7a2c2c', P = '#3c1418', L = '#ffd86a';
    roof(cx, hz - 58, 11, 7, T, E, G, SN); hall(cx, hz - 51, 8, 8, WL, P, L); roof(cx, hz - 44, 18, 8, T, E, G, SN); hall(cx, hz - 36, 14, 9, WL, P, L); roof(cx, hz - 28, 27, 9, T, E, G, SN); hall(cx, hz - 19, 22, 11, WL, P, L); r(cx - 30, hz - 8, 60, 3, '#a8bcd8'); r(cx - 34, hz - 5, 68, 5, '#7088b0');
    for (const x of [8, 88]) { roof(x, hz - 26, 10, 6, T, E, G, SN); hall(x, hz - 20, 7, 8, WL, P, L); }
    const wy = hz - 4; for (let x = 0; x < W; x += 8) { r(x, wy - 4, 5, 4, '#5872a4'); r(x, wy - 5, 5, 1, SN); } r(0, wy, W, H - wy, '#44608f'); r(0, wy, W, 1, '#8aa4d0');
    for (let y = wy + 3, k = 0; y < H; y += 5, k++) { r(0, y, W, 1, mix('#2c4272', '#141f40', Math.min(1, k / 14))); for (let x = (k % 2) * 6; x < W; x += 12) r(x, y - 4, 1, 4, '#33497a'); }
    for (let y = wy + 1; y < H; y++) at(Math.min(.7, (y - wy) / 120 + .05), () => r(0, y, W, 1, '#0c1430'));
    { const a = 11, b = wy + 26; for (let y = 0; y < 26; y++) { const h = y < a ? Math.round(Math.sqrt(a * a - (a - y) ** 2)) : a; r(48 - h - 2, b - 26 + y, h * 2 + 4, 1, '#8aa0c8'); } for (let y = 0; y < 24; y++) { const h = y < a - 1 ? Math.round(Math.sqrt((a - 1) ** 2 - (a - 1 - y) ** 2)) : a - 1; r(48 - h, b - 24 + y, h * 2, 1, '#4a1a1c'); } r(48, b - 24, 1, 24, '#200a0c'); for (const x of [41, 44, 51, 54]) for (let y = b - 16; y < b - 2; y += 4) r(x, y, 1, 1, '#f0c050'); r(0, b, W, 2, SN); }
    flag(16, wy - 2, 30, '#2f5cc0', '#6a9cf0'); flag(74, wy - 2, 30, '#2f5cc0', '#6a9cf0');
    for (let i = 0; i < H * .5; i++) { const b = R() < .2 ? 2 : 1; at(.4 + R() * .5, () => r(R() * W, R() * H, b, b, '#ffffff')); }
  }
  if (f === 'shu') { // 구름에 잠긴 험산, 벼랑의 잔도와 대나무
    sky(['#0f3a3a', '#2a6e5c', '#7ab88a', '#e2eeb8'], hz + 6); const sy = tall ? 92 : 20; at(.25, () => disc(26, sy, 13, '#fff6c0')); disc(26, sy, 8, '#fff6c8');
    peak(20, hz - 70, 16, hz + 6, '#7fb596', '#5c9880'); peak(52, hz - 58, 14, hz + 6, '#7fb596', '#5c9880'); at(.75, () => { for (const [x, y, w] of [[-6, hz - 36, 44], [40, hz - 28, 50]]) { r(x, y, w, 4, '#e8f4dc'); r(x + 6, y - 2, w * .6, 2, '#e8f4dc'); r(x + 4, y + 4, w * .7, 2, '#e8f4dc'); } });
    peak(80, hz - 88, 22, hz + 20, '#4a8a5c', '#235a40'); peak(4, hz - 46, 18, hz + 20, '#4a8a5c', '#235a40'); peak(44, hz - 34, 20, hz + 20, '#3a7a50', '#1e5038');
    for (let i = 0; i < 26; i++) { const x = 64 + R() * 30, y = hz - 46 + R() * 50; r(x, y, 3, 1, '#2f7a3a'); r(x + 1, y - 1, 1, 1, '#7cc060'); } // 벼랑 소나무
    { const y0 = hz - 24; for (let x = 58; x < W; x++) { const y = Math.round(y0 - (x - 58) * .34); r(x, y, 1, 2, '#b07a3c'); r(x, y + 2, 1, 1, '#4a2a12'); if (x % 6 === 0) { r(x, y - 5, 1, 5, '#7a4a20'); r(x, y + 2, 1, 6, '#4a2a12'); } r(x, y - 4, 1, 1, '#c8924a'); } } // 잔도
    { const cx = 44, y = hz - 52; roof(cx, y, 6, 4, '#1f5a3a', '#e0b04a', '#f4d078'); hall(cx, y + 4, 4, 5, '#8a3a24', '#3c1810', '#ffe08a'); roof(cx, y + 9, 9, 5, '#1f5a3a', '#e0b04a', '#f4d078'); hall(cx, y + 14, 6, 7, '#8a3a24', '#3c1810', '#ffe08a'); } // 산정 누각
    r(0, hz + 5, W, 6, '#8fbf94');
    at(.7, () => { for (const [x, y, w] of [[-4, hz + 2, 60], [36, hz + 8, 64]]) { r(x, y, w, 4, '#cfe6c4'); r(x + 8, y - 2, w * .5, 2, '#cfe6c4'); r(x + 5, y + 4, w * .7, 2, '#cfe6c4'); } });
    for (let y = hz + 10; y < H; y++) r(0, y, W, 1, mix('#246048', '#0a241c', Math.min(1, (y - hz - 10) / (H - hz - 10) * 1.1)));
    for (let x = 0; x < W; x++) { const t = hz + 11 - Math.round(Math.sin(x / 7) * 3 + Math.sin(x / 3) * 1.5); r(x, t, 1, 8, '#246048'); r(x, t, 1, 1, '#4f9a62'); }
    for (const [x, t, d] of [[3, hz - 44, 0], [10, hz - 20, 1], [90, hz + 2, 0], [84, hz + 14, 1], [17, hz + 8, 1]]) { const a = d ? '#2f7a44' : '#57ac58', b = d ? '#1c5032' : '#2f7a3c'; r(x, t, 3, H - t, a); r(x + 2, t, 1, H - t, b); for (let y = t + 6; y < H; y += 11) { r(x - 1, y, 5, 1, '#a4e08a'); r(x, y + 1, 3, 1, b); } for (let y = t + 2; y < H - 20; y += 17) for (const q of [-1, 1]) for (let i = 0; i < 6; i++) r(x + 1 + q * (2 + i), y + Math.round(i * .7), 2, 1, i < 3 ? '#8ad070' : '#4a9a4c'); }
    for (let i = 0; i < 16; i++) at(.8, () => r(R() * W, R() * H, 2, 1, ['#b8f08a', '#f4ffc0'][i % 2]));
  }
  if (f === 'wu') { // 노을이 내려앉은 장강과 붉은 돛의 누선
    sky(['#3a1030', '#8a2438', '#e0603a', '#ffc870'], hz); const sy = hz - 14; at(.3, () => disc(62, sy, 24, '#ffd890')); at(.35, () => disc(62, sy, 19, '#ffe6a0')); disc(62, sy, 14, '#fff0b8');
    for (const [x, y, w] of [[2, hz - 60, 36], [56, hz - 78, 38], [20, hz - 96, 30], [-6, hz - 38, 30], [70, hz - 42, 34]]) cloud(x, y, w, '#ff9a6a', .55);
    for (let x = 0; x < W; x++) { const t = hz - 5 - Math.round(Math.abs(Math.sin(x / 13 + 1)) * 9 + Math.sin(x / 4)); r(x, t, 1, hz - t, '#8a3448'); } // 강 건너 절벽
    for (let y = hz; y < H; y++) r(0, y, W, 1, mix('#c84a3a', '#260a20', Math.min(1, Math.pow((y - hz) / (H - hz), .6))));
    for (let y = hz + 1; y < H; y += 2) { const k = (y - hz) / (H - hz), w = 26 - k * 10; for (let i = 0; i < 3; i++) { const x = 62 + (R() - .5) * w * 1.3; at(.9 - k * .7, () => r(x - 3, y, 4 + R() * 7, 1, '#ffd080')); } for (let i = 0; i < 3; i++) at(.5, () => r(R() * W, y, 4 + R() * 6, 1, k < .4 ? '#f08a5a' : '#8a2c48')); }
    const junk = (x, y, z, hull, sail, hi) => { const q = (a, b, w, h, col) => r(x + a * z, y + b * z, Math.max(1, w * z), Math.max(1, h * z), col);
      for (let j = 0; j < 7; j++) q(-20 + j * .9, -7 + j, 40 - j * 2.2, 1, j < 1 ? '#f0b04a' : j % 3 ? hull : mix(hull, '#000000', .3)); q(17, -11, 5, 4, hull); q(-22, -10, 5, 3, hull); // 뱃전
      q(-15, -13, 12, 6, '#6a2a20'); q(-16, -15, 14, 2, '#f0b04a'); for (let i = 0; i < 4; i++) q(-14 + i * 3, -11, 1.4, 2, '#ffe08a');
      for (const [mx, w, h] of [[4, 17, 34], [-8, 11, 24]]) { q(mx, -h - 11, 1, h + 4, '#2a1010'); for (let j = 0; j < h; j++) { const ww = w * (.62 + .38 * j / h), bat = j % 6 === 5; q(mx - ww * .4, -h - 9 + j, ww, 1, bat ? '#5a1414' : sail); if (!bat) q(mx + ww * .35, -h - 9 + j, ww * .2, 1, hi); } } q(4, -48, 7, 3, '#ffd24a'); at(.35, () => q(-19, 0, 38, 2, '#200818')); };
    junk(82, hz + 2, .5, '#5a2024', '#c8402e', '#ee7450'); junk(12, hz + 5, .55, '#5a2024', '#c8402e', '#ee7450'); junk(40, hz + (tall ? 26 : 22), 1, '#4a1a1c', '#d23a2a', '#ff7a4e');
    if (tall) for (let x = 0; x < W; x++) { const t = H - 18 - Math.round(Math.sin(x / 9) * 3); at(.5, () => r(x, t, 1, 1, '#f08a6a')); }
    for (let i = 0; i < 16; i++) at(.75, () => r(R() * W, R() * hz, 1 + (R() < .3), 1, '#ffe0a0'));
  }
  if (f === 'qun') { // 황야의 군영: 모래바람, 군막, 봉화대
    sky(['#2e2030', '#6e4430', '#c88a3c', '#f6d484'], hz + 2); const sy = hz - 30; at(.3, () => disc(24, sy, 17, '#fff0b0')); disc(24, sy, 10, '#fff2bc');
    for (const [x, y, w] of [[50, hz - 84, 40], [-4, hz - 64, 34], [60, hz - 54, 34]]) cloud(x, y, w, '#f0b868', .5);
    for (let x = 0; x < W; x++) { const m = x > 4 && x < 34 ? 20 : x > 38 && x < 50 ? 13 : x > 72 ? 26 : 6, t = hz - m - Math.round(Math.sin(x * 1.7)); r(x, t, 1, hz + 4 - t, '#9a6238'); r(x, t, 1, 2, '#d89a54'); if (x % 5 === 0) r(x, t + 3, 1, m, '#7c4a2c'); r(x, t + 8, 1, 1, '#b87a44'); } // 메사
    for (let y = hz; y < H; y++) r(0, y, W, 1, mix('#b87c3a', '#2c1a10', Math.min(1, Math.pow((y - hz) / (H - hz), .7))));
    { const x = 80, y = hz - 48; for (let j = 0; j < 46; j++) { const h = 6 + j * .13; r(x - h, y + j, h * 2, 1, j % 5 === 4 ? '#5a3420' : '#8a5a34'); r(x + h * .3, y + j, h * .7, 1, j % 5 === 4 ? '#472818' : '#6c4226'); } r(x - 9, y - 2, 18, 3, '#6a3e22'); for (const q of [-9, -3, 3, 7]) r(x + q, y - 5, 3, 3, '#8a5a34'); at(.4, () => disc(x, y - 10, 9, '#ffb040')); for (const [w, h, col] of [[5, 13, '#e0521a'], [4, 10, '#ff9a2a'], [2, 6, '#fff0a0']]) for (let j = 0; j < h; j++) r(x - w * j / h + Math.sin(j) * .8, y - 3 - h + j, w * 2 * j / h + 1, 1, col); for (let i = 0; i < 12; i++) at(.4 - i * .025, () => r(x - 3 - i * 1.6, y - 20 - i * 5, 6 + i, 5, '#4a3430')); } // 봉화대와 연기
    const tent = (x, b, z, a, d) => { const h = 22 * z; for (let j = 0; j < h; j++) { const w = 2 + 19 * z * Math.pow(j / h, .8); r(x - w, b - h + j, w, 1, a); r(x, b - h + j, w, 1, d); r(x - w, b - h + j, 1, 1, '#ffe2a0'); if (j === Math.round(h * .62)) r(x - w, b - h + j, w * 2, 2, '#a83a24'); if (j > h * .4) { const e = (j - h * .4) * .32; r(x - e, b - h + j, e * 2, 1, '#2a140c'); if (j > h * .75) r(x - e * .5, b - h + j, e, 1, '#ff9a3a'); } } r(x, b - h - 5, 1, 5, '#2a140c'); r(x + 1, b - h - 5, 5, 3, '#e0a83a'); };
    tent(16, hz + 6, .75, '#e0b872', '#a87c46'); tent(56, hz + 8, .7, '#e0b872', '#a87c46'); tent(35, hz + 22, 1.15, '#f0cc84', '#b88a4c');
    for (let x = 0; x < W; x += 7) { const y = hz + (tall ? 36 : 30) + (x % 2); r(x, y - 9, 3, 13, '#5a3620'); r(x, y - 9, 1, 13, '#8a5a34'); r(x + 1, y - 11, 1, 2, '#8a5a34'); } r(0, hz + (tall ? 32 : 26), W, 2, '#6e4426'); // 목책
    flag(68, hz - 20, 40, '#d8a02c', '#ffdc70', 11); flag(4, hz - 14, 36, '#d8a02c', '#ffdc70', 9);
    for (let i = 0; i < 22; i++) at(.5, () => r(R() * W, hz - 30 + R() * (H - hz + 20), 3 + R() * 6, 1, '#ffe0a0'));
  }
  return c.toDataURL('image/png');
};

// card_art.js — 카드 이미지 렌더러. 짭국지 game.html 컨텍스트(heroSprite·PIX)에서 실행.
// renderCard(card, scale) → canvas. 논리 해상도 110x154(5:7), 정수배 확대(픽셀 유지).
(() => {
const W = 110, H = 154;
// 진영색: 짭국지 로비 깃발색과 동일
const FAC = {
  wei: { lab: '위', c: ['#1e2c58', '#3a5aa8', '#6a8cdc', '#b4caff'], bg: ['#dfe4f0', '#a9b6d6'] },
  shu: { lab: '촉', c: ['#183e24', '#2f8a4a', '#5cbc6e', '#aaecb4'], bg: ['#e2eedc', '#a8c8a0'] },
  wu:  { lab: '오', c: ['#4e1612', '#b03a30', '#e0685a', '#ffb4a6'], bg: ['#f2e2da', '#d4a898'] },
  qun: { lab: '군', c: ['#4a3608', '#b08a22', '#dcb448', '#fff0a0'], bg: ['#f2ead0', '#d0bc88'] },
};
// 등급 테두리: S 금, A 은, B 동
const TIER = {
  S: ['#6a4208', '#d89a10', '#ffd84a', '#fff6b0'],
  A: ['#2e3440', '#8e9ab0', '#d4dcec', '#ffffff'],
  B: ['#3e220e', '#8a5226', '#c0844a', '#ecc08a'],
  T: ['#2a1a0c', '#5a3e22', '#7e5c38', '#a88660'], // 병사: 목재
};
// 8x8 아이콘 비트맵 (1=밝음, 2=중간, 3=어둠)
const ICON = {
  front:  ['3......3', '23....32', '.12..21.', '..1221..', '..2112..', '.32..23.', '33....33', '3......3'],
  ranged: ['..1111..', '.1....1.', '1..22..1', '..2..2..', '.2....2.', '.2.33.2.', '.2.33.2.', '...33...'],
  tactic: ['.111111.', '12222221', '.2.33.2.', '.2....2.', '.2.33.2.', '.2....2.', '12222221', '.111111.'],
  ironwall:     ['.111111.', '12222221', '12233221', '12233221', '12222221', '.122221.', '..1221..', '...11...'],
  vanguard:     ['...1....', '...11...', '1111211.', '12222221', '12222221', '1111211.', '...11...', '...1....'],
  desperate:    ['...1....', '..121...', '..1221..', '.12321..', '.123321.', '12333221', '12333321', '.122221.'],
  morale:       ['11111...', '12221...', '122211..', '1222221.', '1.11111.', '1.......', '1.......', '1.......'],
  firestrike:   ['....1...', '...121..', '..12221.', '.122221.', '1223221.', '1233321.', '.123321.', '..1111..'],
  t1: ['....11..', '...1221.', '..122221', '.1222.3.', '12222...', '1222....', '.122....', '..11....'],
  t2: ['.11.....', '1221....', '.1121...', '...11...', '....1...', '.....1..', '......1.', '.......1'],
  t3: ['.......1', '......12', '.....12.', '....12..', '.3.12...', '..33....', '.3.3....', '3.......'],
  t4: ['.111111.', '1..22..1', '...22...', '.222222.', '...22...', '...22...', '...33...', '...33...'],
  t5: ['.......1', '......11', '.....3..', '....3...', '...3....', '..3.....', '.3......', '3.......'],
  t6: ['1.......', '.1...3..', '..1.3...', '...3....', '..3.1...', '.3...1..', '3.....1.', '.......1'],
  breakthrough: ['......11', '.....121', '....121.', '...121..', '..121...', '.121....', '33......', '3.......'],
};
const ICOL = {
  t1: ['#f8e0b0', '#a8683a', '#3a2010'], t2: ['#f0f6ff', '#a8b4cc', '#6a4a2a'], t3: ['#f0f6ff', '#a8b4cc', '#8a5a2c'],
  t4: ['#d8a068', '#f0f6ff', '#5a3418'], t5: ['#f0f6ff', '#a8b4cc', '#8a5a2c'], t6: ['#ecd078', '#a8683a', '#8a5a2c'],
  front: ['#fff4d0', '#c8d0de', '#6a4a2a'], ranged: ['#ecd078', '#a8683a', '#6a4a2a'], tactic: ['#fff4d0', '#d8c090', '#8a2a1a'],
  ironwall: ['#f0f6ff', '#7a8aa8', '#3a4458'], vanguard: ['#fff4d0', '#e8b040', '#8a5a10'], desperate: ['#ffd0a0', '#e04030', '#7a1010'],
  morale: ['#fff4d0', '#e04848', '#8a1a1a'], firestrike: ['#ffe060', '#f07020', '#c02010'], breakthrough: ['#f0f6ff', '#a8b4cc', '#5a3418'],
};
// 3x5 숫자 글꼴(전력 표기용, 가독성 우선)
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
function num(r, n, cx, y, z, col, sh) {
  const s = String(n), w = s.length * 4 * z - z, x0 = Math.round(cx - w / 2);
  for (const [pass, c] of [[1, sh], [0, col]]) [...s].forEach((d, k) => [...DIG[+d]].forEach((b, i) => {
    if (b === '1') { const x = x0 + k * 4 * z + (i % 3) * z, yy = y + ((i / 3) | 0) * z; if (pass) { r(x - 1, yy - 1, z + 2, z + 2, c); } else r(x, yy, z, z, c); } }));
}
const TROOP_KO = { 1: '기병', 2: '극병', 3: '검병', 4: '연노병', 5: '창병', 6: '궁병' };
const ABIL_KO = { ironwall: '면역', vanguard: '선제공격', desperate: '역전', morale: '응원', firestrike: '화공', breakthrough: '결정타' };

function px(g) { return (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); }; }
function icon(r, k, x, y) { const b = ICON[k], c = ICOL[k]; b.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') r(x + i, y + j, 1, 1, c[+ch - 1]); })); }
// 모서리 깎인 사각형(둥근 느낌), 픽셀 단위
function rbox(r, x, y, w, h, c, cut = 2) { for (let j = 0; j < h; j++) { const k = j < cut ? cut - j : j >= h - cut ? j - (h - cut) + 1 : 0; r(x + k, y + j, w - 2 * k, 1, c); } }
function chip(r, x, y, F, key) { rbox(r, x, y, 12, 12, F.c[0], 2); rbox(r, x + 1, y + 1, 10, 10, F.c[1], 2); r(x + 2, y + 1, 8, 1, F.c[2]); icon(r, key, x + 2, y + 2); }

// 진영 배경 문양 (은은하게)
function pattern(r, f, x0, y0, w, h, col) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let on = false;
    if (f === 'wei') on = (x % 12 === 0 || y % 12 === 0);                                    // 격자(성곽)
    if (f === 'shu') { const u = x % 16, v = y % 14; on = (v === 6 && (u < 6 || u > 9)) || ((u - 8) ** 2 + (v - 4) ** 2 === 9); } // 구름
    if (f === 'wu') on = ((y + Math.round(Math.sin(x / 3) * 2)) % 9 === 0);                    // 물결
    if (f === 'qun') on = ((x + y) % 14 === 0 || (x - y + 140) % 14 === 0);                    // 마름모
    if (on) r(x0 + x, y0 + y, 1, 1, col);
  }
}

// 짭국지 고유 외형(HK)이 없는 장수에게 진영·역할 기반의 개별 외형 부여(이름 해시)
const SKP = { wei: { arm: ['black', 'iron', 'blue', 'purple', 'white'], cape: ['blue', 'purple', 'black', 'white'] },
  shu: { arm: ['green', 'iron', 'bronze', 'white', 'leather'], cape: ['green', 'red', 'white', 'orange'] },
  wu: { arm: ['red', 'orange', 'bronze', 'iron', 'leather'], cape: ['red', 'orange', 'pink', 'blue'] },
  qun: { arm: ['bronze', 'black', 'iron', 'red', 'purple'], cape: ['orange', 'purple', 'red', 'black'] } };
const OLDN = ['엄안', '정보', '한당', '노식', '황보숭', '장소', '마등', '도겸', '유표', '정욱', '황권', '전풍', '황개'];
let CARDS = {};
function skinFor(name) {
  const c = CARDS[name]; if (!c) return null; let s = 2166136261; for (const ch of name) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
  const R = () => { s = Math.imul(s ^ (s >>> 13), 1274126177) >>> 0; return s / 4294967296; }, pk = a => a[Math.floor(R() * a.length)];
  const P = SKP[c.faction], strat = c.row.includes('tactic'), old = OLDN.includes(name);
  const arm = strat ? pk(['white', 'leather', 'purple', 'blue']) : pk(P.arm), cape = pk(P.cape);
  const beard = old ? 'long' : pk(['', '', 'short', 'long']);
  const extra = strat ? pk(['scholar', 'fan', 'scholar']) : pk(['', '', '', 'headband', 'wild', 'feather', 'lion']);
  return [arm, cape, pk(['hair', 'hair2']), pk([cape, 'red', 'white', 'gold']), beard, old ? 'white' : '', extra];
}
// Scale2x(EPX): 도트 느낌은 유지하면서 사선·곡선을 2배 해상도로 다듬음
function scale2x(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const o = document.createElement('canvas'); o.width = w * 2; o.height = h * 2; const og = o.getContext('2d'), od = og.createImageData(w * 2, h * 2);
  const at = (x, y) => { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); return (y * w + x) * 4; };
  const eq = (i, j) => d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2] && d[i + 3] === d[j + 3];
  const put = (x, y, i) => { const k = (y * w * 2 + x) * 4; od.data[k] = d[i]; od.data[k + 1] = d[i + 1]; od.data[k + 2] = d[i + 2]; od.data[k + 3] = d[i + 3]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
    put(2 * x, 2 * y, eq(C, A) && !eq(C, D) && !eq(A, B) ? A : P); put(2 * x + 1, 2 * y, eq(A, B) && !eq(A, C) && !eq(B, D) ? B : P);
    put(2 * x, 2 * y + 1, eq(D, C) && !eq(D, B) && !eq(C, A) ? C : P); put(2 * x + 1, 2 * y + 1, eq(B, D) && !eq(B, A) && !eq(D, C) ? D : P);
  }
  og.putImageData(od, 0, 0); return o;
}
// 진영별 원경(실루엣): 위=성곽, 촉=산·대나무, 오=강·배, 군웅=천막·깃발
function scenery(r, f, F, x0, y0, w, by) {
  const c1 = F.c[3], c2 = F.c[2];
  const col = (x, top, c) => { for (let y = top; y < by; y++) r(x, y, 1, 1, c); };
  for (let x = 0; x < w; x++) {
    const X = x0 + x;
    if (f === 'wei') { const m = x % 14 < 3 ? 2 : 0; col(X, by - 18 - m - (x > 30 && x < 66 ? 10 + (x % 8 < 4 ? 2 : 0) : 0), c1); if (x > 40 && x < 56) col(X, by - 40 + Math.abs(x - 48) * .9, c1); }
    if (f === 'shu') { col(X, by - 12 - Math.round(Math.abs(Math.sin(x / 15)) * 22 + Math.sin(x / 5) * 2), c1); if (x % 13 === 3 || x % 17 === 9) col(X, by - 34 - (x % 5), F.c[2]); }
    if (f === 'wu') { col(X, by - 8 - Math.round(Math.sin(x / 10) * 3), c1); if (x > 12 && x < 34) col(X, by - 12 - (x > 16 && x < 30 ? 4 : 0), c1); if (x === 23) col(X, by - 36, c1); if (x > 23 && x < 33) col(X, by - 34 + (x - 23) * 1.8, c2); }
    if (f === 'qun') { col(X, by - 7, c1); for (const tx of [14, 62, 82]) { const dx = Math.abs(x - tx); if (dx < 10) col(X, by - 18 + dx * 1.2, c1); } if (x === 40 || x === 41) col(X, by - 38, c1); if (x > 41 && x < 52) for (let y = 0; y < 7; y++) r(X, by - 38 + y + Math.round(Math.sin(x * .7)), 1, 1, F.c[2]); }
  }
}
// 스프라이트 첫 대기 프레임을 투명 여백 없이 잘라냄
function soldierCrop(card) { // 무료 병사: 짭국지 일반 병사 스프라이트(진영색)
  const SG = window.SAGA, f = card.troop, D = f === 1 ? { W: 52, H: 62, fx: 20, fy: 59 } : { W: 40, H: 50, fx: 15, fy: 47 };
  SG.TEAM[card.faction] = FAC[card.faction].c;
  const c = SG.mk(D.W, D.H), g = c.getContext('2d'), o = { g, type: f, prop: 'S', mat: 'iron', team: card.faction, fx: D.fx, fy: D.fy, pose: { bob: 0 } };
  if (f === 1) SG.ride(o); else SG.foot(o); SG.outline(c);
  const d = g.getImageData(0, 0, D.W, D.H).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) if (d[(y * D.W + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, ax: D.fx + .5 };
}
function heroCrop(card) {
  if (card.soldier) return soldierCrop(card);
  CARDS[card.name] = card; const S = heroSprite(card.troop, card.name), fr = S.a.idle[0];
  const c = document.createElement('canvas'); c.width = fr[2]; c.height = fr[3];
  const g = c.getContext('2d'); g.drawImage(S.v.h, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
  const d = g.getImageData(0, 0, fr[2], fr[3]).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < fr[3]; y++) for (let x = 0; x < fr[2]; x++) if (d[(y * fr[2] + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, ax: fr[4] };
}

const hexRGB = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const mix = (a, b, k) => { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const PART = { wei: ['#a8c8ff', '#ffffff'], shu: ['#6ad07c', '#b8f4c0'], wu: ['#ffb040', '#ff6a30'], qun: ['#ffe080', '#d8b060'] };
function layer(name, op = 'source-over', a = 1) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { name, c, g, r: px(g), op, a }; }
function artLayers(card, F, ax, ay, aw, ah, gx, fy) {
  const R = (() => { let s = 0; for (const ch of card.name) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; })();
  const S = card.tier === 'S', out = [];
  // L1 하늘: 위가 밝은 그라데이션 + 진영 문양
  const sky = layer('1 하늘'); for (let j = 0; j < ah; j++) sky.r(ax, ay + j, aw, 1, mix(mix(F.bg[0], '#ffffff', .35), F.bg[1], Math.min(1, j / (fy - ay))));
  sky.g.globalAlpha = .16; pattern(sky.r, card.faction, ax, ay, aw, ah, F.c[1]); sky.g.globalAlpha = 1; out.push(sky);
  // L2 원경: 흐린 실루엣 + 구름 (공기원근)
  const far = layer('2 원경', 'source-over', .45); scenery(far.r, card.faction, { ...F, c: [F.c[0], F.c[1], F.c[2], mix(F.c[2], F.bg[0], .35)] }, ax, ay, aw, fy - 6);
  for (let i = 0; i < 3; i++) { const cx = ax + R() * aw, cy = ay + 8 + R() * 30, w = 14 + R() * 16; far.r(cx, cy, w, 2, '#ffffff'); far.r(cx + 4, cy - 2, w * .5, 2, '#ffffff'); }
  out.push(far);
  // L3 중경: 가까운 능선, 더 진한 색
  const mid = layer('3 중경', 'source-over', .8); const ph = R() * 6;
  for (let x = ax; x < ax + aw; x++) { const top = fy - 10 - Math.round(Math.sin(x / 9 + ph) * 3 + Math.sin(x / 4 + ph * 2) * 1.5); for (let y = top; y < fy; y++) mid.r(x, y, 1, 1, y === top ? F.c[3] : mix(F.c[1], F.bg[1], .45)); if ((x + Math.round(ph * 7)) % 11 === 0) for (let y = top - 6; y < top; y++) mid.r(x - (y > top - 3 ? 1 : 0), y, y > top - 3 ? 3 : 1, 1, F.c[1]); }
  out.push(mid);
  // L4 바닥: 원근 줄무늬 + 자갈
  const gr = layer('4 바닥'); for (let y = fy - 2; y < ay + ah; y++) { const k = (y - fy + 2) / 12; gr.r(ax, y, aw, 1, mix(F.bg[1], F.c[0], .15 + k * .25)); }
  for (const yy of [fy - 1, fy + 1, fy + 4]) for (let x = ax; x < ax + aw; x += 2 + (yy - fy)) gr.r(x, yy, 1, 1, mix(F.bg[1], F.c[0], .45));
  for (let i = 0; i < 8; i++) { const x = ax + R() * aw, y = fy - 1 + R() * 6; gr.r(x, y, 2, 1, F.c[3]); gr.r(x, y + 1, 2, 1, F.c[0]); }
  out.push(gr);
  // L5 광원: 인물 뒤 방사광 + 광채
  const fx = layer('5 광원', 'screen', S ? .95 : .7); const cy = 62, rays = 14, rc = S ? '#fff0a0' : F.c[3];
  for (let i = 0; i < rays; i++) { const a0 = i / rays * Math.PI * 2 + R() * .1, a1 = a0 + Math.PI / rays * .55; fx.g.fillStyle = rc; fx.g.globalAlpha = .28; fx.g.beginPath(); fx.g.moveTo(gx, cy); fx.g.lineTo(gx + Math.cos(a0) * 90, cy + Math.sin(a0) * 90); fx.g.lineTo(gx + Math.cos(a1) * 90, cy + Math.sin(a1) * 90); fx.g.fill(); }
  fx.g.globalAlpha = 1; const gl = fx.g.createRadialGradient(gx, cy, 2, gx, cy, 44); gl.addColorStop(0, S ? 'rgba(255,244,190,.95)' : 'rgba(255,255,255,.7)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); fx.g.fillStyle = gl; fx.g.fillRect(ax, ay, aw, ah);
  out.push(fx);
  // 인물 원본(2배 다듬기)
  const hc = heroCrop(card), z = 2, dw = hc.w * z, dh = hc.h * z, dx = Math.round(gx - (hc.ax - hc.x0) * z), dy = Math.max(ay + 2, fy + 1 - dh);
  const hero = layer('7 인물'); hero.g.drawImage(scale2x(hc.c), hc.x0 * 2, hc.y0 * 2, hc.w * 2, hc.h * 2, dx, dy, dw, dh);
  // L6 그림자: 발밑 타원 + 오른쪽 아래로 눕힌 실루엣(광원 왼쪽 위)
  const sh = layer('6 그림자', 'multiply', .55); for (let j = -3; j <= 3; j++) { const hw = Math.round(Math.sqrt(1 - (j / 3.5) ** 2) * (dw * .42)); sh.r(gx - hw + 2, fy + j, hw * 2, 1, mix(F.c[0], F.bg[1], .3)); }
  // 왼쪽 위 광원 → 오른쪽으로 길게 눕힌 그림자
  for (let j = 0; j < 3; j++) sh.r(gx + 4, fy - 1 + j, dw * .55 - j * 3, 1, mix(F.c[0], F.bg[1], .45));
  out.push(sh);
  // 인물 입체감: 왼쪽·위 가장자리 림라이트, 오른쪽·아래 가장자리 어둡게, 발 쪽 차폐광
  { const d = hero.g.getImageData(0, 0, W, H), o = d.data, A = (x, y) => x >= 0 && y >= 0 && x < W && y < H && o[(y * W + x) * 4 + 3] > 40, src = new Uint8ClampedArray(o);
    const rim = hexRGB(S ? '#fff4b0' : mix(F.c[3], '#ffffff', .5));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (src[i + 3] < 40) continue;
      const lit = !(src[((y) * W + x - 1) * 4 + 3] > 40) || !(src[((y - 1) * W + x) * 4 + 3] > 40), dark = !(src[((y) * W + x + 1) * 4 + 3] > 40) || !(src[((y + 1) * W + x) * 4 + 3] > 40);
      const ao = Math.max(0, (y - (fy - 14)) / 14) * .3;
      for (let c = 0; c < 3; c++) { let v = src[i + c]; if (lit && !dark) v = v + (rim[c] - v) * .5; if (dark && !lit) v *= .78; v *= 1 - ao; o[i + c] = v; } }
    hero.g.putImageData(d, 0, 0); }
  if (!window.__noHero) out.push(hero);
  // L8 전경: 발 앞 풀·흙먼지, 떠다니는 입자(진영별: 위 불티, 촉 잎, 오 불씨, 군 모래)
  const fg = layer('8 전경'); const pc = PART[card.faction];
  for (let x = ax; x < ax + aw; x += 1) { if (R() < .35) { const h = 1 + Math.floor(R() * 4), sx = R() < .5 ? -1 : 1; for (let k = 0; k < h; k++) fg.r(x + (k > 1 ? sx : 0), fy + 5 - k, 1, 1, k === h - 1 ? F.c[2] : F.c[1]); } }
  for (let i = 0; i < 16; i++) { const x = ax + 2 + R() * (aw - 4), y = ay + 6 + R() * (fy - ay - 10), big = R() < .3; fg.g.globalAlpha = .5 + R() * .5; fg.r(x, y, big ? 2 : 1, big ? 2 : 1, pc[i % 2]); if (big) { fg.g.globalAlpha *= .4; fg.r(x - 1, y + 2, 1, 1, pc[0]); } }
  fg.g.globalAlpha = 1; out.push(fg);
  // L9 조명: 위쪽 빛 + 비네트
  const lt = layer('9 조명', 'source-over'); const tg = lt.g.createLinearGradient(0, ay, 0, ay + 40); tg.addColorStop(0, 'rgba(255,250,230,.28)'); tg.addColorStop(1, 'rgba(255,250,230,0)'); lt.g.fillStyle = tg; lt.g.fillRect(ax, ay, aw, 40);
  const vg = lt.g.createRadialGradient(gx, 66, 30, gx, 66, 82); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,30,.42)'); lt.g.fillStyle = vg; lt.g.fillRect(ax, ay, aw, ah);
  out.push(lt);
  return out;
}
window.CARD_BG = { FAC, PART, px, mix, pattern, scenery }; // 지도자 칸 배경(render_scene.mjs)이 씀
window.renderCard = function (card, scale = 3) {
  if (!window.__skinHooked) { const orig = window.HSKIN; window.HSKIN = n => skinFor(n) || (orig && orig(n)); window.__skinHooked = 1; }
  const F = FAC[card.faction], T = TIER[card.tier] || TIER.B, PT = window.PORTRAITS && window.PORTRAITS[card.id];
  const noHero0 = window.__noHero; if (PT) window.__noHero = 1;
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const g = base.getContext('2d'); g.imageSmoothingEnabled = false; const r = px(g);
  // 1) 등급 금속 테두리
  rbox(r, 0, 0, W, H, T[0], 4); rbox(r, 1, 1, W - 2, H - 2, T[1], 4); rbox(r, 2, 2, W - 4, H - 4, T[2], 3);
  r(6, 1, W - 12, 1, T[3]); r(1, 6, 1, H - 12, T[2]);
  if (card.tier === 'S') { // 금 테두리: 하이라이트 이중선 + 모서리 별 장식
    r(6, 2, W - 12, 1, T[3]); r(2, 6, 1, H - 12, T[3]); r(6, H - 3, W - 12, 1, T[2]); r(W - 3, 6, 1, H - 12, T[2]);
    for (const [cx, cy] of [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]]) { r(cx - 2, cy, 5, 1, '#ffffff'); r(cx, cy - 2, 1, 5, '#ffffff'); r(cx - 1, cy - 1, 3, 3, T[3]); }
  } else if (card.tier === 'A') { // 은 테두리: 모서리 리벳
    for (const [cx, cy] of [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]]) { r(cx - 1, cy - 1, 3, 3, '#ffffff'); r(cx, cy, 1, 1, T[0]); }
  }
  // 2) 진영색 안쪽 테
  rbox(r, 4, 4, W - 8, H - 8, F.c[0], 3); rbox(r, 5, 5, W - 10, H - 10, F.c[1], 3);
  // 3) 그림 영역: 레이어 합성 (하늘 → 원경 → 중경 → 바닥 → 광원 → 그림자 → 인물 → 전경 → 조명)
  const ax = 7, ay = 7, aw = W - 14, ah = H - 14, gx = W / 2, fy = 104;
  const Ls = artLayers(card, F, ax, ay, aw, ah, gx, fy);
  g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip();
  for (const L of Ls) { g.globalAlpha = L.a; g.globalCompositeOperation = L.op; g.drawImage(L.c, 0, 0); }
  g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  window.__noHero = noHero0;
  if (window.__layerDump) window.__layerDump.push(...Ls.map(L => [L.name, L.c]));
  const ui = document.createElement('canvas'); ui.width = W; ui.height = H; const gU = ui.getContext('2d'); gU.imageSmoothingEnabled = false; const rU = px(gU);
  // 5) 하단 이름 띠
  const by = H - 30; rbox(rU, 5, by, W - 10, 21, F.c[0], 2); rbox(rU, 6, by + 1, W - 12, 19, '#2a1c12', 2);
  rU(8, by + 2, W - 16, 1, F.c[2]); rU(8, by + 17, W - 16, 1, F.c[1]);
  PIX.drawText(gU, card.name, W / 2, by + 5, '#fff6dc', '#140c08', 'center', 1, 1);
  // 5-1) 정보 띠: 병종(왼쪽) · 능력(오른쪽)
  const sy = by - 16; rbox(rU, 5, sy, W - 10, 16, F.c[0], 1); rbox(rU, 6, sy + 1, W - 12, 14, F.c[1], 1); rU(7, sy + 1, W - 14, 1, F.c[2]);
  rbox(rU, 7, sy + 3, 10, 10, '#2a1c12', 1); icon(rU, 't' + card.troop, 8, sy + 4);
  PIX.drawText(gU, TROOP_KO[card.troop], 19, sy + 4, '#ffffff', F.c[0], 'left', 1, 1);
  if (card.ability) { rbox(rU, W - 17, sy + 3, 10, 10, '#2a1c12', 1); icon(rU, card.ability.key, W - 16, sy + 4); }
  PIX.drawText(gU, card.ability ? ABIL_KO[card.ability.key] : '병사', card.ability ? W - 19 : W - 9, sy + 4, '#fff2a8', F.c[0], 'right', 1, 1);
  // 6) 좌상단: 전력 메달 + 열·능력 아이콘
  const mc = F.c;
  if (card.immune) { // 영웅: 별 모양 + 진영색과 겹치지 않는 보라 메달
    const star = (cx, cy, R, r) => { const v = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; v.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return v; };
    const inside = (v, x, y) => { let o = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i][1] > y) !== (v[j][1] > y) && x < (v[j][0] - v[i][0]) * (y - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) o = !o; return o; };
    const so = star(15.5, 17.5, 13.6, 8.2), si = star(15.5, 17.5, 11.3, 6.9);
    for (let y = 0; y < 34; y++) for (let x = 0; x < 30; x++) {
      if (inside(so, x + .5, y + .5)) rU(x, y, 1, 1, inside(si, x + .5, y + .5) ? (y < 14 ? '#e07aff' : y < 22 ? '#a838e0' : '#7a1fb4') : '#fff3b0');
    }
    for (let y = 0; y < 34; y++) for (let x = 0; x < 30; x++) if (inside(so, x + .5, y + .5) && !inside(star(15.5, 17.5, 14.6, 8.9), x + .5, y + .5)) rU(x, y, 1, 1, '#3a0a5a');
  } else {
    for (let j = 0; j < 20; j++) { const hw = Math.round(Math.sqrt(1 - ((j - 9.5) / 10) ** 2) * 10); rU(14 - hw, 6 + j, hw * 2, 1, mc[0]); }
    for (let j = 0; j < 18; j++) { const hw = Math.round(Math.sqrt(1 - ((j - 8.5) / 9) ** 2) * 9); rU(14 - hw, 7 + j, hw * 2, 1, j < 9 ? mc[2] : mc[1]); }
  }
  num(rU, card.power, card.immune ? 15 : 14, card.immune ? 12 : 11, 2, '#ffffff', card.immune ? '#3a0a5a' : mc[0]);
  let iy = 28; for (const k of card.row) { chip(rU, 8, iy, F, k); iy += 13; }
  // 7) 우상단: 진영 표식 + 등급
  rbox(rU, W - 20, 6, 14, 14, F.c[0], 2); rbox(rU, W - 19, 7, 12, 12, F.c[1], 2);
  PIX.drawText(gU, F.lab, W - 13, 8, '#ffffff', F.c[0], 'center', 1, 1);
  // 정수배 확대
  const out = document.createElement('canvas'); out.width = W * scale; out.height = H * scale;
  const og = out.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(base, 0, 0, out.width, out.height);
  if (PT) { // AI 원화 초상화: 출력 해상도에서 정수배로 그림 영역 하단에 맞춤
    const z = Math.max(1, Math.floor(Math.min(aw * scale / PT.width, (H - 46 - ay) * scale / PT.height)));
    const dw = PT.width * z, dh = PT.height * z, dx = Math.round(W * scale / 2 - dw / 2), dy = (H - 46) * scale - dh;
    og.save(); og.beginPath(); og.rect(ax * scale, ay * scale, aw * scale, ah * scale); og.clip();
    og.globalAlpha = .35; og.fillStyle = '#000'; og.beginPath(); og.ellipse(W * scale / 2, (H - 46) * scale - 4, dw * .38, 10, 0, 0, 7); og.fill(); og.globalAlpha = 1;
    og.drawImage(PT, dx, dy, dw, dh); og.restore();
  }
  og.drawImage(ui, 0, 0, out.width, out.height);
  return out;
};
window.CARD_ABIL_KO = ABIL_KO;
})();

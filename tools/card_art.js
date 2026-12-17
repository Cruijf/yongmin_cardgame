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
  S: ['#5a3a06', '#c48a14', '#f4cc40', '#fff6b0'],
  A: ['#3a404c', '#8a94a6', '#c8d0de', '#ffffff'],
  B: ['#3e220e', '#8a5226', '#c0844a', '#ecc08a'],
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
const ABIL_KO = { ironwall: '철벽', vanguard: '선봉', desperate: '배수', morale: '사기', firestrike: '화공', breakthrough: '돌파' };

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
function heroCrop(card) {
  CARDS[card.name] = card; const S = heroSprite(card.troop, card.name), fr = S.a.idle[0];
  const c = document.createElement('canvas'); c.width = fr[2]; c.height = fr[3];
  const g = c.getContext('2d'); g.drawImage(S.v.h, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
  const d = g.getImageData(0, 0, fr[2], fr[3]).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < fr[3]; y++) for (let x = 0; x < fr[2]; x++) if (d[(y * fr[2] + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, ax: fr[4] };
}

window.renderCard = function (card, scale = 3) {
  if (!window.__skinHooked) { const orig = window.HSKIN; window.HSKIN = n => skinFor(n) || (orig && orig(n)); window.__skinHooked = 1; }
  const F = FAC[card.faction], T = TIER.B;
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const g = base.getContext('2d'); g.imageSmoothingEnabled = false; const r = px(g);
  // 1) 등급 금속 테두리
  rbox(r, 0, 0, W, H, T[0], 4); rbox(r, 1, 1, W - 2, H - 2, T[1], 4); rbox(r, 2, 2, W - 4, H - 4, T[2], 3);
  r(6, 1, W - 12, 1, T[3]); r(1, 6, 1, H - 12, T[2]);
  // 2) 진영색 안쪽 테
  rbox(r, 4, 4, W - 8, H - 8, F.c[0], 3); rbox(r, 5, 5, W - 10, H - 10, F.c[1], 3);
  // 3) 그림 영역: 양피지 그라데이션 + 진영 문양 + 인물 뒤 광채
  const ax = 7, ay = 7, aw = W - 14, ah = H - 14;
  for (let j = 0; j < ah; j++) { const k = j / ah, a = F.bg[0], b = F.bg[1];
    const m = (i) => Math.round(parseInt(a.substr(1 + i * 2, 2), 16) * (1 - k) + parseInt(b.substr(1 + i * 2, 2), 16) * k);
    r(ax, ay + j, aw, 1, `rgb(${m(0)},${m(1)},${m(2)})`); }
  g.globalAlpha = .22; pattern(r, card.faction, ax, ay, aw, ah, F.c[1]); g.globalAlpha = .9; scenery(r, card.faction, F, ax, ay, aw, 104); g.globalAlpha = 1;
  for (let x = ax; x < ax + aw; x++) for (let y = 104; y < ay + ah; y++) r(x, y, 1, 1, (x * 3 + y * 5) % 11 === 0 ? F.c[2] : F.bg[1]);
  const gx = W / 2, gy = 72, glow = g.createRadialGradient(gx, gy, 4, gx, gy, 48);
  glow.addColorStop(0, card.tier === 'S' ? 'rgba(255,240,170,.85)' : 'rgba(255,255,255,.55)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(ax, ay, aw, ah);
  // 바닥 그림자
  const fy = 104; g.globalAlpha = .28; for (let j = -3; j <= 3; j++) { const hw = Math.round(Math.sqrt(1 - (j / 3.5) ** 2) * 26); r(gx - hw, fy + j, hw * 2, 1, F.c[0]); } g.globalAlpha = 1;
  // 3-1) 진영 군기(인물 뒤)
  { const bx = 30, top = 22; r(bx, top - 3, 2, 104 - top + 3, '#4a2a12'); r(bx, top - 3, 1, 104 - top + 3, '#8a5a2c'); r(bx - 1, top - 6, 4, 3, F.c[3]);
    for (let y = 0; y < 26; y++) { const wv = Math.round(Math.sin(y * .35) * 1.5), w = y > 20 ? 18 - (y - 20) * 3 : 18; r(bx + 2 + wv, top + y, w, 1, y < 2 || y > 23 ? F.c[0] : y % 6 === 0 ? F.c[2] : F.c[1]); r(bx + 2 + wv, top + y, 1, 1, F.c[3]); }
    PIX.drawText(g, F.lab, bx + 11, top + 7, '#fff6dc', F.c[0], 'center', 1, 1); }
  // 4) 인물(짭국지 장수 스프라이트, 2배, 발 기준 정렬)
  const hc = heroCrop(card), z = 2, dw = hc.w * z, dh = hc.h * z;
  const dx = Math.round(gx - (hc.ax - hc.x0) * z), dy = Math.max(ay + 2, fy + 1 - dh);
  g.drawImage(scale2x(hc.c), hc.x0 * 2, hc.y0 * 2, hc.w * 2, hc.h * 2, dx, dy, dw, dh);
  // 5) 하단 이름 띠
  const by = H - 30; rbox(r, 5, by, W - 10, 21, F.c[0], 2); rbox(r, 6, by + 1, W - 12, 19, '#2a1c12', 2);
  r(8, by + 2, W - 16, 1, F.c[2]); r(8, by + 17, W - 16, 1, F.c[1]);
  PIX.drawText(g, card.name, W / 2, by + 5, '#fff6dc', '#140c08', 'center', 1, 1);
  // 5-1) 정보 띠: 병종(왼쪽) · 능력(오른쪽)
  const sy = by - 16; rbox(r, 5, sy, W - 10, 16, F.c[0], 1); rbox(r, 6, sy + 1, W - 12, 14, F.c[1], 1); r(7, sy + 1, W - 14, 1, F.c[2]);
  rbox(r, 7, sy + 3, 10, 10, '#2a1c12', 1); icon(r, 't' + card.troop, 8, sy + 4);
  PIX.drawText(g, TROOP_KO[card.troop], 19, sy + 4, '#ffffff', F.c[0], 'left', 1, 1);
  rbox(r, W - 17, sy + 3, 10, 10, '#2a1c12', 1); icon(r, card.ability.key, W - 16, sy + 4);
  PIX.drawText(g, ABIL_KO[card.ability.key], W - 19, sy + 4, '#fff2a8', F.c[0], 'right', 1, 1);
  // 6) 좌상단: 전력 메달 + 열·능력 아이콘
  const mc = card.immune ? TIER.S : F.c;
  for (let j = 0; j < 20; j++) { const hw = Math.round(Math.sqrt(1 - ((j - 9.5) / 10) ** 2) * 10); r(14 - hw, 6 + j, hw * 2, 1, mc[0]); }
  for (let j = 0; j < 18; j++) { const hw = Math.round(Math.sqrt(1 - ((j - 8.5) / 9) ** 2) * 9); r(14 - hw, 7 + j, hw * 2, 1, j < 9 ? mc[2] : mc[1]); }
  num(r, card.power, 14, 11, 2, '#ffffff', mc[0]);
  let iy = 28; for (const k of card.row) { chip(r, 8, iy, F, k); iy += 13; }
  // 7) 우상단: 진영 표식 + 등급
  rbox(r, W - 20, 6, 14, 14, F.c[0], 2); rbox(r, W - 19, 7, 12, 12, F.c[1], 2);
  PIX.drawText(g, F.lab, W - 13, 8, '#ffffff', F.c[0], 'center', 1, 1);
  // 정수배 확대
  const out = document.createElement('canvas'); out.width = W * scale; out.height = H * scale;
  const og = out.getContext('2d'); og.imageSmoothingEnabled = false; og.drawImage(base, 0, 0, out.width, out.height);
  return out;
};
window.CARD_ABIL_KO = ABIL_KO;
})();

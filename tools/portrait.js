// portrait.js — 카드 전용 장수 초상화(도트 치비 상반신). 순수 Canvas 코드, 외부 이미지 없음.
// drawPortrait(card) → 80x92 canvas. 얼굴은 점 눈, 개성은 옷·머리장식·수염·무기로 표현.
(() => {
const PW = 80, PH = 92;
const RP = { // [어둠, 중간, 밝음, 하이라이트]
  red: ['#6c1418', '#b02a2a', '#e0524a', '#ff9a88'], crimson: ['#4a0c1c', '#861c34', '#b83a52', '#e8788a'],
  orange: ['#7a3010', '#c85a1c', '#f08a34', '#ffc890'], gold: ['#7a5008', '#c48a14', '#f0c040', '#fff0a0'],
  yellow: ['#8a6a10', '#d8b020', '#f8dc50', '#fff8b0'], green: ['#16482a', '#2a7c44', '#4cae62', '#a2e4a8'],
  teal: ['#0c4048', '#1a7480', '#34a8b0', '#98e4e4'], blue: ['#1a2c6c', '#2c50b0', '#4a7ce0', '#a8c8ff'],
  navy: ['#10183c', '#202e66', '#34488e', '#7c90c8'], purple: ['#34184e', '#5e2e8a', '#8a52bc', '#c8a0ec'],
  white: ['#8890a4', '#c4ccdc', '#eef2fa', '#ffffff'], black: ['#0c0c14', '#22222e', '#3c3c4e', '#70708a'],
  steel: ['#363e52', '#66708a', '#a0aac0', '#e8eef8'], bronze: ['#5a3410', '#9a5e22', '#d0944a', '#f8d08c'],
  brown: ['#3a2010', '#6a4024', '#9a6a40', '#c8a070'], pink: ['#7a1c48', '#c43c78', '#ec70a4', '#ffb4d0'],
  wood: ['#4a2a12', '#7a4c24', '#a8743c', '#d0a064'], cloth: ['#8a8064', '#c0b494', '#e6dcbc', '#fffadc'],
};
const SKIN = { n: ['#b8744e', '#e8a880', '#ffd2aa', '#fff0d8'], red: ['#7a2014', '#b8402c', '#d86448', '#f09070'],
  tan: ['#7a4422', '#b06c3c', '#d8945c', '#f0bc88'], dark: ['#3e2414', '#6a4026', '#8e5a38', '#b4805a'] };
const HAIR = { black: ['#0c0a10', '#1e1a24', '#34303e', '#5a5466'], brown: ['#2a140a', '#4e2a14', '#7a4624', '#a46c40'],
  white: ['#7a7a88', '#b0b0bc', '#dcdce4', '#ffffff'], grey: ['#3a3a44', '#62626e', '#8e8e9a', '#c0c0ca'],
  purple: ['#2a1036', '#4c2266', '#743a94', '#a46cc4'], red: ['#4a0c0c', '#7c1c14', '#b03424', '#e06048'] };

// 진영별 옷 색 후보
const FPAL = { wei: ['blue', 'navy', 'purple', 'steel', 'black', 'teal'], shu: ['green', 'teal', 'red', 'white', 'brown', 'gold'],
  wu: ['red', 'crimson', 'orange', 'gold', 'teal', 'brown'], qun: ['gold', 'brown', 'crimson', 'purple', 'black', 'orange'] };

// 대표 장수 고유 외형 (나머지는 이름 해시로 조합)
const OV = {
  관우: { outfit: 'armor', main: 'green', acc: 'gold', head: 'guan', beard: 'long', skin: 'red', brow: 'calm', weapon: 'crescent', cape: 'green' },
  장비: { outfit: 'armor', main: 'black', acc: 'red', head: 'bandana', hc: 'black', beard: 'wild', skin: 'tan', brow: 'fierce', weapon: 'serpent' },
  유비: { outfit: 'robe', main: 'gold', acc: 'green', head: 'guan', beard: 'short', brow: 'calm', weapon: 'twin', cape: 'green' },
  제갈량: { outfit: 'robe', main: 'white', acc: 'navy', head: 'scholar', hc: 'navy', beard: 'goatee', brow: 'calm', weapon: 'fan' },
  조운: { outfit: 'armor', main: 'white', acc: 'blue', head: 'helmet', plume: 'white', beard: '', weapon: 'dragon', cape: 'white' },
  마초: { outfit: 'armor', main: 'white', acc: 'red', head: 'lion', beard: '', brow: 'fierce', weapon: 'dragon', cape: 'red' },
  황충: { outfit: 'armor', main: 'bronze', acc: 'red', head: 'helmet', plume: 'red', beard: 'long', hair: 'white', weapon: 'bow' },
  위연: { outfit: 'armor', main: 'crimson', acc: 'black', head: 'horns', beard: 'short', brow: 'fierce', weapon: 'broad' },
  강유: { outfit: 'armor', main: 'blue', acc: 'white', head: 'helmet', plume: 'blue', beard: '', weapon: 'dragon' },
  방통: { outfit: 'robe', main: 'brown', acc: 'cloth', head: 'scholar', hc: 'black', beard: 'wild', brow: 'sly', weapon: 'fan' },
  손상향: { female: 1, outfit: 'light', main: 'red', acc: 'pink', head: 'bun', weapon: 'bow' },
  축융: { female: 1, outfit: 'tribal', main: 'orange', acc: 'red', head: 'tribal', skin: 'tan', weapon: 'bow' },
  맹획: { outfit: 'tribal', main: 'brown', acc: 'red', head: 'tribal', skin: 'dark', beard: 'wild', brow: 'fierce', weapon: 'mace' },
  올돌골: { outfit: 'rattan', main: 'wood', acc: 'green', head: 'bandana', hc: 'green', skin: 'dark', brow: 'fierce', weapon: 'mace' },
  타사대왕: { outfit: 'tribal', main: 'purple', acc: 'gold', head: 'tribal', skin: 'tan', beard: 'goatee', brow: 'sly', weapon: 'bow' },
  조조: { outfit: 'armor', main: 'black', acc: 'purple', head: 'crown', beard: 'short', brow: 'sly', weapon: 'sword', cape: 'purple' },
  사마의: { outfit: 'robe', main: 'purple', acc: 'black', head: 'guan', beard: 'goatee', brow: 'sly', weapon: 'fan' },
  하후돈: { outfit: 'armor', main: 'navy', acc: 'black', head: 'helmet', plume: 'black', beard: 'short', brow: 'fierce', extra: 'eyepatch', weapon: 'broad' },
  하후연: { outfit: 'armor', main: 'black', acc: 'red', head: 'helmet', plume: 'red', beard: 'mustache', weapon: 'bow' },
  허저: { outfit: 'armor', main: 'bronze', acc: 'black', head: 'topknot', beard: 'short', brow: 'fierce', weapon: 'broad', hair: 'black' },
  전위: { outfit: 'armor', main: 'black', acc: 'red', head: 'bandana', hc: 'red', beard: 'wild', skin: 'tan', brow: 'fierce', weapon: 'halberd' },
  장료: { outfit: 'armor', main: 'navy', acc: 'blue', head: 'wings', beard: 'short', brow: 'fierce', weapon: 'halberd', cape: 'blue' },
  곽가: { outfit: 'robe', main: 'teal', acc: 'white', head: 'scholar', hc: 'teal', brow: 'calm', weapon: 'scroll' },
  가후: { outfit: 'robe', main: 'black', acc: 'purple', head: 'guan', beard: 'goatee', hair: 'grey', brow: 'sly', weapon: 'fan' },
  순욱: { outfit: 'robe', main: 'blue', acc: 'white', head: 'guan', beard: 'mustache', brow: 'calm', weapon: 'scroll' },
  등애: { outfit: 'light', main: 'brown', acc: 'blue', head: 'bandana', hc: 'navy', beard: 'short', weapon: 'spear', cape: 'brown' },
  손권: { outfit: 'armor', main: 'red', acc: 'gold', head: 'crown', beard: 'short', hair: 'purple', weapon: 'spear', cape: 'red' },
  손책: { outfit: 'armor', main: 'orange', acc: 'red', head: 'headband', hc: 'red', beard: '', brow: 'fierce', weapon: 'broad', cape: 'orange' },
  손견: { outfit: 'armor', main: 'crimson', acc: 'gold', head: 'bandana', hc: 'red', beard: 'short', weapon: 'broad', cape: 'red' },
  주유: { outfit: 'light', main: 'red', acc: 'white', head: 'guan', beard: '', brow: 'calm', weapon: 'sword', cape: 'white' },
  육손: { outfit: 'robe', main: 'teal', acc: 'red', head: 'scholar', hc: 'red', beard: '', brow: 'calm', weapon: 'scroll' },
  노숙: { outfit: 'robe', main: 'brown', acc: 'gold', head: 'guan', beard: 'short', brow: 'calm', weapon: 'scroll' },
  여몽: { outfit: 'armor', main: 'crimson', acc: 'navy', head: 'helmet', plume: 'navy', beard: 'mustache', weapon: 'halberd' },
  감녕: { outfit: 'light', main: 'orange', acc: 'teal', head: 'headband', hc: 'teal', beard: '', brow: 'fierce', weapon: 'halberd', extra: 'bells' },
  태사자: { outfit: 'armor', main: 'blue', acc: 'gold', head: 'helmet', plume: 'gold', beard: 'short', weapon: 'halberd' },
  황개: { outfit: 'armor', main: 'bronze', acc: 'red', head: 'helmet', plume: 'red', beard: 'long', hair: 'white', weapon: 'whip' },
  여포: { outfit: 'armor', main: 'red', acc: 'black', head: 'feather2', beard: '', brow: 'fierce', weapon: 'fangtian', cape: 'black' },
  동탁: { outfit: 'robe', main: 'gold', acc: 'crimson', head: 'crown', beard: 'wild', brow: 'fierce', weapon: 'halberd', fat: 1 },
  원소: { outfit: 'armor', main: 'gold', acc: 'white', head: 'helmet', plume: 'gold', beard: 'mustache', weapon: 'sword', cape: 'gold' },
  원술: { outfit: 'robe', main: 'gold', acc: 'purple', head: 'crown', beard: 'goatee', brow: 'sly', weapon: 'sword', fat: 1 },
  장각: { outfit: 'robe', main: 'yellow', acc: 'brown', head: 'yellow', beard: 'long', brow: 'sly', weapon: 'staff' },
  장보: { outfit: 'robe', main: 'yellow', acc: 'red', head: 'yellow', beard: 'goatee', weapon: 'staff' },
  장량: { outfit: 'light', main: 'yellow', acc: 'brown', head: 'yellow', beard: 'short', brow: 'fierce', weapon: 'broad' },
  화웅: { outfit: 'armor', main: 'black', acc: 'red', head: 'horns', beard: 'wild', brow: 'fierce', weapon: 'broad' },
  안량: { outfit: 'armor', main: 'red', acc: 'gold', head: 'headband', hc: 'red', beard: 'short', brow: 'fierce', weapon: 'spear' },
  문추: { outfit: 'armor', main: 'bronze', acc: 'red', head: 'horns', beard: 'long', brow: 'fierce', weapon: 'spear' },
  공손찬: { outfit: 'armor', main: 'white', acc: 'white', head: 'helmet', plume: 'white', beard: 'short', weapon: 'spear', cape: 'white' },
  초선: { female: 1, outfit: 'robe', main: 'pink', acc: 'gold', head: 'bun', weapon: 'fan' },
};
const STRAT = ['법정', '마량', '손건', '등지', '황권', '장소', '제갈근', '여범', '고옹', '우번', '감택', '보즐', '육적', '허유', '곽도', '전풍', '저수', '심배', '진궁', '이유', '장완', '비의', '동윤', '간옹', '미축', '노식', '순유', '정욱', '서서', '마속', '종회', '제갈각', '육항'];
const LORD = ['유표', '유장', '도겸', '공손도', '원담', '조상', '조진', '조휴', '하후무'];
const OLD = ['엄안', '정보', '한당', '노식', '황보숭', '장소', '한수', '마등', '도겸', '유표', '정욱', '황권', '전풍'];
const TRIBE = ['축융', '맹획', '올돌골', '타사대왕'];

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (R, a) => a[Math.floor(R() * a.length)];

function traits(card) {
  const R = rng(hash(card.name)), pal = FPAL[card.faction];
  const strat = card.row.includes('tactic') || STRAT.includes(card.name), lord = LORD.includes(card.name);
  const main = pick(R, pal); let acc = pick(R, pal); if (acc === main) acc = pick(R, ['gold', 'white', 'red', 'black']);
  const t = { main, acc, skin: 'n', hair: OLD.includes(card.name) ? pick(R, ['white', 'grey']) : pick(R, ['black', 'black', 'brown']),
    brow: pick(R, ['calm', 'fierce', 'calm', 'sly']), beard: pick(R, ['', '', 'goatee', 'short', 'mustache', 'long']), plume: pick(R, ['red', acc, main, 'white']),
    hc: acc, metal: card.tier === 'S' ? 'gold' : card.tier === 'A' ? 'steel' : 'bronze', pauld: pick(R, ['round', 'layer', 'spike']), seed: R };
  const TW = { 1: 'spear', 2: 'halberd', 3: pick(R, ['sword', 'broad']), 4: 'crossbow', 5: 'spear', 6: 'bow' }[card.troop];
  if (strat || lord) { // 책략 열 카드만 부채·죽간, 나머지는 병종 무기(병종 가독성)
    Object.assign(t, { outfit: 'robe', head: lord ? pick(R, ['guan', 'crown']) : pick(R, ['scholar', 'guan', 'scholar']), weapon: card.row.includes('tactic') ? pick(R, ['fan', 'scroll', 'fan']) : TW });
  } else {
    const light = card.tier === 'B' && R() < .5;
    Object.assign(t, { outfit: light ? 'light' : 'armor', head: pick(R, ['helmet', 'helmet', 'wings', 'crest', 'headband', 'topknot', 'bandana']),
      weapon: TW, cape: card.tier === 'S' ? acc : '' });
  }
  if (TRIBE.includes(card.name)) t.skin = 'tan';
  if (t.hair === 'white' && t.beard === '') t.beard = 'long';
  Object.assign(t, OV[card.name] || {});
  if (t.female) t.beard = '';
  return t;
}

// ---------- 그리기 도구 ----------
function P(g) { return (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }; }
// 음영 타원: 왼쪽 위 광원
function ell(p, cx, cy, rx, ry, rp, clip) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, d = nx * nx + ny * ny; if (d > 1) continue; if (clip && !clip(x, y)) continue;
    const l = -nx * .55 - ny * .75 + (1 - d) * .35; p(x, y, rp[l > .55 ? 3 : l > .05 ? 2 : l > -.45 ? 1 : 0]);
  }
}
// 사다리꼴 몸통(위 너비 w0 → 아래 w1), 세로 음영
function trap(p, cx, y0, y1, w0, w1, rp, f) {
  for (let y = y0; y <= y1; y++) { const k = (y - y0) / Math.max(1, y1 - y0), hw = (w0 + (w1 - w0) * k) / 2;
    for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) { const u = (x - cx) / hw; p(x, y, f ? f(x, y, u, k) : rp[u < -.55 ? 2 : u > .5 ? 0 : 1]); } }
}
function line(p, x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) p(x0 + (x1 - x0) * i / n - (t >> 1), y0 + (y1 - y0) * i / n - (t >> 1), c, t, t); }
// 투명 픽셀 중 이웃이 있는 곳을 이웃색의 어두운 버전으로 칠함(색 윤곽선)
function outline(c) { const w = c.width, h = c.height, g = c.getContext('2d'), d = g.getImageData(0, 0, w, h), o = new Uint8ClampedArray(d.data), A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d.data[(y * w + x) * 4 + 3] > 40;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!A(x, y)) { let k = -1; for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) if (A(x + dx, y + dy)) { k = ((y + dy) * w + x + dx) * 4; break; }
    if (k >= 0) { const i = (y * w + x) * 4; o[i] = d.data[k] * .3 | 0; o[i + 1] = d.data[k + 1] * .24 | 0; o[i + 2] = d.data[k + 2] * .3 | 0; o[i + 3] = 255; } }
  g.putImageData(new ImageData(o, w, h), 0, 0); }

// ---------- 무기 ----------
const WX = 66; // 오른손 위치
function weapon(p, t, front) {
  const W = t.weapon, M = RP[t.metal], wd = RP.wood, st = RP.steel, sv = RP.white;
  const shaft = (x, y0, y1, rp = wd) => { for (let y = y0; y <= y1; y++) { p(x, y, rp[1]); p(x + 1, y, rp[2]); p(x + 2, y, rp[0]); } };
  const tassel = (x, y, c) => { for (let i = 0; i < 6; i++) { p(x - 1 + (i % 3), y + i, c[i % 2 ? 1 : 2]); p(x + 2, y + i, c[0]); } };
  if (front) { // 앞에 드는 것들
    if (W === 'fan') { const cx = 20, cy = 64; for (let a = -1.25; a <= 1.25; a += .045) for (let r = 4; r < 15; r++) { const x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r; p(x, y, r > 13 ? RP.white[0] : (Math.round(a * 9) % 2 ? RP.white[2] : RP.white[3])); }
      for (let i = 0; i < 9; i++) p(cx - 1, cy + i, wd[i % 2 ? 1 : 2], 3, 1); p(cx - 1, cy - 2, RP[t.acc][2], 3, 3); hand(p, t, cx - 3, cy + 6); }
    if (W === 'scroll') { const x = 14, y = 66; for (let i = 0; i < 14; i++) p(x + i, y, i % 3 ? RP.cloth[2] : RP.cloth[1], 1, 8); p(x - 2, y - 1, wd[1], 3, 10); p(x + 14, y - 1, wd[1], 3, 10); p(x + 3, y + 3, '#3a2a1a', 8, 1); hand(p, t, x + 5, y + 6); }
    if (W === 'crossbow') { for (let x = 42; x < 74; x++) { p(x, 74, wd[2]); p(x, 75, wd[1]); p(x, 76, wd[0]); } for (let y = 64; y < 87; y++) { const dx = Math.abs(y - 75) * .25; p(46 + dx, y, M[2], 2, 1); }
      line(p, 47, 64, 72, 75, '#e8e0c8'); line(p, 47, 86, 72, 75, '#e8e0c8'); p(70, 72, st[3], 4, 2); hand(p, t, 58, 76); }
    return;
  }
  if (['spear', 'dragon', 'serpent', 'halberd', 'fangtian', 'crescent', 'staff', 'mace', 'whip'].includes(W)) {
    const top = W === 'crescent' || W === 'fangtian' ? 14 : 6;
    shaft(WX, top, 91, W === 'dragon' ? sv : W === 'whip' ? st : wd);
    if (W === 'spear' || W === 'halberd' || W === 'dragon') { for (let y = 0; y < 12; y++) { const hw = y < 7 ? y * .45 : (12 - y) * .7; for (let x = -hw; x <= hw; x++) p(WX + 1 + x, top - 6 + y, x < 0 ? st[3] : st[1]); } tassel(WX, top + 6, W === 'dragon' ? RP.blue : RP.red); }
    if (W === 'halberd') for (let i = 0; i < 7; i++) p(WX + 3, top + 2 + i, st[2], 4 - Math.abs(i - 3), 1);
    if (W === 'serpent') { for (let y = 0; y < 16; y++) p(WX + Math.round(Math.sin(y * .8) * 1.5), top - 10 + y, y < 3 ? st[3] : st[2], 3, 1); tassel(WX, top + 6, RP.red); }
    if (W === 'fangtian') { for (let y = 0; y < 12; y++) p(WX + 1, top - 10 + y, st[3], 1, 1); for (let i = 0; i < 9; i++) { const k = Math.sin(i / 8 * Math.PI) * 4; p(WX - 2 - k, top - 2 + i, st[2], 2, 1); p(WX + 3 + k, top - 2 + i, st[1], 2, 1); } tassel(WX, top + 8, RP.red); }
    if (W === 'crescent') { for (let i = 0; i < 22; i++) { const a = -1.2 + i * .11, x = WX + 4 + Math.cos(a) * 9, y = top + 2 + Math.sin(a) * 11; for (let k = 0; k < 4 - (i < 3 || i > 18 ? 2 : 0); k++) p(x - k, y, k ? st[1] : st[3]); }
      for (let i = 0; i < 8; i++) p(WX - 2 + (i % 3), top - 6 + i, RP.green[2]); for (let i = 0; i < 5; i++) p(WX + 1, top - 8 + i, M[2]); }
    if (W === 'staff') { for (let a = 0; a < 6.3; a += .3) p(WX + 1 + Math.cos(a) * 4, top - 2 + Math.sin(a) * 4, M[2]); for (let i = 0; i < 3; i++) p(WX - 3 + i * 4, top + 2, M[3], 2, 2); }
    if (W === 'mace') { ell(p, WX + 1, top + 2, 5, 7, wd); for (let i = 0; i < 6; i++) p(WX - 4 + (i % 2) * 10, top - 3 + i * 2, st[3], 1, 1); }
    if (W === 'whip') for (let y = top; y < 60; y += 4) p(WX - 1, y, st[0], 5, 1);
    hand(p, t, WX - 1, 70);
  }
  if (W === 'sword' || W === 'broad' || W === 'twin') {
    const bw = W === 'broad' ? 5 : 3, x = WX - 1;
    for (let y = 18; y < 64; y++) for (let k = 0; k < bw; k++) p(x + k, y, k === 0 ? st[3] : k === bw - 1 ? st[0] : st[2]);
    for (let k = 0; k < bw - 2; k++) p(x + 1 + k, 15, st[2], 1, 3); p(x - 3, 64, M[2], bw + 6, 2); p(x, 66, RP.brown[1], bw, 8); p(x + (bw >> 1), 74, M[3], 1, 2);
    hand(p, t, WX - 2, 67);
    if (W === 'twin') { const x2 = 12; for (let y = 22; y < 66; y++) for (let k = 0; k < 3; k++) p(x2 + k, y, k === 0 ? st[3] : k === 2 ? st[0] : st[2]); p(x2 - 3, 66, M[2], 9, 2); p(x2, 68, RP.brown[1], 3, 8); hand(p, t, x2 - 1, 69); }
  }
  if (W === 'bow') { for (let y = 18; y < 92; y++) { const k = (y - 55) / 37, x = 70 - Math.round((1 - k * k) * 7); p(x, y, wd[2], 2, 1); p(x + 2, y, wd[0]); } line(p, 70, 18, 70, 91, '#efe8d0'); p(62, 52, RP[t.acc][1], 3, 6); hand(p, t, 61, 56); }
}
function hand(p, t, x, y) { const s = SKIN[t.skin]; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if (!((i === 0 || i === 5) && (j === 0 || j === 5))) p(x + i, y + j, s[i < 2 && j < 3 ? 2 : j > 3 ? 0 : 1]); p(x + 1, y + 1, s[3]); }

// ---------- 몸 ----------
function body(p, t) {
  const m = RP[t.main], a = RP[t.acc], M = RP[t.metal], fat = t.fat ? 6 : 0, cx = 40;
  if (t.cape) { const c = RP[t.cape]; trap(p, cx, 58, 91, 44 + fat, 64 + fat, c, (x, y, u) => c[Math.abs(u) > .85 ? 0 : (x + y) % 7 === 0 ? 2 : 1]); }
  // 몸통
  const look = { armor: (x, y, u, k) => { const row = (y - 58) % 4; return row === 0 ? m[0] : u < -.5 ? m[2] : u > .45 ? m[0] : (row === 1 && (x + ((y >> 2) % 2) * 2) % 4 === 0) ? m[3] : m[1]; },
    robe: (x, y, u) => (u < -.6 ? m[2] : u > .5 ? m[0] : m[1]),
    light: (x, y, u) => (Math.abs(u) < .42 ? RP.brown[u < 0 ? 2 : 1] : u < -.6 ? m[2] : u > .5 ? m[0] : m[1]),
    tribal: (x, y, u) => (y < 72 ? SKIN[t.skin][u < -.4 ? 2 : u > .5 ? 0 : 1] : (x + y) % 6 < 2 ? a[1] : m[1]),
    rattan: (x, y, u) => ((x % 4 === 0 || y % 4 === 0) ? m[0] : u < -.5 ? m[3] : m[2]) };
  trap(p, cx, 56, 91, 30 + fat, 50 + fat, m, look[t.outfit] || look.armor);
  if (t.outfit === 'robe') { // 교령(엇갈린 깃) + 넓은 소매 + 허리띠
    for (let y = 56; y < 84; y++) { const k = y - 56; p(cx - 9 + k * .6, y, a[2], 3, 1); if (k < 16) p(cx + 6 - k * .5, y, a[1], 3, 1); }
    trap(p, 18 - fat / 2, 64, 91, 10, 18, m); trap(p, 62 + fat / 2, 64, 91, 10, 18, m);
    for (let y = 84; y < 88; y++) p(cx - 16 - fat / 2, y, y === 84 ? a[3] : a[1], 32 + fat, 1); p(cx - 2, 85, M[2], 4, 2);
    p(18 - fat / 2 - 4, 88, a[1], 9, 3); p(62 + fat / 2 - 5, 88, a[1], 9, 3);
  } else if (t.outfit === 'tribal') {
    for (let i = 0; i < 5; i++) ell(p, 26 + i * 7, 62 + (i % 2) * 2, 2, 3, ['#c8c0a8', '#e8e0c8', '#fff8e8', '#ffffff']); // 뼈·이빨 목걸이
    for (let y = 72; y < 92; y++) p(cx - 18, y, a[1], 36, 1);
    ell(p, 18, 64, 8, 7, SKIN[t.skin]); ell(p, 62, 64, 8, 7, SKIN[t.skin]);
  } else {
    // 깃 + 호심경 + 견갑 + 허리띠
    for (let y = 55; y < 61; y++) p(cx - 7 + (y - 55), y, a[1], 14 - (y - 55) * 2, 1);
    if (t.outfit === 'armor') { ell(p, cx, 70, 5, 5, M); p(cx - 1, 68, M[3], 2, 1); }
    const pd = (x, flip) => { const c = t.outfit === 'light' ? RP.brown : m;
      if (t.pauld === 'layer') for (let i = 0; i < 3; i++) ell(p, x, 61 + i * 4, 10 - i, 4, i === 1 ? a : c);
      else ell(p, x, 63, 10, 8, c);
      if (t.pauld === 'spike') for (let i = 0; i < 3; i++) p(x + (flip ? 4 : -6) + i * (flip ? -2 : 2), 54 + i, M[2], 2, 3);
      for (let i = -8; i <= 8; i++) p(x + i, 70 - Math.abs(i) * .25, M[2]); };
    pd(18 - fat / 2, 0); pd(62 + fat / 2, 1);
    for (let y = 84; y < 89; y++) p(cx - 17 - fat / 2, y, y === 84 ? RP.brown[3] : RP.brown[1], 34 + fat, 1); p(cx - 3, 84, M[2], 6, 5); p(cx - 1, 85, M[3], 2, 2);
  }
  if (t.extra === 'bells') for (let i = 0; i < 4; i++) { ell(p, 30 + i * 6, 88, 2, 2, RP.gold); }
}

// ---------- 머리 ----------
function head(p, t) {
  const s = SKIN[t.skin], h = HAIR[t.hair] || HAIR.black, cx = 40, cy = 38, hc = RP[t.hc] || RP.navy, a = RP[t.acc], M = RP[t.metal];
  // 뒷머리
  if (t.female) { ell(p, cx, 36, 18, 15, h); for (const sx of [22, 52]) for (let y = 38; y < 66; y++) p(sx + (sx < 40 ? -(y - 38) * .08 : (y - 38) * .08), y, h[y % 5 ? 1 : 2], 6, 1); }
  else if (t.head !== 'helmet' && t.head !== 'lion' && t.head !== 'wings' && t.head !== 'horns') ell(p, cx, 35, 17.5, 15, h);
  // 목, 귀, 얼굴
  p(cx - 4, 50, s[0], 8, 6);
  ell(p, 23.5, 41, 2.5, 3.5, s); ell(p, 56.5, 41, 2.5, 3.5, s);
  ell(p, cx, 39, 15.5, 13.5, s);
  // 눈썹·눈(점)·볼·입
  const ey = 42, bc = t.hair === 'white' ? HAIR.white[1] : h[0];
  const brow = (x, d) => { const dy = t.brow === 'fierce' ? [d ? 0 : 2, 1, d ? 2 : 0] : t.brow === 'sly' ? [d ? 1 : 0, 0, d ? 0 : 1] : [1, 0, 1]; for (let i = 0; i < 3; i++) p(x + i * 2, ey - 6 + dy[i], bc, 2, 1); };
  brow(31, 0); brow(44, 1);
  if (t.extra === 'eyepatch') { p(31, ey - 1, '#14101a', 6, 5); line(p, 25, ey - 6, 56, ey - 3, '#14101a'); } else { p(32, ey, '#14101a', 3, 3); p(32, ey, '#ffffff'); }
  p(45, ey, '#14101a', 3, 3); p(45, ey, '#ffffff');
  if (t.female) { p(31, ey - 1, '#14101a', 1, 1); p(48, ey - 1, '#14101a', 1, 1); }
  p(29, ey + 4, t.skin === 'n' ? '#f4a0a0' : s[1], 3, 1); p(48, ey + 4, t.skin === 'n' ? '#f4a0a0' : s[1], 3, 1);
  p(39, ey + 6, s[0], 3, 1);
  // 수염
  const bd = t.beard, B = t.hair === 'white' || t.hair === 'grey' ? HAIR[t.hair] : (t.hair === 'purple' ? HAIR.purple : h);
  if (bd === 'mustache' || bd === 'long' || bd === 'goatee' || bd === 'short') { for (let i = 0; i < 5; i++) { p(37 - i, ey + 5 + (i > 2 ? 1 : 0), B[1]); p(43 + i, ey + 5 + (i > 2 ? 1 : 0), B[1]); } }
  if (bd === 'goatee') for (let y = 0; y < 9; y++) p(cx - 1 - (y < 5 ? 1 : 0), ey + 8 + y, B[y % 3 ? 1 : 2], y < 5 ? 4 : 2, 1);
  if (bd === 'short') { for (let y = 0; y < 6; y++) { const hw = 10 - y * 1.4; p(cx - hw, ey + 7 + y, B[y < 2 ? 2 : 1], hw * 2, 1); } p(cx - 2, ey + 7, s[1], 4, 1); }
  if (bd === 'long') { for (let y = 0; y < 26; y++) { const hw = y < 4 ? 9 + y : Math.max(2, 12 - (y - 4) * .45); for (let x = -hw; x < hw; x++) p(cx + x, ey + 8 + y, B[(x + y) % 5 === 0 ? 3 : x < -hw / 2 ? 2 : x > hw / 2 ? 0 : 1]); } p(cx - 2, ey + 7, s[1], 4, 2); }
  if (bd === 'wild') { for (let y = 0; y < 14; y++) { const hw = 15 - y * .7; for (let x = -hw; x < hw; x++) if (y > 2 || Math.abs(x) > 5) p(cx + x, ey + 2 + y, B[(x * 3 + y) % 4 === 0 ? 2 : (x + y) % 3 ? 1 : 0]); }
    for (let i = 0; i < 9; i++) p(cx - 14 + i * 3.5, ey + 16 + (i % 2) * 2, B[0], 2, 3); p(37, ey + 5, s[0], 6, 2); }
  // 머리 장식
  const H = t.head, front = () => { for (let x = 25; x < 56; x++) { const yy = 30 + ((x * 7) % 5 < 2 ? 2 : 0) + (x < 29 || x > 51 ? 4 : 0); for (let y = 24; y < yy; y++) p(x, y, h[y < 27 ? 2 : 1]); } };
  if (H === 'helmet' || H === 'wings' || H === 'crest' || H === 'lion' || H === 'horns') {
    const hm = t.outfit === 'light' ? RP.brown : RP[t.main] === RP.white ? RP.steel : M;
    for (let x = 23; x < 58; x++) for (let y = 27; y < 46; y++) if ((x < 27 || x > 53) && y > 30) p(x, y, hm[x < 27 ? 2 : 0]); // 볼가리개
    ell(p, cx, 30, 18.5, 14, hm, (x, y) => y < 32);
    for (let x = 21; x < 60; x++) { p(x, 31, a[2]); p(x, 32, a[1]); p(x, 33, a[0]); }
    p(cx - 2, 26, a[2], 4, 5); p(cx - 1, 27, M[3], 2, 2);
    if (H === 'helmet') { for (let i = 0; i < 6; i++) p(cx - 1, 12 + i, hm[2], 2, 1); const pc = RP[t.plume] || RP.red; for (let i = 0; i < 14; i++) for (let k = 0; k < 5; k++) p(cx + 1 + i * .9 - k * .3, 10 + i * .4 + k, pc[k < 2 ? 2 : k < 4 ? 1 : 0]); }
    if (H === 'crest') for (let i = 0; i < 12; i++) p(cx - 1, 6 + i, i < 2 ? a[3] : a[1 + (i % 2)], 3, 1);
    if (H === 'wings') for (const d of [-1, 1]) for (let i = 0; i < 10; i++) p(cx + d * (12 + i) - (d < 0 ? 2 : 0), 22 - i * 1.2, i > 6 ? M[3] : M[2], 2, 3);
    if (H === 'horns') for (const d of [-1, 1]) for (let i = 0; i < 11; i++) p(cx + d * (14 + Math.sin(i / 10 * 1.6) * 6) - 1, 26 - i * 1.6, i > 7 ? '#fff4d8' : '#d8c8a0', 3 - (i > 7 ? 1 : 0), 2);
    if (H === 'lion') { for (let a2 = 0; a2 < 6.3; a2 += .22) { const r = 20 + (Math.round(a2 * 5) % 2) * 2; if (Math.sin(a2) < .55) p(cx + Math.cos(a2) * r - 1, 33 + Math.sin(a2) * r * .9 - 1, M[(Math.round(a2 * 5) % 2) ? 2 : 1], 3, 3); }
      ell(p, cx, 21, 7, 5, M); p(cx - 4, 20, '#14101a', 2, 2); p(cx + 2, 20, '#14101a', 2, 2); p(cx - 2, 24, RP.red[1], 4, 1); }
  } else if (H === 'feather2') {
    front(); for (let x = 22; x < 59; x++) { p(x, 27, M[3]); p(x, 28, M[2]); p(x, 29, M[1]); } ell(p, cx, 26, 5, 4, RP.gold);
    for (const d of [-1, 1]) for (let i = 0; i < 34; i++) { const x = cx + d * (3 + i * .55 + Math.sin(i / 33 * 3) * 4), y = 24 - i * .7; p(x, y, i % 4 < 2 ? RP.red[2] : RP.gold[2], 2, 2); p(x + d, y + 1, RP.red[0]); }
  } else if (H === 'guan' || H === 'crown') {
    front(); ell(p, cx, 22, 6, 5, h);
    const c = H === 'crown' ? RP.gold : hc; for (let y = 14; y < 24; y++) p(cx - 7, y, c[y < 16 ? 3 : y % 3 ? 1 : 2], 14, 1); p(cx - 9, 22, c[0], 18, 2);
    if (H === 'crown') { for (const dx of [-6, -1, 4]) p(cx + dx, 10, RP.gold[2], 2, 4); p(cx - 1, 17, RP.red[2], 2, 2); for (let i = 0; i < 6; i++) { p(cx - 9, 16 + i * 2, RP.gold[2], 1, 1); p(cx + 8, 16 + i * 2, RP.gold[2], 1, 1); } }
    else { line(p, cx - 12, 20, cx + 12, 20, M[2]); p(cx + 12, 20, M[3], 2, 2); }
  } else if (H === 'scholar') {
    ell(p, cx, 26, 18, 11, hc, (x, y) => y < 30); for (let x = 22; x < 59; x++) p(x, 29, hc[0], 1, 2); front();
    for (let x = 22; x < 59; x++) p(x, 26, hc[x < 30 ? 2 : 1], 1, 4);
    for (let i = 0; i < 12; i++) { p(58 + i * .6, 30 + i, hc[1], 2, 1); p(60 + i * .5, 30 + i, hc[0], 1, 1); }
  } else if (H === 'headband' || H === 'bandana' || H === 'yellow') {
    front(); const c = H === 'yellow' ? RP.yellow : hc;
    if (H === 'headband') { for (let x = 23; x < 58; x++) { p(x, 28, c[2]); p(x, 29, c[1]); p(x, 30, c[0]); } p(cx - 3, 27, M[3], 6, 4); }
    else { ell(p, cx, 26, 18, 10, c, (x, y) => y < 31); for (let x = 22; x < 59; x++) p(x, 30, c[0], 1, 2); }
    for (let i = 0; i < 12; i++) { p(57 + i, 30 + i * .5 + Math.sin(i * .7), c[1], 2, 2); p(57 + i, 33 + i * .7, c[2], 2, 1); }
  } else if (H === 'topknot') { front(); ell(p, cx, 20, 6, 5, h); for (let x = cx - 5; x < cx + 6; x++) p(x, 23, a[1], 1, 2); }
  else if (H === 'bun') { front(); ell(p, 27, 22, 6, 6, h); ell(p, 53, 22, 6, 6, h); for (let i = 0; i < 9; i++) p(50 + i, 15 + i * .4, M[2]); ell(p, 59, 19, 2, 2, RP[t.acc]); for (let i = 0; i < 4; i++) p(cx - 3 + i * 2, 27, RP.pink[2]); }
  else if (H === 'tribal') { front(); for (let x = 23; x < 58; x++) { p(x, 26, a[2]); p(x, 27, a[1]); p(x, 28, a[0]); }
    for (let i = 0; i < 7; i++) { const x = 25 + i * 5, c = [RP.red, RP.gold, RP.green, RP.blue][i % 4]; for (let k = 0; k < 13 - Math.abs(i - 3) * 2; k++) p(x + (i - 3) * k * .12, 25 - k, c[k < 2 ? 0 : k > 9 ? 3 : 2], 2, 1); }
    p(cx - 2, 26, '#fff4d8', 4, 3); }
  else front();
}

window.drawPortrait = function (card) {
  const t = traits(card), c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const g = c.getContext('2d'), p = P(g);
  body(p, t);
  weapon(p, t, false);
  weapon(p, t, true);
  head(p, t);
  outline(c);
  return c;
};
window.portraitTraits = traits;
})();

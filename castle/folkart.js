// 주민 모형: 바닥 7x7, 높이 14. 얼굴은 +y, 발은 가운데(3,3) z=0. FOLKART.종류(동작, 장면, 색) → VOX.Model
// 동작: walk 4장(선, 왼발, 선, 오른발) · stand 1장 · work 2장 · carry 4장. guard의 색 = 나라 0위 1촉 2오 3군웅
const FOLKART = (() => {
  const { Model } = VOX, SK = '#efbf92', SKD = '#d09a6c', HR = '#2c1c14', WH = '#e8e2d4', WD = '#8a5a30', WDD = '#5c3819', ST = '#cfd6e0', SHOE = '#3a2618', SACK = '#dcbf84', RED = '#c8402c', GOLD = '#e8b040';
  const pick = (a, c) => a[((c | 0) % a.length + a.length) % a.length];
  const NAT = [['#3f68b8', '#26406a'], ['#3b9450', '#1e4a2a'], ['#cc4a34', '#6e1f14'], ['#d2a02c', '#6a4c10']];
  // o: top 옷, low 아랫도리, belt 띠, hair, long 긴 치마, robe 발목까지
  function body(a, f, o) {
    const m = new Model(7, 7, 14), k = o.kid ? 1 : 0, step = a === 'walk' || a === 'carry' ? [0, 1, 0, -1][f & 3] : 0, up = step ? 0 : 0, L = k ? 2 : 3, B = k ? 2 : 4, z = L + up, p = (x, y, q, c) => m.set(x, y, q, c);
    // 다리
    for (let q = 0; q < L; q++) { const s = q === 0 ? step : q === 1 && step && !k ? 0 : 0, c = q === 0 ? SHOE : o.low; if (!o.skirt || q === 0) { p(2, 3 + s, q, c); p(4, 3 - s, q, c); if (!k) { p(2, 3, q === 0 && s ? 1 : q, q === 0 && s ? o.low : c); p(4, 3, q === 0 && s ? 1 : q, q === 0 && s ? o.low : c); } } }
    if (o.skirt) { m.box(2, 2, 1, 3, 3, L - 1, (i, j) => i === 1 && j === 2 ? o.belt : o.low); if (step) { p(step > 0 ? 2 : 4, 4, 0, SHOE); p(step > 0 ? 4 : 2, 2, 0, SHOE); } if (!k) { p(1, 3, 1, o.low); p(5, 3, 1, o.low); } }
    // 몸
    m.box(2, 2, z, 3, 2 + (k ? 0 : 1), B, (i, j, q) => q === 0 ? o.belt : i === 1 && j === (k ? 1 : 2) && q === B - 1 ? (o.neck || SK) : o.top);
    // 팔: 걷기는 다리와 반대로 흔듦
    const arm = (x, s, c = o.top) => { if (k) { p(x, 3 + s, z, SK); p(x, 3, z + 1, c); return; } p(x, 3, z + 3, c); p(x, 3, z + 2, c); p(x, 3 + s, z + 1, c); p(x, 3 + s, z, SK); };
    const lift = x => { p(x, 3, z + B - 1, o.top); p(x, 4, z + B - 1, o.top); p(x, 5, z + B, SK); }, fwd = x => { p(x, 3, z + B - 1, o.top); p(x, 4, z + B - 2, o.top); p(x, 5, z + B - 2, SK); };
    if (a === 'work') { (f & 1 ? fwd : lift)(1); (f & 1 ? fwd : lift)(5); } else if (a === 'carry' && !o.pole) { lift(5); arm(1, -step); } else { arm(1, -step); arm(5, o.hold ? 0 : step); }
    // 머리
    const h = z + B, hair = o.hair || HR; m.box(2, 2, h, 3, 3, 3, (i, j, q) => j === 0 || q === 2 ? hair : q === 0 && j === 1 ? SKD : SK);
    m.H = h; m.z = z; m.B = B; m.step = step; return m;
  }
  const sack = (m, c = SACK) => m.box(4, 1, m.H - 1, 3, 3, 3, (i, j, q) => q === 2 && i === 1 && j === 1 ? RED : c);
  const tool = (m, f, head) => { // 자루가 앞으로 뻗음: 0 치켜듦, 1 내려침
    if (f & 1) { for (let q = 0; q < 3; q++) m.set(5, 5, m.z + 2 - q, WD); m.set(5, 6, m.z - 1, head); m.set(5, 6, m.z, head); m.set(4, 6, m.z - 1, head); } else { for (let q = 0; q < 5; q++) m.set(5, 5 - (q >> 1), m.H + 1 + q, WD); m.set(5, 2, m.H + 5, head); m.set(5, 2, m.H + 4, head); } };
  const K = {
    man(a, f, c) { const m = body(a, f, { top: pick(['#4f7ba6', '#a86a3c', '#6c8a4c'], c), low: '#6d5a44', belt: '#e6d6b0' }), h = m.H; m.box(3, 2, h + 3, 1, 2, 2, HR); m.set(3, 2, h + 3, RED); if (a === 'work') tool(m, f, '#7f8794'); if (a === 'carry') sack(m); return m; },
    woman(a, f, c) { const k = pick([['#e08a9c', '#b8506c'], ['#7cc0b0', '#38807a'], ['#e6b04c', '#a85a38']], c), m = body(a, f, { top: k[0], low: k[1], belt: '#fbf0d8', skirt: 1, neck: '#fbf0d8' }), h = m.H; m.box(2, 2, h + 3, 1, 1, 1, HR); m.box(4, 2, h + 3, 1, 1, 1, HR); m.set(3, 2, h + 3, GOLD); if (a === 'work') m.box(2, 5, m.z + (f & 1), 3, 2, 2, '#c9a566'); if (a === 'carry') m.box(2, 1, h + 3, 3, 4, 2, (i, j, q) => q ? pick(['#d8402a', '#7ab04a', '#ffd84a'], i + j) : '#a87c3c'); return m; },
    kid(a, f, c) { const m = body(a, f, { kid: 1, top: pick(['#e86a4c', '#58a8d8', '#f0c040'], c), low: '#7a5a3c', belt: '#fff0d0' }), h = m.H; m.set(2, 3, h + 3, HR); m.set(4, 3, h + 3, HR); if (a === 'work') { m.set(3, 6, m.z + 1 + (f & 1) * 3, RED); m.set(3, 5, m.z + 1 + (f & 1) * 3, GOLD); } if (a === 'carry') m.box(2, 5, m.z, 3, 2, 2, SACK); return m; },
    elder(a, f, c) { const m = body(a, f, { top: pick(['#8a7ea6', '#8c8676', '#5f8a88'], c), low: pick(['#6a6086', '#6c6658', '#446866'], c), belt: '#d8c8a0', skirt: 1, hair: WH, hold: 1 }), h = m.H; m.set(3, 5, h, WH); m.set(3, 5, h - 1, WH); m.set(3, 4, h, WH); m.set(3, 3, h + 3, WH); if (a !== 'carry') { m.box(5, 5, 0, 1, 1, m.z + 5, WD); m.set(5, 4, m.z + 2, SK); if (a === 'work' && f & 1) m.set(5, 5, 0, null); } else sack(m); return m; },
    porter(a, f, c) { const m = body(a, f, { top: pick(['#c98a4c', '#7c8f58', '#9a6a5c'], c), low: '#5c4a38', belt: '#e6d6b0', pole: 1 }), h = m.H; m.box(2, 2, h + 2, 3, 3, 1, '#e8e0cc'); m.set(3, 1, h + 1, '#e8e0cc');
      if (a === 'carry') { const b = m.step ? 1 : 0; for (let y = 0; y < 7; y++) m.set(5, y, h, y === 0 || y === 6 ? WDD : WD); for (const y of [0, 5]) { m.box(4, y, m.z - 1 + b, 3, 2, 3, (i, j, q) => q === 2 ? pick(['#d8402a', '#e8c04a', '#7ab04a'], c) : '#a87c3c'); m.set(5, y ? 6 : 0, m.z + 2 + b, WDD); } } if (a === 'work') m.box(2, 5, f & 1 ? 0 : m.z + 2, 3, 2, 3, (i, j, q) => q === 1 ? WD : '#b07c46'); return m; },
    farmer(a, f, c) { const m = body(a, f, { top: pick(['#d8c08c', '#8aa860', '#7f9cb0'], c), low: '#6a5236', belt: '#8a5a30' }), h = m.H; for (let x = 0; x < 7; x++) for (let y = 0; y < 7; y++) { const r = Math.abs(x - 3) + Math.abs(y - 3); if (r < 4 && Math.max(Math.abs(x - 3), Math.abs(y - 3)) < 3) m.set(x, y, h + 2, r === 3 ? '#d8ac50' : '#ecca6c'); } m.box(2, 2, h + 3, 3, 3, 1, '#e0b850'); m.set(3, 3, h + 4, '#c89a40'); if (a === 'work') tool(m, f, '#7f8794'); if (a === 'carry') m.box(3, 0, m.z + 1, 3, 2, 5, (i, j, q) => q === 2 ? WD : '#e6c458'); return m; },
    guard(a, f, c) { const n = pick(NAT, c), m = body(a, f, { top: '#8b93a2', low: n[1], belt: n[0], neck: n[0], hold: 1 }), h = m.H; m.box(2, 2, h + 2, 3, 3, 1, '#a9b1be'); m.box(2, 2, h + 1, 3, 1, 1, '#8b93a2'); m.set(3, 3, h + 3, n[0]); m.set(3, 2, h + 3, n[0]); m.set(3, 2, h + 4, n[0]); m.box(2, 1, m.z, 3, 1, 4, n[0]);
      if (a === 'work') { const s = f & 1; for (let y = s ? 2 : 0; y < 7; y++) m.set(5, y, m.z + 3, WDD); m.set(5, 6, m.z + 3, ST); if (s) m.set(5, 5, m.z + 3, ST); } else { for (let q = 0; q < 14; q++) m.set(5, 5, q, q > 11 ? ST : q === 11 ? n[0] : WDD); m.set(5, 4, m.z + 1, SK); } if (a === 'carry') m.box(1, 5, m.z - 1, 3, 1, 4, (i, j, q) => i === 1 && q === 2 ? GOLD : n[0]); return m; },
    merchant(a, f, c) { const k = pick([['#7a4a94', '#4e2c66'], ['#b04a34', '#7c2c1e'], ['#2f7a80', '#1e5058']], c), m = body(a, f, { top: k[0], low: k[1], belt: GOLD, skirt: 1, neck: '#fbf0d8' }), h = m.H; m.box(2, 2, h + 2, 3, 3, 1, '#241a20'); m.box(3, 2, h + 3, 1, 2, 1, '#241a20'); m.set(3, 4, h + 2, GOLD); m.set(3, 5, h, HR); if (a === 'work') { m.set(5, 5, m.z + 3 + (f & 1), GOLD); m.box(1, 5, m.z + 1, 2, 2, 1, '#f4ecd4'); } if (a === 'carry') m.box(2, 0, m.z, 3, 2, 5, (i, j, q) => q % 2 ? '#c9a566' : i === 1 ? GOLD : WD); return m; },
    // 짐승: 같은 부름. walk 4장, stand, work(개 앉음 / 닭 쪼기)
    dog(a, f, c) { const m = new Model(7, 7, 14), k = pick(['#c98a4c', '#efe4d0', '#4c3a30'], c), s = a === 'walk' ? [0, 1, 0, -1][f & 3] : 0; for (const [x, y, d] of [[2, 1, s], [4, 1, -s], [2, 4, -s], [4, 4, s]]) { m.set(x, y + d, 0, k); m.set(x, y, 1, k); } m.box(2, 1, 2, 3, 4, 2, k); m.box(2, 4, 3, 3, 2, 3, k); m.set(3, 6, 3, '#f4e6d0'); m.set(3, 6, 4, HR); m.set(2, 4, 6, HR); m.set(4, 4, 6, HR); m.set(3, 0, 4, k); m.set(3, 0, 5 - (f & 1), k); return m; },
    hen(a, f, c) { const m = new Model(7, 7, 14), k = pick(['#f4ecdc', '#c8743c', '#6a4a3a'], c), s = a === 'walk' ? f & 1 : 0, d = a === 'work' && f & 1; m.set(3 - s, 3, 0, '#e8a030'); m.set(3 + 1 - s, 3, 0, '#e8a030'); m.box(2, 2, 1, 3, 3, 2, k); m.set(3, 1, 3, k); m.set(3, 1, 2, HR); if (d) { m.set(3, 5, 2, k); m.set(3, 5, 1, k); m.set(3, 6, 1, '#e8a030'); m.set(3, 5, 3, RED); } else { m.set(3, 4, 3, k); m.set(3, 4, 4, k); m.set(3, 5, 4, '#e8a030'); m.set(3, 4, 5, RED); } return m; },
    // 소: 9x15라 바닥이 큼. 발 가운데는 (4,7)
    ox(a, f, c) { const m = new Model(9, 15, 14), k = pick(['#a8743c', '#7c5434', '#c89a60'], c), s = a === 'walk' ? [0, 1, 0, -1][f & 3] : 0; for (const [x, y, d] of [[2, 3, s], [6, 3, -s], [2, 9, -s], [6, 9, s]]) { m.set(x, y + d, 0, HR); m.set(x, y, 1, k); m.set(x, y, 2, k); } m.box(2, 2, 3, 5, 9, 4, k); m.box(3, 10, 4, 3, 4, 4, k); m.box(3, 13, 4, 3, 1, 2, '#e8d0b0'); m.set(3, 13, 6, HR); m.set(5, 13, 6, HR); m.box(2, 11, 8, 1, 1, 2, '#f0e6d2'); m.box(6, 11, 8, 1, 1, 2, '#f0e6d2'); m.box(4, 1, 3, 1, 1, 3, HR); return m; } };
  return K;
})();

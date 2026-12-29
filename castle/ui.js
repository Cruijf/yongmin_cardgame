{
const $ = (q, r = document) => r.querySelector(q), GAME = parent !== window && new URLSearchParams(location.search).has('game'), KEY = GAME ? 'jjg_castle' : 'jjg_castle_sample', MIN = 6e4, HR = 36e5, B = CASTLE.B;
const H = Object.fromEntries(HEROES.map(h => [h.id, h])), BYN = Object.fromEntries(HEROES.map(h => [h.n, h])), C = CASTLE.make(H, BONDS), V = WAR.make(HEROES, BONDS, CASTLE, C);
const calm = matchMedia('(prefers-reduced-motion:reduce)'), folk = (k, ...a) => { if (['start', 'stop', 'pause'].includes(k)) { TALK[k](...(k === 'start' ? [$('#town .lbs'), a[1]] : a)); if (k === 'start') SKY.start($('#town'), a[1]); if (k === 'stop') SKY.stop(); } return FOLK[k]?.(...a); }, amb = (k, ...a) => typeof AMBIENT !== 'undefined' && AMBIENT[k]?.(...a);
const land = new Image(), faces = new Image(); land.src = 'land.webp'; faces.src = 'faces.webp';
let R = null, st = null, off = 0, scene = 'map', open = null, tab = '', pick = [], shown = { g: 0, f: 0 }, city = null, form = {};
const now = () => Date.now() + off, save = () => STORE.setItem(KEY, JSON.stringify({ st: R, off, bg: nat() })), nat = () => WAR.LORD[R.w.me].nat;

// ── 글자와 그림 조각
const josa = (w, a, b) => { const k = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (k > 0 && !(a === '으로' && k === 8) ? a : b); };
const num = n => { n = Math.floor(n); return n < 1e5 ? n.toLocaleString('ko-KR') : n < 1e8 ? (n / 1e4).toFixed(n < 1e6 ? 1 : 0) + '만' : (n / 1e8).toFixed(1) + '억'; };
const dur = m => { const s = Math.ceil(m * 60 - 1e-6), h = Math.floor(s / 3600), k = Math.floor(s % 3600 / 60); return h ? h + '시간' + (k ? ' ' + k + '분' : '') : k ? k + '분' + (s % 60 && k < 10 ? ' ' + s % 60 + '초' : '') : s + '초'; };
// R은 나라 전체, st는 지금 보는 도시(CASTLE.view)
const at = n => { st = CASTLE.view(R, n); }, sat = n => CASTLE.view(R, n), mine = () => CASTLE.all(R), sumOf = k => mine().reduce((a, c) => a + c.acc[k], 0);
const MORE = { heart: ['............', '..kkk..kkk..', '.kRRrkkrrmk.', 'kRwRrrrrrrmk', 'kRRrrrrrrrmk', 'krrrrrrrrrmk', '.krrrrrrrmk.', '..krrrrrmk..', '...krrrmk...', '....krmk....', '.....kk.....', '............'],
  man: ['....kkkk....', '...kEEEEk...', '...kwwwEk...', '...kwwwEk...', '....kEEk....', '..kkbBbbkk..', '.kbBbbbbbnk.', '.kbBbbbbbnk.', '.kbbbbbbnnk.', '..kkkkkkkk..', '............', '............'],
  map: ['............', 'kkk..kkk..kk', 'kGgkkGgdkkgk', 'kGvggGgdggrk', 'kGvggGvdgrgk', 'kGgvgGgvgggk', 'kGggvGggvgrk', 'kGggvGgdggrk', 'kGgkkGgdkkgk', 'kkk..kkk..kk', '............', '............'],
  lock: ['....kkkk....', '...kssSSk...', '..ksk..kSk..', '..ksk..kSk..', '.kkkkkkkkkk.', '.kGggggggdk.', '.kGggkkggdk.', '.kGggkkggdk.', '.kGgggggddk.', '.kkkkkkkkkk.', '............', '............'],
  sun: ['.....kk.....', '.k...kGk..k.', '..k.kkkk.k..', '...kGGGGk...', '..kGwwGGgk..', 'kkkGwGGggkkk', 'kGkGGGGggkGk', '..kGGGgggk..', '...kggggk...', '..k.kkkk.k..', '.k..kGk...k.', '.....k......'],
  foot: ['............', '......kk....', '......kGk...', '......kGGk..', 'kkkkkkkGGGk.', 'kGGGGGGGGggk', 'kgggggggggdk', 'kkkkkkkggdk.', '......kgdk..', '......kdk...', '......kk....', '............'],
  turn: ['...kkkkk....', '..kGGGGgkk.k', '.kGgkkkggkkk', 'kGgk...kkggk', 'kgk.....kggk', 'kk.....kkkkk', 'kkkkk.....kk', 'kGGk.....kgk', 'kGGkk...kgdk', 'kkkgGkkkgdk.', 'k.kkgggddk..', '....kkkkk...'],
  up: ['............', '.....kk.....', '....kGGk....', '...kGGggk...', '..kGGggggk..', '.kGGggggggk.', '.kkkkggkkkk.', '....kggk....', '....kggk....', '....kddk....', '....kkkk....', '............'],
  say: ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwwwwrrwwwwk', 'kwwwwrrwwwwk', 'kwwwwrrwwwwk', 'kwwwwwwwwwwk', 'kwwwwrrwwwwk', 'kwwwwwwwwwwk', '.kkkwwkkkkk.', '...kwk......', '...kk.......', '............'] };
const IC = { ...ART.i }; for (const k in MORE) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 12; MORE[k].forEach((r, y) => [...r].forEach((q, a) => { if (PAL[q]) { x.fillStyle = PAL[q]; x.fillRect(a, y, 1, 1); } })); IC[k] = c.toDataURL(); }
const ico = (k, c = '') => `<i class="${c}" style="background-image:url(${IC[k]})"></i>`, pct = x => '+' + Math.round(x * 100) + '%', LV = l => `<span class="lv">Lv ${l}</span>`;
const up = (b, x) => b === 'store' ? '+' + dur(Math.round(x * 300)).replace('시간 30분', '.5시간') : pct(x); // 창고는 시간으로 보여 줌
const cell = k => `background-position:${(k % 14) / 13 * 100}% ${(k / 14 | 0) / 11 * 100}%`, mug = (h, c = '', x = '') => `<span class="fc ${h.f} ${c}"><u class="fi" role="img" aria-label="${h.n || ''}" style="${cell(h.k)}"></u>${x}</span>`,
  // 장수는 어디서나 전투와 같은 카드. 병사는 얼굴
  natNow = h => { const o = st?.w?.side?.[h.id]; return o ? WAR.LORD[o]?.nat || 'qun' : h.f; }, // 지금 모시는 세력의 나라 색
  cardOf = (h, c = '', x = '') => { const t = TINT(h, natNow(h)); return `<span class="kc ${c}" role="img" aria-label="${h.n}" style="${t ? `background:url(${t}) 0 0/100% 100%` : `background-position:${(h.k % 14) / 13 * 100}% ${(h.k / 14 | 0) / 9 * 100}%`}">${x}</span>`; }, face = (h, c = '', x = '') => h.id ? cardOf(h, c, x) : mug(h, c, x), fits = (b, h) => b === 'camp' ? R.drill?.t === h.t : B[b].t.includes(h.t);
const soldier = t => SOLDIERS.find(s => s.f === nat() && s.t === t), RN = ['병사', '정예', '근위'];
const lack = w => (w.g && w.f ? '금과 군량이' : w.g ? '금이' : '군량이') + ' 모자라요', left = j => dur(Math.max(0, j.end - now()) / MIN);
const gains = x => [['g', 'gold'], ['f', 'rice'], ['m', 'heart'], ['p', 'man']].filter(([k]) => x[k]).map(([k, i]) => `<span class="gn${x[k] < 0 ? ' mi' : ''}">${ico(i)}${x[k] > 0 ? '+' : '−'}${num(Math.abs(x[k]))}</span>`).join('');
const tier = l => l >= 7 ? 2 : l >= 4 ? 1 : 0, pics = {}, pic = b => { const l = st.lv[b], k = b + (l ? tier(l) : 'x') + nat(); if (pics[k]) return pics[k]; // 도시에 선 모형을 그대로 작은 그림으로
  const m = VOX.bake(l ? MODELS.M[b](tier(l), MODELS.ROOF[nat()]) : MODELS.M.lot(), 0), L = m.list; let a = 1e9, c = 1e9, e = -1e9, f = -1e9; const at = []; for (let i = 0; i < L.length; i += 7) { const x = L[i] - L[i + 1], y = ((L[i] + L[i + 1]) >> 1) - L[i + 2]; a = Math.min(a, x); e = Math.max(e, x); c = Math.min(c, y); f = Math.max(f, y); at.push([x, y, L[i] + L[i + 1] + L[i + 2], i]); }
  const cv = document.createElement('canvas'), w = cv.width = e - a + 1, h = cv.height = f - c + 1, x = cv.getContext('2d'), im = x.createImageData(w, h), z = new Int16Array(w * h).fill(-9999); for (const [p, q, d, i] of at) { const o = (q - c) * w + p - a; if (d >= z[o]) { z[o] = d; im.data.set([L[i + 3], L[i + 4], L[i + 5], 255], o * 4); } } x.putImageData(im, 0, 0); return pics[k] = cv.toDataURL(); };
// 도시 특색: 그림과 이름. 진형은 3x3 모양으로
const shape = k => { const F = CASTLE.FORM[k]; return `<span class="fm">${[...(F.s || (F.t === 4 || F.t === 6 ? '...xxxxxx' : 'xxxxxx...'))].map(c => `<u class="${c === '.' ? '' : c}"></u>`).join('')}</span>`; };
const trait = c => { const k = CASTLE.traitOf(c), F = CASTLE.FORM[k]; return k === 'g' ? { i: 'gold', n: '금 산지' } : k === 'f' ? { i: 'rice', n: '곡창' } : F.t ? { i: 'swords', n: CASTLE.TROOP[F.t] + ' 명산지', k } : { i: 'flag', n: F.n + ' 터', k }; };
const dryIn = n => R.dry?.c.includes(n);
let tt = 0; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1800); }, deny = t => { SFX.play('deny'); if (t) toast(t); };

// ── 두 화면: 천하 지도와 마을
const lord = n => WAR.LORD[n], cap = () => V.cap(R.w), here = () => V.inCity(st.w, st.name), short = innerWidth < 600;
const mapV = VIEW($('#map'), LAND.IW, LAND.IH, (x, y, z, e) => { if (e.target.closest('button')) return false; let n = LAND.at?.(x, y), d = 34 / z; if (!n) for (const c in WAR.CITY) { const p = LAND.pt(c), q = Math.hypot(p[0] - x, p[1] - 6 - y); if (q < d) { d = q; n = c; } } n ? choose(n) : shut(); return true; });
const townV = VIEW($('#town'), TOWN.IW, TOWN.IH, (x, y, z, e) => { if (e.target.closest('button')) return false; const b = TOWN.at ? TOWN.at(x, y) : near(x, y); if (b) enter(b); else if (TALK.tap(x, y, 16 / z)) { SFX.play('tap'); return true; } return !!b; });
const near = (x, y) => { let r = null, q = 1; for (const b in TOWN.LOT) { const s = TOWN.spot(b), d = Math.max(Math.abs(x - s.x) / s.h, Math.abs(y - s.y + s.h * .4) / (s.h * .9)); if (d < q) { q = d; r = b; } } return r; };
TOWN.mount($('#town canvas'));
TINT.load('cards.webp', () => { if (st?.w && !must && !busy) refresh(); });
const wide = () => innerWidth >= 1000 ? 2 : 1, HOME = [TOWN.IW / 2, TOWN.IH / 2 - 4];
let drawnMap = '', placed = '';
function drawMap() {
  const w = st.w, sn = C.sky(st).season, own = JSON.stringify([w.own, w.me, sn]); if (own !== drawnMap) { drawnMap = own; LAND.draw($('#map canvas'), w, land, sn); }
  const reach = V.reach(w); $('#map .lbs').innerHTML = Object.keys(WAR.CITY).map(n => { const [x, y] = LAND.pt(n), o = w.own[n], me = o === w.me, c = o ? lord(o).c : '#cbb58a'; const k = n === cap() ? 'cap' : me ? 'me' : reach.includes(n) ? 're' : '';
    return `<button class="ct ${k}${o ? '' : ' em'}${city === n ? ' on' : ''}" data-c="${n}" style="--x:${x};--y:${y};--c:${c}" aria-label="${n} ${o || '빈 땅'}">${inv(n) ? `<em class="iv">${ico('flag')}${inv(n)}</em>` : ''}${k === 'cap' ? ico('home') : ''}<b>${n}</b>${ico(trait(n).i, 'mi')}${me && dryIn(n) ? ico('sun', 'mi') : ''}${me && R.city[n] ? (c => c.jobs.length ? ico('hammer', 'mi') : '')(sat(n)) : ''}</button>`; }).join('');
  roads();
}
// 고른 도시로 갈 수 있는 길
const inv = n => { const p = V.foe(R.w).plan; return p?.to === n ? Math.max(1, p.at - R.w.turn) : 0; };
function roads() { const w = st.w, p = V.foe(w).plan, s = $('#map .way'); s.setAttribute('width', LAND.IW); s.setAttribute('height', LAND.IH); const from = city && !V.mine(w, city) ? WAR.NEXT[city].filter(n => V.mine(w, n)) : []; s.innerHTML = from.map(n => { const [a, m, b] = LAND.way(n, city).map(p => p.map(Math.round).join()); return `<polyline points="${a} ${m} ${b}"/>`; }).join('') + (p ? (([a, m, b]) => { const q = Math.atan2(b[1] - m[1], b[0] - m[0]), z = d => [b[0] - Math.cos(q) * 22 + Math.cos(q + d) * 13, b[1] - Math.sin(q) * 22 + Math.sin(q + d) * 13].map(Math.round).join(); return `<polyline class="iv" points="${a.map(Math.round)} ${m.map(Math.round)} ${b.map(Math.round)}"/><polygon class="iv" points="${z(0)} ${z(2.3)} ${z(-2.3)}"/>`; })(LAND.way(p.from, p.to)) : ''); }
function drawTown() {
  const hour = new Date(now()).getHours(), nt = nat(), key = JSON.stringify([st.name, st.lv, st.jobs.map(j => j.b), nt, Math.round(st.pop / 180), hour < 5 || hour > 19 ? 2 : hour < 7 || hour > 16 ? 1 : 0, TOWN.rot, C.harm(st), C.sky(st).season]);
  if (key !== placed) { placed = key; TOWN.draw({ lv: st.lv, busy: st.jobs.map(j => j.b), nat: nt, homes: Math.min(1, st.pop / 1450), hour, land: WAR.landOf(st.name), dry: WAR.dry(st.name), drought: C.harm(st), season: C.sky(st).season, seed: Object.keys(WAR.CITY).indexOf(st.name) + 1 }); folk('redraw'); }
  $('#town .lbs').innerHTML = CASTLE.KEYS.filter(b => C.open(st, b) || C.fit(st, b) && C.at(st, b) === st.lv.hall + 1).map(b => { const s = TOWN.spot(b), l = st.lv[b], j = st.jobs.find(j => j.b === b), shutd = !C.open(st, b);
    return `<button class="bd${shutd ? ' shut' : ''}" data-b="${b}" style="--x:${s.x};--y:${s.y + s.h / 2 - 6};--h:${s.h}" aria-label="${B[b].n} ${l ? '레벨 ' + l : shutd ? '잠김' : '짓기'}"><span class="top">${j ? `<span class="job" data-j="${b}">${ico('hammer')}<span class="lf"></span><s><u></u></s></span>` : ''}<span class="bub" data-u="${b}" hidden></span></span><span class="nm">${shutd ? ico('lock') : ''}${B[b].n}${l ? `<span class="lv">${l}</span>` : shutd ? `<small>관청 ${C.at(st, b)}</small>` : ''}</span></button>`; }).join('')
    + st.asks.map((a, i) => { const p = folk('spot', a.id) || ASKAT(i); return `<button class="ask" data-ask="${a.id}" style="--x:${p.x ?? p[0]};--y:${p.y ?? p[1]}" aria-label="주민 부탁">${ico('say')}</button>`; }).join('') + (dryIn(st.name) ? (p => `<button class="ask" data-dry="1" style="--x:${p.x};--y:${p.y - p.h * .75}" aria-label="가뭄">${ico('sun')}</button>`)(TOWN.spot('hall')) : '');
}
// 주민 부탁은 광장 위
const ASKAT = i => { const s = TOWN.spot('store'), r = TOWN.spot('market'); return [(s.x + r.x) / 2 + (i ? 44 : -4), (s.y + r.y) / 2 + (i ? 20 : 12)]; };
const FO = () => ({ pop: st.pop, mood: st.mood, lv: st.lv, trip: st.trip, fest: st.fest > st.t, hour: new Date(now()).getHours(), drill: st.drill, busy: st.jobs.map(j => j.b), nat: nat(), asks: st.asks, calm: calm.matches, tax: st.tax, eat: st.eat, front: WAR.NEXT[st.name].some(n => R.w.own[n] && R.w.own[n] !== R.w.me), ...(({ season, weather, drought }) => ({ season, weather, drought }))(C.sky(st)) });
function to(s, first, n) {
  if (scene === s && !first && !n) return; const was = st.name; if (n && n !== was || s === 'map') folk('stop'); at(s === 'town' ? n || was : cap()); scene = s; document.body.dataset.s = s; shutCity(); $('#map').hidden = s !== 'map'; $('#town').hidden = s !== 'town';
  if (s === 'town') { drawTown(); townV.look(...HOME, wide()); folk('start', $('#town canvas'), FO()); } else { drawMap(); mapV.look(...LAND.pt(first ? cap() : was), wide() > 1 ? 1.5 : 1); } amb(s === 'town' ? 'start' : 'stop', st && FO());
  if (!first && !calm.matches) $('main').animate([{ opacity: .2 }, { opacity: 1 }], 220); bars(); tick(); }
const refresh = () => { if (scene === 'town') { drawTown(); folk('start', $('#town canvas'), FO()); amb('start', FO()); } else drawMap(); bars(); if (open) sheet(); if (city) cityBox(); tick(); };
// 마을에서 옆 도시로 바로 넘기기
const towns = () => [cap(), ...Object.keys(R.city).filter(c => c !== cap() && V.mine(R.w, c))], hop = k => { const L = towns(), n = L[(L.indexOf(st.name) + k + L.length) % L.length]; SFX.play('tap'); to('town', 0, n); };
function bars() { const w = st.w, n = V.count(w); $('#hop').hidden = scene !== 'town'; $('#hop b').innerHTML = `${st.main ? ico('home') : ''}${st.name}`; $('#go').innerHTML = scene === 'town' ? ico('map') + '천하' : ico('home') + '내 성'; $('#won').innerHTML = `${ico('flag')}<b>${n}</b><small>/ 41</small><span>${C.sky(st).name} ${w.turn}턴</span>`; $('#men').innerHTML = `${ico('man')}<span>장수</span><b>${V.own(w).length}</b>`; }

// 1초마다: 숫자와 막대만 바꿈
const set = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
function tick() {
  for (const [k, id, b] of [['g', '#rg', 'market'], ['f', '#rf', 'farm']]) { set($(id + ' b'), num(shown[k])); set($(id + ' small'), innerWidth > 620 ? num(mine().reduce((a, c) => a + C.rate(c, b), 0)) + '/시간' : ''); } set($('#rm b'), String(Math.round(st.mood)));
  // 아래 버튼은 모든 도시의 것을 모아 보여 줌. 막대는 가장 많이 찬 도시 기준
  const L = mine(); for (const k of ['g', 'f']) { const e = $(`#take [data-get=${k}]`), p = Math.max(...L.map(c => c.m[k] / C.cap(c))), full = p >= .9999; e.classList.toggle('full', full); set($('b', e), num(sumOf(k))); set($('.tm', e), `${L.length}곳 모두`); $('.bar u', e).style.width = Math.min(100, p * 100) + '%'; }
  document.querySelectorAll('[data-j]').forEach(e => { const j = st.jobs.find(j => j.b === e.dataset.j); if (j) { set($('.lf', e), left(j)); $('u', e).style.width = Math.min(100, (now() - j.from) / (j.end - j.from) * 100) + '%'; } });
  if (scene === 'town') document.querySelectorAll('[data-u]').forEach(e => { const b = e.dataset.u, t = st.jobs.some(j => j.b === b) ? null : b === 'market' && st.acc.g >= 1 ? ['gold', num(st.acc.g)] : b === 'farm' && st.acc.f >= 1 ? ['rice', num(st.acc.f)] : b === 'inn' && st.trip ? st.trip.end <= st.t ? ['say', '돌아왔어요'] : ['foot', left(st.trip)] : b === 'camp' && st.drill ? ['swords', left(st.drill)] : b === 'school' && st.lab ? ['up', left(st.lab)] : b === 'shrine' && st.fest > st.t ? ['heart', '축제'] : null;
    e.hidden = !t; if (t) { if (e.dataset.k !== t[0]) { e.dataset.k = t[0]; e.innerHTML = ico(t[0]) + '<span></span>'; } set(e.lastChild, t[1]); } });
  document.querySelectorAll('[data-t]').forEach(e => { const j = st[e.dataset.t] || st.jobs.find(j => j.b === e.dataset.t); if (j) set(e, left(j)); });
}
let rid = 0; const roll = (d = 500) => { cancelAnimationFrame(rid); const a = { ...shown }, t0 = performance.now(), f = t => { const p = calm.matches ? 1 : Math.max(0, Math.min(1, (t - t0) / d)); for (const k of ['g', 'f']) shown[k] = p === 1 ? st[k] : a[k] + (st[k] - a[k]) * p; set($('#rg b'), num(shown.g)); set($('#rf b'), num(shown.f)); if (p < 1) rid = requestAnimationFrame(f); }; f(t0); };

/** 금(g)과 군량(f)을 따로 거둠 */
function harvest(k, whole) {
  C.step(R, now()); const sp = TOWN.spot(k === 'g' ? 'market' : 'farm'), at = townV.screen(sp.x, sp.y - sp.h * .5); if (!(whole ? C.takeAll(R, k) : C.take(st, k))) return deny(k === 'g' ? '아직 쌓인 금이 없어요' : '아직 쌓인 군량이 없어요');
  SFX.play('coin'); save(); if (!calm.matches) { const pic = k === 'g' ? 'gold' : 'rice', to = $(k === 'g' ? '#rg' : '#rf').getBoundingClientRect(), box = $('main').getBoundingClientRect(), a = [Math.max(20, Math.min(innerWidth - 20, at[0])), Math.max(box.top, Math.min(box.bottom, at[1]))];
    for (let i = 0; i < 7; i++) { const e = document.createElement('i'); e.className = 'fly'; e.style.cssText = `background-image:url(${IC[pic]});left:${a[0] - 12}px;top:${a[1]}px`; document.body.append(e); const x = to.left + 20 - a[0], y = to.top + 22 - a[1], q = (Math.random() - .5) * 110;
      e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${q}px,${-20 - Math.random() * 40}px)`, offset: .35 }, { transform: `translate(${x}px,${y}px) scale(.7)`, opacity: 1 }], { duration: 620 + i * 45, easing: 'ease-in', fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); } }
  setTimeout(roll, calm.matches ? 0 : 560); refresh(); }

// ── 창
const show = () => { const o = $('#ov'); if (o.hidden) { o.hidden = false; $('#sheet').focus({ preventScroll: true }); folk('pause', true); } }, box = (html, label, c = '') => { const s = $('#sheet'), y = s.scrollTop, p = $('.pick', s)?.scrollTop || 0; s.className = c; $('#ov').className = c === 'bt' ? 'bt' : ''; s.setAttribute('aria-label', label); s.innerHTML = html; s.scrollTop = y; if ($('.pick', s)) $('.pick', s).scrollTop = p; show(); };
let must = false; // 고르기 전에는 닫히지 않는 창
function close() { if (must) return; const b = open; open = null; $('#ov').hidden = true; folk('pause', false); if (b && scene === 'town') $(`[data-b=${b}]`)?.focus({ preventScroll: true }); }
const head = (n, l = '', img = '') => `<div class="hd">${img}<h2>${n}</h2>${l}<button class="skb sq x" aria-label="닫기">✕</button></div>`;
const cost = (c, m) => `${c.g ? `<span class="${st.g < c.g ? 'lk' : ''}">${ico('gold')}${num(c.g)}</span>` : ''}${c.f ? `<span class="${st.f < c.f ? 'lk' : ''}">${ico('rice')}${num(c.f)}</span>` : ''}${m ? `<span>${ico('hammer')}${dur(m)}</span>` : ''}`;
const meter = (v, m, k = '') => `<span class="mt ${k}"><u style="width:${Math.min(100, v / m * 100)}%"></u></span>`, wait = (k, t) => `<div class="wt">${t}<b data-t="${k}">${left(st[k])}</b>${meter(now() - st[k].from, st[k].end - st[k].from)}</div>`;
/** 장수 얼굴 격자. o = {on:[id], note:h=>위 글, sub:h=>아래 글, off:h=>bool, tag:h=>인연 표시} */
const grid = (list, o) => `<div class="pick">${list.map(h => `<button data-id="${h.id}" class="${o.on.includes(h.id) ? 'on' : o.off?.(h) ? 'aw' : ''}" aria-pressed="${o.on.includes(h.id)}">${face(h, o.ok?.(h) ? 'ok' : '', `${o.note ? `<b>${o.note(h)}</b>` : ''}${o.tag?.(h) ? '<em>인연</em>' : ''}`)}${h.n}<small>${o.sub?.(h) || ''}</small></button>`).join('') || `<p>${st.name}에 장수가 없어요</p>${open ? `<button class="skb" data-call="${st.name}">${ico('foot')}장수 부르기</button>` : ''}`}</div>`;

function enter(b) { C.step(R, now()); if (!C.open(st, b)) return deny(C.fit(st, b) ? `관청 Lv ${C.at(st, b)}에 열려요` : C.spec(st) ? `${st.name}의 특화 건물은 ${B[C.spec(st)].n}이에요`.replace(/(소|교|터)이에요/, '$1예요') : '강이나 바다가 있어야 지어요'); open = b; tab = hasOp(b) ? 'op' : 'men'; pick = []; form = { h: 4, n: .5, t: 1 }; SFX.play('tap'); $('#sheet').scrollTop = 0; sheet(); }
const EF = { hall: '공사 속도', store: '쌓이는 시간', home: '인구 한도', camp: '훈련 속도', port: '교역량', school: '연구 속도', shrine: '민심' };
function effect(b) { const l = st.lv[b], max = l >= CASTLE.MAX, nx = v => max ? '' : ` → <em>${v}</em>`;
  if (b === 'hall') { const nw = CASTLE.KEYS.filter(k => C.fit(st, k) && C.at(st, k) === l + 1); return `건물 한도 Lv ${l}${nx(l + 1)}${nw.length ? `<span class="nw">${!st.main && nw.length > 1 ? '특화 건물' : nw.map(k => B[k].n).join('·')} 열림</span>` : ''}${max ? '' : `${st.main ? `<em>${ico('ticket')}+1</em>` : ''}`}`; }
  if (b === 'store') return `쌓이는 시간 ${dur(Math.round(C.cap(st)))}${nx(dur(Math.round(C.cap(st, l + 1))))}`; if (b === 'market' || b === 'farm') return `${ico(b === 'market' ? 'gold' : 'rice')}${num(C.rate(st, b))}/시간${nx(num(C.rate(st, b, l + 1)))}${b === 'farm' ? (n => { const f = CASTLE.SEASON.find(x => x.n === n).f; return f === 1 ? '' : ` ${n} ${f > 1 ? '+' : '-'}${Math.round(Math.abs(f - 1) * 100)}%`; })(C.sky(st).name) : ''}`;
  if (b === 'home') return `${ico('man')}${num(st.pop)} / ${num(C.popMax(st))}${nx(num(C.popMax(st, l + 1)))}`; if (b === 'shrine') return `${ico('heart')}민심 +${3 * l}${nx('+' + 3 * (l + 1))}`;
  if (b === 'port') return `한 번에 ${ico('rice')}${num(C.dealMax(st))}`; if (b === 'inn') return `${ico('foot')}얻는 양 ${pct(.15 * Math.max(0, l - 1))}${nx(pct(.15 * l))}`; return `${EF[b]} ${pct(.05 * Math.max(0, l - 1))}${nx(pct(.05 * l))}`; }

// 건물마다 할 일
const WI = { farm: 'rice', post: 'foot', base: 'swords' };
const sg = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
const OPS = {
  hall: () => { const w = st.work, W = CASTLE.WORK, no = C.workNo(st), k = w?.k || form.w; return `<div class="op3">${Object.keys(W).map(i => `<button class="opt${k === i ? ' on' : ''}${w && k !== i ? ' no' : ''}" data-work="${i}" aria-pressed="${k === i}">${ico(WI[i])}<b>${W[i].n}</b><em>${W[i].d}</em></button>`).join('')}</div>${w ? w.end > st.t ? wait('work', W[w.k].n) : '' : `<div class="hint">도시마다 하나만, 지으면 바꿀 수 없어요</div><button class="skb gold wd${no || !k ? ' no' : ''}" id="raise">${no?.k === 'lv' ? `관청 Lv ${no.at} 필요` : `${k ? W[k].n + ' 짓기' : '고르기'} ${cost(C.workCost(st))}`}</button>`}`; },
  market: () => `<div class="op3">${CASTLE.TAX.map((t, i) => `<button class="opt${st.tax === i ? ' on' : ''}" data-tax="${i}" aria-pressed="${st.tax === i}"><b>${t.n}</b><span>${ico('gold')}×${t.g}</span><span>${ico('heart')}${t.m}</span></button>`).join('')}</div>`,
  home: () => `<div class="op3">${CASTLE.EAT.map((t, i) => `<button class="opt${st.eat === i ? ' on' : ''}" data-eat="${i}" aria-pressed="${st.eat === i}"><b>${t.n}</b><span>${ico('rice')}×${t.f}</span><span>${ico('heart')}${sg(t.m)}</span></button>`).join('')}</div><div class="mr">${ico('heart')}민심${meter(st.mood, 100, 'r')}<b>${Math.round(st.mood)}</b><small>→ ${Math.round(C.moodTo(st))}</small></div><div class="mr">${ico('man')}인구${meter(st.pop, C.popMax(st))}<b>${num(st.pop)}</b><small>→ ${num(C.popTo(st))}</small></div>`,
  inn: () => { const t = st.trip; if (t && t.end > st.t) return `<div class="tv">${face(H[t.id], 'big')}${wait('trip', H[t.id].n)}</div>`;
    if (t) { const g = C.tripGain(st, t.h, t.id), m = V.meet(st), p = m && V.price(st, m); return `<div class="tv">${face(H[t.id], 'big')}<p><b>${H[t.id].n}</b> 돌아왔어요</p></div><div class="op3">${g.slice(0, 2).map((x, i) => `<button class="opt" data-back="${i}">${gains(x)}</button>`).join('')}${m ? `<button class="opt" data-back="hero">${face(m)}<b>${m.n}</b><span class="${st.g < p ? 'lk' : ''}">${ico('gold')}${num(p)}</span></button>` : `<button class="opt" data-back="2">${gains(g[2])}</button>`}</div>${m ? '<div class="hint">셋 중 하나만 고를 수 있어요</div>' : ''}`; }
    const L = here(), id = pick[0] && L.some(h => h.id === pick[0]) ? pick[0] : null; return `<div class="op3">${[1, 4, 8].map(h => `<button class="opt${form.h === h ? ' on' : ''}" data-hr="${h}" aria-pressed="${form.h === h}"><b>${h}시간</b></button>`).join('')}</div>${grid(L, { on: id ? [id] : [], ok: h => h.t === 1, note: h => h.t === 1 ? '+20%' : '', sub: h => B[C.where(st, h.id)]?.n })}<button class="skb gold wd${id ? '' : ' no'}" id="send">${ico('foot')}${id ? H[id].n + ' 보내기' : '보낼 장수 고르기'}</button>`; },
  camp: () => `<div class="rk">${[1, 2, 3, 4, 5, 6].map(t => { const d = C.drillOf(st, t), r = st.rank[t], go = st.drill?.t === t; return `<button class="opt${go ? ' on' : ''}${d && !d.no ? '' : ' no'}" data-drill="${t}">${face(soldier(t), 'r' + r)}<b>${CASTLE.TROOP[t]}</b><span class="rn r${r}">${RN[r]}${d ? ` → ${RN[r + 1]}` : ''}</span>${go ? `<span data-t="drill">${left(st.drill)}</span>` : !d ? '<span>최고</span>' : d.no?.k === 'land' ? `<span>${ico('lock')}명산지</span>` : d.no?.k === 'lv' ? `<span>${ico('lock')}Lv ${d.at}</span>` : `<span class="${st.f < d.c ? 'lk' : ''}">${ico('rice')}${num(d.c)}</span><small>${dur(Math.round(d.min))}</small>`}</button>`; }).join('')}</div>`,
  port: () => { const k = C.block(st), p = C.price(st), l = C.dealLeft(st), n = Math.max(0, Math.round(l * form.n / 10) * 10); return `<div class="pr">${[5, 4, 3, 2, 1, 0].map(i => { const v = C.priceAt(k - i); return `<span class="${i ? '' : 'on'}"><small>${v.toFixed(2)}</small><u style="height:${v * 46}px"></u></span>`; }).join('')}</div><div class="hint">${ico('rice')}1 = ${ico('gold')}${p.toFixed(2)} · <span id="pt">${dur(Math.ceil(((k + 1) * 4 * HR - st.t) / MIN))}</span> 뒤 바뀜</div>
    <div class="op3">${[.25, .5, 1].map(f => `<button class="opt${form.n === f ? ' on' : ''}" data-amt="${f}" aria-pressed="${form.n === f}">${ico('rice')}<b>${num(Math.round(l * f / 10) * 10)}</b></button>`).join('')}</div><div class="two"><button class="skb${n && st.g >= p ? '' : ' no'}" data-deal="1">사기 ${ico('gold')}−${num(n * p)}</button><button class="skb${n && st.f >= 1 ? '' : ' no'}" data-deal="0">팔기 ${ico('gold')}+${num(Math.min(n, st.f) * p * .95)}</button></div>`; },
  school: () => `${learnBox()}<div class="rk">${Object.keys(CASTLE.TECH).map(k => { const T = CASTLE.TECH[k], d = C.labOf(st, k), l = st.tech[k] || 0, go = st.lab?.t === k; return `<button class="opt${go ? ' on' : ''}${d && !d.no ? '' : ' no'}" data-lab="${k}"><b>${T.n}</b><span class="pp">${[0, 1, 2].map(i => `<u class="${i < l ? 'f' : ''}"></u>`).join('')}</span><em>${T.d}</em>${go ? `<span data-t="lab">${left(st.lab)}</span>` : !d ? '<span>완성</span>' : d.no?.k === 'lv' ? `<span>${ico('lock')}Lv ${d.at}</span>` : `<span class="${st.g < d.c ? 'lk' : ''}">${ico('gold')}${num(d.c)}</span><small>${dur(Math.round(d.min))}</small>`}</button>`; }).join('')}</div>`,
  shrine: () => { const c = C.festCost(st), on = st.fest > st.t; return `<div class="mr">${ico('heart')}민심${meter(st.mood, 100, 'r')}<b>${Math.round(st.mood)}</b><small>→ ${Math.round(C.moodTo(st))}</small></div><button class="skb gold wd${on || st.f < c ? ' no' : ''}" id="fest">${on ? `다음 축제 ${dur(Math.ceil((st.fest - st.t) / MIN))} 뒤` : `축제 열기 <span class="${st.f < c ? 'lk' : ''}">${ico('rice')}${num(c)}</span><span>${ico('heart')}+${18 + 2 * st.lv.shrine}</span>`}</button>`; } };
const learnBox = () => { const d = C.formOf(st), kn = Object.keys(st.form); const go = d && st.lab?.t === d.k; return (d && !d.have ? `<button class="opt ln${go ? ' on' : ''}${d.no && !go ? ' no' : ''}" id="learn">${shape(d.k)}<b>${d.n}</b>${go ? `<span data-t="lab">${left(st.lab)}</span>` : d.no?.k === 'rank' ? `<span>${ico('lock')}근위 ${CASTLE.TROOP[d.t]}</span>` : d.no?.k === 'lv' ? `<span>${ico('lock')}Lv ${d.at}</span>` : `<span class="${st.g < d.c ? 'lk' : ''}">${ico('gold')}${num(d.c)}</span><small>${dur(Math.round(d.min))}</small>`}</button>` : '') + (kn.length ? `<div class="kn">${kn.map(k => `<span>${shape(k)}${CASTLE.FORM[k].n}</span>`).join('')}</div>` : ''); };
const hasOp = b => OPS[b] && st.lv[b] && !(b === 'hall' && st.main);
const OPN = { hall: '큰 공사', market: '세금', home: '배급', inn: '탐색', camp: '훈련', port: '교역', school: '연구', shrine: '축제' };
function men(b) { const l = st.lv[b], on = st.on[b], n = CASTLE.slots(l), bon = C.bonus(st, b), bs = CASTLE.bondsIn(on, H, BONDS); if (!l) return '';
  return `<div class="sl">${[0, 1, 2].map(i => i >= n ? `<span class="fc em lock">Lv${i === 1 ? 4 : 7}</span>` : on[i] ? face(H[on[i]], fits(b, H[on[i]]) ? 'ok' : '') : '<span class="fc em">+</span>').join('')}<p><b>${EF[b] || '생산'} ${b === 'shrine' ? '+' + Math.round(20 * bon) : up(b, bon)}</b>${bs.length ? `<span class="bd2">${bs[0].n} ${b === 'shrine' ? '+2' : up(b, .1)}</span>` : ''}</p></div>`
    + grid(here(), { on, ok: h => fits(b, h), note: h => b === 'shrine' ? '+' + 20 * C.heroUp(st, b, h) : up(b, C.heroUp(st, b, h)), off: h => C.where(st, h.id), sub: h => { const at = C.where(st, h.id); return at === 'trip' ? '탐색 중' : at && at !== b ? B[at].n : ''; } }); }
function sheet() {
  const b = open, l = st.lv[b], w = C.why(st, b), J = st.jobs.find(j => j.b === b), op = hasOp(b);
  const msg = !w || w.k === 'poor' ? `${l ? `레벨 ${l + 1}` : '짓기'} ${cost(C.cost(st, b), C.time(st, b))}` : w.k === 'max' ? '최고 레벨' : w.k === 'busy' ? `공사 중 <span data-t="${b}">${left(J)}</span>` : w.k === 'hall' ? `관청 Lv ${l + 1} 필요` : w.k === 'low' ? w.low.map(x => B[x].n).join('·') + ` Lv ${l} 필요` : w.k === 'main' ? `수도 관청 Lv ${l + 1} 필요` : `공사는 한 번에 ${st.main ? 2 : 1}곳까지`;
  box(`${head(B[b].n, l ? LV(l) : '', `<img src="${pic(b)}" alt="">`)}<div class="ef">${l ? effect(b) : ABOUT[b] + (!st.main && CASTLE.SPEC.includes(b) ? '<span class="nw">도시마다 하나만</span>' : '')}</div>${op && b !== 'inn' ? `<div class="tabs" role="tablist">${[['op', OPN[b]], ['men', '장수 ' + st.on[b].length + '/' + CASTLE.slots(l)]].map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</div>` : ''}<div class="body">${op && (tab === 'op' || b === 'inn') ? OPS[b]() : men(b)}</div><div class="up"><button class="skb gold${w ? ' no' : ''}" id="lvup">${msg}</button></div>`, B[b].n, 'bs'); }
const ABOUT = { home: '사람이 늘어 생산이 커져요', inn: '장수를 보내 탐색해요', camp: '병사를 정예로 키워요', port: '군량을 사고팔아요', school: '성을 돕는 연구를 해요', shrine: '축제로 민심을 높여요' };

function askBox(id) { const a = st.asks.find(a => a.id === id); if (!a) return; const q = CASTLE.ASK[a.k]; open = null; form = { ask: id }; SFX.play('tap');
  box(`<div class="qa">${ico('say', 'bigi')}<h2>${TALK.ask(a.k, st.mood, a.id) || q.q}</h2></div><div class="op2">${[q.a, q.b].map((o, i) => { const x = C.askGain(st, a.k, i), no = st.g + (x.g || 0) < 0 || st.f + (x.f || 0) < 0; return `<button class="opt${no ? ' no' : ''}" data-ans="${i}"><b>${o[0]}</b>${gains(x)}</button>`; }).join('')}</div>`, '주민 부탁', 'bk'); }

// 가뭄: 고를 수 있는 것과 결과 수치만 보여 줌
function dryBox() { const d = R.dry; if (!d) return close(); const D = CASTLE.DRY; open = null; form = { dry: 1 };
  box(`<div class="qa">${ico('sun', 'bigi')}<h2>가뭄</h2></div><p>${d.c.join('·')} <b data-t="dry">${left(d)}</b></p><div class="${d.a == null ? 'op3' : 'op1'}">${D.a.map((o, i) => { if (d.a != null && d.a !== i) return ''; const c = d.a == null ? C.reliefCost(st, i) : 0, v = Math.round(D.cut * o.r * 100); return `<button class="opt${st.f < c ? ' no' : ''}${d.a === i ? ' on' : ''}" data-rel="${i}"><b>${o.n}</b>${c ? `<span class="${st.f < c ? 'lk' : ''}">${ico('rice')}${num(c)}</span>` : ''}<span>군량 생산 ${v ? '−' + v + '%' : '그대로'}</span><span>${ico('heart')}${sg(o.r === 1 ? D.m : o.up)}</span></button>`; }).join('')}</div><button class="skb wd x">닫기</button>`, '가뭄', 'bk'); }

// ── 천하 지도의 도시 정보
const shutCity = () => { city = null; $('#city').hidden = true; document.body.classList.remove('ci'); }, shut = () => { if (city) { shutCity(); drawMap(); } };
function choose(n) { SFX.play('tap'); if (n === cap()) return to('town', 0, n); city = n; drawMap(); cityBox(); aim(n); }
function aim(n) { const side = innerWidth > innerHeight && innerHeight < 520, bx = $('#city'); const west = side && LAND.pt(n)[0] > LAND.IW / 2; bx.classList.toggle('west', west); // 눕힌 폰: 창을 도시 반대쪽에
  mapV.look(...LAND.pt(n), Math.max(mapV.z, 1), side ? 0 : -bx.offsetHeight / 2, !calm.matches, side ? (west ? 1 : -1) * bx.offsetWidth / 2 : 0); }
const row = (L, n = 8) => L.length ? `<div class="fr">${L.slice(0, n).map(h => face(h, V.tired(st.w, h.id) && st.w.side[h.id] === st.w.me ? 'zz' : '')).join('')}${L.length > n ? `<span class="mo">+${L.length - n}</span>` : ''}</div>` : '';
function cityBox() {
  const w = st.w, n = city, o = w.own[n], me = o === w.me, L = V.inCity(w, n), wild = V.wild(w, n), ok = V.reach(w).includes(n), c = me && sat(n), sp = c && C.spec(c);
  $('#city').innerHTML = `<div class="hd"><span class="fl" style="--c:${o ? lord(o).c : '#cbb58a'}"></span><h2>${n}</h2>${me ? LV(c.lv.hall) : ''}<span class="ow">${o || '빈 땅'}</span><button class="skb sq x2" aria-label="닫기">✕</button></div><div class="tr">${ico(trait(n).i)}${trait(n).n}${V.foe(w).ally?.who.includes(o) ? '<span class="nw">연합</span>' : ''}</div>${inv(n) ? (p => `<div class="iv">${p.by.map(l => mug(BYN[l])).join('')}<b>${p.by.join('·')}</b><span>${V.army(w, p).length}명</span><span>${ico('flag')}${inv(n)}턴</span></div>`)(V.foe(w).plan) : ''}
${o ? row(L) || `<p>${me ? '장수가 없어요' : '병사만 지켜요'}</p>` : row(wild) || '<p>지키는 사람이 없어요</p>'}${me ? `<div class="ef">${ico('gold')}${num(C.rate(c, 'market'))} ${ico('rice')}${num(C.rate(c, 'farm'))}/시간${sp ? `<span class="nw">${B[sp].n} 도시</span>` : ''}${c.work ? `<span class="nw">${CASTLE.WORK[c.work.k].n}</span>` : ''}${c.jobs[0] ? `<span class="nw">${ico('hammer')}${B[c.jobs[0].b].n}</span>` : ''}${wild.length ? `<span class="nw">재야 ${wild.length}명</span>` : ''}</div>${dryIn(n) ? `<button class="skb wd" data-dry="1">${ico('sun')}가뭄 <span data-t="dry">${left(R.dry)}</span></button>` : ''}
<div class="two"><button class="skb" id="call">${ico('foot')}장수 부르기</button><button class="skb gold" data-in="${n}">${ico('home')}들어가기</button></div>` : ok ? `<button class="skb gold wd" id="war">${ico('swords')}출진</button>` : '<div class="hint">맞닿은 내 땅이 있어야 출진해요</div>'}`;
  $('#city').hidden = false; document.body.classList.add('ci'); }
const guest = h => h.f !== nat(); // 다른 나라 출신
const zz = h => V.tired(st.w, h.id) ? '쉬는 중' : C.where(st, h.id) === 'trip' ? '탐색 중' : '';
const rest = L => L.length && L.every(h => zz(h)) && L.some(h => V.tired(st.w, h.id)) ? '<button class="skb gold" id="rest">한 턴 쉬기</button>' : ''; // 쉬는 장수뿐일 때 막히지 않게
function callBox(to) { const w = st.w, L = V.linked(w, to).flatMap(c => V.inCity(w, c)).filter(h => w.at[h.id] !== to).sort((a, z) => !!zz(a) - !!zz(z)); open = null; form = { to }; pick = pick.filter(i => L.some(h => h.id === i));
  box(`${head(josa(to, '으로', '로'))}<div class="body">${grid(L, { on: pick, off: zz, sub: h => zz(h) || w.at[h.id] })}</div><div class="hint">옮긴 장수는 한 턴 쉬어요</div><div class="up">${rest(L)}<button class="skb gold${pick.length ? '' : ' no'}" id="move">${pick.length ? pick.length + '명 옮기기' : '장수 고르기'}</button></div>`, '장수 부르기', 'bs'); }
function warBox(from) { const w = st.w, need = () => V.food(st, pick.length || 1, from), near = WAR.NEXT[city].filter(c => V.mine(w, c)); from ??= near.find(c => V.inCity(w, c).some(h => !zz(h))) || near[0]; const L = V.inCity(w, from).sort((a, z) => !!zz(a) - !!zz(z)); if (form.from !== from) pick = []; open = null; form = { from, war: city };
  box(`${head(city + ' 출진')}${near.length > 1 ? `<div class="tabs">${near.map(c => `<button data-from="${c}" aria-selected="${c === from}">${c} ${V.inCity(w, c).length}</button>`).join('')}</div>` : ''}<div class="body">${grid(L, { on: pick, off: zz, sub: h => zz(h) || B[C.where(st, h.id)]?.n })}</div><div class="hd2"><span>빈자리는 병사</span>${[1, 2, 3, 4, 5, 6].map(t => face(soldier(t), 'r' + st.rank[t])).join('')}</div><div class="am">${WAR.ARMY.map(([m], i) => `<span class="${pick.length && WAR.ARMY.findIndex(a => pick.length <= a[0]) === i ? 'on' : ''}">${m}명까지 ${ico('rice')}${num(V.food(st, m, from))}</span>`).join('')}</div><div class="up">${L.some(h => !zz(h)) ? '' : `<button class="skb gold" data-call="${from}">${ico('foot')}${josa(from, '으로', '로')} 장수 부르기</button>`}${rest(L)}<button class="skb gold${pick.length && st.f >= need() ? '' : ' no'}" id="march"${L.some(h => !zz(h)) ? '' : ' hidden'}>${ico('swords')}${pick.length ? '장수 ' + pick.length + '명 출진' : '장수 고르기'}${pick.length ? `<span class="${st.f < need() ? 'lk' : ''}">${ico('rice')}${num(need())}</span>` : ''}</button></div>`, '출진', 'bs'); }
// 지도에서 전장으로 들어갔다 나오는 연결 장면. 공격하는(지키는) 도시의 마을 그림이 그대로 전장 배경이 됨
// CLASH.play(깃발이 갈 길) → CLASH.enter(도시) → CLASH.leave(이김) . 도는 동안 누르면 바로 끝까지 넘어감
const CLASH = (() => {
  let el = null, runs = [], skip = false, seen = 0, box = null; const E = 'cubic-bezier(.45,0,.55,1)';
  const run = (e, k, o) => { if (calm.matches) o = { ...o, duration: 1, delay: 0 }; const a = e.animate(k, { easing: E, fill: 'both', ...o }); runs.push(a); if (skip) a.finish(); return a.finished.catch(() => { }).then(() => { runs = runs.filter(r => r !== a); }); };
  addEventListener('click', () => { if (!runs.length) return; skip = true; runs.forEach(a => a.finish()); }, true);
  const town = (n, o) => { const c = document.createElement('canvas'), had = R.city[n], lv = {}; CASTLE.KEYS.forEach(b => { lv[b] = had ? sat(n).lv[b] : CASTLE.SPEC.includes(b) ? 0 : 3; }); TOWN.mount(c); const s = sat(cap());
    TOWN.draw({ lv, busy: [], nat: o, homes: .7, hour: 12, land: WAR.landOf(n), dry: WAR.dry(n), drought: 0, season: C.sky(s).season, seed: Object.keys(WAR.CITY).indexOf(n) + 1 }); TOWN.mount($('#town canvas')); placed = ''; return c; };
  const natOf = n => { const o = st.w.own[n]; return lord(o)?.nat || 'qun'; };
  const mask = 'radial-gradient(closest-side,#000 55%,#0000)';
  return {
    /** 깃발이 길을 따라감. 처음 한 번만 천천히 */
    async flag(L, back) { if (!back) skip = false; const z = mapV.z, e = document.createElement('i'); e.className = 'mk'; e.style.backgroundImage = `url(${IC.flag})`; $('#map .lbs').append(e);
      await run(e, L.map(p => ({ transform: `translate(${p[0] * z - 14}px,${p[1] * z - 30}px)` })), { duration: back ? 600 : seen++ ? 450 : 800 }); return e; },
    async enter(n) { const m = $('main'), [w, h] = [m.clientWidth, m.clientHeight], big = wide(); el = document.createElement('div'); el.id = 'field'; const a = town(n, natOf(n)); el.innerHTML = '<div class="tw"></div><div class="dk"></div>';
      $('.tw', el).append(a); a.style.cssText = `width:${TOWN.IW * big}px;height:${TOWN.IH * big}px`; const [px, py] = LAND.pt(n), r = m.getBoundingClientRect(), s = mapV.screen(px, py), ox = s[0] - r.left, oy = s[1] - r.top; $('#map').classList.add('zoomed'); box = { n, ox, oy, k: 1 / .17 * .9, tx: w / 2 - ox, ty: h / 2 - oy }; m.append(el);
      const tw = $('.tw', el), mp = $('#map'); tw.style.webkitMaskImage = tw.style.maskImage = mask; mp.style.transformOrigin = `${ox}px ${oy}px`; const b = box;
      await Promise.all([run(mp, [{ transform: 'none' }, { transform: `translate(${b.tx}px,${b.ty}px) scale(${b.k})` }], { duration: 600 }), run(tw, [{ transform: `translate(${-b.tx}px,${-b.ty}px) scale(.17)`, opacity: 0 }, { opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 600 })]);
      tw.style.webkitMaskImage = tw.style.maskImage = ''; await run($('.dk', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: calm.matches ? 0 : 120 }); },
    /** 결과: 이기면 내 지붕으로 바뀌며 밝아지고, 지면 붉게 가라앉은 뒤 지도로 */
    async leave(ok, spread) { if (!el) return; skip = false; const tw = $('.tw', el), dk = $('.dk', el), mp = $('#map'), b = box, big = wide(); let p = null;
      if (ok) { const c = town(b.n, nat()); c.style.cssText = `width:${TOWN.IW * big}px;height:${TOWN.IH * big}px`; tw.append(c); p = Promise.all([run(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 }), run(dk, [{ opacity: 1 }, { opacity: 0 }], { duration: 450 })]); } else { dk.classList.add('lost'); p = run(dk, [{ opacity: 1 }, { opacity: 0 }], { duration: 450 }); }
      await p; tw.style.webkitMaskImage = tw.style.maskImage = mask; await Promise.all([run(mp, [{ transform: `translate(${b.tx}px,${b.ty}px) scale(${b.k})` }, { transform: 'none' }], { duration: 600 }), run(tw, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .4 }, { transform: `translate(${-b.tx}px,${-b.ty}px) scale(.17)`, opacity: 0 }], { duration: 600 })]);
      el.remove(); el = null; mp.getAnimations().forEach(a => a.cancel()); mp.style.transformOrigin = ''; mp.classList.remove('zoomed');
      if (ok && spread && !calm.matches) { const old = $('#map canvas'), c = document.createElement('canvas'); LAND.draw(c, st.w, land, C.sky(sat(cap())).season); c.style.cssText = old.style.cssText; old.after(c); const [x, y] = LAND.pt(b.n), f = await this.flag([[x, y - 24], [x, y]], 1);
        await run(c, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(130px at ${x}px ${y}px)` }], { duration: 700 }); f.remove(); this.over = c; } },
    clean() { this.over?.remove(); this.over = null; }, get on() { return !!el; }
  };
})();
// 깃발이 길을 따라가고, 도착하면 전투
async function march() { const { from, war: to } = form, ids = [...pick]; if (!V.march(st, ids.length, from)) return deny('군량이 모자라요'); save(); roll(); must = false; close(); shutCity(); city = to; drawMap(); SFX.play('march'); form = { from, war: to, ids };
  busy = true; if (!calm.matches) { const L = LAND.way(from, to), z = mapV.z; mapV.look((L[0][0] + L[2][0]) / 2, (L[0][1] + L[2][1]) / 2, z, 0, 1); const e = await CLASH.flag(L); e.remove(); }
  if (GAME) return battle('atk', { from, to, ids });
  const o = st.w.own[to], foe = o ? V.inCity(st.w, to) : []; await fight(to, ids.map(i => H[i]), nat(), foe, lord(o)?.nat || 'qun', 'res'); }
// 도시가 전장이 되고 두 편의 카드가 놓임. 빈자리는 병사
async function fight(to, mine, mn, foe, fn, key, sub = '') { busy = true; BGM.hush(true); await CLASH.enter(to); busy = false; must = true; SFX.play('gong');
  const side = (L, n) => `<div class="fr">${(L.length ? L.slice(0, 6) : [SOLDIERS.find(s => s.f === n && s.t === 3)]).map(h => face(h)).join('')}${L.length > 6 ? `<span class="mo">+${L.length - 6}</span>` : ''}</div>`;
  box(`<h2>${to} ${key === 'def' ? '방어전' : '전투'}</h2>${side(foe, fn)}${sub}<div class="vsl">${ico('swords', 'bigi')}</div>${side(mine, mn)}<p>실제 게임에서는 카드 배틀이에요</p><div class="two"><button class="skb" data-${key}="0">짐</button><button class="skb gold" data-${key}="1">이김</button></div>`, key === 'def' ? '방어전' : '전투', 'bt'); }
let busy = false;
// ── 카드 게임 안에서: 싸움은 카드 배틀로 보내고 결과만 받음. w.fight는 결과를 받을 때까지 저장해 둠
const say = m => parent.postMessage(m, location.origin), LANDN = { sea: 'wu', river: 'wu', plain: 'wei', hill: 'shu' };
const armyOf = (l, ids, rank, form) => ({ lord: l || '', nat: lord(l)?.nat || 'qun', ids, rank, form });
function specOf(f) { const w = st.w, o = w.own[f.to], p = V.foe(w).plan, foe = f.kind === 'def' ? p.by[0] : o, ids = f.kind === 'def' ? V.army(w, p) : o ? V.inCity(w, f.to) : [], n = V.rankFor(w);
  const fo = Object.keys(CASTLE.FORM).filter(k => foe && Object.keys(w.own).some(c => w.own[c] === foe && CASTLE.traitOf(c) === k)) /* 적은 명산지를 가진 진형만 */;
  return { kind: f.kind, to: f.to, lands: V.count(w), land: WAR.dry(f.to) ? 'qun' : LANDN[WAR.landOf(f.to)] || 'wei', me: armyOf(w.me, f.ids || V.guard(w, f.to).map(h => h.id), { ...st.rank }, Object.keys(st.form).filter(k => st.form[k])), foe: armyOf(foe, ids.map(h => h.id), Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, n])), fo) }; }
async function battle(kind, x) { const w = st.w; w.fight = { kind, ...x, key: [R.y0 | 0, w.turn, kind, x.to].join('-') }; save(); busy = true; BGM.hush(true); await CLASH.enter(x.to); say({ jjg: 'fight', key: w.fight.key, spec: specOf(w.fight) }); }
/** 싸우다 나갔던 전투. 결과가 이미 났으면 그것부터 반영 */
function mid() { const f = st.w.fight; if (!f) return false; let r = null; try { r = JSON.parse(STORE.getItem('jjg_wres')); } catch (e) { } if (r?.key === f.key) return taken(r.ok), true;
  must = true; open = null; box(`<h2>${f.to} ${f.kind === 'def' ? '방어전' : '전투'}</h2><p>싸우던 전투가 있어요</p><button class="skb gold wd" id="again">이어서 싸우기</button>`, '전투', 'bk'); return true; }
function taken(ok) { const f = st.w.fight; if (!f) return; delete st.w.fight; busy = false; form = { from: f.from, war: f.to, ids: f.ids }; return f.kind === 'def' ? defended(ok) : result(ok); }
if (GAME) { document.body.classList.add('game'); addEventListener('message', e => { if (e.source === parent && e.origin === location.origin && e.data?.jjg === 'res' && st?.w?.fight?.key === e.data.key) taken(e.data.ok); }); }
async function result(ok) { const { from, war: to, ids } = form, w = st.w; must = false; close(); busy = true;
  if (!ok) { V.lose(st, ids); save(); SFX.play('lose'); await CLASH.leave(false); if (!calm.matches) (await CLASH.flag([...LAND.way(from, to)].reverse(), 1)).remove(); BGM.hush(false); busy = false; toast('물러났어요. 장수들이 한 턴 쉬어요'); turned(1); city = to; refresh(); return aim(to); }
  const r = V.win(st, ids, to); save(); SFX.play('conquer'); await CLASH.leave(true, true); BGM.hush(false); busy = false; city = to; refresh(); aim(to); CLASH.clean();
  if (r.pick.length) { must = true; form = { hire: r.pick, to }; hireBox(); } else toast(josa(to, '을', '를') + ' 얻었어요');
  if (r.gone) setTimeout(() => toast(r.gone + ' 세력이 무너졌어요'), 60); if (!must) turned(1); }
function hireBox() { const fu = V.full(st.w); box(`<h2>${form.to} 점령</h2><p>${fu ? `장수 자리가 찼어요 ${V.own(st.w).length}/${V.room(st.w)}` : '한 명을 등용할 수 있어요'}</p><div class="op3">${form.hire.map(h => { const p = V.price(st, h); return `<button class="opt${st.g < p || fu ? ' no' : ''}" data-hire="${h.id}">${face(h, 'big')}<b>${h.n}</b><span>${h.r}급 ${CASTLE.TROOP[h.t]}</span><span class="${st.g < p ? 'lk' : ''}">${ico('gold')}${num(p)}</span>${V.bond(st.w, h) ? '<em>인연 반값</em>' : ''}</button>`; }).join('')}</div><button class="skb wd" id="skip">그냥 보내기</button>`, '등용', 'bk'); }
// 한 턴이 지난 뒤: 적이 움직이고, 예고한 때가 되면 쳐들어옴
const EV = { ally: e => e.who.join('·') + ' 연합', plan: e => `${e.by.join('·')} 침공 ${e.to} ${WAR.FOE.WARN}턴`, off: () => '침공이 사라졌어요', split: () => '연합이 풀렸어요' };
/** 통일하면 그 판은 끝. 새 천하로만 이어짐 */
function overBox() { const o = V.over(st); if (!o) return false; const again = !!st.w.shown; st.w.shown = 1; must = true; open = null; form = {}; save(); BGM.hush?.(false); if (!again) SFX.play('conquer'); box(`<div class="ov1">${cardOf(BYN[R.w.me], 'big')}<h2>천하 통일</h2><b>${R.w.me}</b><div class="ov2"><span><b>${o.turn}</b>턴</span><span><b>${o.days}</b>일</span><span><b>${o.men}</b>장수</span></div></div><button class="skb gold wd" id="anew">새 천하</button>`, '천하 통일', 'bk'); return true; }
function turned(wait) { if (V.over(st)) { save(); refresh(); return overBox(); } const ev = V.after(st).filter(e => EV[e.k]); save(); refresh(); if (ev.length) setTimeout(() => { toast(ev.map(e => EV[e.k](e)).join(' · ')); if (ev.some(e => e.k === 'plan' || e.k === 'ally')) SFX.play('gong'); }, wait ? 1500 : 60); const p = V.due(R.w); if (p) defendBox(p); }
async function defendBox(p) { must = true; open = null; form = { def: 1 }; if (scene !== 'map') to('map'); shutCity(); mapV.look(...LAND.pt(p.to), Math.max(mapV.z, 1)); SFX.play('march'); if (GAME) return battle('def', { to: p.to });
  await fight(p.to, V.guard(R.w, p.to), nat(), V.army(R.w, p), lord(p.by[0]).nat || 'qun', 'def', `<p>${p.by.join('·')} ${V.army(R.w, p).length}명</p>`); }
async function defended(ok) { must = false; close(); busy = true; const r = V.defend(st, ok); save(); SFX.play(ok ? 'conquer' : 'lose'); await CLASH.leave(ok); BGM.hush(false); busy = false; city = r.to; refresh(); aim(r.to); toast([ok ? josa(r.to, '을', '를') + ' 지켰어요' : josa(r.to, '을', '를') + ' 잃었어요', r.split && '연합이 풀렸어요', r.yield && r.yield + ' 항복'].filter(Boolean).join(' · ')); overBox(); }
/** 장수를 내보냄: 그 도시의 재야가 됨 */
function freeBox(id) { const h = H[id]; if (h.n === R.w.me) return deny(); if (zz(h) === '탐색 중') return deny('탐색 중이에요'); form = {}; SFX.play('tap'); box(`<div class="qa">${face(h, 'big')}<h2>${h.n}</h2></div><p>내보내면 ${R.w.at[id]}의 재야가 돼요</p><div class="two"><button class="skb" id="mens">취소</button><button class="skb gold" data-freed="${id}">내보내기</button></div>`, h.n, 'bk'); }
// 내 장수 모두: 어디서 무엇을 하는지
function menBox() { open = null; form = {}; const w = st.w; SFX.play('tap'); const by = {}; V.own(w).forEach(h => (by[w.at[h.id]] ??= []).push(h)); box(`${head('내 장수', `<span class="lv">${V.own(w).length}/${V.room(w)}</span>`)}<h3>${ico('gold')}급여</h3><div class="op3">${CASTLE.PAY.map((t, i) => `<button class="opt${R.pay === i ? ' on' : ''}" data-pay="${i}" aria-pressed="${R.pay === i}"><b>${t.n}</b><span>${ico('gold')}−${Math.round(C.wageAll(st, i) * 100)}%</span><span>장수 효과 ×${t.e}</span></button>`).join('')}</div><div class="body long">${[cap(), ...Object.keys(by).filter(c => c !== cap())].filter(c => by[c]).map(c => `<h3>${c === cap() ? ico('home') : ico('flag')}${c}</h3><div class="ls">${by[c].map(h => { const at = C.where(st, h.id); return `<button class="hc" data-free="${h.id}">${face(h)}${h.n}<small>${zz(h) || (at ? B[at].n : '')}</small></button>`; }).join('')}</div>`).join('')}</div>${V.linked(w, cap()).some(c => V.inCity(w, c).length) ? `<div class="up"><button class="skb wd" id="home">${ico('foot')}${josa(cap(), '으로', '로')} 부르기</button></div>` : ''}`, '내 장수', 'bs'); }

// 다녀온 동안: 시간이 많이 지났을 때 한 번 보여 주고 바로 거두게 함
const DONE = d => d.k === 'r' ? [d.c, '가뭄', IC.sun] : d.k === 'j' ? [CASTLE.FORM[d.t].n, '익힘', IC.flag] : d.k === 'b' ? [`${d.c === R.main ? '' : d.c + ' '}${B[d.b].n}`, 'Lv ' + d.lv, pic(d.b)] : d.k === 't' ? [CASTLE.TECH[d.t].n + ' 연구', 'Lv ' + d.lv, IC.up] : [CASTLE.TROOP[d.t], RN[d.r], IC.swords];
let wel = null; const amt = { g: ['gold', '금'], f: ['rice', '군량'] };
function welcome(min, done) { wel = [min, done]; open = null; box(`<h2>${dur(Math.round(min))} 만이에요</h2><ul>${done.slice(-6).map(DONE).map(([n, v, i]) => `<li><img src="${i}" alt="">${n}<b>${v}</b></li>`).join('')}</ul><div class="two">${['g', 'f'].map(k => `<button class="skb gold${sumOf(k) < 1 ? ' no' : ''}" data-take="${k}">${ico(amt[k][0])}${sumOf(k) < 1 ? '거뒀어요' : num(sumOf(k)) + ' 거두기'}</button>`).join('')}</div>`, '다녀온 동안', 'bk'); }
const skyKey = () => { const k = C.sky(st); return k.season + k.weather; };
function advance(min = 0) { if (!st) return; const was = st.t, asks = st.asks.length, tr = st.trip && st.trip.end > st.t, sk = skyKey(), all = C.step(R, now()), done = all.filter(d => d.k !== 'e' && (d.k !== 'r' || R.dry?.c[0] === d.c)), gone = min || (st.t - was) / MIN, back = tr && st.trip.end <= st.t;
  if (done.length) { SFX.play(done.some(d => d.k === 'd') ? 'rankup' : done.some(d => d.k === 'b') ? 'built' : 'formation'); if (gone < 30) toast(done.map(d => DONE(d).slice(0, 2).join(' ')).slice(0, 3).join(' · ') + (done.some(d => d.b === 'hall' && d.c === R.main) ? ' · 팩권 +1' : '')); } if (gone >= 30 && !must && !busy) welcome(gone, done);
  if (all.length || sk !== skyKey() || back || st.asks.length !== asks || gone >= 30) refresh(); else tick(); if (all.length || back || gone >= 1) save(); }
function start() { must = true; open = null; if (!drawnMap) { const c = $('#map canvas'); c.width = LAND.IW; c.height = LAND.IH; c.getContext('2d').drawImage(land, 0, 0); mapV.look(LAND.IW / 2, LAND.IH / 2, 1); } box(`<h2>누구로 시작할까요?</h2><div class="op2">${Object.keys(WAR.START).map(n => `<button class="opt" data-lord="${n}" style="--c:${lord(n).c}">${face(BYN[n], 'big')}<b>${n}</b><span>${lord(n).city[0]}</span></button>`).join('')}</div>`, '세력 고르기', 'bk'); }
function found(n, keep) { if (!keep) { off = 0; R = CASTLE.fresh(now()); } R.w = V.fresh(n); V.found(R, now()); at(cap()); for (const b in st.on) st.on[b] = st.on[b].filter(i => st.w.side[i] === n && st.w.at[i] === cap()); if (st.trip && st.w.side[st.trip.id] !== n) st.trip = null; shown = { g: st.g, f: st.f }; drawnMap = placed = ''; }

// 새 천하의 인트로. 누르면 끝 장면, 끝 장면에서 누르거나 잠시 두면 지도로
async function opening() { if (typeof INTRO === 'undefined') return; busy = true; const w = document.createElement('div'), b = document.createElement('div'), k = document.createElement('button'), own = {}; for (const l in WAR.LORD) WAR.LORD[l].city.forEach(c => { own[c] = l; });
  w.id = 'intro'; k.className = 'skb'; k.textContent = '건너뛰기'; w.append(b, k); document.body.append(w); folk('stop'); amb('stop'); BGM.hush(true); let end = null; const on = e => { if (e.type === 'keydown' && !['Escape', 'Enter', ' '].includes(e.key)) return; e.preventDefault(); end ? end() : (k.hidden = true, INTRO.skip()); }; w.addEventListener('click', on); addEventListener('keydown', on);
  try { await INTRO.play(b, { img: land, own, me: R.w.me, dir: 'intro/p/', card: 'intro/c/' }); k.hidden = true; await new Promise(r => { end = r; setTimeout(r, 5000); }); } catch (e) { console.warn(e); } removeEventListener('keydown', on); w.remove(); BGM.hush(false); busy = false; }

addEventListener('click', e => {
  if (busy) return; const t = e.target, q = s => t.closest(s), d = (k, s = `[data-${k}]`) => q(s)?.dataset[k]; let x;
  if (x = d('lord')) { must = false; found(x, form.keep); save(); close(); scene = ''; SFX.play('place'); return opening().then(() => to('map', 1)); } if (!st?.w) return;
  if (t.id === 'ov' || q('.x')) return must || (SFX.play('back'), close()); if (q('.x2')) return SFX.play('back'), shut();
  if (x = d('take')) { harvest(x, 1); return sumOf('g') >= 1 || sumOf('f') >= 1 ? welcome(...wel) : close(); } if (x = d('get')) return harvest(x, 1);
  if ((x = q('.bub')) && 'market farm'.includes(x.dataset.u)) return harvest(x.dataset.u === 'market' ? 'g' : 'f');
  if (q('#go')) return SFX.play('tap'), scene === 'map' ? to('town', 0, cap()) : to('map'); if (q('#men,#mens')) return menBox();
  if (x = d('z')) return (scene === 'map' ? mapV : townV).step(+x); if (q('#spin')) { TOWN.turn(1); SFX.play('tap'); return drawTown(); }
  if (x = d('in')) { SFX.play('tap'); return to('town', 0, x); } if (x = d('hop')) return hop(+x);
  if (x = d('ask')) return askBox(+x); if (x = d('ans')) { advance(); const r = C.answer(st, form.ask, +x); if (!r) return deny('모자라요'); SFX.play('coin'); save(); roll(); close(); return refresh(); }
  if (x = d('c')) return choose(x); if (x = d('b')) return enter(x);
  if (x = d('tab')) { tab = x; SFX.play('tap'); return sheet(); }
  if (x = d('id')) { advance(); if (open && (open !== 'inn')) { const r = C.put(st, open, x); if (r === 'no') return deny('탐색 중이에요'); SFX.play(r === 'on' ? 'place' : 'unpick'); save(); refresh(); }
    else if (zz(H[x])) return deny(zz(H[x])); else if (form.war && !pick.includes(x) && guest(H[x]) && pick.filter(i => guest(H[i])).length >= WAR.FOE.GUEST) return deny(`다른 나라 장수는 ${WAR.FOE.GUEST}명까지예요`); else { SFX.play(pick.includes(x) ? 'unpick' : 'place'); if (open) { pick = pick[0] === x ? [] : [x]; sheet(); } else { pick = pick.includes(x) ? pick.filter(i => i !== x) : [...pick, x].slice(-8); form.war ? warBox(form.from) : callBox(form.to); } } return $(`#sheet [data-id="${x}"]`)?.focus({ preventScroll: true }); }
  if (q('#lvup')) { advance(); const w = C.why(st, open); if (w) return deny(w.k === 'poor' ? lack(w) : ''); C.build(st, open); SFX.play('anvil'); save(); roll(); close(); return refresh(); }
  if (x = d('work')) { if (st.work) return; form.w = x; SFX.play('tap'); return sheet(); }
  if (q('#raise')) { advance(); const r = C.workNo(st); if (r || !form.w) return deny(r?.k === 'poor' ? lack(r) : ''); C.raise(st, form.w); SFX.play('anvil'); save(); roll(); return refresh(); }
  if (q('[data-dry]')) { SFX.play('tap'); return dryBox(); } if (x = d('rel')) { if (R.dry?.a != null) return; advance(); if (!R.dry) return close(); if (!C.relief(st, +x)) return deny('군량이 모자라요'); SFX.play(+x > 1 ? 'tap' : 'coin'); save(); roll(); close(); return refresh(); }
  if (x = d('eat')) { advance(); st.eat = +x; SFX.play('tap'); save(); return refresh(); } if (x = d('pay')) { advance(); R.pay = +x; save(); refresh(); return menBox(); }
  if (x = d('tax')) { advance(); st.tax = +x; SFX.play('tap'); save(); return refresh(); } if (x = d('hr')) { form.h = +x; SFX.play('tap'); return sheet(); } if (x = d('amt')) { form.n = +x; SFX.play('tap'); return sheet(); }
  if (q('#send')) { if (!pick[0]) return deny(); C.send(st, pick[0], form.h); SFX.play('hoof'); save(); close(); return refresh(); }
  if (x = d('back')) { if (x === 'hero') { const m = V.meet(st); if (!V.hire(st, m, st.w.at[st.trip.id])) return deny(V.full(st.w) ? '장수 자리가 찼어요' : '금이 모자라요'); C.back(st, 'hero'); SFX.play('formation'); toast(josa(m.n, '이', '가') + ' 함께해요'); } else { C.back(st, +x); SFX.play('coin'); } save(); roll(); close(); return refresh(); }
  if (x = d('drill')) { advance(); const r = C.drillOf(st, +x); if (!r || r.no) return deny(r?.no.k === 'poor' ? lack(r.no) : r?.no.k === 'busy' ? '한 번에 한 병종만 훈련해요' : r?.no.k === 'land' ? '이 병종의 명산지를 가져야 해요' : ''); C.drill(st, +x); SFX.play('anvil'); save(); roll(); return refresh(); }
  if (q('#learn')) { advance(); const r = C.formOf(st); if (!r || r.no) return deny(r?.no?.k === 'poor' ? lack(r.no) : r?.no?.k === 'busy' ? '한 번에 하나만 연구해요' : ''); C.learn(st); SFX.play('tap'); save(); roll(); return refresh(); }
  if (x = d('lab')) { advance(); const r = C.labOf(st, x); if (!r || r.no) return deny(r?.no.k === 'poor' ? lack(r.no) : r?.no.k === 'busy' ? '한 번에 하나만 연구해요' : ''); C.study(st, x); SFX.play('tap'); save(); roll(); return refresh(); }
  if (x = d('deal')) { advance(); const buy = x === '1', n = C.deal(st, buy, Math.round(C.dealLeft(st) * form.n / 10) * 10); if (!n) return deny(C.dealLeft(st) < 1 ? '이번 시세에는 다 팔렸어요' : buy ? '금이 모자라요' : '군량이 모자라요'); SFX.play('coin'); toast('군량 ' + num(n) + (buy ? ' 샀어요' : ' 팔았어요')); save(); roll(); return refresh(); }
  if (q('#fest')) { advance(); if (!C.party(st)) return deny(st.fest > st.t ? '' : '군량이 모자라요'); SFX.play('party'); save(); roll(); close(); return refresh(); }
  if (q('#call')) { pick = []; SFX.play('tap'); return callBox(city); } if (x = d('call')) { pick = []; SFX.play('tap'); return callBox(x); } if (q('#home')) { pick = []; return callBox(cap()); } if (q('#war')) { pick = []; form = {}; SFX.play('tap'); return warBox(); } if (x = d('from')) { SFX.play('tap'); return warBox(x); }
  if (q('#move')) { if (!pick.length) return deny(); const n = V.move(st, pick, form.to); SFX.play('hoof'); toast(n + '명이 옮겼어요'); save(); close(); return refresh(); }
  if (q('#rest')) { V.pass(st); SFX.play('tap'); toast(st.w.turn + '턴이 됐어요'); turned(1); if (must) return; if (form.war) { const f = form.from; form = {}; bars(); return warBox(f); } bars(); return callBox(form.to); }
  if (q('#march')) { if (!pick.length) return deny(); return march(); } if (x = d('res')) return result(x === '1');
  if (x = d('hire')) { if (!V.hire(st, H[x], form.to)) return deny(V.full(st.w) ? '장수 자리가 찼어요' : '금이 모자라요'); must = false; SFX.play('formation'); toast(josa(H[x].n, '이', '가') + ' 함께해요'); save(); roll(); close(); return turned(1); } if (q('#skip')) { must = false; close(); return turned(); }
  if (q('#out')) { SFX.play('back'); save(); return say({ jjg: 'lobby' }); } if (q('#again')) { must = false; close(); const f = st.w.fight; return battle(f.kind, f); }
  if (q('#anew')) { SFX.play('tap'); must = false; form = {}; return start(); }
  if (x = d('def')) return defended(x === '1'); if (x = d('free')) return freeBox(x); if (x = d('freed')) { V.dismiss(st, x); SFX.play('back'); save(); refresh(); return menBox(); }
  if (x = d('h')) { if (must) return; close(); SFX.play('tap'); off += x * HR; return advance(x * 60); }
  if (q('#re')) { if (must) return; SFX.play('tap'); open = null; return box('<h2>처음부터 할까요?</h2><p>지금 성은 사라져요</p><div class="two"><button class="skb x">취소</button><button class="skb gold" id="yes">처음부터</button></div>', '처음부터', 'bk'); } if (q('#yes')) { form = {}; return start(); }
  if (q('#snd')) { SFX.toggle(); return snd(); }
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { mapV.put(); townV.put(); if (st?.w) tick(); }, 120); }); addEventListener('keydown', e => { if (e.key === 'Escape') $('#ov').hidden ? shut() : close(); });
const snd = () => { $('#snd').innerHTML = ico(SFX.muted ? 'mute' : 'sound'); };
document.querySelectorAll('i[data-i]').forEach(e => { e.style.backgroundImage = `url(${IC[e.dataset.i]})`; }); $('#spin').innerHTML = ico('turn'); snd(); BGM.scene('menu');
Promise.all([land.decode(), faces.decode(), document.fonts.ready]).catch(() => { }).then(() => {
  let o = null; try { o = JSON.parse(STORE.getItem(KEY)); R = CASTLE.load(o?.st); off = o?.off || 0; if (R?.w) V.found(R, R.city[R.main].t); if (R) at(R.main); } catch (e) { R = st = null; }
  if (st?.w) { shown = { g: st.g, f: st.f }; to('map', 1); advance(); if (GAME && mid()) { } else if (!must && !overBox() && V.due(R.w)) defendBox(V.due(R.w)); } else { form = { keep: !!st }; if (!R) { R = CASTLE.fresh(now()); at(R.main); } start(); }
  setInterval(() => { if (!document.hidden && st.w && !busy) advance(); }, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden && st.w && !busy) advance(); }); });
}

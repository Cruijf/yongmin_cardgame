// 도시 주민: 길을 걷고, 건물에 드나들고, 짐을 나르고, 광장에서 이야기함. 도시 그림과 같은 캔버스에서 움직인 자리만 1초에 10번 다시 찍음
// FOLK.start(canvas, {pop, mood, lv, busy, trip, fest, hour, drill, nat, asks, season, weather, drought(0~1), gens(이 도시의 장수 [{id, job(일하는 건물)}], 앞에서부터 여덟), calm}) 상태가 바뀔 때마다 다시 불러도 이어서 걸음 / stop() / pause(bool) / redraw() / spot(id) / free(id)
const FOLK = (() => {
  const S = 16, FPS = 10, DT = 1 / FPS, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // 방향 0=+y 1=-x 2=-y 3=+x
  let cv = null, cx = null, st = null, work = null, img = null, zb = null, list = [], extra = [], tm = 0, held = false, live = false, sig = '', touch = 0, tick = 0;
  const askers = new Map(), cbs = [], ticks = [];
  // 가뭄(또는 민심이 바닥)이면 느리고 자주 멈춤, 비 오면 종종걸음
  const weary = () => Math.max(st.drought || 0, st.mood < 30 ? .5 : 0), pace = a => (1 - .4 * weary()) * (st.weather === 'rain' && a.k !== 'guard' ? 1.25 : st.weather === 'snow' ? .9 : 1);

  // ── 그림 ── folkart.js의 사람과 짐승. 신나서 뛰기(cheer)는 선 그림을 1도트 들어 올림
  const FR = { walk: 4, carry: 4, work: 2, cheer: 2, stand: 1 }, NAT = { wei: 0, shu: 1, wu: 2, qun: 3 }, cache = {}, foot = k => k === 'ox' ? [4, 7, 9, 15] : k === 'hero' ? [6, 6, 13, 13] : [3, 3, 7, 7];
  const art = (k, act, f, c, r) => { if (act === 'cheer') act = 'stand'; f %= FR[act]; if (k === 'guard') c = NAT[st.nat] ?? 0; const id = [k, act, f, c, r].join(); return cache[id] ??= VOX.bake(FOLKART[k](act, f, c), r); };

  // ── 한 사람 찍기 ── 건물 깊이(TOWN.dep)와 비교해 가려진 점은 건너뜀
  const box0 = () => [1e9, 1e9, -1, -1], grow = (b, X, Y) => { if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X > b[2]) b[2] = X; if (Y > b[3]) b[3] = Y; }, hits = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
  const blend = (m, r, g, b, k) => { const f = (u, v) => u + (v - u) * k | 0; return 0xff000000 | f(m >> 16 & 255, b * .72) << 16 | f(m >> 8 & 255, g * .9) << 8 | f(m & 255, r); };
  const paint = a => {
    const W = TOWN.IW, H = TOWN.IH, [ox, oy] = TOWN.orig(TOWN.rot), r = (TOWN.rot + a.h) & 3, s = art(a.k, a.act, a.f, a.c, r), p = TOWN.rotT(TOWN.rot, Math.round(a.x), Math.round(a.y)), L = s.list, b = box0(), [fx, fy, fw, fd] = foot(a.k), g = [[fx, fy], [fd - 1 - fy, fx], [fw - 1 - fx, fd - 1 - fy], [fy, fw - 1 - fx]][r], x0 = p[0] - g[0], y0 = p[1] - g[1], z0 = (TOWN.rise?.(a.x, a.y) || 0), hop = a.act === 'cheer' ? a.f & 1 : 0;
    for (let i = 0; i < 9; i++) { const u = p[0] + i % 3, v = p[1] - 1 + (i / 3 | 0), X = u - v + ox, Y = ((u + v) >> 1) - z0 + oy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (TOWN.dep[q] <= u + v + z0 + 1 && zb[q] === TOWN.dep[q]) { const c = TOWN.col[q]; work[q] = 0xff000000 | (c >> 16 & 255) * .72 << 16 | (c >> 8 & 255) * .72 << 8 | (c & 255) * .72; grow(b, X, Y); } } // 발밑 그림자
    let glow = 0; if (night()) { const q = (((p[0] + p[1]) >> 1) - z0 + oy) * W + p[0] - p[1] + ox, c = TOWN.col[q] || 0; glow = Math.max(0, Math.min(.75, ((c & 255) - 85) / 130)); } // 등불 옆에서는 사람도 밝게
    for (let i = 0; i < L.length; i += 7) { const x = L[i] + x0, y = L[i + 1] + y0, z = L[i + 2] + z0 + hop, X = x - y + ox, Y = ((x + y) >> 1) - z + oy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X, d = x + y + z + 1; if (d >= zb[q]) { zb[q] = d; work[q] = glow ? blend(TOWN.mix(L[i + 3], L[i + 4], L[i + 5], 0), L[i + 3], L[i + 4], L[i + 5], glow) : TOWN.mix(L[i + 3], L[i + 4], L[i + 5], L[i + 6]); grow(b, X, Y); } }
    if (a.k === 'guard' && a.role === 'guard' && night()) for (const [u, v, z] of [[1, 3, 4], [2, 3, 4], [1, 3, 5], [2, 3, 5], [2, 3, 6]]) { const x = p[0] + u, y = p[1] + v, X = x - y + ox, Y = ((x + y) >> 1) - z + oy, q = Y * W + X; if (X >= 0 && X < W && Y >= 0 && Y < H && x + y + z >= zb[q]) { zb[q] = x + y + z; work[q] = TOWN.mix(255, z === 5 ? 214 : 150, z === 5 ? 120 : 70, 1); grow(b, X, Y); } } // 밤 순찰 등불
    a.r = b; };
  const wipe = b => { const W = TOWN.IW; for (let y = b[1]; y <= b[3]; y++) { const p = y * W + b[0], e = y * W + b[2] + 1; work.set(TOWN.col.subarray(p, e), p); zb.set(TOWN.dep.subarray(p, e), p); } };
  const all = () => [...list, ...extra, ...askers.values()];
  function show(full) {
    if (!work) return; const A = all().filter(a => a.gone || !a.hide || a.r); let bad = [];
    if (full) { work.set(TOWN.col); zb.set(TOWN.dep); A.forEach(a => { a.r = null; }); }
    const moved = A.filter(a => { const k = a.hide ? '' : [Math.round(a.x), Math.round(a.y), a.act, a.f % FR[a.act], a.h, a.k, a.c].join(); if (!full && k === a.key) return false; a.key = k; return true; });
    for (const a of moved) if (a.r && a.r[2] >= 0) { wipe(a.r); bad.push(a.r); }
    const mv = new Set(moved); for (const a of A) if (!a.hide && (mv.has(a) || a.r && bad.some(b => hits(a.r, b)))) { paint(a); if (mv.has(a) && a.r[2] >= 0) bad.push(a.r); } else if (a.hide) a.r = null;
    if (full) cx.putImageData(img, 0, 0); else for (const b of bad) cx.putImageData(img, 0, 0, b[0], b[1], b[2] - b[0] + 1, b[3] - b[1] + 1); }

  // ── 길 찾기 ── 칸 + 방향으로 찾아 꺾는 횟수를 줄이고, 사람마다 조금씩 다른 길을 고름. 오른쪽으로 걸어 마주 오는 사람과 안 겹침
  const STAND = ['13,11', '10,13', '13,13', '24,13', '21,25'], free = (x, y) => x >= 0 && x < 32 && (TOWN.road(x, y) || y >= 11 && y <= 12 && x >= 26 && x < 30) && !STAND.includes(x + ',' + y) && y < 32;
  function path(x0, y0, x1, y1) {
    const id = (x, y, d) => (y * 32 + x) * 4 + d, cost = new Map(), from = new Map(), jit = Array.from({ length: 64 }, () => rnd(0, 1.6)), Q = [[0, x0, y0, -1, -1]]; let end = -1;
    while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [c, x, y, d, me] = Q.splice(m, 1)[0]; if (x === x1 && y === y1) { end = me; break; } if (me >= 0 && c > cost.get(me)) continue;
      for (let k = 0; k < 4; k++) { const X = x + DIR[k][0], Y = y + DIR[k][1]; if (!free(X, Y) && !(X === x1 && Y === y1)) continue; const n = c + 4 + (d >= 0 && d !== k ? 3 : 0) + jit[(X * 7 + Y * 13) & 63], i = id(X, Y, k); if (n < (cost.get(i) ?? 1e9)) { cost.set(i, n); from.set(i, me); Q.push([n, X, Y, k, i]); } } }
    if (end < 0) return null; const out = []; for (let i = end; i >= 0; i = from.get(i)) out.unshift([(i >> 2) % 32, i >> 7, i & 3]); return out; }
  const go = (a, tx, ty, from) => { // 길 위의 꺾는 점들을 할 일에 더함
    const [fx, fy] = from || [a.x, a.y], sx = Math.floor(fx / S), sy = Math.floor(fy / S), P = path(sx, sy, tx, ty), q = []; if (!P) return null; if (!P.length) return [];
    const lx = d => d === 0 ? 6 + a.j : 10 + a.j, ly = d => d === 1 ? 6 + a.j : 10 + a.j, d0 = P[0][2]; q.push(d0 & 1 ? ['to', fx, sy * S + ly(d0)] : ['to', sx * S + lx(d0), fy]);
    P.forEach(([x, y, d], i) => { const n = P[i + 1]?.[2]; if (n === d) return; const v = d & 1 ? n : d, h = d & 1 ? d : n; q.push(['to', x * S + (v === undefined ? 8 : lx(v)), y * S + (h === undefined ? 8 : ly(h))]); }); return q; };
  const open = b => st.lv?.[b] > 0 && !(st.busy || []).includes(b), at = q => { const e = [...q].reverse().find(s => s[0] === 'to'); return e && [e[1], e[2]]; };
  const door = b => { const [x, y, n, r, d] = TOWN.LOT[b]; return { d, p: r === 3 ? [(x + n) * S, (y + n / 2) * S] : [(x + n / 2) * S, (y + n) * S], v: r === 3 ? [-15, 0] : [0, -15] }; };
  /** 건물로 들어가 t초 머물고 나옴 */
  const enter = (a, b, t, from) => { const { d, p, v } = door(b), q = go(a, d[0], d[1], from); if (!q) return null; return [...q, ['to', p[0], p[1]], ['to', p[0] + v[0], p[1] + v[1]], ['in', b], ['hide', t], ['out'], ['to', p[0], p[1]], ['to', d[0] * S + 8, d[1] * S + 8]]; };

  // ── 하루 일 ──
  const PLZ = [[[190, 164], [190, 171]], [[167, 190], [174, 190]], [[214, 187], [221, 187]], [[189, 214], [189, 221]], [[190, 189], [197, 189]]], seat = PLZ.map(() => [null, null]); // 광장에서 마주 서는 자리
  const FIELD = [[50, 370, 72, 42], [50, 434, 72, 56], [242, 370, 56, 42]], STROLL = [[24, 8], [24, 16], [25, 12], [20, 24], [20, 29], [16, 26], [24, 26], [12, 28], [17, 7], [11, 8], [28, 12]], SHOP = ['market', 'store', 'inn', 'school', 'shrine', 'home', 'hall', 'farm', 'port'];
  const leave = a => { seat.forEach(s => s.forEach((o, i) => { if (o === a) s[i] = null; })); };
  const chat = a => { let i = seat.findIndex(s => !!s[0] !== !!s[1] && !s.some(o => o?.k === 'kid')); if (i < 0) { const e = seat.map((s, i) => s[0] || s[1] ? -1 : i).filter(i => i >= 0); if (!e.length) return null; i = pick(e); } const n = seat[i][0] ? 1 : 0, p = PLZ[i][n], q = go(a, Math.floor(p[0] / S), Math.floor(p[1] / S)); if (!q) return null; seat[i][n] = a; const face = PLZ[i][0][0] === PLZ[i][1][0] ? (n ? 2 : 0) : (n ? 1 : 3); return [...q, ['to', ...p], ['talk', i, n, face]]; };
  const fail = [['wait', 2, 'stand']];
  const plan = {
    walk(a) { if (st.fest && Math.random() < .75) return dance(a); if (Math.random() < .55 * weary()) { const q = go(a, ...pick(STROLL)); if (q) return [...q, ['wait', rnd(7, 14), 'stand']]; } if (Math.random() < .4) { const c = chat(a); if (c) return c; } if (Math.random() < .3) { const q = go(a, ...pick(STROLL)); if (q) return [...q, ['wait', rnd(2, 5), 'stand']]; } const b = pick(SHOP.filter(b => open(b) && b !== a.last)); a.last = b; return b && enter(a, b, rnd(3, 11)) || fail; },
    port(a) { const R = [['farm', 'store'], ['store', 'market'], ['farm', 'inn'], ['port', 'market'], ['port', 'store']].filter(r => r.every(open)); if (!R.length) return plan.walk(a); const [x, y] = pick(R), i = enter(a, x, 3); if (!i) return fail; const j = enter(a, y, 3, at(i)); return j ? [...i.slice(0, -3), ['load', 1], ...i.slice(-3), ...j.slice(0, -3), ['load', 0], ...j.slice(-3)] : fail; }, // 짐을 지고 나와 옮기고, 빈손으로 나옴
    farm(a) { const F = FIELD[a.n % 3]; if (!a.on) { a.on = 1; a.x = F[0] + rnd(0, F[2]); a.y = F[1] + rnd(0, F[3]); } const q = []; for (let i = 0; i < 4; i++) q.push(['to', Math.min(F[0] + F[2], Math.max(F[0], a.x + rnd(-26, 26))), F[1] + Math.round(rnd(0, F[3]) / 5) * 5], ['wait', rnd(3, 7) * (1 - .6 * weary()), 'work', .55 + .4 * weary(), pick([0, 3, 1])], ['wait', rnd(1, 2.5) + 7 * weary(), 'stand']); return q; },
    kid(a) { if (a.lead && list.includes(a.lead)) return [['follow', 9]]; const p = pick([[11, 11], [12, 10], [11, 14], [15, 12], [17, 12], [11, 16], [12, 18], [8, 11], [6, 12], [14, 17], [17, 17]]), q = go(a, ...p); return !q ? fail : weary() ? [...q, ['wait', rnd(4, 9), 'stand']] : [...q, ...(Math.random() < (st.weather === 'snow' ? .7 : .3) ? [['wait', rnd(1, 2.5), 'cheer', .25]] : [])]; },
    dog(a) { const q = go(a, ...pick([...STROLL, [11, 12], [15, 11], [12, 18], [8, 12]])); return q ? [...q, ['wait', rnd(2, 6), 'work', .5]] : fail; },
    hen(a) { const q = []; for (let i = 0; i < 5; i++) q.push(['to', 186 + rnd(-12, 4) - 30, 420 + rnd(-10, 8)], ['wait', rnd(1, 4), 'work', .3]); return q; },
    ox(a) { if (a.lead) return [['follow', 20]]; a.row = ((a.row ?? 0) + 1) % 6; const y = 440 + a.row * 8, E = a.x < 270; return [['to', a.x, y], ['to', E ? 292 : 250, y], ['wait', rnd(1, 3), 'stand']]; },
    trade(a) { a.far = !a.far; if (a.far) { const q = go(a, 12, 31); return q ? [...q, ['to', 186, 504], ['to', 186, 900], ['wait', rnd(8, 20), 'stand']] : fail; } const F = [202, 504], q = enter(a, open('inn') && Math.random() < .4 ? 'inn' : 'market', rnd(6, 12), F); return q ? [['to', 202, a.y], ['to', ...F], ...q] : fail; }, // 먼 길에서 소를 끌고 오가는 상인
    guard(a) { a.leg = (a.leg || 0) + 1; const P = [[11, 20], [11, 12], [20, 12], [12, 11], [12, 14]][a.leg % 5], q = go(a, ...P); return q ? [...q, ['wait', rnd(2, 4), 'stand', 0, pick([0, 3])]] : fail; },
    // 장수: 맡은 건물을 살피고, 서로 이야기하고, 군영 앞에서 무예를 갈고, 거리를 둘러봄
    hero(a) { const r = Math.random(); if (r < .3) { const c = chat(a); if (c) return c; } if (r < .5 && a.job && open(a.job)) { const q = enter(a, a.job, rnd(3, 6)); if (q) return q; } if (r < .65 && open('camp') && FOLKART.hero.arms(a.c) && !night()) { const d = door('camp').d, q = go(a, ...d); if (q) return [...q, ['wait', rnd(4, 7), 'work', .6]]; } const q = go(a, ...pick([...STROLL, [11, 14], [15, 12], [12, 10], [11, 16]])); return q ? [...q, ['wait', rnd(3, 7), 'stand', 0, pick([0, 3])]] : fail; },
    shop(a) { return [['wait', rnd(4, 9), 'stand', 0, a.face], ['wait', 2, 'work', .5, a.face]]; } };
  const dance = a => { const n = a.n % 10, t = n / 10 * 6.283, p = [192 + Math.cos(t) * 17, 194 + Math.sin(t) * 17], q = go(a, Math.floor(p[0] / S), Math.floor(p[1] / S)); return q ? [...q, ['to', ...p], ['wait', rnd(14, 26), 'cheer', .3, Math.abs(p[0] - 192) > Math.abs(p[1] - 194) ? (p[0] > 192 ? 1 : 3) : (p[1] > 194 ? 2 : 0)]] : null; };

  function step(a) { // 0.1초
    const s = a.q[0]; if (!s) { a.q = plan[a.role](a) || fail.slice(); return; } const nxt = () => { a.q.shift(); a.t = 0; }; a.t = (a.t || 0) + DT;
    if (s[0] === 'to') { const dx = s[1] - a.x, dy = s[2] - a.y, v = a.v * DT * pace(a), X = Math.abs(dx) > .01, d = X ? dx : dy, m = Math.min(v, Math.abs(d)); if (!X && Math.abs(dy) < .01) return nxt(), step(a);
      if (X) { a.x += Math.sign(d) * m; a.h = d > 0 ? 3 : 1; } else { a.y += Math.sign(d) * m; a.h = d > 0 ? 0 : 2; } a.act = a.load ? 'carry' : 'walk'; a.w = (a.w || 0) + m; a.f = Math.floor(a.w / (a.k === 'kid' ? 2.6 : 2.4)); if (a.trail) { a.trail.push([a.x, a.y, a.h, a.f]); if (a.trail.length > 40) a.trail.shift(); } return; }
    if (s[0] === 'wait') { a.act = s[2]; if (s[4] !== undefined) a.h = s[4]; a.f = s[3] ? Math.floor(a.t / s[3]) : 0; return a.t >= s[1] && nxt(); }
    if (s[0] === 'talk') { const o = seat[s[1]][1 - s[2]], met = o && o.q[0]?.[0] === 'talk'; a.h = s[3]; if (met && !a.met) a.met = rnd(6, 13), a.t = 0; const turn = met && (Math.floor(a.t / 1.6) & 1) === s[2]; a.act = turn && a.t % 1.6 < .7 && FR.cheer ? 'cheer' : 'stand'; a.f = Math.floor(a.t / .35); if (a.t > (a.met || 12) || a.met && !met) { a.met = 0; leave(a); nxt(); } return; }
    if (s[0] === 'in' || s[0] === 'out') { a.hide = s[0] === 'in'; return nxt(); } if (s[0] === 'hide') return a.t >= s[1] && nxt(); if (s[0] === 'load') { a.load = s[1]; nxt(); return step(a); }
    if (s[0] === 'follow') { const T = a.lead.trail, p = T?.[T.length - s[1]]; if (!list.includes(a.lead)) { a.lead = null; return nxt(); } if (p) { const m = Math.abs(p[0] - a.x) + Math.abs(p[1] - a.y); [a.x, a.y] = p; a.act = m > .05 ? 'walk' : a.lead.act; a.h = p[2]; a.f = p[3] + 1; } return; }
    if (s[0] === 'end') a.gone = true; }

  // ── 누가 있나 ── 인구에 따라 12~26명, 밤에는 절반 아래로. 앞에서부터 채움
  const CAST = [['man', 'walk'], ['porter', 'port'], ['farmer', 'farm'], ['woman', 'walk'], ['guard', 'guard'], ['kid', 'kid'], ['kid', 'kid'], ['elder', 'walk'], ['farmer', 'farm'], ['man', 'walk'], ['merchant', 'walk'], ['porter', 'port'], ['woman', 'walk'], ['man', 'walk'], ['farmer', 'farm'], ['woman', 'walk'], ['kid', 'kid'], ['porter', 'port'], ['merchant', 'trade'], ['ox', 'ox'], ['merchant', 'walk'], ['woman', 'walk'], ['farmer', 'farm'], ['man', 'walk'], ['porter', 'port'], ['woman', 'walk']];
  const night = () => st.hour >= 20 || st.hour < 5, SP = { man: 9, woman: 8.5, kid: 17, elder: 5.5, porter: 8, farmer: 7, guard: 8, merchant: 7.5, dog: 13, hen: 6, ox: 4, hero: 8.5 }, wake = [[11, 11], [12, 12], [11, 15], [16, 12], [18, 11], [8, 11], [12, 18], [11, 22], [14, 17], [19, 12]];
  const born = ([k, role], n) => { const p = wake[n % wake.length], a = { k, role, n, c: n * 7 % 3, x: p[0] * S + 8, y: p[1] * S + 8, h: 0, act: 'stand', f: 0, j: Math.round(rnd(-1, 1)), v: SP[k] * rnd(.9, 1.1), q: [], key: null }; if (k === 'kid') { a.trail = []; const L = list.find(o => o.k === 'kid' && !o.lead); if (L && n === 6) a.lead = L; } if (role === 'trade') a.trail = []; if (k === 'ox') a.lead = list.find(o => o.role === 'trade'); return a; };
  const post = (k, x, y, h, o) => ({ k, role: 'post', n: 0, c: 0, x, y, h, act: 'stand', f: 0, j: 0, v: 8, q: [['stay']], key: null, ...o });
  function cast() {
    const wet = st.weather === 'rain', want = Math.round(Math.max(12, Math.min(26, 12 + ((st.pop || 100) - 100) / 90)) * (wet ? .75 : 1 - .25 * (st.drought || 0))), day = CAST.slice(0, want), on = new Map(list.map(a => [a.n, a])), keep = [];
    day.forEach((c, n) => { if (wet && c[1] === 'kid') return; if (night() && !(c[1] === 'guard' || c[1] === 'walk' && n % 3 !== 1 || st.fest && c[1] === 'walk')) return; if (!on.has(n)) { const a = born(c, n); list.push(a); on.set(n, a); } keep.push(on.get(n)); });
    (st.gens || []).slice(0, night() ? 4 : 8).forEach((g, i) => { const n = 'h' + g.id; let a = on.get(n); if (!a) { a = born(['hero', 'hero'], i * 3 + 1); a.n = n; a.c = g.id; } a.job = g.job; keep.push(a); });
    list.forEach(a => { if (!keep.includes(a)) leave(a); }); list = keep;
    if (!night()) for (const [c, n, x, y] of wet ? [] : [[['dog', 'dog'], 50, 200, 200], [['hen', 'hen'], 51, 156, 416], [['hen', 'hen'], 52, 160, 420], [['ox', 'ox'], 53, 250, 440]]) if (n < 53 || want > 11 && !(st.drought > .5)) { let a = on.get(n); if (!a) { a = born(c, n); a.x = x; a.y = y; a.lead = null; } list.push(a); }
    if (night() && want > 7) { const n = 40; list.push(on.get(n) || born(['guard', 'guard'], n)); }
    // 자리를 지키는 사람: 성문 병사 넷, 노점 상인, 공사장 목수, 훈련병
    extra = extra.filter(a => a.role === 'trip'); const E = (...a) => extra.push(post(...a)); E('guard', 171, 388, 0); E('guard', 205, 388, 0); E('guard', 374, 171, 3); E('guard', 374, 211, 3);
    if (!night()) { E('merchant', 215, 189, 0, { role: 'shop', face: 0, q: [], c: 1 }); if (want > 14) E('merchant', 179, 214, 3, { role: 'shop', face: 3, q: [], c: 2 }); }
    for (const b of st.busy || []) { const { p, v } = door(b), h = v[0] ? 1 : 2, o = v[0] ? [0, 11] : [11, 0]; for (const s of [-1, 1]) E('man', p[0] + o[0] * s - v[0] * .25, p[1] + o[1] * s - v[1] * .25, h, { role: 'hammer', off: s > 0 ? 3 : 0 }); }
    if (st.drill && open('camp')) for (let i = 0; i < 4; i++) E('guard', 180 - (i & 1) * 9 - 2, 276 + i * 9, 3, { role: 'drill' }); }
  /** 탐색: 떠날 때 주막에서 남문 밖으로, 돌아올 때 거꾸로 */
  const trip = away => { if (!open('inn')) return; const { d } = door('inn'), a = post('guard', 0, 0, 0, { role: 'trip', v: 11 }), A = [d[0] * S + 8, d[1] * S + 8], B = [202, 504]; [a.x, a.y] = away ? A : [202, 860]; a.q = away ? [...(go(a, 12, 31) || []), ['to', 186, 504], ['to', 186, 900]] : [['to', ...B], ...(go(a, ...d, B) || [])]; a.q.push(['end']); extra.push(a); };

  function beat() {
    tm = 0; if (!live || held || document.hidden) return; const slow = performance.now() - touch > 6e4; tm = setTimeout(beat, slow ? 200 : 100); if (!cv.offsetParent && cv.isConnected && getComputedStyle(cv).position !== 'fixed') return; // 1분 동안 만지지 않으면 1초에 5번
    for (let i = 0; i < (slow ? 2 : 1); i++) { tick++; for (const a of [...list, ...extra]) { if (a.role === 'hammer') { const p = (tick + a.off) % 9; a.act = 'work'; a.f = p > 6 ? 1 : 0; if (p === 7) cbs.forEach(f => f('hammer')); } else if (a.role === 'drill') { const p = tick % 14; a.act = 'work'; a.f = p < 5 ? 1 : 0; if (!p && a === extra.find(e => e.role === 'drill')) cbs.forEach(f => f('drill')); } else if (a.q[0]?.[0] !== 'stay') step(a); } }
    const end = extra.filter(a => a.gone); end.forEach(a => { a.hide = true; }); show(); if (end.length) extra = extra.filter(a => !a.gone); ticks.forEach(f => f(slow ? .2 : .1)); }
  const run = () => { if (!tm && live && !held && !document.hidden && !st.calm) tm = setTimeout(beat, 100); };
  const poke = () => { touch = performance.now(); };
  document.addEventListener('visibilitychange', run); ['pointerdown', 'keydown', 'wheel'].forEach(t => addEventListener(t, poke, { passive: true, capture: true }));

  return {
    start(c, s) {
      const was = st, sg = JSON.stringify([s.pop / 90 | 0, s.hour, s.lv, s.busy, !!s.trip, !!s.fest, !!s.drill, s.nat, s.asks?.map(a => a?.id ?? a), s.calm, s.weather, s.drought, s.mood < 30, s.gens]); if (live && c === cv && sg === sig) return; sig = sg; if (c !== cv) { cv = c; cx = c.getContext('2d'); work = null; } st = { ...s, calm: s.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches };
      if (!work) { img = new ImageData(TOWN.IW, TOWN.IH); work = new Uint32Array(img.data.buffer); zb = new Int16Array(TOWN.IW * TOWN.IH); }
      const first = !list.length; cast(); if (was && !!was.trip !== !!st.trip) trip(!!st.trip); for (const id of askers.keys()) if (st.asks && !st.asks.some(a => (a?.id ?? a) === id)) askers.delete(id);
      if (first) for (let i = 0; i < 400; i++) list.forEach(step); // 처음부터 흩어져 있게 40초를 미리 돌림
      live = true; poke(); show(true); run(); },
    stop() { live = false; clearTimeout(tm); tm = 0; },
    pause(b) { held = !!b; if (held) { clearTimeout(tm); tm = 0; } else { poke(); run(); } },
    redraw() { if (live) show(true); },
    /** 말을 걸려고 광장에 선 주민의 머리 위 자리(그림 좌표). 없으면 새로 세움 */
    spot(id) { if (!work) return null; if (!askers.has(id)) { const used = [...askers.values()].map(a => a.slot), i = [0, 1, 2].find(i => !used.includes(i)) ?? 0, p = [[206, 228], [246, 197], [165, 189]][i], n = askers.size + Math.round(Math.abs(+id || 0) / 1000); askers.set(id, post(['woman', 'man', 'elder', 'kid'][n % 4], ...p, 0, { slot: i, c: n % 3 })); show(); }
      const a = askers.get(id), [ox, oy] = TOWN.orig(TOWN.rot), p = TOWN.rotT(TOWN.rot, a.x, a.y); return { x: p[0] - p[1] + ox, y: ((p[0] + p[1]) >> 1) + oy - (a.k === 'kid' ? 11 : 14) }; },
    free(id) { const a = askers.get(id); if (!a) return; a.hide = true; show(); askers.delete(id); },
    on(f) { cbs.push(f); }, /** 그릴 때마다 부름(지난 초) */ tick(f) { ticks.push(f); }, get list() { return all(); } };
})();

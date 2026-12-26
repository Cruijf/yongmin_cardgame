// ── 병종별 공격 ── 장수가 선봉·돌파·화공으로 때릴 때 병종마다 다른 무기와 움직임. S급 고유 스킬은 skills.js가 그대로 맡음
// 창병: 창을 당겼다가 몸을 실어 찌르기 / 검병: 뛰어들어 두 번 베기 / 극병: 크게 휩쓸기 / 궁병: 높이 쏘아 꽂기 / 연노병: 곧게 연달아 쏘기 / 기병: 말을 달려 들이받기
const TROOPFX = ({ T, GL, S1, rnd, clamp, add, wait, targets, foeSide, bar, ring, glow, trail, px, many }) => {
  const C = { s: [.8, .86, .94], l: [1, 1, 1], d: [.45, .52, .64], w: [.58, .36, .18], W: [.4, .23, .1], r: [.9, .18, .14], g: [1, .8, .3], f: [.95, .92, .85], b: [.5, .28, .12], t: [.95, .9, .75], m: [.36, .22, .12] };
  const ART = {
    spear: ['...........................rr...ss......', '...........................rrr.slls.....', '...........................rrrrsllllss..', 'sswwwwwwwwwwwwwwwwwwwwwwwwwwwrrlllllllll', 'ddWWWWWWWWWWWWWWWWWWWWWWWWWWWrrsddddss..', '...........................rrr.sdds.....', '...........................rr...ss......'],
    sword: ['....gg...................', '....gsllllllllllllllls...', 'mmmmgllllllllllllllllllls', 'mmmmgssssssssssssssssss..', '....gsdddddddddddddds....', '....gg...................'],
    halberd: ['', '', '', '', '..............gg..gg', 'wwwwwwwwwwwwwwggrrggsslllll', 'WWWWWWWWWWWWWWggrrggssslllll', '..............gg..gg', '...........lss.gggg.ssl', '............llsssssslll', '..............llllllll', '................llll'],
    arrow: ['ff............s...', '.fff..........sss.', 'wwwwwwwwwwwwwwllllll', '.fff..........sds.', 'ff............s...'],
    bolt: ['ff....sss..', 'wwwwwwslllll', 'ff....sds..'],
    xbow: ['...........bb...', '....mmmmmm..bb..', '....mggggm...b..', 'WWwwwwwwwwwwwwss', 'WWwwwwwwwwwwwwss', '..WW.........b..', '..WW........bb..', '...........bb...'],
    bow: Array.from({ length: 23 }, (_, j) => { const v = 6 * Math.sqrt(Math.max(0, 1 - ((j - 11) / 11.6) ** 2)) | 0; return '.'.repeat(v + 1) + (j === 11 ? 'gg' : 'bb'); })
  };
  /** 도트 무기: 가로 줄마다 이어진 점을 한 조각으로 그림. f(o, t)가 자리(x, y)·방향(r)·점 크기(s)·세기(a)를 바꿈 */
  const prop = (name, ax, l, f, tint) => {
    const A = ART[name], o = { x: -999, y: -999, r: 0, s: 3, a: 1 }; let t = 0, first = true;
    A.forEach((row, j) => { for (const m of row.matchAll(/([^.])\1*/g)) { const lead = first, n = m[0].length, ox = m.index + n / 2 - ax, oy = j + .5 - A.length / 2; first = false; add({ x: -999, y: -999, z: 1, c: tint?.[m[1]] || C[m[1]], k: GL.dot, l, f(q, dt) { if (lead) { t += dt; f(o, t); } const c = Math.cos(o.r), s = Math.sin(o.r), Y = oy * (o.fy || (c < -.01 ? -1 : 1)); q.x = o.x + (ox * c - Y * s) * o.s; q.y = o.y + (ox * s + Y * c) * o.s; q.r = o.r; q.z = o.s * 1.06; q.len = n; q.a = o.a; } }); } });
  };
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), dot = X => clamp(Math.round(X.h / 31), 2, 5), ease = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, STEEL = [[1, 1, 1], [.8, .9, 1], [1, .85, .4]];
  /** 때릴 자리: 대상이 없으면 앞쪽으로 짧게 */
  const aims = X => { const L = targets(X).filter(x => !X.s.done.has(x.uid) && x !== X.src); if (L.length) return L; const f = foeSide(X), h = X.src.home, a = POR.matches ? (f.y < h.y ? -1.5708 : 1.5708) : f.x < h.x ? 3.1416 : 0; return [{ home: { x: h.x + Math.cos(a) * X.h * 1.7, y: h.y + Math.sin(a) * X.h * 1.7, w: h.w, h: h.h }, h: X.h, none: 1 }]; };
  const land = (X, x, a, cs = STEEL) => { if (!x.none) X.s.land(x, a, cs); };
  const spark = (x, y, a, n, cs = STEEL, v = 620) => T.shards(x, y, a, n, v, cs);
  const dust = (x, y, n, a = -1.57) => many(n, () => { const r = a + rnd(-.9, .9), v = rnd(40, 200); add({ x: x + rnd(-14, 14), y, vx: Math.cos(r) * v, vy: Math.sin(r) * v, d: 3, l: rnd(.25, .55), z: px(rnd(1.5, 3.5)), c: [.62, .52, .38], a: .7, k: GL.dot }); });
  const recoil = (X, a, v) => { X.src.m.vx -= Math.cos(a) * v * T.K(); X.src.m.vy -= Math.sin(a) * v * T.K(); };

  /** 놓을 때의 짧은 무기 동작(공격 아님). 기다리지 않고 0.4초 안에 끝남. el: 놓인 카드 */
  const hail = (el, troop, mine) => {
    const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, h = b.height, a = POR.matches ? (mine ? -1.5708 : 1.5708) : mine ? 3.1416 : 0, ux = Math.cos(a), uy = Math.sin(a), s = clamp(Math.round(h / 31), 2, 5), d = ux < -.3 ? -1 : 1, fade = (o, t, l) => { o.a = Math.min(1, (l - t) / .1); };
    if (troop === 1) { S1('a_hoof'); el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${-ux * 5}px ${-h * .13}px`, rotate: `${7 * d}deg`, offset: .4 }, { translate: `${ux * 9}px ${uy * 9}px`, rotate: `${-4 * d}deg`, offset: .7 }, { translate: '0 0', rotate: '0deg' }], { duration: 380, easing: 'ease-in-out' }); setTimeout(() => { S1('a_hoof'); dust(x, y + h * .42, 14); T.quake(4); }, 250); }
    if (troop === 2) { S1('a_swing'); prop('halberd', 2, .4, (o, t) => { o.fy = d; o.s = s * .8; o.x = x; o.y = y; o.r = a + (-1.6 + 2.9 * ease(t, .04, .28)) * d; fade(o, t, .4); add({ x: x + Math.cos(o.r) * 21 * s, y: y + Math.sin(o.r) * 21 * s, z: 9, c: [1, .85, .5], a: .6, l: .14, k: 1 }); }); }
    if (troop === 3) { S1('a_cut'); prop('sword', 1, .32, (o, t) => { o.s = s; o.x = x + ux * h * .1; o.y = y + uy * h * .1; o.r = a + (-1.3 + 2.6 * ease(t, .03, .17)) * d; fade(o, t, .32); }); bar(x + ux * h * .62, y + uy * h * .62, a + 1.57, h * 1.5, 8, [1, 1, 1], .2, .1); }
    if (troop === 4) for (let i = 0; i < 3; i++) setTimeout(() => S1('a_bolt', i), i * 70), prop('bolt', 0, .24 + i * .07, (o, t) => { const u = (t - i * .07) / .22; o.a = u < 0 ? 0 : clamp(1.6 - u * 1.4, 0, 1); o.s = s; o.r = a; const e = (i - 1) * h * .13; o.x = x + ux * h * (.3 + u * 1.1) - uy * e; o.y = y + uy * h * (.3 + u * 1.1) + ux * e; });
    if (troop === 5) { S1('a_stab'); prop('spear', 40, .42, (o, t) => { const e = 40 * s * (.55 - .25 * ease(t, 0, .11) + .55 * ease(t, .11, .17) - .35 * ease(t, .25, .4)); o.s = s; o.r = a; o.x = x + ux * e; o.y = y + uy * e; fade(o, t, .42); }); bar(x + ux * h * 1.2, y + uy * h * 1.2, a, h, 6, [1, 1, .9], .12, .14); }
    if (troop === 6) { S1('a_loose'); const r = POR.matches ? a : a + .7 * d; prop('arrow', 8, .42, (o, t) => { const u = t / .42; o.s = s * (1 + u * .3); o.r = r; o.x = x + Math.cos(r) * h * (.2 + u * 1.9); o.y = y + Math.sin(r) * h * (.2 + u * 1.9); o.a = clamp(1.8 - u * 1.8, 0, 1); }); }
  };

  return {
    hail,
    /** 기병: 앞발을 들었다가 땅을 박차고 뛰어가 들이받고, 상대가 크게 밀려남 */
    async 1(X) {
      for (const x of aims(X)) {
        const h = X.src.home, m = X.src.m, a = ang(h, x.home), D = Math.hypot(x.home.x - h.x, x.home.y - h.y), ux = Math.cos(a), uy = Math.sin(a), R = Math.max(X.h * .3, D - x.home.w * .8), side = ux < -.3 ? 1 : -1;
        T.top(m); S1('a_neigh'); m.st = 260; m.da = 20; m.tr = .3 * side; m.to = { x: h.x - ux * 22, y: h.y - uy * 22 - 12, w: h.w, s: 1.28, lift: 1.2, gold: .5 }; if (!await wait(X, 270)) return false;
        m.tr = -.12 * side; const N = clamp(Math.round(D / (X.h * .8)), 2, 4);
        for (let i = 1; i <= N; i++) { const bx = h.x + ux * R * i / N, by = h.y + uy * R * i / N; m.st = 1500; m.da = 62; m.to = { x: bx - ux * R / N * .4, y: by - uy * R / N * .4 - X.h * .24, w: h.w, s: 1.24, lift: 1.3, gold: .6 }; if (!await wait(X, 62)) return false; m.to = { x: bx, y: by, w: h.w, s: 1.14, lift: .2, gold: .7 }; if (!await wait(X, 52)) return false; S1('a_hoof'); T.quake(4 + i * 1.5); dust(bx - ux * 14, by + X.h * .42, 9, a + Math.PI); bar(bx - ux * 40, by, a, X.h * 1.1, 10, [1, .95, .8], .18); }
        const tx = h.x + ux * (R + h.w * .45), ty = h.y + uy * (R + h.w * .45); T.quake(19, .09); T.buzz(26); S1('smack'); S1('hit'); ring(tx, ty, x.h * 2.3, [1, .8, .4], .34); glow(tx, ty, x.h * 2.4, [1, .7, .3], .2, .6); spark(tx, ty, a, 22); dust(tx, ty + X.h * .3, 18, a); T.jolt(tx, ty, 14 * T.K(), x.h * 2.2, null);
        land(X, x, a); if (x.m) { x.m.vx += ux * 700 * T.K(); x.m.vy += uy * 700 * T.K(); x.m.vr += side * -9 * T.K(); } m.tr = 0; X.s.home(X.src, 190, 18); if (!await wait(X, 250)) return false;
      } return true;
    },
    /** 극병: 한 걸음 나와 극을 크게 돌려 반원으로 휩쓺. 둘레 카드도 바람에 밀림 */
    async 2(X) {
      for (const x of aims(X)) {
        const h = X.src.home, m = X.src.m, a = ang(h, x.home), D = Math.hypot(x.home.x - h.x, x.home.y - h.y), s = dot(X), L = 28 * s * 1.2, R = Math.max(0, D - L * .85), cx = h.x + Math.cos(a) * R, cy = h.y + Math.sin(a) * R, d = Math.cos(a) < -.3 ? -1 : 1, A0 = a - 2.5 * d, A1 = a + 1.3 * d;
        T.top(m); m.st = 420; m.da = 30; m.tr = -.16 * d; m.to = { x: cx, y: cy, w: h.w, s: 1.16, lift: 1, gold: .4 };
        const W = .27, B = .17, at = t => t < W ? A0 + .5 * d * (1 - ease(t, 0, W)) : A0 + (A1 - A0) * ease(t, W, W + B); let lr = null;
        prop('halberd', 2, .78, (o, t) => { o.fy = d; o.s = s * 1.2; o.r = at(t); o.x = m.x; o.y = m.y; o.a = Math.min(1, t * 9); if (t > W && t < W + B + .03) { const r0 = lr ?? o.r; for (let i = 0; i < 5; i++) { const r = r0 + (o.r - r0) * i / 5; for (const [k, z, c, al] of [[.98, 11, [1, 1, 1], .9], [.86, 24, [1, .82, .4], .5], [.68, 30, [.8, .5, .2], .3]]) add({ x: o.x + Math.cos(r) * L * k, y: o.y + Math.sin(r) * L * k, z: z * s / 3, len: 1.6, r: r + 1.57, c, a: al, l: .24, k: k > .9 ? GL.dot : 1 }); } lr = o.r; } });
        if (!await wait(X, 265)) return false; m.tr = .2 * d; S1('a_swing'); if (!await wait(X, 95)) return false;
        const v = a + 1.57 * d; S1('a_cleave'); T.quake(17, .1); T.buzz(24); ring(x.home.x, x.home.y, x.h * 2, [1, .85, .5], .32); bar(x.home.x, x.home.y, v, x.h * 3.2, 30, [1, .85, .45], .3); bar(x.home.x, x.home.y, v, x.h * 2.6, 9, [1, 1, 1], .3); spark(x.home.x, x.home.y, v, 24, STEEL, 720); T.jolt(x.home.x, x.home.y, 15 * T.K(), x.h * 3, null); land(X, x, v);
        if (!await wait(X, 190)) return false; m.tr = 0; X.s.home(X.src, 200, 19); if (!await wait(X, 150)) return false;
      } return true;
    },
    /** 검병: 코앞까지 파고들어 엇갈려 두 번 베고 물러남 */
    async 3(X) {
      for (const x of aims(X)) {
        const h = X.src.home, m = X.src.m, a = ang(h, x.home), D = Math.hypot(x.home.x - h.x, x.home.y - h.y), ux = Math.cos(a), uy = Math.sin(a), R = Math.max(0, D - (Math.abs(uy) > .7 ? x.h : x.home.w) * .92), s = dot(X), d = ux < -.3 ? -1 : 1, bx = x.home.x - ux * x.home.w * .35, by = x.home.y - uy * x.home.w * .35;
        T.top(m); m.st = 1700; m.da = 66; m.to = { x: h.x + ux * R, y: h.y + uy * R, w: h.w, s: 1.12, lift: .6, gold: .4 }; S1('whoosh'); many(10, i => add({ x: h.x + ux * R * i / 10, y: h.y + uy * R * i / 10, vx: -ux * 60, vy: -uy * 60, r: a, len: 5, z: 4, c: [.8, .9, 1], a: .6, l: .2, w: i * .008 })); if (!await wait(X, 130)) return false;
        for (let i = 0; i < 2; i++) {
          const q = i ? -1 : 1, S = .1; prop('sword', 1, .26, (o, t) => { o.s = s * 1.1; o.r = a + q * d * (1.5 - 3 * ease(t, 0, S)); o.x = bx - ux * 11 * s; o.y = by - uy * 11 * s; });
          m.tr = .14 * q * d; S1('a_cut'); if (!await wait(X, 62)) return false; const v = a - 1.57 * q * d + q * .5; for (const [th, len, c, l] of [[26, 2.4, [.55, .8, 1], .26], [7, 2.7, [1, 1, 1], .3]]) bar(x.home.x, x.home.y, v, x.h * len, th, c, l); T.quake(7 + i * 5, .03 + i * .03); T.buzz(12); spark(x.home.x, x.home.y, v, 12 + i * 6, [[1, 1, 1], [.6, .85, 1], [.8, .9, 1]]); if (x.m) x.m.vr += q * 7 * T.K(); if (i) land(X, x, v, [[1, 1, 1], [.6, .85, 1], [.8, .9, 1]]); if (!await wait(X, i ? 130 : 95)) return false;
        } m.tr = 0; X.s.home(X.src, 260, 21); if (!await wait(X, 130)) return false;
      } return true;
    },
    /** 연노병: 자리에서 노를 들고 화살 여섯 발을 곧게 쏟아부음 */
    async 4(X) {
      const L = aims(X), h = X.src.home, s = dot(X), N = 6, a0 = ang(h, L[0].home); let kick = 0, a = a0; X.src.m.st = 300; X.src.m.da = 22; X.src.m.to = { x: h.x, y: h.y, w: h.w, s: 1.12, lift: .8, gold: .3 };
      prop('xbow', 7, .24 + .07 * N * L.length + .16, (o, t) => { kick *= .82; o.s = s * 1.15; o.r = a; const R = X.h * .6 * ease(t, 0, .1) - kick; o.x = X.src.m.x + Math.cos(a) * R; o.y = X.src.m.y + Math.sin(a) * R; }); if (!await wait(X, 170)) return false;
      for (const x of L) { a = ang(h, x.home); const D = Math.hypot(x.home.x - h.x, x.home.y - h.y), F = clamp(D / 2600, .06, .13), nx = -Math.sin(a), ny = Math.cos(a);
        for (let i = 0; i < N; i++) { const e = ((i * 5) % N / (N - 1) - .5) * x.home.w * .62, sx = h.x + Math.cos(a) * X.h * .85, sy = h.y + Math.sin(a) * X.h * .85, ex = x.home.x + nx * e, ey = x.home.y + ny * e, r = Math.atan2(ey - sy, ex - sx); kick = 9; recoil(X, a, 170); S1('a_bolt', i); glow(sx, sy, X.h * .5, [1, .9, .6], .08, .7);
          let hit = false; prop('bolt', 9, F + .2, (o, t) => { const u = Math.min(1, t / F); o.s = s * .95; o.r = r; o.x = sx + (ex - sx) * u; o.y = sy + (ey - sy) * u; if (u >= 1 && !hit) { hit = true; if (!X.s.ok()) return; S1('a_tick'); T.quake(3.5); spark(ex, ey, r, 5, STEEL, 420); if (x.m) { x.m.vx += Math.cos(r) * 230 * T.K(); x.m.vy += Math.sin(r) * 230 * T.K(); x.m.fl = .3; } } }); bar((sx + ex) / 2, (sy + ey) / 2, r, D * 1.1, 5, [1, .95, .75], .12, F * .4, .8); if (!await wait(X, 68)) return false; }
        if (!await wait(X, F * 1000 - 20)) return false; T.quake(8, .04); T.buzz(16); ring(x.home.x, x.home.y, x.h * 1.7, [1, .9, .6], .28); land(X, x, a); if (!await wait(X, 130)) return false; }
      X.s.home(X.src); return wait(X, 90);
    },
    /** 창병: 창 길이는 그대로. 창을 뒤로 당기며 다가가, 몸을 실어 창째로 찌르고 바로 거둠 */
    async 5(X) {
      for (const x of aims(X)) {
        const h = X.src.home, m = X.src.m, a = ang(h, x.home), ux = Math.cos(a), uy = Math.sin(a), D = Math.hypot(x.home.x - h.x, x.home.y - h.y), s = dot(X), L = 40 * s, deep = x.home.w * .16, R = Math.max(0, D + deep - L * .98), e2 = Math.min(L * .98, D + deep), P = .27, G = .07, H = .13, d = ux < -.3 ? -1 : 1;
        const tip = t => t < P ? L * (.62 - .34 * ease(t, .04, P - .03)) : t < P + G + H ? L * .28 + (e2 - L * .28) * clamp((t - P) / G, 0, 1) : e2 - (e2 - L * .45) * ease(t, P + G + H, P + G + H + .13), life = P + G + H + .24;
        T.top(m); m.st = 300; m.da = 25; m.tr = -.1 * d; m.to = { x: h.x + ux * (R - X.h * .32), y: h.y + uy * (R - X.h * .32), w: h.w, s: 1.14, lift: .8, gold: .4 }; if (R > X.h * .4) S1('whoosh');
        prop('spear', 40, life, (o, t) => { const e = tip(t); o.s = s; o.r = a; o.x = m.x + ux * e; o.y = m.y + uy * e; o.a = Math.min(1, t * 12, (life - t) * 12); if (t > P && t < P + G + .02) for (const q of [-1, 1]) add({ x: o.x - ux * L * .35 - uy * q * 6 * s, y: o.y - uy * L * .35 + ux * q * 6 * s, r: a, z: s, len: 16, c: [.85, .93, 1], a: .6, l: .13, k: GL.dot }); });
        if (!await wait(X, P * 1000 - 10)) return false; m.tr = .05 * d; S1('a_stab'); m.st = 2600; m.da = 80; m.to = { x: h.x + ux * R, y: h.y + uy * R, w: h.w, s: 1.12, gold: .6 }; dust(h.x + ux * (R - X.h * .3), h.y + uy * (R - X.h * .3) + X.h * .4, 7, a + Math.PI); if (!await wait(X, G * 1000)) return false;
        const { x: tx, y: ty } = x.home; T.quake(14, .08); T.buzz(20); S1('hit'); bar(tx + ux * x.h * .7, ty + uy * x.h * .7, a, x.h * 2.2, 12, [1, .95, .75], .18); ring(tx + ux * deep, ty + uy * deep, x.h * 1.3, [1, 1, .9], .24); spark(tx, ty, a, 20, STEEL, 860); land(X, x, a); if (x.m) { x.m.vx += ux * 320 * T.K(); x.m.vy += uy * 320 * T.K(); }
        if (!await wait(X, 190)) return false; m.tr = 0; X.s.home(X.src, 230, 20); if (!await wait(X, 160)) return false;
      } return true;
    },
    /** 궁병: 시위를 당겨 하늘 높이 쏘고, 화살이 떨어져 박힘. 화공이면 불화살을 모든 대상에게 */
    async 6(X, { fire = false } = {}) {
      const L = aims(X), h = X.src.home, s = dot(X), P = .27, up = POR.matches && !X.mine ? 1 : -1, x0 = L[0].home, a = Math.atan2(up * 1.3, clamp((x0.x - h.x) / X.h, -1, 1)), tint = fire ? { l: [1, .75, .25], s: [1, .5, .15], d: [.9, .25, .08] } : null; S1('a_draw'); X.src.m.st = 260; X.src.m.da = 20; X.src.m.to = { x: h.x, y: h.y, w: h.w, s: 1.12, lift: .8, gold: .3 };
      const pull = t => t < P ? ease(t, 0, P) : 0, bx = () => X.src.m.x + Math.cos(a) * X.h * .42, by = () => X.src.m.y + Math.sin(a) * X.h * .42;
      prop('bow', 1, P + .22, (o, t) => { o.s = s * 1.25; o.r = a; o.x = bx(); o.y = by(); }); for (const q of [-1, 1]) { let t = 0; add({ x: -999, y: -999, k: GL.dot, c: C.t, z: s * .8, l: P + .22, f(e, dt) { t += dt; const S = s * 1.25, c = Math.cos(a), n = Math.sin(a), ex = bx() - n * q * 11 * S, ey = by() + c * q * 11 * S, mx = bx() - c * pull(t) * 9 * S, my = by() - n * pull(t) * 9 * S; e.x = (ex + mx) / 2; e.y = (ey + my) / 2; e.r = Math.atan2(my - ey, mx - ex); e.len = Math.hypot(mx - ex, my - ey) / e.z; } }); }
      prop('arrow', 0, P - .01, (o, t) => { o.s = s; o.r = a; o.x = bx() - Math.cos(a) * pull(t) * 11 * s; o.y = by() - Math.sin(a) * pull(t) * 11 * s; }, tint); if (!await wait(X, P * 1000)) return false;
      S1('a_loose'); recoil(X, a, 420); T.quake(4); const F = .42, sx = bx(), sy = by(); let last = 0;
      L.forEach((x, i) => { const w = i * .07, ex = x.home.x, ey = x.home.y, top = Math.min(innerHeight * .3, X.h * 1.9 + Math.abs(ex - sx) * .12); last = Math.max(last, w); const bow = POR.matches ? X.h * .5 * (ex < innerWidth * .6 ? 1 : -1) : 0; let px0 = sx, py0 = sy, hit = false, e = 0;
        prop('arrow', 17, w + F + .42, (o, t) => { const u = clamp((t - w) / F, 0, 1); if (t < w) { o.a = 0; return; } o.a = 1; const X1 = sx + (ex - sx) * u + bow * Math.sin(u * Math.PI), Y1 = sy + (ey - sy) * u + up * top * 4 * u * (1 - u); if (u < 1) { o.r = u < .02 ? a : Math.atan2(Y1 - py0, X1 - px0); if (++e % 2) add({ x: X1, y: Y1, vx: rnd(-14, 14), vy: rnd(-14, 14), z: fire ? px(rnd(4, 7)) : px(1), c: fire ? [1, rnd(.35, .8), .15] : [1, 1, .9], a: .8, l: fire ? .34 : .22, k: fire ? GL.flame : GL.dot }); px0 = X1; py0 = Y1; } o.x = X1; o.y = Y1; o.s = s * (1.05 + Math.sin(u * 3.14) * .5);
          if (u >= 1 && !hit) { hit = true; if (!X.s.ok()) return; const cs = fire ? [[1, .92, .5], [1, .5, .15], [.8, .15, .05]] : STEEL; S1('a_thunk'); if (fire) { S1('fireball'); many(14, () => add({ x: ex + rnd(-.35, .35) * X.h, y: ey + rnd(0, .4) * X.h, vy: rnd(-200, -50), l: rnd(.3, .7), z: px(rnd(4, 9)), c: cs[Math.random() * 3 | 0], k: GL.flame })); } T.quake(11, .05); T.buzz(18); ring(ex, ey, x.h * 1.5, cs[1], .28); spark(ex, ey, -o.r, 13, cs, 460); dust(ex, ey, 7, o.r + 3.14); land(X, x, o.r, cs); } }, tint); });
      if (!await wait(X, (F + last) * 1000 + 230)) return false; X.s.home(X.src); return true;
    }
  };
};

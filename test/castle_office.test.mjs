import test from 'node:test'; import assert from 'node:assert'; import fs from 'fs';
const { HEROES, BONDS, CASTLE, WAR } = new Function(['data', 'castle', 'war'].map(f => fs.readFileSync(new URL(`../castle/${f}.js`, import.meta.url), 'utf8')).join('\n') + ';return{HEROES,BONDS,CASTLE,WAR}')();
const H = Object.fromEntries(HEROES.map(h => [h.id, h])), C = CASTLE.make(H, BONDS), V = WAR.make(HEROES, BONDS, CASTLE, C), id = n => HEROES.find(h => h.n === n).id;
const start = () => { const R = CASTLE.fresh(0); R.w = V.fresh('유비'); V.found(R, 0); return CASTLE.view(R); }, put = (s, n, c) => { s.w.side[id(n)] = '유비'; s.w.at[id(n)] = c; };
const take = (s, L) => L.forEach(c => { s.w.own[c] = '유비'; CASTLE.settle(s.root, c, 1, 0); });

test('모든 장수에게 고향이 있음', () => HEROES.forEach(h => assert.ok(WAR.CITY[WAR.LIVE[h.n]], h.n)));
test('태수: 병종이 종류, 등급과 고향이 크기', () => { const s = start(), j = CASTLE.view(s.root, '재동'), a = C.rate(j, 'farm'); put(s, '황권', '재동'); assert.equal(C.appoint(j, id('황권')), 'on'); const g = C.govOf(j, id('황권')); assert.equal(g.home, true); assert.equal(C.where(s, id('황권')), 'gov'); if (H[id('황권')].t === 3) assert.ok(C.rate(j, 'farm') > a);
  C.put(j, 'market', id('황권')); assert.equal(j.gov, null); assert.equal(C.appoint(s, id('관우')), 'no'); });
test('떠나거나 도시를 잃으면 자리가 빔', () => { const s = start(), j = CASTLE.view(s.root, '재동'); V.move(s, [id('장비')], '재동'); C.appoint(j, id('장비')); s.w.turn += 2; V.move(s, [id('장비')], '성도'); assert.equal(j.gov, null);
  C.enthrone(s, 'sage', id('장비')); assert.equal(s.court.sage, id('장비')); V.dismiss(s, id('장비')); assert.equal(s.court.sage, undefined); });
test('조정은 도시 수에 따라 열리고 한 장수가 한 자리', () => { const s = start(); assert.equal(C.enthrone(s, 'gen', id('관우')), 'no'); take(s, ['한중', '영안']); assert.equal(C.enthrone(s, 'gen', id('관우')), 'on'); const v = C.court(s, 'gen'); C.enthrone(s, 'sage', id('장비')); assert.ok(C.court(s, 'gen') > v, '도원결의 인연'); C.enthrone(s, 'sage', id('관우')); assert.equal(s.court.gen, undefined); });
test('방침: 스스로 올리되 금고를 남김', () => { const s = start(), j = CASTLE.view(s.root, '재동'); s.lv.hall = 6; V.move(s, [id('장비')], '재동'); C.appoint(j, id('장비')); j.plan = 1; s.g = s.f = 7000; const e = C.step(s.root, 5 * 864e5), k = CASTLE.limit(s.root) * .3; assert.ok(e.filter(x => x.k === 'p').length > 3); assert.ok(s.g >= k && s.f >= k); assert.equal(e.find(x => x.k === 'p').b, 'hall');
  j.plan = 0; assert.equal(C.next(j), null); });
test('옛 저장도 이어짐', () => { const s = start(), R = JSON.parse(JSON.stringify(s.root)); delete R.court; for (const c in R.city) { delete R.city[c].gov; delete R.city[c].plan; } const o = CASTLE.load(R); assert.deepEqual(o.court, {}); assert.equal(o.city['성도'].gov, null); C.step(o, 1e6); });
test('작위', () => { const s = start(); assert.equal(V.title(s.w).n, '유비'); take(s, ['한중', '영안']); assert.equal(V.title(s.w).n, '익주목 유비'); });

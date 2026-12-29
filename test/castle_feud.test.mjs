import test from 'node:test'; import assert from 'node:assert'; import fs from 'fs';
const { HEROES, BONDS, CASTLE, WAR } = new Function(['data', 'castle', 'war'].map(f => fs.readFileSync(new URL(`../castle/${f}.js`, import.meta.url), 'utf8')).join('\n') + ';return{HEROES,BONDS,CASTLE,WAR}')();
const C = CASTLE.make(Object.fromEntries(HEROES.map(h => [h.id, h])), BONDS), V = WAR.make(HEROES, BONDS, CASTLE, C);
const start = (y = 0) => { const R = CASTLE.fresh(y); R.w = V.fresh('유비'); V.found(R, y); return CASTLE.view(R); };
const run = (s, stop, n = 100) => { const all = []; while (s.w.turn < n) { V.pass(s); const ev = V.after(s); all.push(...ev); if (V.due(s.w)) V.defend(s, true); if (stop?.(ev)) break; } return all; };
test('싸우는 동안 떠난 도시가 비고, 결판이 나면 돌아옴', () => { const s = start(); run(s, ev => ev.some(e => e.k === 'war')); const x = V.foe(s.w).wars[0]; assert.ok(x.ids.length >= 3); assert.ok(x.ids.every(i => !V.inCity(s.w, x.from).some(h => h.id === i))); assert.notEqual(x.by, s.w.me); assert.notEqual(x.vs, s.w.me);
  const ev = run(s, e => e.some(k => k.to === x.to && (k.k === 'fall' || k.k === 'hold'))), r = ev.at(-1).k ? ev.find(e => e.to === x.to && e.k !== 'war') : null; if (r?.k === 'fall') assert.equal(s.w.own[x.to], x.by); });
test('그 사이 떠난 도시를 얻으면 전쟁이 끝나고 장수는 물러남', () => { const s = start(5e6); run(s, ev => ev.some(e => e.k === 'war')); const x = V.foe(s.w).wars[0]; V.win(s, [], x.from); assert.ok(!V.foe(s.w).wars.includes(x)); for (const h of HEROES) if (s.w.side[h.id]) assert.equal(s.w.own[s.w.at[h.id]], s.w.side[h.id], h.n); });
test('한 세력이 너무 커지지 않음', () => { for (const y of [1e6, 9e7, 4e8]) { const s = start(y); run(s, null, 90); for (const l in WAR.LORD) if (l !== '유비') assert.ok(V.count(s.w, l) <= 12, l); } });

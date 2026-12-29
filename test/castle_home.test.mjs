// 재야 장수의 자리: 고향이나 활동지
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const D = new URL('../castle/', import.meta.url), { HEROES, BONDS, CASTLE, WAR } = new Function(['data', 'castle', 'war'].map(f => fs.readFileSync(new URL(f + '.js', D), 'utf8')).join('\n') + ';return{HEROES,BONDS,CASTLE,WAR}')();
const V = WAR.make(HEROES, BONDS, CASTLE, CASTLE.make(Object.fromEntries(HEROES.map(h => [h.id, h])), BONDS));
for (const me of WAR.PLAY) test(me + ': 재야가 모두 정한 도시에 있음', () => { const w = V.fresh(me), wild = HEROES.filter(h => !w.side[h.id]);
  for (const h of wild) { const c = WAR.HOME[h.n]; assert.ok(c && WAR.CITY[c], h.n + ' 자리 없음'); if (c === V.cap(w)) assert.ok(V.mine(w, w.at[h.id]) && w.at[h.id] !== c, h.n); else assert.equal(w.at[h.id], c); }
  for (const n in WAR.HOME) assert.ok(HEROES.some(h => h.n === n), n); for (const c in WAR.CITY) assert.ok(V.wild(w, c).length <= 8, c); });

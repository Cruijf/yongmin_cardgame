import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { apply, legalMoves, score } from '../src/engine.js';
import { tutGame, tutOk, tutMove, tutFoe } from '../src/tutorial.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const T = J('tutorial.json'), D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json') };

/** 안내대로 끝까지 둔다. last: 마지막 자유 단계에서 두는 수를 고르는 함수 */
function run(last, seen = () => {}) {
  const s = tutGame(T, D); let fi = 0;
  const foe = () => { while (s.phase === 'play' && s.turn === 1) { const m = tutFoe(T, s, fi++); apply(s, 1, m || { type: 'pass' }); } };
  for (const st of T.steps) {
    assert.equal(s.turn, 0); assert.equal(s.round, st.round, st.id);
    if (st.ui) { assert.ok(!legalMoves(s, 0).some(x => tutOk(s, st, x)), st.id + ': 둘러보는 동안은 둘 수 없음'); continue; }
    if (!st.do) { while (s.phase === 'play' && s.turn === 0) { apply(s, 0, last(s)); foe(); } break; }
    const m = tutMove(s, st); assert.ok(m, st.id + ': 둘 수 있는 수');
    assert.deepEqual(legalMoves(s, 0).filter(x => tutOk(s, st, x)), [m], st.id + ': 허용되는 수는 하나');
    const h = s.history.length; apply(s, 0, m); seen(st, s, 'me'); foe(); seen(st, s, 'foe');
    assert.deepEqual(s.history.length > h ? s.history[h].scores : [score(s, 0), score(s, 1)], st.score, st.id + ': 점수');
  }
  return s;
}
test('튜토리얼: 안내대로 두면 2:0으로 이기고, 단계마다 안내한 점수가 됨', () => {
  const at = {}; const s = run(() => ({ type: 'pass' }), (st, s, who) => { at[st.id + '.' + who] = s.players.map(P => P.bond?.id || null); });
  assert.deepEqual(at['form3.me'], ['bangjin', null]); assert.deepEqual(at['form3.foe'], ['bangjin', 'bangjin']); assert.deepEqual(at['smash.me'], ['bangjin', null]); // 진형 완성 → 적 진형 → 파괴로 깨짐
  assert.equal(s.phase, 'over'); assert.equal(s.winner, 0); assert.equal(s.history.length, 2);
});
test('튜토리얼: 마지막 자유 단계는 무엇을 해도 이김', () => {
  const picks = []; run(s => { picks.push(...legalMoves(s, 0)); return { type: 'pass' }; });
  for (const p of picks) { let first = true; const s = run(s => (first ? (first = false, p) : { type: 'pass' })); assert.equal(s.winner, 0, JSON.stringify(p)); }
  assert.ok(picks.length > 2);
});

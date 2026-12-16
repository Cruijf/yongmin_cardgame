import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newGame, apply, legalMoves, mulligan, score } from '../src/engine.js';
const cards = JSON.parse(fs.readFileSync(new URL('../data/cards.json', import.meta.url)));
const bonds = JSON.parse(fs.readFileSync(new URL('../data/bonds.json', import.meta.url)));
const deck = f => cards.filter(c => c.faction === f || c.faction === 'qun').slice(0, 25);
const mk = seed => newGame({ decks: [deck('shu'), deck('wei')], bonds, seed });

test('시작: 10장 드로우, 생명 2', () => { const s = mk(1); assert.equal(s.players[0].hand.length, 10); assert.equal(s.players[1].lives, 2); });
test('멀리건 2회까지', () => { const s = mk(1); const h = s.players[0].hand; mulligan(s, 0, h[0].uid); mulligan(s, 0, h[1].uid); assert.throws(() => mulligan(s, 0, h[2].uid)); });
test('카드 내기·패스·라운드 종료', () => {
  const s = mk(2); const p = s.turn; const mv = legalMoves(s, p).find(m => m.type === 'play');
  apply(s, p, mv); assert.ok(score(s, p) > 0);
  apply(s, s.turn, { type: 'pass' }); apply(s, s.turn, { type: 'pass' });
  assert.equal(s.round, 2); assert.equal(s.history.length, 1);
});
test('차례 위반은 에러', () => { const s = mk(3); assert.throws(() => apply(s, 1 - s.turn, { type: 'pass' })); });
test('랜덤 플레이가 항상 종료', () => {
  for (let seed = 1; seed <= 200; seed++) { const s = mk(seed); let n = 0;
    while (s.phase === 'play' && n++ < 500) { const m = legalMoves(s, s.turn); apply(s, s.turn, m[(seed * 7 + n) % m.length]); }
    assert.equal(s.phase, 'over', 'seed ' + seed); }
});

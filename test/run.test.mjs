import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newRun, runResult, runRecruit, runSetup, runDeck, runLeaves, RUN_LEN } from '../src/run.js';
import { newGame, apply } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json') }, bonds = J('bonds.json');
const F = { wei: 'wei_caocao', shu: 'shu_liubei', wu: 'wu_sunquan', qun: 'qun_dongzhuo' };

test('런 시작: 장수 6·병사 10, 군량 3, 나머지 세 나라 정벌', () => {
  for (const f in F) {
    const R = newRun(f, F[f], D, 7), d = runDeck(R, D);
    assert.equal(d.length, 16); assert.equal(d.filter(c => c.soldier).length, 10); assert.equal(R.food, 3);
    assert.deepEqual([...R.acts, f].sort(), ['qun', 'shu', 'wei', 'wu']); assert.equal(R.foe.f, R.acts[0]);
  }
});
test('12연승이면 천하통일, 보스는 4번째마다, 보스 보상은 S급 3장', () => {
  for (const f in F) {
    let R = newRun(f, F[f], D, 11); const bosses = [];
    for (let i = 0; i < RUN_LEN; i++) {
      assert.equal(R.foe.f, R.acts[Math.floor(i / 4)]); if (R.foe.boss) { bosses.push(i); assert.equal(R.foe.leader, F[R.foe.f]); }
      runResult(R, 0, D); R = JSON.parse(JSON.stringify(R));
      if (i === RUN_LEN - 1) break;
      assert.equal(R.phase, 'recruit'); assert.equal(new Set(R.offers).size, 3);
      if (i % 4 === 3) assert.ok(R.offers.every(id => D.cards.find(c => c.id === id).tier === 'S'));
      assert.ok(R.offers.every(id => !R.deck.includes(id) && D.cards.find(c => c.id === id).faction === f));
      runRecruit(R, R.offers[0], D);
    }
    assert.deepEqual(bosses, [3, 7, 11]); assert.equal(R.phase, 'clear'); assert.equal(R.deck.length, 17); // 병사 10명이 모두 빠진 뒤 1장 추가
    assert.equal(new Set(R.deck).size, 17);
  }
});
test('패배는 군량 1개와 같은 상대 재도전, 3패면 끝. 무승부는 군량 그대로', () => {
  const R = newRun('wei', F.wei, D, 3), foe = JSON.stringify(R.foe);
  runResult(R, -1, D); assert.equal(R.food, 3);
  runResult(R, 1, D); assert.equal(R.food, 2); assert.equal(JSON.stringify(R.foe), foe); assert.equal(R.phase, 'fight');
  runResult(R, 1, D); runResult(R, 1, D); assert.equal(R.phase, 'over'); assert.equal(R.step, 0);
});
test('영입하면 가장 약한 병사와 교체, 거르면 덱 그대로', () => {
  const R = newRun('shu', F.shu, D, 5); runResult(R, 0, D); const out = runLeaves(R, D), id = R.offers[1];
  runRecruit(R, id, D); assert.equal(R.deck.length, 16); assert.ok(R.deck.includes(id)); assert.ok(out.power <= 1);
  runResult(R, 0, D); const b4 = [...R.deck]; runRecruit(R, null, D); assert.deepEqual(R.deck, b4); assert.equal(R.phase, 'fight');
  assert.throws(() => runRecruit(R, id, D));
});
test('모든 전투가 끝까지 진행되고 라운드 사이 영입이 없음', () => {
  for (const f in F) { const R = newRun(f, F[f], D, 21);
    for (let i = 0; i < RUN_LEN; i++) {
      const s = newGame(runSetup(R, D, bonds, i * 31 + 1)); let k = 0;
      while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn));
      assert.equal(s.phase, 'over'); runResult(R, 0, D); if (R.phase === 'recruit') runRecruit(R, R.offers[0], D);
    } }
});

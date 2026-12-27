import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newGame, apply, legalMoves, score } from '../src/engine.js';
import { starterDeck } from '../src/deck.js';
import { chooseMove, chooseMoveSearch } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), bonds = J('bonds.json'), weather = J('weather.json');
const AIS = { 기본: chooseMove, 탐색: (s, p) => chooseMoveSearch(s, p, { rollouts: 2, top: 3 }) };
const mk = (lives, hand = 4) => { const s = newGame({ decks: ['wei', 'wu'].map(f => starterDeck(cards, weather, f)), factions: ['wei', 'wu'], bonds, seed: 1, grid: true, lives }); s.players.forEach(P => { P.deck.push(...P.hand.splice(0)); const u = P.deck.filter(x => x.card.type !== 'weather' && !x.card.kw.includes('yongbyeong')).slice(0, hand); P.hand = u; P.deck = P.deck.filter(x => !u.includes(x)); }); s.turn = 1; return s; };

for (const [name, ai] of Object.entries(AIS)) {
  test(`${name} AI: 마지막 라운드에는 크게 앞서거나 뒤져도 손패를 두고 패스하지 않음`, () => {
    for (const bonus of [[0, 40], [40, 0], [0, 0]]) { const s = mk([1, 1]); s.bonus = bonus; assert.notEqual(ai(s, 1).type, 'pass', `보너스 ${bonus}`); }
  });
  test(`${name} AI: 마지막 라운드라도 상대가 패스했고 이미 앞서면 바로 이김`, () => {
    const s = mk([1, 1]); s.bonus = [0, 40]; s.players[0].passed = true; assert.equal(ai(s, 1).type, 'pass');
  });
  test(`${name} AI: 마지막 한 장으로 뒤집을 수 있으면 냄(그 수로 라운드가 끝나도)`, () => {
    const s = mk([1, 1], 1); s.bonus = [0, 0]; s.players[0].passed = true; assert.equal(score(s, 1), 0); assert.equal(ai(s, 1).type, 'play');
  });
}
test('기본 AI: 다음 라운드가 있으면 크게 앞설 때 손패를 아낌', () => { const s = mk([2, 2]); s.bonus = [0, 40]; assert.equal(chooseMove(s, 1).type, 'pass'); });
test('기본 AI: 마지막 라운드 끝까지 진행하면 상대가 먼저 패스하지 않는 한 손해 없는 카드를 남기지 않음', () => {
  const s = mk([1, 1], 6); let k = 0;
  while (s.phase === 'play' && k++ < 60) { const p = s.turn, mv = chooseMove(s, p); if (mv.type === 'pass' && !(s.players[1 - p].passed && score(s, p) > score(s, 1 - p))) for (const m of legalMoves(s, p).filter(x => x.type === 'play')) { const c = structuredClone(s), d = x => score(x, p) - score(x, 1 - p); apply(c, p, m); if (c.phase === 'play') assert.ok(d(c) < d(s)); } apply(s, p, mv); }
  assert.equal(s.phase, 'over');
});
test('시험판 적 실력: 쉬움·어려움도 늘 둘 수 있는 수만 두고 판이 끝나며, 원래 상태를 바꾸지 않음', async () => {
  const { chooseMoveLoose, chooseMoveDeep } = await import('../src/ai.js'), E = await import('../src/engine.js'), Q = await import('../src/run.js'), fs = await import('node:fs');
  const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url))), D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), cfg: J('run.json') };
  const R = Q.newRun('wu', D.cfg.nations.wu.lord, D, 5); Q.runDo(R, { t: 'relic', id: Q.runNow(R).offers[0] }, D); Q.runDo(R, { t: 'nation', f: 'shu' }, D);
  const s = E.newGame(Q.runSetup(R, D, J('bonds.json'))); let k = 0;
  while (s.phase === 'play' && k++ < 300) { const z = JSON.stringify(s), m = s.turn ? chooseMoveDeep(s, 1, { rolls: 2 }) : chooseMoveLoose(s, 0); assert.equal(JSON.stringify(s), z); E.apply(s, s.turn, m); }
  assert.equal(s.phase, 'over');
});

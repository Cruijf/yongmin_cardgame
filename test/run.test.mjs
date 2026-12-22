import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import * as Q from '../src/run.js';
import { newGame, apply } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), cfg: J('run.json') }, bonds = J('bonds.json');
const F = Q.RUN_NATIONS, lord = f => D.cfg.nations[f].lord, LEN = Q.runRoute(D).length, cp = x => JSON.parse(JSON.stringify(x));
const tier = id => D.cards.find(c => c.id === id).tier;
const win = R => Q.runDo(R, { t: 'fight', w: 0 }, D), take = (R, i = 0) => Q.runDo(R, { t: 'recruit', id: i === null ? null : Q.runNow(R).offers[i] }, D);

test('설정 파일: 초기 장수·군주·할 일 종류가 모두 실제로 있음', () => {
  for (const f of F) { const N = D.cfg.nations[f]; assert.ok(D.leaders.some(l => l.id === N.lord && l.faction === f)); for (const n of N.starter) assert.ok(D.cards.some(c => c.name === n && c.faction === f), n); }
  const chk = d => { assert.ok(Q.RUN_STEPS[d.t], d.t); if (d.rate) assert.ok(D.cfg.rates[d.rate]); (d.win || []).forEach(chk); }; Q.runRoute(D).forEach(chk);
  assert.equal(D.cfg.acts.length, 3);
});
test('시작: 장수 6·병사 10, 군량 3, 나머지 세 나라', () => {
  for (const f of F) { const R = Q.newRun(f, lord(f), D, 7), d = Q.runDeck(R, D);
    assert.equal(d.length, 16); assert.equal(d.filter(c => c.soldier).length, 10); assert.equal(R.food, 3);
    assert.deepEqual([...R.acts, f].sort(), [...F].sort()); assert.equal(Q.runFoe(R).f, R.acts[0]); assert.equal(Q.runPos(R), 0); }
  assert.throws(() => Q.newRun('wei', lord('shu'), D, 1));
});
test('전승: 12전, 보스 3번은 군주·S급 보상, 보상 합계', () => {
  for (const f of F) { let R = Q.newRun(f, lord(f), D, 11), merit = 0, tickets = 0; const bosses = [];
    for (let i = 0; i < LEN; i++) {
      const s = Q.runNow(R); assert.equal(s.n, i); assert.equal(Q.runPos(R), i); assert.equal(s.f, R.acts[Math.floor(i / 4)]);
      if (s.boss) { bosses.push(i); assert.equal(s.leader, lord(s.f)); }
      const p = win(R); merit += p.merit; tickets += p.tickets; R = cp(R); if (i === LEN - 1) break;
      const o = Q.runNow(R); assert.equal(o.t, 'recruit'); assert.equal(new Set(o.offers).size, 3); assert.equal(Q.runFoe(R).n, i + 1);
      assert.ok(o.offers.every(id => !R.deck.includes(id))); if (s.boss) assert.ok(o.offers.every(id => tier(id) === 'S'));
      take(R);
    }
    assert.deepEqual(bosses, [3, 7, 11]); assert.equal(R.end, 'clear'); assert.equal(R.wins, 12); assert.equal(merit, 12 * 20 + 12 * 5); assert.equal(tickets, 3);
    assert.equal(R.deck.length, 17); assert.equal(new Set(R.deck).size, 17); assert.throws(() => win(R)); }
});
test('패배: 군량 1개, 같은 상대에 새 패. 무승부는 군량 그대로. 3패면 끝', () => {
  const R = Q.newRun('wei', lord('wei'), D, 3), a = cp(Q.runNow(R)), go = w => Q.runDo(R, { t: 'fight', w }, D);
  go(-1); assert.equal(R.food, 3); go(1); assert.equal(R.food, 2); const b = Q.runNow(R); assert.deepEqual(b.deck, a.deck); assert.equal(b.leader, a.leader); assert.notEqual(b.seed, a.seed);
  go(1); assert.deepEqual(go(1), { merit: 0, tickets: 0 }); assert.equal(R.end, 'over');
});
test('영입은 가장 약한 병사와 교체, 거르면 그대로, 잘못된 입력은 상태를 바꾸지 않음', () => {
  const R = Q.newRun('shu', lord('shu'), D, 5), z = cp(R); assert.throws(() => take(R)); assert.throws(() => Q.runDo(R, { t: 'fight', w: 9 }, D)); assert.deepEqual(R, z);
  win(R); const out = Q.runLeaves(R, D), id = Q.runNow(R).offers[0], y = cp(R); assert.throws(() => Q.runDo(R, { t: 'recruit', id: 'x' }, D)); assert.throws(() => Q.runDo(R, { t: 'recruit' }, D)); assert.deepEqual(R, y);
  const n = R.deck.filter(x => x === out.id).length; take(R); assert.equal(R.deck.length, 16); assert.ok(R.deck.includes(id)); assert.equal(R.deck.filter(x => x === out.id).length, n - 1);
  win(R); const d = [...R.deck]; take(R, null); assert.deepEqual(R.deck, d);
});
test('같은 씨앗은 같은 런, 저장했다 불러와도 이어지는 결과가 같음', () => {
  const go = save => { let R = Q.newRun('wu', lord('wu'), D, 99); for (let i = 0; i < 6; i++) { win(R); if (save) R = Q.runParse(JSON.stringify({ ...Q.runBlank(), run: R }), D).store.run; take(R, i % 3); if (save) R = cp(R); } return R; };
  assert.deepEqual(go(false), go(true));
});
test('전투 도중 저장·복원해도 결과가 같음', () => {
  for (const f of F) { const R = Q.newRun(f, lord(f), D, 8), end = save => { let s = newGame(Q.runSetup(R, D, bonds)), k = 0; while (s.phase === 'play' && k++ < 600) { if (save) s = cp(s); apply(s, s.turn, chooseMove(s, s.turn)); } return s; };
    const a = end(false), b = end(true); assert.equal(a.phase, 'over'); assert.equal(a.winner, b.winner); assert.deepEqual(a.history.map(h => h.scores), b.history.map(h => h.scores)); }
});
test('모든 경로의 전투가 끝까지 진행됨', () => {
  for (const f of F) { const R = Q.newRun(f, lord(f), D, 21);
    while (!R.end) { const st = Q.runNow(R); if (st.t === 'recruit') { take(R); continue; } const s = newGame(Q.runSetup(R, D, bonds)); let k = 0; while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn)); assert.equal(s.phase, 'over'); win(R); }
    assert.equal(R.end, 'clear'); }
});
test('저장 복구: 없어진 카드는 병사로, 깨진 상대는 다시 생성, 못 살리면 lost', () => {
  const R = Q.newRun('qun', lord('qun'), D, 4); win(R); R.deck[0] = '없는카드'; Q.runFoe(R).deck[2] = '없는카드'; Q.runNow(R).offers[0] = '없는카드';
  const P = o => Q.runParse(JSON.stringify(o), D), { store, lost } = P({ v: 2, run: R, wins: { wei: 2 }, hist: [] });
  assert.equal(lost, false); assert.equal(store.wins.wei, 2); const x = store.run; assert.equal(x.deck.length, 16); assert.ok(Q.runDeck(x, D).every(Boolean)); assert.equal(Q.runNow(x).offers.length, 2); assert.equal(Q.runFoe(x).n, 1); take(x); win(x);
  assert.equal(P({ v: 2, run: { ...R, food: 'x' }, wins: { shu: 1 } }).lost, true); assert.equal(P({ v: 2, run: { ...R, food: 'x' }, wins: { shu: 1 } }).store.wins.shu, 1);
  assert.equal(Q.runParse('{깨짐', D).lost, true); assert.deepEqual(Q.runParse(null, D), { store: Q.runBlank(), lost: false });
});
test('중간 저장은 같은 전투일 때만 살아 있음', () => {
  const R = Q.newRun('wei', lord('wei'), D, 6), s = { ...Q.runBlank(), run: R, fight: { key: Q.runKey(R), S: {} } }; assert.ok(Q.runParse(JSON.stringify(s), D).store.fight);
  Q.runDo(R, { t: 'fight', w: 1 }, D); assert.equal(Q.runParse(JSON.stringify(s), D).store.fight, null);
});
test('v1 저장 이어받기와 끝난 런 기록', () => {
  const a = Q.newRun('shu', lord('shu'), D, 12); win(a); const { t, n, seed, ai, ...foe } = Q.runFoe(a);
  const v1 = { f: 'shu', leader: a.leader, step: 1, food: 2, deck: a.deck, acts: a.acts, foe, offers: Q.runNow(a).offers, phase: 'recruit', seed: 12, k: a.k };
  const R = Q.runFix(Q.runFromV1(v1), D); assert.equal(R.wins, 1); assert.equal(R.food, 2); assert.equal(Q.runNow(R).t, 'recruit'); take(R); assert.equal(Q.runPos(R), 1); win(R); assert.equal(Q.runFoe(R).n, 2);
  assert.deepEqual(Q.runQuit(R, D), { merit: 10, tickets: 0 }); const st = Q.runArchive(Q.runBlank(), R, 0); assert.equal(st.run, null); assert.equal(st.hist[0].end, 'quit'); assert.deepEqual(st.wins, {});
});

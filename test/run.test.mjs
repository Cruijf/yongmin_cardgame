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
const go1 = (R, order = [], k = 0) => { for (;;) { const s = Q.runNow(R); if (s?.t === 'nation') Q.runDo(R, { t: 'nation', f: order.find(f => s.options.includes(f)) || s.options[0] }, D); else if (s?.t === 'choose') Q.runDo(R, { t: 'choose', k }, D); else return R; } }; // 나라·상대 고르기는 정해진 대로
const mk = (f, seed, order, k) => go1(Q.newRun(f, lord(f), D, seed), order, k);
const pass = R => { while (Q.runNow(R)?.t === 'fork') Q.runDo(R, { t: 'fork', pick: null }, D); go1(R); };
const win = R => Q.runDo(R, { t: 'fight', w: 0 }, D), take = (R, i = 0) => { const p = Q.runDo(R, { t: 'recruit', id: i === null ? null : Q.runNow(R).offers[i] }, D); pass(R); return p; }; // 영입 뒤 갈림길은 지나감

test('설정 파일: 초기 장수·군주·할 일 종류가 모두 실제로 있음', () => {
  for (const f of F) { const N = D.cfg.nations[f]; assert.ok(D.leaders.some(l => l.id === N.lord && l.faction === f)); for (const n of N.starter) assert.ok(D.cards.some(c => c.name === n && c.faction === f), n); }
  const chk = d => { if (d.t === 'choose') { assert.ok(d.of.length > 1); return d.of.forEach(chk); } assert.ok(Q.RUN_STEPS[d.t], d.t); if (d.rate) assert.ok(D.cfg.rates[d.rate]); if (d.t === 'fork') { const F = D.cfg.forks[d.at]; assert.ok(F.from.length >= F.n); F.from.forEach(k => assert.ok(Q.RUN_SITES[k] && D.cfg.sites[k], k)); } (d.win || []).forEach(chk); }; Q.runRoute(D).forEach(chk);
  assert.equal(D.cfg.acts.length, 3);
});
test('시작: 장수 6·병사 10, 군량 3, 나머지 세 나라', () => {
  for (const f of F) { const R = mk(f, 7), d = Q.runDeck(R, D);
    assert.equal(d.length, 16); assert.equal(d.filter(c => c.soldier).length, 10); assert.equal(R.food, 3);
    assert.equal(R.acts.length, 1); assert.deepEqual([...Q.runLeft(R), ...R.acts, f].sort(), [...F].sort()); assert.equal(Q.runFoe(R).f, R.acts[0]); assert.equal(Q.runPos(R), 0); }
  assert.throws(() => Q.newRun('wei', lord('shu'), D, 1));
});
test('전승: 12전, 보스 3번은 군주·S급 보상, 보상 합계', () => {
  for (const f of F) { let R = mk(f, 11), merit = 0, tickets = 0; const bosses = [];
    for (let i = 0; i < LEN; i++) {
      const s = Q.runNow(R); assert.equal(s.n, i); assert.equal(Q.runPos(R), i); assert.equal(s.f, R.acts[Math.floor(i / 4)]);
      if (s.boss) { bosses.push(i); assert.equal(s.leader, lord(s.f)); }
      const p = win(R); merit += p.merit; tickets += p.tickets; R = cp(R); if (i === LEN - 1) break;
      const o = Q.runNow(R); assert.equal(o.t, 'recruit'); assert.equal(new Set(o.offers).size, 3); assert.equal(Q.runPos(R), i + 1);
      assert.ok(o.offers.every(id => !R.deck.includes(id))); if (s.boss) assert.ok(o.offers.every(id => tier(id) === 'S'));
      take(R);
    }
    assert.deepEqual(bosses, [3, 7, 11]); assert.equal(R.end, 'clear'); assert.equal(R.wins, 12); assert.equal(merit, 12 * 20 + 12 * 5); assert.equal(tickets, 3);
    assert.equal(R.deck.length, 27); assert.equal(R.deck.filter(id => D.cards.some(c => c.id === id)).length, 17); assert.throws(() => win(R)); }
});
test('패배: 군량 1개, 같은 상대에 새 패. 무승부는 군량 그대로. 3패면 끝', () => {
  const R = mk('wei', 3), a = cp(Q.runNow(R)), go = w => Q.runDo(R, { t: 'fight', w }, D);
  go(-1); assert.equal(R.food, 3); go(1); assert.equal(R.food, 2); const b = Q.runNow(R); assert.deepEqual(b.deck, a.deck); assert.equal(b.leader, a.leader); assert.notEqual(b.seed, a.seed);
  go(1); assert.deepEqual(go(1), { merit: 0, tickets: 0 }); assert.equal(R.end, 'over');
});
test('영입은 덱에 더해지고, 거르면 그대로, 잘못된 입력은 상태를 바꾸지 않음', () => {
  const R = mk('shu', 5), z = cp(R); assert.throws(() => take(R)); assert.throws(() => Q.runDo(R, { t: 'fight', w: 9 }, D)); assert.deepEqual(R, z);
  win(R); const id = Q.runNow(R).offers[0], y = cp(R); assert.throws(() => Q.runDo(R, { t: 'recruit', id: 'x' }, D)); assert.throws(() => Q.runDo(R, { t: 'recruit' }, D)); assert.deepEqual(R, y);
  take(R); assert.equal(R.deck.length, 17); assert.ok(R.deck.includes(id)); win(R); const d = [...R.deck]; take(R, null); assert.deepEqual(R.deck, d);
});
const atFork = (options, set = () => {}) => { const R = mk('wei', 31); set(R); R.queue.unshift({ t: 'fork', at: 'road', options }); return R; }, fork = (R, pick, id) => Q.runDo(R, { t: 'fork', pick, id }, D);
test('갈림길: 일반전 뒤에는 시설 2곳, 보스 앞에는 정비, 보스 뒤에는 없음', () => {
  const R = mk('wu', 13);
  for (let i = 0; i < 11; i++) { win(R); Q.runDo(R, { t: 'recruit', id: Q.runNow(R).offers[0] }, D); const s = Q.runNow(R);
    if (i % 4 === 3) { assert.equal(s.t, i === 3 ? 'nation' : 'fight'); go1(R); continue; }
    assert.equal(s.t, 'fork'); assert.equal(s.at, i % 4 === 2 ? 'camp' : 'road'); assert.equal(new Set(s.options).size, 2); assert.ok(!s.options.includes('depot')); assert.equal(Q.runPos(R), i + 1); // 군량이 가득이면 군량고 없음
    if (s.at === 'camp') assert.deepEqual([...s.options].sort(), ['barracks', 'drill']); fork(R, null); go1(R); }
});
test('시설 효과: 병영은 병사 1장, 연무장은 +1(최대 2), 객잔은 영입, 군량고는 군량', () => {
  let R = atFork(['barracks', 'drill']); const sol = Q.RUN_SITES.barracks.cards(R, D)[0], hero = R.deck[0], n = R.deck.filter(x => x === sol).length;
  const z = cp(R); for (const bad of [['barracks', hero], ['barracks'], ['drill', sol], ['inn'], ['없음'], [undefined]]) assert.throws(() => fork(R, ...bad)); assert.deepEqual(R, z);
  fork(R, 'barracks', sol); assert.equal(R.deck.length, 15); assert.equal(R.deck.filter(x => x === sol).length, n - 1);
  R = atFork(['drill']); const base = D.cards.find(c => c.id === hero).power; fork(R, 'drill', hero); R.queue.unshift({ t: 'fork', at: 'road', options: ['drill'] }); fork(R, 'drill', hero);
  assert.equal(Q.runDeck(R, D).find(c => c.id === hero).power, base + 2); assert.equal(D.cards.find(c => c.id === hero).power, base); assert.ok(!Q.RUN_SITES.drill.cards(R, D).includes(hero));
  assert.equal(Q.runSetup(R, D, bonds).decks[0].find(c => c.id === hero).power, base + 2);
  R = atFork(['inn']); fork(R, 'inn'); assert.equal(Q.runNow(R).t, 'recruit'); take(R); assert.equal(R.deck.length, 17); assert.equal(Q.runNow(R).t, 'fight');
  R = atFork(['depot'], R => { R.food = 1; }); fork(R, 'depot'); assert.equal(R.food, 2); assert.throws(() => fork(atFork(['depot']), 'depot'));
});
test('덱은 최소 장수 아래로 줄지 않고, 단련 기록도 저장·복구됨', () => {
  const R = atFork(['barracks'], R => { R.deck = R.deck.slice(0, D.cfg.minDeck); }); assert.throws(() => fork(R, 'barracks', Q.RUN_SITES.barracks.cards(R, D)[0]));
  const A = mk('wei', 2); A.up = { [A.deck[0]]: 9, 없는카드: 1 }; const x = Q.runParse(JSON.stringify({ v: 2, run: A }), D).store.run; assert.deepEqual(x.up, { [A.deck[0]]: 2 });
  const B = mk('wei', 2); delete B.up; assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: B }), D).store.run.up, {}); // 갈림길 전 저장
});
test('같은 씨앗은 같은 런, 저장했다 불러와도 이어지는 결과가 같음', () => {
  const go = save => { let R = mk('wu', 99); for (let i = 0; i < 6; i++) { win(R); if (save) R = Q.runParse(JSON.stringify({ ...Q.runBlank(), run: R }), D).store.run; take(R, i % 3); if (save) R = cp(R); } return R; };
  assert.deepEqual(go(false), go(true));
});
test('전투 도중 저장·복원해도 결과가 같음', () => {
  for (const f of F) { const R = mk(f, 8), end = save => { let s = newGame(Q.runSetup(R, D, bonds)), k = 0; while (s.phase === 'play' && k++ < 600) { if (save) s = cp(s); apply(s, s.turn, chooseMove(s, s.turn)); } return s; };
    const a = end(false), b = end(true); assert.equal(a.phase, 'over'); assert.equal(a.winner, b.winner); assert.deepEqual(a.history.map(h => h.scores), b.history.map(h => h.scores)); }
});
test('모든 경로의 전투가 끝까지 진행됨', () => {
  for (const f of F) { const R = mk(f, 21);
    while (!R.end) { const st = Q.runNow(R); if (st.t === 'recruit') { take(R); continue; } const s = newGame(Q.runSetup(R, D, bonds)); let k = 0; while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn)); assert.equal(s.phase, 'over'); win(R); }
    assert.equal(R.end, 'clear'); }
});
test('저장 복구: 없어진 카드는 병사로, 깨진 상대는 다시 생성, 못 살리면 lost', () => {
  const R = mk('qun', 4); win(R); R.deck[0] = '없는카드'; Q.runFoe(R).deck[2] = '없는카드'; Q.runNow(R).offers[0] = '없는카드';
  const P = o => Q.runParse(JSON.stringify(o), D), { store, lost } = P({ v: 2, run: R, wins: { wei: 2 }, hist: [] });
  assert.equal(lost, false); assert.equal(store.wins.wei, 2); const x = store.run; assert.equal(x.deck.length, 16); assert.ok(Q.runDeck(x, D).every(Boolean)); assert.equal(Q.runNow(x).offers.length, 2); assert.equal(Q.runFoe(x).n, 1); take(x); win(x);
  assert.equal(P({ v: 2, run: { ...R, food: 'x' }, wins: { shu: 1 } }).lost, true); assert.equal(P({ v: 2, run: { ...R, food: 'x' }, wins: { shu: 1 } }).store.wins.shu, 1);
  assert.equal(Q.runParse('{깨짐', D).lost, true); assert.deepEqual(Q.runParse(null, D), { store: Q.runBlank(), lost: false });
});
test('중간 저장은 같은 전투일 때만 살아 있음', () => {
  const R = mk('wei', 6), s = { ...Q.runBlank(), run: R, fight: { key: Q.runKey(R), S: {} } }; assert.ok(Q.runParse(JSON.stringify(s), D).store.fight);
  Q.runDo(R, { t: 'fight', w: 1 }, D); assert.equal(Q.runParse(JSON.stringify(s), D).store.fight, null);
});
test('v1 저장 이어받기와 끝난 런 기록', () => {
  const a = mk('shu', 12); win(a); const { t, n, seed, ai, ...foe } = Q.runFoe(a);
  const v1 = { f: 'shu', leader: a.leader, step: 1, food: 2, deck: a.deck, acts: a.acts, foe, offers: Q.runNow(a).offers, phase: 'recruit', seed: 12, k: a.k };
  const R = Q.runFix(Q.runFromV1(v1), D); assert.equal(R.wins, 1); assert.equal(R.food, 2); assert.equal(Q.runNow(R).t, 'recruit'); take(R); assert.equal(Q.runPos(R), 1); win(R); assert.equal(Q.runNext(R).n, 2);
  assert.deepEqual(Q.runQuit(R, D), { merit: 10, tickets: 0 }); const st = Q.runArchive(Q.runBlank(), R, 0); assert.equal(st.run, null); assert.equal(st.hist[0].end, 'quit'); assert.deepEqual(st.wins, {});
});
test('나라 고르기: 고른 순서대로 정벌하고 마지막 나라는 자동', () => {
  const R = Q.newRun('shu', lord('shu'), D, 17); assert.equal(Q.runNow(R).t, 'nation'); assert.equal(Q.runNext(R), null); assert.equal(Q.runPos(R), 0); assert.throws(() => Q.runDo(R, { t: 'nation', f: 'shu' }, D)); assert.equal(R.acts.length, 0);
  go1(R, ['qun', 'wei']); for (let i = 0; i < 4; i++) { win(R); if (i < 3) take(R); } Q.runDo(R, { t: 'recruit', id: null }, D);
  assert.deepEqual(Q.runNow(R).options, ['wei', 'wu']); const x = Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run; assert.deepEqual(x, cp(R)); go1(x, ['wu']);
  for (let i = 0; i < 4; i++) { assert.equal(Q.runNow(x).f, 'wu'); win(x); take(x); } assert.deepEqual(x.acts, ['qun', 'wu', 'wei']); assert.equal(Q.runNow(x).f, 'wei');
});
test('정예전: 고르면 확정, 져도 같은 정예와 다시, 이기면 보상이 더 큼', () => {
  const R = mk('wei', 40); win(R); take(R); win(R); Q.runDo(R, { t: 'recruit', id: null }, D); while (Q.runNow(R).t === 'fork') Q.runDo(R, { t: 'fork', pick: null }, D);
  const c = Q.runNow(R); assert.equal(c.t, 'choose'); assert.equal(Q.runPos(R), 2); assert.deepEqual(c.options.map(o => o.elite), [false, true]); assert.throws(() => Q.runDo(R, { t: 'choose', k: 2 }, D));
  assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run, cp(R));
  Q.runDo(R, { t: 'choose', k: 1 }, D); const e = cp(Q.runNow(R)); assert.ok(e.elite); assert.equal(Q.runPos(R), 2); Q.runDo(R, { t: 'fight', w: 1 }, D); assert.deepEqual(Q.runNow(R).deck, e.deck);
  assert.equal(win(R).merit, 30); assert.deepEqual(R.queue.map(s => s.t), ['recruit', 'fork', 'fight']); assert.ok(Q.runFoe(R).boss);
});
test('나라 순서가 미리 정해져 있던 저장: 지금 막은 유지하고 다음 막부터 고름', () => {
  const R = mk('wei', 41, ['wu']); R.acts = ['wu', 'shu', 'qun']; const x = Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run; assert.deepEqual(x.acts, ['wu']); assert.equal(Q.runNow(x).f, 'wu');
  assert.equal(Q.runParse(JSON.stringify({ v: 2, run: { ...R, acts: [] } }), D).lost, true);
});

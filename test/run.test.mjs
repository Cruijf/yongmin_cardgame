import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import * as Q from '../src/run.js';
import { newGame, apply, unitPower, matrixOf, COMBOS, combosOf } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), cfg: J('run.json') }, bonds = J('bonds.json');
const F = Q.RUN_NATIONS, lord = f => D.cfg.nations[f].lord, LEN = Q.runRoute(D).length, cp = x => JSON.parse(JSON.stringify(x));
const tier = id => D.cards.find(c => c.id === id).tier;
const go1 = (R, order = [], k = 0) => { for (;;) { const s = Q.runNow(R); if (s?.t === 'nation') Q.runDo(R, { t: 'nation', f: order.find(f => s.options.includes(f)) || s.options[0] }, D); else if (s?.t === 'relic') Q.runDo(R, { t: 'relic', id: s.offers[0] }, D); else if (s?.t === 'choose') Q.runDo(R, { t: 'choose', k }, D); else return R; } }; // 나라·상대 고르기는 정해진 대로
const mk = (f, seed, order, k) => go1(Q.newRun(f, lord(f), D, seed), order, k);
const pass = R => { while (Q.runNow(R)?.t === 'fork') Q.runDo(R, { t: 'fork', pick: null }, D); go1(R); };
const win = R => Q.runDo(R, { t: 'fight', w: 0 }, D), take = (R, i = 0) => { if (Q.runNow(R).t === 'fork') { if (i === null) return pass(R); Q.runDo(R, { t: 'fork', pick: 'hire' }, D); } const p = Q.runDo(R, { t: 'recruit', id: i === null ? null : Q.runNow(R).offers[i] }, D); pass(R); return p; }; // 야영지면 영입을 골라 i번째 후보(null이면 지나감)

test('설정 파일: 초기 장수·군주·할 일 종류가 모두 실제로 있음', () => {
  for (const f of F) { const N = D.cfg.nations[f]; assert.ok(D.leaders.some(l => l.id === N.lord && l.faction === f)); for (const n of N.starter) assert.ok(D.cards.some(c => c.name === n && c.faction === f), n); }
  const chk = d => { if (d.t === 'choose') { assert.ok(d.of.length > 1); return d.of.forEach(chk); } assert.ok(Q.RUN_STEPS[d.t], d.t); if (d.rate) assert.ok(D.cfg.rates[d.rate]); if (d.t === 'fork') { const F = D.cfg.forks[d.at]; F.from.forEach(k => assert.ok(Q.RUN_SITES[k] && D.cfg.sites[k], k)); } (d.win || []).forEach(chk); }; Q.runRoute(D).forEach(chk);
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
      if (!s.boss) { assert.equal(Q.runNow(R).t, 'fork'); Q.runDo(R, { t: 'fork', pick: 'hire' }, D); } // 일반전 뒤에는 자동 영입 없이 야영지만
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
  win(R); Q.runDo(R, { t: 'fork', pick: 'hire' }, D); const id = Q.runNow(R).offers[0], y = cp(R); assert.throws(() => Q.runDo(R, { t: 'recruit', id: 'x' }, D)); assert.throws(() => Q.runDo(R, { t: 'recruit' }, D)); assert.deepEqual(R, y);
  take(R); assert.equal(R.deck.length, 17); assert.ok(R.deck.includes(id)); win(R); const d = [...R.deck]; take(R, null); assert.deepEqual(R.deck, d);
});
const atFork = (options, set = () => {}) => { const R = mk('wei', 31); set(R); R.queue.unshift({ t: 'fork', at: 'road', options }); return R; }, fork = (R, pick, id) => Q.runDo(R, { t: 'fork', pick, id }, D);
test('야영지: 보스전이 아니면 늘 영입·버리기·강화, 보스 뒤에는 야영지 대신 보물', () => {
  const R = mk('wu', 13);
  for (let i = 0; i < 11; i++) { win(R); if (i % 4 === 3) Q.runDo(R, { t: 'recruit', id: Q.runNow(R).offers[0] }, D); const s = Q.runNow(R);
    if (i % 4 === 3) { assert.equal(s.t, 'relic'); assert.ok(s.boss); assert.equal(s.offers.length, 3); assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run, cp(R)); Q.runDo(R, { t: 'relic', id: s.offers[0] }, D); assert.equal(Q.runNow(R).t, i === 3 ? 'nation' : 'fight'); go1(R); continue; }
    assert.equal(s.t, 'fork'); assert.equal(s.at, i % 4 === 2 ? 'camp' : 'road'); assert.equal(Q.runPos(R), i + 1);
    assert.deepEqual(s.options, ['hire', 'barracks', 'drill']); fork(R, null); go1(R); }
});
test('시설 효과: 버리기는 병사나 장수 1장, 연무장은 +2(최대 4), 객잔은 영입, 군량고는 군량', () => {
  let R = atFork(['barracks', 'drill']); const sol = Q.RUN_SITES.barracks.cards(R, D)[0], hero = R.deck[0], n = R.deck.filter(x => x === sol).length;
  const z = cp(R); for (const bad of [['barracks', '없는카드'], ['barracks'], ['drill', sol], ['inn'], ['없음'], [undefined]]) assert.throws(() => fork(R, ...bad)); assert.deepEqual(R, z);
  fork(R, 'barracks', sol); assert.equal(R.deck.length, 15); assert.equal(R.deck.filter(x => x === sol).length, n - 1);
  R = atFork(['barracks']); R.up = { [hero]: 3 }; fork(R, 'barracks', hero); assert.ok(!R.deck.includes(hero)); assert.equal(R.deck.length, 15); assert.equal(Q.runUp(R, hero), 0); // 장수도 버릴 수 있고 강화는 사라짐
  R = atFork(['drill']); const base = D.cards.find(c => c.id === hero).power; fork(R, 'drill', hero); R.queue.unshift({ t: 'fork', at: 'road', options: ['drill'] }); fork(R, 'drill', hero);
  assert.equal(Q.runDeck(R, D).find(c => c.id === hero).power, base + D.cfg.sites.drill.max); assert.equal(D.cards.find(c => c.id === hero).power, base); assert.ok(!Q.RUN_SITES.drill.cards(R, D).includes(hero));
  assert.equal(Q.runSetup(R, D, bonds).decks[0].find(c => c.id === hero).power, base + D.cfg.sites.drill.max);
  R = atFork(['inn']); fork(R, 'inn'); assert.equal(Q.runNow(R).visit, 'inn'); assert.equal(Q.runNow(R).offers.length, 1); const lost = [...R.lost]; assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run, cp(R)); take(R); assert.equal(R.deck.length, 17); assert.deepEqual(R.lost, lost); assert.equal(Q.runNow(R).t, 'fight');
  R = atFork(['depot'], R => { R.food = 1; }); fork(R, 'depot'); assert.equal(R.food, 2); assert.throws(() => fork(atFork(['depot']), 'depot'));
});
test('버리기: 한 번에 2장까지, 같은 병사 2장도 되고 최소 덱을 넘겨 버릴 수 없음', () => {
  const S = Q.RUN_SITES.barracks, R0 = atFork(['barracks']), two = R0.deck.find((x, i) => R0.deck.indexOf(x) !== i), hero = R0.deck[0], n = R0.deck.length;
  for (const bad of [[], [hero, hero], [two, two, hero], ['없는카드', hero]]) { const z = cp(R0); assert.throws(() => fork(R0, 'barracks', bad)); assert.deepEqual(R0, z); }
  let R = atFork(['barracks']); fork(R, 'barracks', [two, two]); assert.equal(R.deck.length, n - 2); assert.equal(R.deck.filter(x => x === two).length, R0.deck.filter(x => x === two).length - 2);
  R = atFork(['barracks']); R.up = { [hero]: 3 }; fork(R, 'barracks', [hero, two]); assert.equal(Q.runUp(R, hero), 0); assert.deepEqual(R.log.at(-1).id, [hero, two]);
  R = atFork(['barracks'], R => { R.deck = R.deck.slice(0, D.cfg.minDeck + 1); }); assert.equal(S.max(R, D), 1); assert.throws(() => fork(R, 'barracks', R.deck.slice(0, 2))); fork(R, 'barracks', [R.deck[0]]); assert.equal(R.deck.length, D.cfg.minDeck); assert.ok(!S.can(R, D));
  assert.throws(() => fork(atFork(['drill']), 'drill', [hero])); // 1장만 고르는 시설은 목록을 받지 않음
});
test('야영지 영입은 놓쳐도 적에게 가지 않음', () => {
  const R = atFork(['hire', 'barracks', 'drill']); fork(R, 'hire'); assert.equal(Q.runNow(R).offers.length, D.cfg.offers); const lost = [...R.lost]; take(R); assert.deepEqual(R.lost, lost);
});
test('덱은 최소 장수 아래로 줄지 않고, 단련 기록도 저장·복구됨', () => {
  const R = atFork(['barracks'], R => { R.deck = R.deck.slice(0, D.cfg.minDeck); }); assert.throws(() => fork(R, 'barracks', Q.RUN_SITES.barracks.cards(R, D)[0]));
  const A = mk('wei', 2); A.up = { [A.deck[0]]: 9, 없는카드: 1 }; const x = Q.runParse(JSON.stringify({ v: 2, run: A }), D).store.run; assert.deepEqual(x.up, { [A.deck[0]]: D.cfg.sites.drill.max });
  const B = mk('wei', 2); delete B.up; assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: B }), D).store.run.up, {}); // 야영지 전 저장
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
    while (!R.end) { const st = Q.runNow(R); if (st.t === 'recruit' || st.t === 'fork') { take(R); continue; } const s = newGame(Q.runSetup(R, D, bonds)); let k = 0; while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn)); assert.equal(s.phase, 'over'); win(R); }
    assert.equal(R.end, 'clear'); }
});
test('저장 복구: 없어진 카드는 병사로, 깨진 상대는 다시 생성, 못 살리면 lost', () => {
  const R = mk('qun', 4); win(R); fork(R, 'hire'); R.deck[0] = '없는카드'; Q.runFoe(R).deck[2] = '없는카드'; Q.runNow(R).offers[0] = '없는카드';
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
  const a = mk('shu', 12); win(a); fork(a, 'hire'); const { t, n, seed, ai, ...foe } = Q.runFoe(a);
  const v1 = { f: 'shu', leader: a.leader, step: 1, food: 2, deck: a.deck, acts: a.acts, foe, offers: Q.runNow(a).offers, phase: 'recruit', seed: 12, k: a.k };
  const R = Q.runFix(Q.runFromV1(v1), D); assert.equal(R.wins, 1); assert.equal(R.food, 2); assert.equal(Q.runNow(R).t, 'recruit'); take(R); assert.equal(Q.runPos(R), 1); win(R); assert.equal(Q.runNext(R).n, 2);
  assert.deepEqual(Q.runQuit(R, D), { merit: 10, tickets: 0 }); const st = Q.runArchive(Q.runBlank(), R, 0); assert.equal(st.run, null); assert.equal(st.hist[0].end, 'quit'); assert.deepEqual(st.wins, {});
});
test('나라 고르기: 고른 순서대로 정벌하고 마지막 나라는 자동', () => {
  const R = Q.newRun('shu', lord('shu'), D, 17); Q.runDo(R, { t: 'relic', id: Q.runNow(R).offers[0] }, D); assert.equal(Q.runNow(R).t, 'nation'); assert.equal(Q.runNext(R), null); assert.equal(Q.runPos(R), 0); assert.throws(() => Q.runDo(R, { t: 'nation', f: 'shu' }, D)); assert.equal(R.acts.length, 0);
  go1(R, ['qun', 'wei']); for (let i = 0; i < 4; i++) { win(R); if (i < 3) take(R); } Q.runDo(R, { t: 'recruit', id: null }, D); Q.runDo(R, { t: 'relic', id: Q.runNow(R).offers[0] }, D);
  assert.deepEqual(Q.runNow(R).options, ['wei', 'wu']); const x = Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run; assert.deepEqual(x, cp(R)); go1(x, ['wu']);
  for (let i = 0; i < 4; i++) { assert.equal(Q.runNow(x).f, 'wu'); win(x); take(x); } assert.deepEqual(x.acts, ['qun', 'wu', 'wei']); assert.equal(Q.runNow(x).f, 'wei');
});
test('정예전: 고르면 확정, 져도 같은 정예와 다시, 이기면 보상이 더 큼', () => {
  const R = mk('wei', 40); win(R); take(R); win(R); while (Q.runNow(R).t === 'fork') Q.runDo(R, { t: 'fork', pick: null }, D);
  const c = Q.runNow(R); assert.equal(c.t, 'choose'); assert.equal(Q.runPos(R), 2); assert.deepEqual(c.options.map(o => o.elite), [false, true]); assert.throws(() => Q.runDo(R, { t: 'choose', k: 2 }, D));
  assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run, cp(R));
  Q.runDo(R, { t: 'choose', k: 1 }, D); const e = cp(Q.runNow(R)); assert.ok(e.elite); assert.equal(Q.runPos(R), 2); Q.runDo(R, { t: 'fight', w: 1 }, D); assert.deepEqual(Q.runNow(R).deck, e.deck);
  assert.equal(win(R).merit, 30); assert.deepEqual(R.queue.map(s => s.t), ['relic', 'recruit', 'fork', 'fight']); assert.ok(Q.runFoe(R).boss);
});
test('나라 순서가 미리 정해져 있던 저장: 지금 막은 유지하고 다음 막부터 고름', () => {
  const R = mk('wei', 41, ['wu']); R.acts = ['wu', 'shu', 'qun']; const x = Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run; assert.deepEqual(x.acts, ['wu']); assert.equal(Q.runNow(x).f, 'wu');
  assert.equal(Q.runParse(JSON.stringify({ v: 2, run: { ...R, acts: [] } }), D).lost, true);
});
const card = id => D.cards.find(c => c.id === id), rec = (R, id) => Q.runDo(R, { t: 'recruit', id }, D), toElite = (R, k = 1) => { while (Q.runPos(R) < 2) { win(R); while (Q.runNow(R).t === 'fork') fork(R, null); } Q.runDo(R, { t: 'choose', k }, D); return R; };
test('놓친 인재: 남은 후보 중 가장 강한 1명이 그 막 보스의 용병이 되고, 보스를 이기면 비워짐', () => {
  const R = mk('wei', 50); win(R); fork(R, 'hire'); rec(R, null); assert.deepEqual(R.lost, []); // 야영지 영입은 건너뛰어도 적에게 가지 않음
  toElite(R); win(R); go1(R); const o = Q.runNow(R).offers, m = Q.runMissed(R, D, Q.runNow(R), o[0]); assert.ok(o.slice(1).every(id => card(id).power <= card(m).power)); rec(R, o[0]); assert.deepEqual(R.lost, [m]); fork(R, null);
  const st = Q.runNow(R), d = Q.runFoeDeck(R, st, D); assert.ok(st.boss); assert.equal(d.length, st.deck.length); assert.deepEqual(d.filter(c => c.alien).map(c => c.id).sort(), [...R.lost].sort()); assert.ok(R.lost.length <= D.cfg.lostMax);
  assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run, cp(R));
  win(R); assert.deepEqual(R.lost, []); assert.ok(Q.runNow(R).free); rec(R, null); assert.deepEqual(R.lost, []); // 보스 보상은 놓쳐도 적에게 가지 않음
});
test('적장 투항: 정예전에서만 후보로 나오고, 덱에서는 기본 전력만', () => {
  const R = toElite(mk('shu', 51)), e = cp(Q.runNow(R)); win(R); go1(R); const st = Q.runNow(R), id = st.foe; assert.ok(e.deck.includes(id)); assert.equal(card(id).faction, e.f);
  assert.deepEqual(Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run, cp(R)); rec(R, id); while (Q.runNow(R).t === 'fork') fork(R, null); const c = Q.runDeck(R, D).find(x => x.id === id); assert.ok(c.alien); assert.ok(!card(id).alien);
  const s = newGame(Q.runSetup(R, D, bonds)), P = s.players[0], u = { uid: 'x', card: c, power: c.power, row: 'front', col: 1, owner: 0, home: 0 }; P.board.front.push(u); assert.equal(unitPower(s, 0, u), c.power); assert.equal(matrixOf(P)[0][1], null);
  const N = toElite(mk('shu', 51), 0); win(N); assert.notEqual(Q.runNow(N).t, 'relic'); assert.equal(Q.runNow(N).foe, undefined);
});
test('막별 전공: 2개를 이루면 A급 이상 장수가 찾아오고, 야영지는 언제나 한 곳만, 막이 바뀌면 새 목표', () => {
  const R = mk('wu', 52), [a, b] = R.feats.ids; assert.equal(new Set(R.feats.ids).size, 3); const w = feats => Q.runDo(R, { t: 'fight', w: 0, feats }, D);
  w([a]); assert.deepEqual(R.queue.map(s => s.t).slice(0, 2), ['fork', 'fight']); fork(R, null);
  w([a, b]); assert.deepEqual(R.feats.done, [a, b]); assert.equal(R.twice, 0); const v = Q.runNow(R); assert.equal(v.visit, 'fame'); assert.notEqual(tier(v.offers[0]), 'B'); rec(R, v.offers[0]); assert.ok(R.deck.includes(v.offers[0]));
  Q.runNow(R).options = ['inn', 'drill']; fork(R, 'inn'); assert.equal(Q.runNow(R).visit, 'inn'); rec(R, null); assert.equal(Q.runNow(R).t, 'choose'); // 하나 고르면 끝
  go1(R); win(R); pass(R); win(R); rec(R, null); go1(R); assert.equal(R.feats.act, 1); assert.deepEqual(R.feats.done, []);
});
test('예전 저장: 시설 2곳 기회는 다음 승리 때 장수 방문으로 바뀜', () => {
  const R = mk('shu', 54); R.twice = 1; const x = Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run; win(x); assert.equal(Q.runNow(x).visit, 'fame'); assert.equal(x.twice, 0);
  const y = atFork(['inn', 'drill']); y.queue[0].two = true; const z = Q.runParse(JSON.stringify({ v: 2, run: y }), D).store.run; assert.ok(!z.queue[0].two); fork(z, 'drill', z.deck[0]); assert.equal(Q.runNow(z).t, 'fight');
});
test('전공 판정과 이전 저장', () => {
  const s = (o = {}) => ({ winner: 0, history: [{ winner: 1, scores: [3, 9], bond: [0, 0], beat: [false, false] }, { winner: 0, scores: [30, 10], bond: [4, 0], beat: [true, false] }, { winner: 0, scores: [9, 8] }], players: [{ hand: [1, 2, 3], leader: { used: true } }], ...o });
  assert.deepEqual(Q.runFeatsOf(s()).sort(), ['beat', 'big', 'bond', 'comeback', 'hand']); assert.deepEqual(Q.runFeatsOf(s({ winner: 1 })), []);
  const R = mk('qun', 53); for (const k of ['lost', 'feats', 'twice']) delete R[k]; const x = Q.runParse(JSON.stringify({ v: 2, run: R }), D).store.run; assert.deepEqual(x.lost, []); assert.equal(x.twice, 0); assert.equal(x.feats.ids.length, 3); win(x);
});
test('투항한 적장·보스 용병은 시너지를 주지도 받지도 않음', () => {
  const R = mk('shu', 60), s = newGame(Q.runSetup(R, D, bonds)); s.leaders = null; const P = s.players[0], put = (id, row, col, alien) => { const c = { ...card(id), ...(alien ? { alien: true } : {}) }, u = { uid: 900 + P.board[row].length * 10 + col + row.length * 100, card: c, power: c.power, row, col, owner: 0, home: 0 }; P.board[row].push(u); return u; };
  const by = f => D.cards.find(f).id, a = put(by(c => c.kw?.includes('manseong')), 'front', 0, true), w = put(by(c => c.sk === 'ward'), 'front', 1), pal = put(by(c => c.sk === 'palgin'), 'ranged', 0, true), t = put(by(c => c.faction === 'shu' && c.tier === 'B'), 'tactic', 0), m = put(by(c => c.faction === 'wei' && c.tier === 'B' && !(c.kw || []).length), 'front', 2);
  P.leader = { ...D.leaders.find(l => l.id === 'shu_guanyu'), used: false }; s.turn = 0; const base = t.power; apply(s, 0, { type: 'leader', arg: 'front' }); assert.equal(a.power, a.card.power); assert.equal(m.power, m.card.power + 2); // 지도자 강화
  s.turn = 0; s.round = 2; w.fresh = false; w.used = false; s.players[1].passed = true; apply(s, 0, { type: 'skill', uid: w.uid }); assert.equal(a.power, a.card.power); assert.equal(m.power, m.card.power + 3); // 허저의 호위
  s.weather[0].tactic = 'fire'; assert.equal(t.power, base); assert.equal(unitPower(s, 0, t), 1); pal.card = { ...pal.card, alien: false }; assert.ok(unitPower(s, 0, t) > 1); pal.card.alien = true; // 용병 제갈량은 날씨를 막아 주지 않음
  P.passed = false; s.turn = 0; const h = s.history.length; apply(s, 0, { type: 'pass' }); assert.equal(s.history.length, h + 1); assert.ok(!P.board.front.includes(a) || a.power === a.card.power); // 라운드가 끝나도 성장하지 않음
});
test('영입 화면 인연: 필수 장수가 없으면 완성이 아니고, 이번 런에서 모을 수 없는 인연은 숨김', () => {
  const id = n => D.cards.find(c => c.name === n).id, card = n => D.cards.find(c => c.name === n);
  const see = (f, leader, deck, n) => { const R = Q.newRun(f, leader, D, 3); R.deck = deck.map(id); return Object.fromEntries(Q.runBonds(R, D, card(n), bonds, COMBOS).map(z => [z.name, `${z.n}/${z.need}`])); };
  assert.equal(see('shu', 'shu_liubei', ['위연', '왕평'], '요화')['출사표'], '2/3');
  assert.equal(see('shu', 'shu_liubei', ['위연', '제갈량'], '요화')['출사표'], '3/3');
  assert.equal(see('shu', 'shu_zhuge', ['위연', '왕평'], '요화')['출사표'], '3/3'); // 제갈량이 지도자여도 1명으로 셈
  assert.equal(see('shu', 'shu_zhuge', [], '마속')['읍참마속'], undefined); // 지도자는 필드의 장수가 아니라 벨 수 없음
  assert.equal(see('shu', 'shu_liubei', ['장비'], '관우')['도원결의'], '3/3'); // 유비가 지도자
  assert.equal(see('shu', 'shu_zhuge', ['장비'], '관우')['도원결의'], '2/3');
  assert.equal(see('qun', 'qun_dongzhuo', [], '마등')['서량의 마씨'], undefined); // 촉 장수가 필요
  assert.equal(see('shu', 'shu_liubei', ['마초'], '마대')['서량의 마씨'], '2/2');
  // 완성으로 보이는 조합은 엔진에서도 모두 발동해야 함
  for (const f of F) for (const l of D.leaders.filter(l => l.faction === f && !l.scenarioOnly)) for (const c of D.cards.filter(c => c.faction === f && c.name !== l.name)) {
    const R = Q.newRun(f, l.id, D, 5); R.deck = D.cards.filter((x, i) => x.faction === f && x.name !== l.name && x !== c && i % 2).map(x => x.id);
    const P = { idx: 0, leader: l, board: { front: [...Q.runDeck(R, D), c].map((card, i) => ({ uid: i, card, owner: 0, home: 0 })), ranged: [], tactic: [] } }, on = new Set(combosOf(P).filter(x => x.on).map(x => x.c.name));
    for (const z of Q.runBonds(R, D, c, bonds, COMBOS)) { if (z.field) assert.ok(!z.has.includes(l.name)); if (COMBOS.some(k => k.name === z.name)) assert.equal(z.n >= z.need, on.has(z.name), `${c.name} ${z.name}`); }
  }
});

// 보물과 천명(연승 모드)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import * as Q from '../src/run.js';
import { newGame, apply, score, unitPower, relicGain, bossText, BOSS_RULES, HAND } from '../src/engine.js';
import { RELICS } from '../src/relic.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), cfg: J('run.json') }, bonds = J('bonds.json');
const IDS = Object.keys(RELICS), cp = x => JSON.parse(JSON.stringify(x)), lord = f => D.cfg.nations[f].lord;
const card = n => D.cards.find(c => c.name === n), sol = (f, t) => D.soldiers.find(c => c.faction === f && c.troop === t), WX = k => D.weather.find(w => w.kind === k);
/** 빈 판: 보물 하나를 가진 0번 차례 */
function board(relics, fac = ['wei', 'shu']) {
  const s = newGame({ decks: [0, 1].map(i => Array(16).fill(sol(fac[i], 3))), factions: fac, leaders: [null, null], bonds, seed: 3, grid: true, relics: [relics, []] });
  s.turn = 0; s.bonus = [0, 0]; let n = 500;
  const mk = (c, p) => ({ uid: ++n, card: c, power: c.power, row: null, owner: p, home: p });
  return { s, put: (p, c, row, col) => { const u = { ...mk(c, p), row, col, fresh: false }; s.players[p].board[row].push(u); return u; }, hold: (p, c) => { const u = mk(c, p); s.players[p].hand.push(u); return u; } };
}
const base = (over = {}) => ({ name: '시험', faction: 'wei', type: 'unit', tier: 'B', row: ['front'], troop: 5, power: 5, bond: [], kw: [], ...over });
const logs = s => (s.relicLog || []).map(l => l.id);

test('적토마: 기병을 놓으면 맞은편 적 -5, 다른 병종은 그대로, 약하면 파괴', () => {
  const { s, put, hold } = board(['jeokto']), a = put(1, base({ faction: 'shu', power: 9 }), 'front', 0), b = put(1, base({ faction: 'shu', power: 1, troop: 6 }), 'front', 2);
  const h = hold(0, base({ troop: 1 })), i = hold(0, base()), k = hold(0, base({ troop: 1 }));
  apply(s, 0, { type: 'play', uid: h.uid, row: 'front', col: 0 }); assert.equal(a.power, 4); assert.deepEqual(s.relicLog, [{ round: 1, p: 0, id: 'jeokto', n: -5, to: [a.uid] }]);
  s.turn = 0; apply(s, 0, { type: 'play', uid: i.uid, row: 'front', col: 1 }); assert.equal(s.relicLog.length, 1);
  s.turn = 0; apply(s, 0, { type: 'play', uid: k.uid, row: 'front', col: 2 }); assert.ok(!s.players[1].board.front.includes(b));
});
test('적토마로 파괴하면 청룡언월도도 이어서 발동(순서대로 기록)', () => {
  const { s, put, hold } = board(['jeokto', 'eonwol']); put(1, base({ faction: 'shu', power: 1, troop: 6 }), 'front', 0); const h = hold(0, base({ troop: 1 }));
  apply(s, 0, { type: 'play', uid: h.uid, row: 'front', col: 0 }); assert.deepEqual(logs(s), ['jeokto', 'eonwol']); assert.equal(s.bonus[0], 6); assert.equal(s.bonusWhy[0]['보물'], 6);
});
test('제갈연노 도면: 같은 줄 연노병·궁병 1명마다 +3, 병부: 같은 줄 병사 2명은 +2씩', () => {
  const A = board([]), B = board(['jegal']); for (const [x, n] of [[A, 1], [B, 3]]) { const u = [0, 1].map(c => x.put(0, base({ troop: 4 }), 'ranged', c)); assert.equal(unitPower(x.s, 0, u[0]), 5 + n); }
  const G = board(['jegal']), g = [4, 6].map((troop, c) => G.put(0, base({ troop }), 'ranged', c)); assert.equal(unitPower(G.s, 0, g[0]), 8); assert.equal(unitPower(G.s, 0, g[1]), 5); // 궁병은 세어 주기만 함
  const C = board([]), E = board(['byeongbu']), pw = x => { const u = [0, 1].map(c => x.put(0, { ...base({ troop: 2, faction: 'qun' }), soldier: true }, 'ranged', c)); return unitPower(x.s, 0, u[1]); }; assert.equal(pw(E), pw(C) + 2);
});
test('백우선: 내가 날씨를 부를 때만 +1과 카드 1장', () => {
  const { s, hold } = board(['baekuseon']), h = hold(0, WX('fog')), n = s.players[0].hand.length; apply(s, 0, { type: 'play', uid: h.uid, row: h.card.row[0] }); assert.equal(s.bonus[0], 1); assert.equal(s.players[0].hand.length, n);
  const o = board(['baekuseon']); o.s.turn = 1; const k = o.hold(1, WX('fog')); apply(o.s, 1, { type: 'play', uid: k.uid, row: k.card.row[0] }); assert.equal(o.s.bonus[0], 0);
});
test('전국옥새: 켜진 인연마다 +3, 동료 인연은 2명이면 켜짐', () => {
  const { s, put } = board(['oksae'], ['qun', 'wei']); assert.equal(relicGain(s, 0), 0); put(0, card('여포'), 'front', 0); const v = score(s, 0); put(0, card('초선'), 'ranged', 0);
  assert.equal(relicGain(s, 0), 3); assert.ok(score(s, 0) >= v + 3);
  const go = r => { const b = board(r, ['shu', 'wei']), u = b.put(0, card('관우'), 'front', 0); b.put(0, card('장비'), 'front', 1); return unitPower(b.s, 0, u); }; assert.equal(go(['oksae']), go([]) + bonds.filter(z => z.who.includes('관우') && z.who.includes('장비')).reduce((n, z) => n + z.bonus, 0));
});
test('화타의 약상자: 라운드마다 상대가 처음 파괴한 내 장수만 손패로', () => {
  const { s, put, hold } = board(['hwata']); s.players[1].relics = ['jeokto']; s.players[1].rel = {}; const a = put(0, base({ power: 1, troop: 6 }), 'front', 0), b = put(0, base({ power: 1, troop: 6 }), 'front', 1), h = [hold(1, base({ troop: 1, faction: 'shu' })), hold(1, base({ troop: 1, faction: 'shu' }))];
  for (const c of [0, 1]) { s.turn = 1; apply(s, 1, { type: 'play', uid: h[c].uid, row: 'front', col: c }); }
  assert.ok(s.players[0].hand.includes(a)); assert.equal(a.row, null); assert.ok(s.players[0].grave.includes(b));
});
test('목우유마: 라운드를 시작할 때 손패가 3장 이하면 1장', () => {
  const run = (relics, n) => { const { s } = board(relics); s.players[0].hand.length = n; s.players[1].passed = true; const d = s.players[0].deck.length; apply(s, 0, { type: 'pass' }); assert.equal(s.round, 2); return d - s.players[0].deck.length; };
  assert.equal(run(['mokwoo'], 1), run([], 1) + 1); assert.equal(run(['mokwoo'], 6), run([], 6));
  const { s } = board(['mokwoo']); s.boss = { p: 1, rule: 'dong' }; s.players[0].hand.length = 3; s.players[1].passed = true; const n = s.players[0].deck.length; apply(s, 0, { type: 'pass' }); const got = n - s.players[0].deck.length; assert.equal(s.relicLog?.length, 1); assert.equal(s.relicLog[0].round, 2); assert.equal(s.dealt.got[0].length, got); // 동탁이 버리게 한 뒤의 손패로 센다
});
test('보물 두 개씩 모든 쌍: 멈추지 않고, 카드가 사라지거나 늘지 않고, 저장했다 불러와도 같음', () => {
  let seed = 0; const count = s => s.players.reduce((t, P) => t + P.deck.length + P.hand.length + P.grave.length + Object.values(P.board).flat().length, 0);
  for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) {
    const f = Q.RUN_NATIONS[++seed % 4], R = Q.newRun(f, lord(f), D, seed); R.deck.push(...D.cards.filter(c => c.faction === f && !R.deck.includes(c.id)).slice(seed % 5, seed % 5 + 8).map(c => c.id)); while (Q.runNow(R).t !== 'fight') { const x = Q.runNow(R); Q.runDo(R, x.t === 'relic' ? { t: 'relic', id: x.offers[0] } : { t: 'nation', f: x.options[seed % 3] }, D); }
    R.relics = [IDS[i], IDS[j]]; const go = save => { let s = newGame(Q.runSetup(R, D, bonds)); s.players[1].relics = [IDS[j]]; s.players[1].rel = {}; const n0 = count(s); let k = 0; while (s.phase === 'play' && k++ < 400) { if (save) s = cp(s); apply(s, s.turn, chooseMove(s, s.turn)); assert.equal(count(s), n0); assert.ok(Number.isFinite(score(s, 0))); } assert.equal(s.phase, 'over'); return s; };
    const a = go(false); if (seed % 7 === 0) { const b = go(true); assert.deepEqual(a.history.map(h => h.scores), b.history.map(h => h.scores)); assert.deepEqual(a.relicLog, b.relicLog); }
  }
});
test('보물 고르기: 시작에 3개 중 1개, 가진 보물은 다시 나오지 않고, 정예전 승리에 하나 더', () => {
  const R = Q.newRun('wei', lord('wei'), D, 9), st = Q.runNow(R); assert.equal(st.t, 'relic'); assert.equal(new Set(st.offers).size, 3); const z = cp(R); assert.throws(() => Q.runDo(R, { t: 'relic', id: '없음' }, D)); assert.deepEqual(R, z);
  Q.runDo(R, { t: 'relic', id: st.offers[1] }, D); assert.deepEqual(R.relics, [st.offers[1]]); const s = Q.RUN_STEPS.relic.make(R, D, {}); assert.ok(!s.offers.includes(st.offers[1]));
  assert.equal(Q.RUN_STEPS.relic.make({ ...R, relics: IDS.slice(0, 8) }, D, {}), null); assert.ok(Q.runRoute(D).filter(d => d.t === 'choose').every(d => !d.of[0].win.some(w => w.t === 'relic') && d.of[1].win[0].t === 'relic'));
});
test('천명: 쌓이는 규칙, 완주하면 다음 단계, 나라마다 따로', () => {
  assert.deepEqual([0, 1, 2, 3].map(n => Q.runAsc(D, n)), [{ cap: 0, bossUp: false }, { cap: 1, bossUp: false }, { cap: 1, bossUp: true }, { cap: 2, bossUp: true }]);
  const st = Q.runBlank(); assert.equal(Q.runAscMax(st, 'wei', D), 0); const R = Q.newRun('wei', lord('wei'), D, 1, 0); R.end = 'clear'; Q.runArchive(st, R, 0); assert.equal(Q.runAscMax(st, 'wei', D), 1); assert.equal(Q.runAscMax(st, 'shu', D), 0);
  const low = Q.newRun('wei', lord('wei'), D, 1, 0); low.end = 'clear'; st.top.wei = 2; Q.runArchive(st, low, 0); assert.equal(st.top.wei, 2); st.top.wei = 3; assert.equal(Q.runAscMax(st, 'wei', D), D.cfg.asc.length);
  assert.equal(Q.newRun('wei', lord('wei'), D, 1, 99).asc, D.cfg.asc.length); for (const k of ['cao', 'liu', 'sun', 'dong']) { assert.notEqual(bossText(k, true), bossText(k)); assert.equal(bossText(k), BOSS_RULES[k].text); }
});
test('강해진 보스 규칙: 유비 2장, 동탁은 버리게 하고 1장, 화계는 두 줄, 조조 3장', () => {
  const g = (rule, up) => newGame({ decks: [0, 1].map(() => Array(20).fill(0).map((_, i) => sol('wei', 1 + i % 6))), factions: ['wei', 'wei'], seed: 4, grid: true, boss: { p: 1, rule, ...(up ? { up } : {}) } });
  assert.equal(g('liu').players[1].hand.length, HAND + 1); assert.equal(g('liu', true).players[1].hand.length, HAND + 2); assert.equal(g('dong', true).players[1].hand.length, HAND + 1); assert.equal(g('dong', true).players[0].hand.length, HAND - 1);
  const n = s => Object.values(s.weather).filter(Boolean).length; assert.equal(n(g('sun')), 1); assert.equal(n(g('sun', true)), 2); assert.equal(g('cao', true).players[1].hand.length, HAND);
});
test('옛 저장: 보물·천명 없이 이어지고, 완주한 나라는 천명 1이 열림. 잘못된 값은 정리', () => {
  const R = Q.newRun('shu', lord('shu'), D, 2); Q.runDo(R, { t: 'relic', id: Q.runNow(R).offers[0] }, D); const old = cp(R); delete old.relics; delete old.asc;
  const P = (run, x = {}) => Q.runParse(JSON.stringify({ v: 2, run, ...x }), D), a = P(old, { wins: { shu: 5 } }); assert.equal(a.lost, false); assert.deepEqual(a.store.run.relics, []); assert.equal(a.store.run.asc, 0); assert.equal(Q.runAscMax(a.store, 'shu', D), 1); assert.equal(Q.runAscMax(a.store, 'wei', D), 0);
  const b = P({ ...cp(R), relics: ['jeokto', 'jeokto', '없음'], asc: 77 }, { top: { wei: 2, shu: 'x' } }); assert.deepEqual(b.store.run.relics, ['jeokto']); assert.equal(b.store.run.asc, D.cfg.asc.length); assert.deepEqual(b.store.top, { wei: 2 });
});

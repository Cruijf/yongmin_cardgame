// 보물과 천명(연승 모드)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import * as Q from '../src/run.js';
import { newGame, apply, score, unitPower, relicGain, relicUnits, bossText, BOSS_RULES, HAND } from '../src/engine.js';
import { RELICS, relicPool } from '../src/relic.js';
import { dexBlank, dexParse, dexRestore } from '../src/dex.js';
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

test('적토마: 기병을 놓으면 맞은편 적 -4, 다른 병종은 그대로, 약하면 파괴', () => {
  const { s, put, hold } = board(['jeokto']), a = put(1, base({ faction: 'shu', power: 9 }), 'front', 0), b = put(1, base({ faction: 'shu', power: 1, troop: 6 }), 'front', 2);
  const h = hold(0, base({ troop: 1 })), i = hold(0, base()), k = hold(0, base({ troop: 1 }));
  apply(s, 0, { type: 'play', uid: h.uid, row: 'front', col: 0 }); assert.equal(a.power, 5); assert.deepEqual(s.relicLog, [{ round: 1, p: 0, id: 'jeokto', n: -4, to: [a.uid] }]);
  s.turn = 0; apply(s, 0, { type: 'play', uid: i.uid, row: 'front', col: 1 }); assert.equal(s.relicLog.length, 1);
  s.turn = 0; apply(s, 0, { type: 'play', uid: k.uid, row: 'front', col: 2 }); assert.ok(!s.players[1].board.front.includes(b));
});
test('적토마로 파괴하면 청룡언월도도 이어서 발동(순서대로 기록)', () => {
  const { s, put, hold } = board(['jeokto', 'eonwol']); put(1, base({ faction: 'shu', power: 1, troop: 6 }), 'front', 0); const h = hold(0, base({ troop: 1 }));
  apply(s, 0, { type: 'play', uid: h.uid, row: 'front', col: 0 }); assert.deepEqual(logs(s), ['jeokto', 'eonwol']); assert.equal(s.bonus[0], 6); assert.equal(s.bonusWhy[0]['보물'], 6);
});
test('제갈연노 도면: 같은 줄 연노병·궁병 1명마다 +3, 병부: 같은 줄 병사 3명은 +2씩', () => {
  const A = board([]), B = board(['jegal']); for (const [x, n] of [[A, 1], [B, 3]]) { const u = [0, 1].map(c => x.put(0, base({ troop: 4 }), 'ranged', c)); assert.equal(unitPower(x.s, 0, u[0]), 5 + n); }
  const G = board(['jegal']), g = [4, 6].map((troop, c) => G.put(0, base({ troop }), 'ranged', c)); assert.equal(unitPower(G.s, 0, g[0]), 8); assert.equal(unitPower(G.s, 0, g[1]), 5); // 궁병은 세어 주기만 함
  const C = board([]), E = board(['byeongbu']), pw = x => { const u = [0, 1, 2].map(c => x.put(0, { ...base({ troop: 2, faction: 'qun' }), soldier: true }, 'ranged', c)); return unitPower(x.s, 0, u[1]); }; assert.equal(pw(E), pw(C) + 2);
});
test('백우선: 내가 날씨를 부를 때만 +10', () => {
  const { s, hold } = board(['baekuseon']), h = hold(0, WX('fog')), n = s.players[0].hand.length; apply(s, 0, { type: 'play', uid: h.uid, row: h.card.row[0] }); assert.equal(s.bonus[0], 10); assert.equal(s.players[0].hand.length, n - 1);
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
test('보물 두 개씩: 멈추지 않고, 카드가 사라지거나 늘지 않고, 저장했다 불러와도 같음', () => {
  let seed = 0; const count = s => s.players.reduce((t, P) => t + P.deck.length + P.hand.length + P.grave.length + Object.values(P.board).flat().length, 0);
  for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) {
    if ((i * 5 + j) % 4) continue; // 쌍이 378개라 넷에 하나만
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
  const n = s => Object.values(s.weather[0]).filter(Boolean).length; assert.equal(n(g('sun')), 1); assert.equal(n(g('sun', true)), 2); assert.equal(g('cao', true).players[1].hand.length, HAND);
});
test('옛 저장: 보물·천명 없이 이어지고, 완주한 나라는 천명 1이 열림. 잘못된 값은 정리', () => {
  const R = Q.newRun('shu', lord('shu'), D, 2); Q.runDo(R, { t: 'relic', id: Q.runNow(R).offers[0] }, D); const old = cp(R); delete old.relics; delete old.asc;
  const P = (run, x = {}) => Q.runParse(JSON.stringify({ v: 2, run, ...x }), D), a = P(old, { wins: { shu: 5 } }); assert.equal(a.lost, false); assert.deepEqual(a.store.run.relics, []); assert.equal(a.store.run.asc, 0); assert.equal(Q.runAscMax(a.store, 'shu', D), 1); assert.equal(Q.runAscMax(a.store, 'wei', D), 0);
  const b = P({ ...cp(R), relics: ['jeokto', 'jeokto', '없음'], asc: 77 }, { top: { wei: 2, shu: 'x' } }); assert.deepEqual(b.store.run.relics, ['jeokto']); assert.equal(b.store.run.asc, D.cfg.asc.length); assert.deepEqual(b.store.top, { wei: 2 });
});
const play = (g, p, c, row, col) => { const u = g.hold(p, c); g.s.turn = p; apply(g.s, p, { type: 'play', uid: u.uid, row, col }); return u; };
test('점수형 보물: 의천검·만석궁·병법서는 합계, 장팔사모·방천화극은 전력(투항 장수는 세지 않음)', () => {
  { const g = board(['uicheon'], ['qun', 'shu']); g.put(0, base({ troop: 3 }), 'front', 0); g.put(0, base({ troop: 3, alien: true }), 'front', 1); assert.equal(relicGain(g.s, 0), 2); assert.equal(relicGain(g.s, 0, 'uicheon'), 2); }
  { const g = board(['manseok']); for (const c of [0, 1]) g.put(0, base({ troop: 4 + c * 2 }), 'tactic', c); assert.equal(relicGain(g.s, 0), 0); g.put(0, base({ troop: 6 }), 'tactic', 2); assert.equal(relicGain(g.s, 0), 12); }
  { const pw = (r, o, row) => { const g = board(r), u = g.put(0, base(o), row, 0); return [unitPower(g.s, 0, u), relicUnits(g.s, 0, 'jangpal').length]; }; for (const o of [{ troop: 5 }, { troop: 2 }, { troop: 5, tier: 'S', immune: true }]) { assert.equal(pw(['jangpal'], o, 'front')[0], pw([], o, 'front')[0] + 2); assert.equal(pw(['jangpal'], o, 'front')[1], 1); assert.equal(pw(['jangpal'], o, 'ranged')[0], pw([], o, 'ranged')[0]); } }
  { const g = board(['bangcheon']), S = { tier: 'S', immune: true }, u = g.put(0, base(S), 'front', 0); assert.equal(unitPower(g.s, 0, u), 11); g.put(0, base({ ...S, alien: true }), 'front', 1); assert.equal(unitPower(g.s, 0, u), 11); g.put(0, base(S), 'front', 2); assert.equal(unitPower(g.s, 0, u), 5); }
  { const g = board(['byeongbeop']); g.s.players[0].bond = { id: 'x', cells: [1, 2, 3], mult: 12 }; assert.equal(relicGain(g.s, 0), 0); g.s.players[0].bond.cells.push(4); assert.equal(relicGain(g.s, 0), 6); }
});
test('동작대 기와: 이기지 못한 다음 라운드에만 +5', () => {
  for (const [win, n] of [[1, 5], [0, 0]]) { const g = board(['dongjak']); g.put(win, base({ power: 9 }), 'front', 0); g.s.players[1].passed = true; apply(g.s, 0, { type: 'pass' }); assert.equal(g.s.round, 2); assert.equal(g.s.bonusWhy?.[0]?.['보물'] || 0, n); }
});
test('칠성보도: 라운드마다 첫 공격 스킬만 피해 +4', () => {
  const g = board(['chilseong']), V = { tier: 'A', ability: { key: 'vanguard', val: 3 } }, a = g.put(0, base(V), 'front', 0), b = g.put(0, base(V), 'front', 1), t = g.put(1, base({ faction: 'shu', power: 20 }), 'front', 0), v = unitPower(g.s, 1, t);
  apply(g.s, 0, { type: 'skill', uid: a.uid, target: t.uid }); assert.equal(unitPower(g.s, 1, t), v - 7); g.s.turn = 0; apply(g.s, 0, { type: 'skill', uid: b.uid, target: t.uid }); assert.equal(unitPower(g.s, 1, t), v - 10); assert.deepEqual(logs(g.s), ['chilseong']);
});
test('연환 쇠사슬: 파괴한 적의 옆칸에서 가장 강한 적 -5, 이어서 파괴돼도 한 번만', () => {
  const g = board(['jeokto', 'swaesaseul']), F = p => base({ faction: 'shu', power: p, troop: 6 }); g.put(1, F(1), 'front', 1); const x = g.put(1, F(9), 'front', 0), y = g.put(1, F(4), 'front', 2);
  play(g, 0, base({ troop: 1 }), 'front', 1); assert.equal(unitPower(g.s, 1, x), 4); assert.equal(unitPower(g.s, 1, y), 4); assert.deepEqual(logs(g.s), ['jeokto', 'swaesaseul']);
  const h = board(['jeokto', 'swaesaseul']); h.put(1, F(1), 'front', 1); const z = h.put(1, F(2), 'front', 0), w = h.put(1, F(2), 'front', 2); play(h, 0, base({ troop: 1 }), 'front', 1); assert.equal([z, w].filter(u => h.s.players[1].board.front.includes(u)).length, 1);
  // 여러 명을 한꺼번에 쓰러뜨릴 때: 이미 쓰러지는 적은 고르지 않고, 카드가 두 번 버려지지 않음
  const k = board(['swaesaseul']), s = k.put(0, base({ tier: 'S', immune: true, sk: 'goyuk', power: 9 }), 'front', 0), L = [0, 1, 2].map(c => k.put(1, F(c === 2 ? 7 : 1), 'front', c)); k.s.turn = 0; apply(k.s, 0, { type: 'skill', uid: s.uid }); assert.equal(k.s.players[1].grave.length, 2); assert.equal(unitPower(k.s, 1, L[2]), 1);
});
test('고육 채찍: 적의 공격을 받으면 한 행동에 +2, 줄 날씨는 제외', () => {
  const g = board(['chaejjik']), s = g.put(1, base({ faction: 'shu', tier: 'S', immune: true, sk: 'goyuk', power: 9 }), 'front', 0); for (const c of [0, 1]) g.put(0, base({ power: 1 + c * 5, troop: 6 }), 'front', c); g.s.turn = 1; apply(g.s, 1, { type: 'skill', uid: s.uid }); assert.equal(g.s.bonus[0], 2); assert.deepEqual(logs(g.s), ['chaejjik']);
  const h = board(['chaejjik']); h.put(0, base({ power: 1 }), 'front', 0); const w = h.hold(1, WX('flood')); h.s.turn = 1; apply(h.s, 1, { type: 'play', uid: w.uid, row: 'front' }); assert.equal(h.s.players[0].grave.length, 1); assert.equal(h.s.bonus[0], 0);
});
test('둔전 장부: 패스할 때 손패 1장마다 +2, 최대 8', () => {
  for (const [n, v] of [[3, 6], [9, 8], [0, 0]]) { const g = board(['dunjeon']); g.s.players[0].hand.length = n; apply(g.s, 0, { type: 'pass' }); assert.equal(g.s.bonus[0], v); }
});
test('도원의 술잔: 한 판에 한 번, 처음 놓은 인연 장수의 동료를 덱에서, 동료가 없으면 기회가 남음', () => {
  const g = board(['suljan'], ['shu', 'wei']), P = g.s.players[0]; play(g, 0, card('관우'), 'front', 0); assert.equal(logs(g.s).length, 0); P.deck.push({ uid: 900, card: card('장비'), power: 1, owner: 0, home: 0 }, { uid: 901, card: card('유비'), power: 1, owner: 0, home: 0 });
  play(g, 0, card('마초'), 'front', 1); play(g, 0, card('관평'), 'front', 2); const got = P.hand.filter(u => u.uid >= 900); assert.equal(got.length, 1); assert.deepEqual(g.s.relicLog.map(l => l.to), [[got[0].uid]]);
  g.s.players.forEach(X => { X.lives = 9; }); while (g.s.round === 1) apply(g.s, g.s.turn, { type: 'pass' }); play(g, 0, card('관우'), 'front', 0); assert.equal(logs(g.s).length, 1); // 다음 라운드에도 다시 발동하지 않음
});
test('금낭: 지도자 능력을 두 번, 세 번은 못 씀. 봉쇄되면 끝', () => {
  const mk = () => { const s = newGame({ decks: [0, 1].map(() => Array(16).fill(sol('qun', 3))), factions: ['qun', 'wei'], leaders: [D.leaders.find(l => l.id === 'qun_yuanshao'), null], bonds, seed: 3, grid: true, relics: [['geumnang'], []] }); s.bonus = [0, 0]; return s; }, use = s => { s.turn = 0; apply(s, 0, { type: 'leader', arg: null }); };
  const s = mk(); use(s); assert.equal(s.players[0].leader.used, false); use(s); assert.equal(s.bonus[0], 10); assert.throws(() => use(s)); assert.equal(Q.RUN_FEATS.calm.ok(s), false);
});
test('나라 보물: 구석·누선·서량 안장·고정도는 전력, 맹덕신서·쌍고검·출사표·할거의 깃발', () => {
  const pw = (f, r, f2) => { const g = board(r, [f, 'shu']); return f2(g); };
  const corps = g => { const u = [0, 1, 2].map(c => g.put(0, base({ troop: 6 }), 'front', c)); return unitPower(g.s, 0, u[0]); }; assert.equal(pw('wei', ['guseok'], corps), pw('wei', [], corps) + 1);
  const navy = g => { const u = [0, 1].map(c => g.put(0, base({ faction: 'wu', troop: 6 }), 'tactic', c)); return unitPower(g.s, 0, u[0]); }; assert.equal(pw('wu', ['nuseon'], navy), pw('wu', [], navy) + 2);
  const cav = g => unitPower(g.s, 0, g.put(0, base({ faction: 'qun', troop: 1 }), 'front', 0)); assert.equal(pw('qun', ['anjang'], cav), pw('qun', [], cav) + 1);
  const duo = g => { const u = g.put(0, card('여몽'), 'front', 0); const a = unitPower(g.s, 0, u); g.put(0, card('육손'), 'front', 1); return [a, unitPower(g.s, 0, u)]; }, [a0, a1] = pw('wu', [], duo), [b0, b1] = pw('wu', ['gojeong'], duo); assert.equal(b0, a0); assert.equal(b1, a1 + 3);
  { const g = board(['maengdeok']); for (const c of [0, 1]) g.put(0, base({ troop: 6 }), 'front', c); const n = g.s.players[0].hand.length; play(g, 0, base({ troop: 6 }), 'front', 2); assert.equal(g.s.players[0].hand.length, n + 1); play(g, 0, base({ troop: 6 }), 'ranged', 0); assert.equal(logs(g.s).length, 1); }
  { const g = board(['ssanggo'], ['shu', 'wei']); play(g, 0, card('마대'), 'front', 0); play(g, 0, card('마초'), 'front', 1); play(g, 0, card('관평'), 'front', 2); assert.equal(g.s.bonus[0], 8); }
  { const run = r => { const g = board(r, ['shu', 'wei']); g.put(0, base({ faction: 'shu', power: 9 }), 'front', 0); g.s.players[0].hand.length = 5; g.s.players[1].passed = true; apply(g.s, 0, { type: 'pass' }); return g.s.players[0].hand.length; }; assert.equal(run(['chulsa']), run([]) + 1); }
  { const run = r => { const g = board(r, ['qun', 'wei']); for (const c of [0, 1, 2]) g.put(0, base({ faction: 'qun', power: 9 }), 'front', c); g.s.players[1].passed = true; apply(g.s, 0, { type: 'pass' }); return Object.values(g.s.players[0].board).flat().length; }; assert.equal(run([]), 1); assert.equal(run(['kkitbal']), 2); }
});
test('보물 후보: 출정·정예전은 일반만, 보스 뒤에는 내 나라 보물이 먼저, 금낭은 손권에게 안 나옴', () => {
  assert.equal(IDS.length, 28); for (const f of Q.RUN_NATIONS) { assert.equal(relicPool(f, lord(f), true).length, 2); for (let i = 0; i < 40; i++) { const R = Q.newRun(f, lord(f), D, i), o = Q.runNow(R).offers; assert.ok(o.every(k => !RELICS[k].fac)); if (lord(f) === 'wu_sunquan') assert.ok(!o.includes('geumnang')); const b = Q.RUN_STEPS.relic.make(R, D, { boss: true }).offers; assert.deepEqual(b.map(k => RELICS[k].fac), [f, f, undefined]); R.relics = [b[0]]; assert.equal(Q.RUN_STEPS.relic.make(R, D, { boss: true }).offers.filter(k => RELICS[k].fac).length, 1); } }
});
test('도감 기록: 가진 장수·깬 시나리오의 적·지난 연승의 덱과 보물을 되살리고, 깨진 값은 빈 기록', () => {
  const scenarios = J('scenarios.json'), X = { cards: D.cards, leaders: D.leaders, scenarios, nations: D.cfg.nations }, id = n => card(n).id;
  const dex = dexBlank(), save = { own: { [id('조인')]: 0 }, leaders: { shu_zhuge: 1 }, scn: { wei: { cleared: 1 } } }, runs = { hist: [{ leader: 'wu_sunquan', deck: [id('여몽')], relics: ['oksae'], log: [{ t: 'fight', f: 'qun', boss: true }] }], run: { deck: [], relics: ['suljan'] } };
  assert.equal(dexRestore(dex, save, runs, X), true); for (const n of ['조인', '제갈량', '여포', '고순', '손권', '여몽']) assert.ok(dex.c[id(n)], n); assert.ok(!dex.c[id('육손')]); assert.deepEqual(Object.keys(dex.r).sort(), ['oksae', 'suljan']); assert.equal(dexRestore(dex, save, runs, X), false);
  assert.deepEqual(dexParse('{'), dexBlank()); assert.deepEqual(dexParse(null), dexBlank()); assert.deepEqual(dexParse(JSON.stringify(dex)), dex); assert.equal(dexRestore(dexBlank(), null, null, X), false);
});

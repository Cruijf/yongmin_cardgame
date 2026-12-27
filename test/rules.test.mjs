// 규칙 일관성: 카드 설명·도감에 적힌 대로 작동하는지(12/28 규칙 검토에서 찾은 문제)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newGame, apply, legalMoves, leaderState, combosOf, oldFight, unitPower, skillState, formationsOf, bondScore, matchupsOf, syncBonds, margin } from '../src/engine.js';
import { chooseMove, chooseMoveDeep, chooseMoveLoose } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const CARDS = J('cards.json'), SOL = J('soldiers.json'), WX = J('weather.json'), LEADERS = J('leaders.json'), BONDS = J('bonds.json');
const card = n => CARDS.find(c => c.name === n), wx = k => WX.find(w => w.kind === k);
const plain = (o = {}) => ({ id: 'x', name: '아무개', faction: 'x', tier: 'B', row: ['front', 'ranged'], troop: 1, power: 5, bond: [], kw: [], immune: false, ability: null, ...o });
/** 빈 판. put=필드에 놓기, hold=손패, bury=버린 더미, go=p의 차례로 두고 한 수 */
function table(f0, f1, leader = null) {
  const s = newGame({ decks: [f0, f1].map(f => Array(16).fill(SOL.find(c => c.faction === f))), factions: [f0, f1], leaders: [LEADERS.find(l => l.id === leader) || null, null], bonds: [], seed: 3, grid: true });
  s.bonus = [0, 0]; let n = 900;
  const mk = (p, c, o) => ({ uid: ++n, card: c, power: c.power || 0, row: null, owner: p, home: p, ...o });
  const put = (p, c, row, col, o) => { const u = mk(p, c, { row, col, fresh: false, used: false, ...o }); s.players[p].board[row].push(u); return u; };
  const hold = (p, c) => { const u = mk(p, c); s.players[p].hand.push(u); return u; }, bury = (p, c) => { const u = mk(p, c); s.players[p].grave.push(u); return u; };
  const go = (p, mv) => { s.turn = p; apply(s, p, mv); }, pw = u => unitPower(s, u.owner, u), on = u => s.players[u.owner].board[u.row]?.includes(u) || false;
  return { s, put, hold, bury, go, pw, on, cast: (p, k) => go(p, { type: 'play', uid: hold(p, wx(k)).uid, row: wx(k).row[0] }), skill: (u, t) => go(u.owner, { type: 'skill', uid: u.uid, ...(t ? { target: t.uid } : {}) }) };
}
test('날씨가 이미 내린 줄에 또 내려도 원래 전력이 높은 장수는 파괴되지 않는다', () => {
  const t = table('qun', 'wei'), a = t.put(1, plain({ power: 12 }), 'front', 0);
  t.cast(0, 'flood'); assert.equal(t.pw(a), 1); t.cast(0, 'flood'); assert.ok(t.on(a)); assert.equal(t.pw(a), 1);
  const b = t.put(1, plain({ power: 4 }), 'front', 1); t.cast(0, 'flood'); assert.ok(!t.on(b)); assert.ok(t.on(a));
});
test('폭우: 날씨 면역 장수는 빼고 가장 강한 2명을 맞힌다', () => {
  const t = table('qun', 'wei'), safe = t.put(1, plain({ power: 12, ability: { key: 'ironwall', val: 0 } }), 'front', 0), [a, b] = [9, 8].map((v, i) => t.put(1, plain({ power: v }), 'front', i + 1));
  t.cast(0, 'rain'); assert.deepEqual([safe, a, b].map(t.pw), [12, 5, 4]);
  const z = table('qun', 'qun'), j = z.put(1, card('장각'), 'tactic', 0), c = z.put(1, plain({ power: 9 }), 'front', 1), v = [j, c].map(z.pw); z.cast(0, 'rain'); assert.deepEqual([j, c].map(z.pw), v);
  const g = table('qun', 'shu'); g.put(1, card('제갈량'), 'ranged', 0); const back = g.put(1, plain({ power: 9, troop: 0 }), 'tactic', 1), mid = g.put(1, plain({ power: 9 }), 'ranged', 1); g.cast(0, 'rain'); assert.deepEqual([g.pw(back), g.pw(mid)], [9, 5]);
});
test('동점이면 상대에 S급이 더 많아도 위가 이긴다', () => {
  const t = table('shu', 'wei'); t.put(0, plain({ power: 9, tier: 'S', immune: true }), 'front', 0); t.put(1, plain({ power: 9 }), 'front', 0);
  t.go(0, { type: 'pass' }); t.go(1, { type: 'pass' }); assert.deepEqual([t.s.history[0].scores, t.s.history[0].winner], [[9, 9], 1]);
});
test('조합 완성 효과는 부활로 채워도 나온다', () => {
  const t = table('shu', 'wei', 'shu_liubei'), z = t.put(0, card('제갈량'), 'tactic', 0), v = t.pw(z), m = t.bury(0, card('마속'));
  t.go(0, { type: 'leader', arg: null }); assert.ok(!t.on(m)); assert.equal(t.pw(z), v + 8);
});
test('조합 완성 효과는 한 판에 한 번', () => {
  const t = table('wu', 'wei'), foe = t.put(1, plain({ power: 16 }), 'front', 0); t.put(0, card('여몽'), 'front', 0);
  const play = col => t.go(0, { type: 'play', uid: t.hold(0, card('육손')).uid, row: 'ranged', col });
  play(0); assert.equal(t.pw(foe), 12); t.s.players[0].board.ranged = []; play(1); assert.equal(t.pw(foe), 12);
});
test('성장·대기만성: 오른 양만 세므로 피해를 받아도 최대치를 넘지 않고, 다른 효과로 올라도 줄지 않는다', () => {
  const up = power => { const t = table('qun', 'wei'), u = t.put(0, plain({ kw: ['seongjang'] }), 'front', 0, { power }); for (let i = 0; i < 9; i++) t.cast(0, 'fog'); return u.power; };
  assert.deepEqual([1, 5, 9].map(up), [5, 9, 13]);
  const t = table('shu', 'wei'), u = t.put(0, plain({ kw: ['manseong'] }), 'front', 0, { power: 1 }); t.s.players[0].lives = 9; t.s.players[1].lives = 9;
  for (let i = 0; i < 5; i++) { const f = t.s.turn; t.go(f, { type: 'pass' }); t.go(1 - f, { type: 'pass' }); } assert.equal(u.power, 7);
});
test('천하·인재 등용: 병사는 데려오지 않고, 덱에 장수가 없으면 발동할 수 없다', () => {
  for (const [f, who, mate] of [['wei', '조조', '장료'], ['wu', '손권', '여몽']]) {
    const t = table(f, 'shu'), u = t.put(0, card(who), 'ranged', 0); assert.equal(skillState(t.s, 0, u).state, 'cond');
    t.bury(0, card(mate)); t.s.players[0].deck.push(t.s.players[0].grave.pop()); t.skill(u); assert.equal(t.s.players[0].hand.at(-1).card.name, mate);
  }
});
test('진궁·여몽: 이미 본 카드가 아니라 아직 못 본 카드를 공개한다', () => {
  for (const [f, who, n] of [['qun', '진궁', 1], ['wu', '여몽', 3]]) {
    const t = table(f, 'shu'), P = t.s.players[0], u = t.put(0, card(who), 'front', 0); P.revealed = [t.s.players[1].hand[0].uid]; t.skill(u); assert.equal(new Set(P.revealed).size, 1 + n);
  }
});
test('후발제인: 상대가 먼저 패스했을 때만', () => {
  const run = first => { const t = table('wei', 'shu'), u = t.put(0, card('사마의'), 'tactic', 0), v = t.pw(u); t.go(first, { type: 'pass' }); t.go(1 - first, { type: 'pass' }); return t.s.history[0].scores[0] - v; };
  assert.deepEqual([run(1), run(0)], [4, 0]);
});
test('장판파: 나와 적 모두 라운드 끝에 보이던 전력이 가장 높은 장수를 남긴다', () => {
  for (const me of [0, 1]) {
    const t = me ? table('wei', 'shu') : table('shu', 'wei'); t.put(me, card('조운'), 'ranged', 0, { power: 5 });
    const spear = t.put(me, plain({ name: '창', troop: 5, power: 8 }), 'front', 0); t.put(me, plain({ name: '검', troop: 3, power: 9 }), 'front', 1);
    t.put(1 - me, plain({ power: 40 }), 'front', 0); t.put(1 - me, plain({ power: 40 }), 'front', 1);
    t.go(0, { type: 'pass' }); t.go(1, { type: 'pass' }); assert.deepEqual(['front', 'ranged', 'tactic'].flatMap(r => t.s.players[me].board[r]), [spear]);
  }
});
test('인덕: 놓을 칸이 있는 카드를 찾아 부활시킨다', () => {
  const t = table('shu', 'wei'), u = t.put(0, card('유비'), 'ranged', 0); for (const [r, c] of [['front', 0], ['front', 1], ['front', 2], ['ranged', 1], ['ranged', 2]]) t.put(0, plain(), r, c);
  const no = t.bury(0, plain({ row: ['front'] })), yes = t.bury(0, plain({ row: ['tactic'] })); t.skill(u); assert.ok(t.on(yes)); assert.ok(!t.on(no));
});
test('화공 능력: 오나라 중열·후열에는 발동할 수 없다(헛되이 쓰지 않게)', () => {
  const t = table('wei', 'wu'), u = t.put(0, card('종회'), 'ranged', 0); t.put(1, plain(), 'ranged', 0); const st = skillState(t.s, 0, u); assert.equal(st.state, 'cond'); assert.match(st.why, /오나라/);
  t.s.players[1].faction = 'qun'; assert.equal(skillState(t.s, 0, u).state, 'ready');
});

// ── 병종 특수 진형 ──
const SIX = { six1: 1, six2: 2, six3: 3, six4: 4, six5: 5, six6: 6 }, ROWN = ['front', 'ranged', 'tactic'];
const line = (t, p, troop, cells, o) => { const us = cells.map(([r, c]) => t.put(p, plain({ troop, ...o }), ROWN[r], c)); syncBonds(t.s); return us; };
const two = r0 => [r0, r0 + 1].flatMap(r => [0, 1, 2].map(c => [r, c]));
test('병종 특수 진형: 한 병종으로 두 줄을 채우면 ×1.8, 다른 병종이 섞이면 막힘', () => {
  for (const [id, troop] of Object.entries(SIX)) {
    const cells = two(troop === 4 || troop === 6 ? 1 : 0), t = table('qun', 'wei'); line(t, 0, troop, cells); const b = bondScore(t.s, 0); assert.equal(b.id, id); assert.equal(b.cells.length, 6); assert.equal(b.total, Math.floor(b.sum * 1.8));
    if (id === 'six1') continue; const z = table('qun', 'wei'); line(z, 0, troop, cells.slice(1)); line(z, 0, troop === 3 ? 2 : 3, [cells[0]]); const x = formationsOf(z.s.players[0]).find(x => x.f.id === id); assert.ok(x.blocked); assert.notEqual(z.s.players[0].bond?.id, id);
  }
});
test('6기병: 아무 칸에나 6명, 7명 이상이면 강한 6명만, 빈칸이 모자라면 막힘, 투항·용병은 세지 않음', () => {
  const t = table('wei', 'shu'), at = [[0, 0], [0, 2], [1, 1], [2, 0], [2, 1], [2, 2]]; line(t, 0, 1, at); assert.equal(t.s.players[0].bond.id, 'six1');
  const weak = t.put(0, plain({ power: 1 }), 'ranged', 0); syncBonds(t.s); assert.equal(t.s.players[0].bond.cells.length, 6); assert.ok(!t.s.players[0].bond.cells.some(([r, c]) => ROWN[r] === weak.row && c === weak.col));
  const z = table('wei', 'shu'); line(z, 0, 3, [[0, 0], [0, 1], [1, 0], [1, 1]]); assert.ok(formationsOf(z.s.players[0]).find(x => x.f.id === 'six1').blocked);
  const a = table('wei', 'shu'); line(a, 0, 1, at.slice(1)); line(a, 0, 1, [at[0]], { alien: true }); assert.equal(formationsOf(a.s.players[0]).find(x => x.f.id === 'six1').have, 5); assert.notEqual(a.s.players[0].bond?.id, 'six1');
});
test('6기병: 7명 이상이면 내부 값이 아니라 화면에 보이는 전력으로 강한 6명을 고른다', () => {
  const t = table('wei', 'shu'), wet = line(t, 0, 1, [[0, 0]], { power: 15 })[0]; line(t, 0, 1, [[1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]]);
  t.cast(1, 'flood'); assert.equal(t.pw(wet), 1); const b = bondScore(t.s, 0); assert.ok(!b.cells.some(([r, c]) => r === 0 && c === 0)); assert.equal(b.sum, 30);
});
test('병종 특수 진형은 작은 진형보다 먼저, 한 명이 쓰러지면 깨지고 그 라운드에는 돌아오지 않음', () => {
  const t = table('qun', 'wei'), us = line(t, 0, 5, two(0)), P = t.s.players[0]; assert.ok(formationsOf(P).find(x => x.f.id === 'bangjin').sub);
  P.board.ranged = P.board.ranged.filter(u => u !== us[5]); syncBonds(t.s); assert.equal(P.broken.six5, 'lost'); assert.equal(P.bond.id, 'bangjin');
  line(t, 0, 5, [[1, 2]]); assert.notEqual(P.bond?.id, 'six5');
});
test('병종 상성: 6보병이 6기병을, 6기병이 6궁노를 깬다', () => {
  const vs = (a, b) => { const t = table('qun', 'wei'); line(t, 1, b, two(b === 4 || b === 6 ? 1 : 0)); line(t, 0, a, two(a === 4 || a === 6 ? 1 : 0)); return [matchupsOf(t.s, 0).length, Object.values(t.s.players[1].broken)[0]]; };
  for (const [a, b] of [[5, 1], [3, 1], [2, 1], [1, 6], [1, 4]]) assert.deepEqual(vs(a, b), [1, 'counter']); assert.deepEqual(vs(5, 6), [0, undefined]);
});
test('적 AI 평가: 손패로 채울 수 있을 때만 병종 특수 진형을 노린다', () => {
  for (const [troop, cells] of [[1, two(0)], [5, two(0)]]) { const v = [troop, 4].map(h => { const t = table('qun', 'wei'); line(t, 0, troop, cells.slice(0, 5)); t.s.players[0].hand = []; t.hold(0, plain({ troop: h, row: h === 4 ? ['tactic'] : ['front', 'ranged'] })); return margin(t.s, 0); }); assert.ok(v[0] > v[1] + 5, v.join()); }
});
// ── 12/28 JIN 승인: 규칙 7가지와 손권 능력 ──
test('지도자도 인연 인원 1명: 보너스는 필드의 장수만, 연환계·읍참마속은 필드의 장수만 센다', () => {
  const t = table('shu', 'wei', 'shu_liubei'); t.s.bonds = BONDS; const g = t.put(0, card('관우'), 'front', 0), v = t.pw(g); t.put(0, card('장비'), 'front', 1);
  const z = BONDS.find(b => b.name === '도원결의'), L = t.s.players[0].leader, on = t.pw(g); t.s.players[0].leader = null; assert.equal(on - t.pw(g), z.bonus); assert.ok(on > v); t.s.players[0].leader = L;
  t.put(0, card('유비'), 'ranged', 0); const both = t.pw(g); t.s.players[0].leader = null; assert.equal(both, t.pw(g)); // 필드와 지도자에 같은 장수가 있어도 1명
  const q = (f, id, who, k) => { const x = table(f, 'wei', id); who.forEach((n, i) => x.put(0, card(n), 'front', i)); return combosOf(x.s.players[0]).find(c => c.c.id === k).on; };
  assert.equal(q('wu', 'wu_luxun', ['여몽'], 'baegui'), true); assert.equal(q('shu', 'shu_zhuge', ['위연', '왕평'], 'chulsa'), true);
  assert.equal(q('qun', 'qun_dongzhuo', ['여포', '초선'], 'yeonhwan'), false); assert.equal(q('shu', 'shu_zhuge', ['마속'], 'eupcham'), false);
  const b = table('wu', 'wei', 'wu_luxun'), foe = b.put(1, plain({ power: 16 }), 'front', 0); b.go(0, { type: 'play', uid: b.hold(0, card('여몽')).uid, row: 'front', col: 0 }); assert.equal(b.pw(foe), 12);
});
test('날씨는 편마다 따로: 상대가 같은 날씨를 내도 내가 건 날씨가 남는다', () => {
  const t = table('shu', 'wei'), a = t.put(0, plain({ power: 9 }), 'front', 0), b = t.put(1, plain({ power: 9 }), 'front', 0);
  t.cast(0, 'flood'); assert.deepEqual([a, b].map(t.pw), [9, 1]); t.cast(1, 'flood'); assert.deepEqual([a, b].map(t.pw), [1, 1]); t.cast(0, 'clear'); assert.deepEqual([a, b].map(t.pw), [10, 9]);
});
test('예전에 저장한 전투의 날씨를 새 형식으로 읽는다', () => {
  const N = { front: null, ranged: null, tactic: null }, o = oldFight({ weather: { ...N, front: 'flood', tactic: 'fire' }, wsrc: { ...N, front: 0, tactic: 1 } });
  assert.deepEqual(o, { weather: [{ ...N, tactic: 'fire' }, { ...N, front: 'flood' }] }); assert.equal(oldFight(o), o);
});
test('줄 날씨는 원래 전력 5 이하를 파괴한다', () => {
  for (const [power, on] of [[5, false], [6, true]]) { const t = table('qun', 'wei'), a = t.put(1, plain({ power }), 'front', 0); t.cast(0, 'flood'); assert.equal(t.on(a), on); }
});
test('날씨를 맞은 줄에 전체 피해를 주면 가장 약한 1명만 파괴, 날씨가 없으면 모두 판정', () => {
  for (const wet of [true, false]) {
    const t = table('wu', 'wei', 'wu_zhouyu'), U = [12, 9, 7].map((power, i) => t.put(1, plain({ power }), 'front', i)); if (wet) t.cast(0, 'flood'); else U.forEach(u => { u.power = 2; });
    t.go(0, { type: 'leader', arg: 'front' }); assert.deepEqual(U.map(t.on), wet ? [true, true, false] : [false, false, false]); if (wet) assert.deepEqual(U.slice(0, 2).map(u => u.power), [10, 7]);
  }
});
test('보강한 스킬: 호통 +3, 고육지계 -2, 인덕은 병사도 부활', () => {
  const t = table('shu', 'wei'), z = t.put(0, card('장비'), 'front', 0), v = z.power; t.skill(z); assert.equal(z.power, v + 3); assert.equal(t.s.turn, 0);
  const w = table('shu', 'wei'), z2 = w.put(0, card('장비'), 'front', 0); w.s.players[1].passed = true; assert.equal(skillState(w.s, 0, z2).state, 'ready');
  const g = table('wu', 'qun'), h = g.put(0, card('황개'), 'front', 0), hv = h.power, front = g.put(1, plain({ power: 6 }), 'front', 0), back = g.put(1, plain({ power: 6 }), 'ranged', 0); g.skill(h); assert.deepEqual([hv - h.power, front.power, back.power], [2, 5, 6]);
  const y = table('shu', 'wei'), u = y.put(0, card('유비'), 'ranged', 0), so = y.bury(0, SOL.find(c => c.faction === 'shu')); y.bury(0, card('조운')); y.skill(u); assert.ok(y.on(so));
});
test('폭정: 앞 장수가 지키는 적은 치지 못하고, 칠 적이 없으면 쓸 수 없다', () => {
  const t = table('qun', 'wei'), d = t.put(0, card('동탁'), 'front', 0), own = t.put(0, plain({ power: 3 }), 'front', 1), front = t.put(1, plain({ power: 9 }), 'front', 0), back = t.put(1, plain({ power: 1 }), 'ranged', 0);
  t.skill(d); assert.deepEqual([own, front, back].map(t.on), [false, false, true]);
  const e = table('qun', 'wei'), d2 = e.put(0, card('동탁'), 'front', 0); assert.equal(skillState(e.s, 0, d2).state, 'cond');
});
test('뺏긴 장수와 상대 필드에 놓은 용병은 라운드가 끝나거나 쓰러지면 원래 주인의 버린 더미로 간다', () => {
  const t = table('qun', 'wei'); for (const P of t.s.players) { P.deck = []; P.hand = []; }
  const c = t.put(0, card('초선'), 'ranged', 0), a = t.put(1, plain({ power: 9 }), 'front', 0); t.skill(c, a); assert.ok(t.s.players[0].board.front.includes(a));
  t.s.players[0].board.ranged = []; t.go(0, { type: 'pass' }); if (t.s.round === 1) t.go(1, { type: 'pass' });
  assert.equal(t.s.round, 2); assert.equal(a.owner, 1); assert.ok(!Object.values(t.s.players[0].board).flat().includes(a)); const [P, O] = t.s.players; assert.ok(![...P.grave, ...P.hand, ...P.deck].includes(a)); assert.ok([...O.grave, ...O.hand, ...O.deck].includes(a));
  const k = table('wei', 'qun'), m = k.hold(1, card('이각')); k.go(1, { type: 'play', uid: m.uid, row: 'front', col: 0, foe: true }); m.power = 1; const L = k.put(1, plain({ tier: 'A', ability: { key: 'vanguard', val: 3 } }), 'front', 0); k.skill(L, m); assert.ok(k.s.players[1].grave.includes(m)); assert.equal(m.owner, 1);
});
test('손권: 적 AI는 첫 차례에 능력을 쓰고, 마지막 라운드에는 쓸 수 없다', () => {
  const t = table('wu', 'wei', 'wu_sunquan'); t.s.turn = 0;
  for (const ai of [chooseMove, chooseMoveDeep, chooseMoveLoose]) assert.equal(ai(t.s, 0).type, 'leader', ai.name);
  t.go(0, { type: 'leader', arg: null }); const d = t.s.players[0].deck.length; t.go(1, { type: 'pass' }); t.go(0, { type: 'pass' }); assert.equal(t.s.round, 2); assert.equal(d - t.s.players[0].deck.length, 1); // 손패가 10장이라 라운드 지급은 없고 손권의 1장만
  const e = table('wu', 'wei', 'wu_sunquan'); e.s.turn = 0; e.s.players.forEach(P => { P.lives = 1; }); assert.ok(leaderState(e.s, 0).why); assert.ok(!legalMoves(e.s, 0).some(m => m.type === 'leader'));
});
test('여포 무쌍 일기토: 보이는 전력이 낮은 쪽이 파괴, S급과 지켜진 뒷줄도, 같으면 둘 다 남음', () => {
  const V = card('여포'), go = (v, c = {}, prep) => { const t = table('qun', 'wei'), u = t.put(0, V, 'front', 0); t.put(1, plain({ power: 30 }), 'front', 0); const e = t.put(1, plain({ power: v, ...c }), 'ranged', 0); prep?.(t, u, e); t.skill(u, e); return [t.on(u), t.on(e), t.s.duel.win, u.power, t]; };
  const p = go(1)[4].s.duel.pow[0]; // 여포의 보이는 전력
  assert.deepEqual(go(p - 1, { tier: 'S', immune: true }).slice(0, 4), [true, false, 1, V.power]); // 점수가 앞서거나 뒤져도, 앞 장수가 지켜도 쓸 수 있고 이긴 쪽 전력은 그대로
  assert.deepEqual(go(p + 1).slice(0, 3), [false, true, -1]); assert.deepEqual(go(p).slice(0, 3), [true, true, 0]);
  assert.deepEqual(go(p + 9, {}, t => { t.s.weather[1].ranged = 'fog'; }).slice(0, 3), [true, false, 1]); // 날씨로 약해진 전력으로 비교
  const t = go(p)[4], u = Object.values(t.s.players[0].board).flat()[0]; assert.equal(skillState(t.s, 0, u).state, 'used');
});
test('여포 무쌍 일기토: 적 AI는 지거나 비기는 상대에게 걸지 않음', () => {
  for (const ai of [chooseMove, chooseMoveDeep, chooseMoveLoose]) for (let i = 0; i < 8; i++) {
    const t = table('qun', 'wei'), u = t.put(0, card('여포'), 'front', 0); t.put(1, plain({ power: 17 }), 'front', 0); const e = i % 2 ? t.put(1, plain({ power: 9, tier: 'S', immune: true }), 'ranged', 0) : null; t.s.players[0].hand = []; t.s.turn = 0; t.s.players[0].leader = null;
    const m = ai(t.s, 0); if (m.type === 'skill') assert.equal(m.target, e?.uid); else assert.ok(!e || ai === chooseMoveLoose, ai.name); assert.ok(e || m.type !== 'skill'); assert.ok(u);
  }
});

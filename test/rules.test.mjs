// 규칙 일관성: 카드 설명·도감에 적힌 대로 작동하는지(12/28 규칙 검토에서 찾은 문제)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newGame, apply, unitPower, skillState, formationsOf, bondScore, matchupsOf, syncBonds, margin } from '../src/engine.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const CARDS = J('cards.json'), SOL = J('soldiers.json'), WX = J('weather.json'), LEADERS = J('leaders.json');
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
  t.go(0, { type: 'leader', arg: null }); assert.ok(!t.on(m)); assert.equal(t.pw(z), v + 3);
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
test('인덕: 놓을 칸이 있는 B급을 찾아 부활시킨다', () => {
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

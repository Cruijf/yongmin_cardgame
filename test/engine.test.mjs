import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { TUNE } from '../src/tune.js';
import { newGame, apply, legalMoves, leaderState, mulligan, score, unitPower, laneWins, formationsOf, matrixOf, pickReward, matchupsOf, beastsOf, combosOf, BOSS_RULES, bondScore, skillState, skillParts, FBEATS } from '../src/engine.js';
import { starterDeck, validateDeck } from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const NEWKW = ['jeongchal', 'pagi', 'nundeongi', 'seongjang', 'gyoche', 'manseong', 'bulsa']; // 성장·손패 간섭 키워드는 별도 테스트에서만 사용(기존 픽스처는 제거)
const cards = J('cards.json').map(c => ({ ...c, kw: c.kw.filter(k => !NEWKW.includes(k)) })), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'];
const deck = f => starterDeck(cards, weather, f);
const mk = (a, b, seed = 1, la = null, lb = null) => newGame({ decks: [deck(a), deck(b)], factions: [a, b], leaders: [la, lb], bonds, seed });
const card = n => cards.find(c => c.name === n);
const fixture = (a, b, ha, hb, la, lb) => { // 손패 고정
  const s = mk(a, b, 1, la && leaders.find(l => l.id === la), lb && leaders.find(l => l.id === lb));
  const put = (p, names) => { const P = s.players[p]; P.deck.push(...P.hand.splice(0)); for (const n of names) { const i = P.deck.findIndex(u => u.card.name === n || u.card.id === n); if (i < 0) { const c = card(n) || weather.find(w => w.id === n); P.hand.push({ uid: ++s.uid, card: c, power: c.power || 0, row: null, owner: p }); } else P.hand.push(...P.deck.splice(i, 1)); } };
  put(0, ha); put(1, hb); s.turn = 0; return s;
};
const play = (s, p, name, row) => { const u = s.players[p].hand.find(x => x.card.name === name || x.card.id === name); apply(s, p, { type: 'play', uid: u.uid, row: row || u.card.row[0] }); return u; };
const passTurn = (s, p) => { if (s.phase === 'play' && s.turn === p && !s.players[p].passed) apply(s, p, { type: 'pass' }); };
const finish = s => { let k = 0; while (s.phase === 'play' && s.round === 1 && k++ < 20) apply(s, s.turn, { type: 'pass' }); };

test('라운드 지급: 이긴 쪽 1장·진 쪽 2장, 손패 10장까지, 덱이 비면 사용한 더미를 섞음', () => {
  const run = f => { const s = newGame({ decks: [deck('wei'), deck('wu')], factions: ['wei', 'wu'], bonds, seed: 1, grid: true }); s.players.forEach(P => P.hand.splice(4)); s.bonus = [50, 0]; f?.(s); const t = s.turn; apply(s, t, { type: 'pass' }); apply(s, 1 - t, { type: 'pass' }); return s; };
  const a = run(); assert.equal(a.history[0].winner, 0); assert.deepEqual(a.players.map(P => P.hand.length), [5, 6]); assert.deepEqual(a.dealt.got.map(x => x.length), [1, 2]);
  const b = run(s => { s.players[1].hand.push(...s.players[1].deck.splice(0, 5)); }); assert.equal(b.players[1].hand.length, 10);
  const c = run(s => { const P = s.players[1]; P.grave.push(...P.deck.splice(0)); P.grave[0].power = 99; }); assert.equal(c.players[1].hand.length, 6); assert.ok(c.dealt.shuf[1]); assert.equal(c.players[1].grave.length, 0);
  assert.ok([...c.players[1].hand, ...c.players[1].deck].every(u => u.power === u.card.power));
});
test('시작: 10장 드로우, 생명 2', () => { const s = mk('shu', 'wei'); assert.equal(s.players[0].hand.length, 10); assert.equal(s.players[1].lives, 2); });
test('멀리건 2회까지', () => { const s = mk('shu', 'wei'); const h = s.players[0].hand; mulligan(s, 0, h[0].uid); mulligan(s, 0, h[1].uid); assert.throws(() => mulligan(s, 0, h[2].uid)); });
test('차례 위반은 에러', () => { const s = mk('shu', 'wei', 3); assert.throws(() => apply(s, 1 - s.turn, { type: 'pass' })); });
test('시작 덱이 규칙을 만족', () => { for (const f of F) assert.deepEqual(validateDeck(deck(f), f), [], f); });

test('유재시거: 위는 동점에서 이긴다', () => {
  const s = fixture('wei', 'qun', ['조인'], ['조인']); s.bonus = [0, 0]; s.players[1].hand[0].power = s.players[0].hand[0].power; // 동일 전력
  s.players[0].hand[0].card = s.players[1].hand[0].card = { ...card('조인'), troop: 0, kw: [], ability: { key: 'none', val: 0 } };
  play(s, 0, '조인'); play(s, 1, '조인'); finish(s);
  assert.equal(s.history[0].winner, 0); assert.equal(s.players[1].lives, 1);
});
test('인덕: 촉이 라운드를 이기면 1장 드로우', () => {
  const s = fixture('shu', 'wei', ['관우'], []); const n = s.players[0].deck.length;
  play(s, 0, '관우'); finish(s);
  assert.equal(s.history[0].winner, 0); assert.equal(s.players[0].deck.length, n - 1);
});
test('할거: 군웅 유닛 1장이 라운드 후 필드에 남는다', () => {
  const s = fixture('qun', 'wei', ['안량'], []); play(s, 0, '안량'); finish(s);
  assert.equal(s.players[0].board.front.length + s.players[0].board.ranged.length + s.players[0].board.tactic.length, 1);
});
test('장강: 오 책략열은 화공 날씨 면역', () => {
  const s = fixture('wu', 'wei', ['주유'], ['w_fire']); const u = play(s, 0, '주유', 'tactic');
  apply(s, 1, { type: 'play', uid: s.players[1].hand[0].uid, row: 'tactic' });
  assert.ok(unitPower(s, 0, u) > 1);
});
test('날씨: 일반 유닛 전력 1, S급은 면역, 동남풍이 해제', () => {
  const s = fixture('wei', 'qun', ['장합', '조조'], ['w_flood', 'w_wind', '안량']);
  const a = play(s, 0, '장합', 'front'); play(s, 1, 'w_flood'); play(s, 0, '조조', 'front');
  assert.equal(unitPower(s, 0, a), 1); assert.ok(unitPower(s, 0, s.players[0].board.front.find(u => u.card.name === '조조')) >= 9);
  play(s, 1, 'w_wind'); assert.ok(unitPower(s, 0, a) > 1);
});
test('모략: 위 책략열 카드가 상대 손패 1장을 공개', () => {
  const s = fixture('wei', 'qun', ['곽가'], ['안량']); play(s, 0, '곽가', 'tactic'); assert.equal(s.players[0].revealed.length, 1);
});
test('의형제: 덱 위 N장 안의 결속 상대 1장을 손패로', () => {
  const s = fixture('shu', 'wei', ['관평'], []); const n = s.players[0].hand.length, save = TUNE.shu.broTop; TUNE.shu.broTop = 999;
  try { play(s, 0, '관평'); } finally { TUNE.shu.broTop = save; }
  assert.equal(s.players[0].hand.length, n - 1 + 1);
});
test('용병: 상대 필드에 놓이고 드로우 2장', () => {
  const s = fixture('qun', 'wei', ['이각'], []); const n = s.players[0].hand.length; play(s, 0, '이각');
  assert.equal(s.players[1].board.front.length, 1); assert.equal(s.players[0].hand.length, n + 1);
});
test('용병(진형 모드): 내 필드에 놓으면 인연에 들고, 상대 필드에 놓으면 기본 전력으로 자리를 차지하고 2장 드로우', () => {
  const Q = ['원소', '고람', '순우경'].map(n => cards.find(c => c.name === n)), start = () => { const s = newGame({ decks: [cards.filter(c => c.faction === 'qun').slice(0, 22), cards.filter(c => c.faction === 'wei').slice(0, 22)], factions: ['qun', 'wei'], bonds: J('bonds.json'), seed: 3, grid: true }); s.turn = 0; const P = s.players[0];
    P.hand = [{ uid: 903, card: Q[2], power: Q[2].power, owner: 0, home: 0 }, ...P.hand.slice(0, 2)]; P.board.front = [0, 1].map(i => ({ uid: 901 + i, card: Q[i], power: Q[i].power, row: 'front', col: i, owner: 0, home: 0 })); return s; };
  let s = start(), n = s.players[0].hand.length; const mv = legalMoves(s, 0).filter(m => m.uid === 903); assert.ok(mv.some(m => m.foe) && mv.some(m => !m.foe));
  const own = { ...mv.find(m => !m.foe && m.row === 'ranged') }, before = unitPower(s, 0, s.players[0].board.front[1]); apply(s, 0, own); assert.equal(s.players[0].hand.length, n - 1); assert.ok(unitPower(s, 0, s.players[0].board.front[1]) > before); // 관도군 3명 완성
  s = start(); const foe = mv.find(m => m.foe && m.row === 'front' && m.col === 2); apply(s, 0, foe); const u = s.players[1].board.front.find(x => x.uid === 903); assert.equal(u.col, 2); assert.equal(unitPower(s, 1, u), u.power); assert.equal(s.players[0].hand.length, n + 1);
  s = start(); s.players[0].hand[0].card = Q[1]; assert.throws(() => apply(s, 0, { ...foe })); // 용병이 아니면 상대 필드에 못 놓음
});
test('지도자: 제갈량 -3, 원소 +5, 1회만 사용', () => {
  const s = fixture('shu', 'qun', ['마량', '미축'], ['황보숭'], 'shu_zhuge', null); play(s, 0, '마량', 'tactic');
  const t = play(s, 1, '황보숭', 'front'); const before = t.power;
  apply(s, 0, { type: 'leader', arg: t.uid }); assert.equal(t.power, Math.max(1, before - 3));
  assert.throws(() => apply(s, 0, { type: 'leader', arg: t.uid }));
  const y = fixture('qun', 'wei', ['안량', '문추'], ['조인', '조홍'], 'qun_yuanshao'); const sc = score(y, 0); apply(y, 0, { type: 'leader', arg: null }); assert.equal(score(y, 0), sc + 5);
});
test('지도자 제갈량·동탁: 상대 장수 1명을 골라 치고, 전력이 낮으면 파괴. S급은 제갈량만 파괴', () => {
  const mk = (id, f, foe = 'wei') => { const s = newGame({ decks: [cards.filter(c => c.faction === f), cards.filter(c => c.faction === foe)], factions: [f, foe], leaders: [leaders.find(l => l.id === id), null], bonds: [], seed: 3, grid: true }); s.turn = 0; let n = 900; const base = cards.find(c => c.tier === 'B' && c.troop === 6);
    const put = (row, col, power, S) => { const u = { uid: n++, card: { ...base, name: 'T' + n, faction: 'x', tier: S ? 'S' : 'B', immune: !!S, kw: [], bond: [], ability: null, power }, power, row, col, owner: 1, home: 1 }; s.players[1].board[row].push(u); return u; }, on = u => s.players[1].board[u.row].includes(u); return { s, put, on, go: u => apply(s, 0, { type: 'leader', arg: u.uid }) }; };
  const args = s => legalMoves(s, 0).filter(m => m.type === 'leader').map(m => m.arg);
  for (const [id, f, n, killS] of [['shu_zhuge', 'shu', 3, true], ['qun_dongzhuo', 'qun', 4, false], ['scn_zhangliao', 'wei', 3, false], ['scn_huangzu', 'qun', 4, false]]) {
    { const g = mk(id, f), S = g.put('front', 0, 14, true), b = g.put('front', 1, 9), c = g.put('ranged', 2, 6), back = g.put('ranged', 0, 2);
      assert.deepEqual(leaderState(g.s, 0).targets, [S.uid, b.uid, c.uid]); assert.deepEqual(args(g.s), [S.uid, b.uid, c.uid]); // 강한 순. 앞 장수가 지키는 뒷줄은 못 고름
      for (const x of [back.uid, 'front', null, undefined]) assert.throws(() => apply(g.s, 0, { type: 'leader', arg: x })); assert.equal(g.s.players[0].leader.used, false);
      g.go(b); assert.equal(b.power, 9 - n); assert.equal(S.power, 14); assert.equal(c.power, 6); assert.ok(g.s.players[0].leader.used); }
    for (const [pw, S, dead] of [[n, false, true], [n + 1, false, false], [n, true, killS], [n + 1, true, false]]) { const g = mk(id, f), x = g.put('front', 0, pw, S); g.go(x); assert.equal(g.on(x), !dead, `${id} ${pw} ${S}`); if (dead) assert.ok(g.s.players[1].grave.includes(x)); else assert.equal(x.power, 1); }
    { const g = mk(id, f); g.put('front', 0, 1, true); assert.equal(!!leaderState(g.s, 0).why, !killS); } // 1까지 깎인 S급은 제갈량만 고를 수 있음
  }
});
test('지도자 조조·사마의·곽가: 카드 1장을 고른다', () => {
  const mk = (id, seed = 4) => { const s = newGame({ decks: [cards.filter(c => c.faction === 'wei'), cards.filter(c => c.faction === 'shu')], factions: ['wei', 'shu'], leaders: [leaders.find(l => l.id === id), null], bonds, seed, grid: true }); s.turn = 0; return { s, P: s.players[0], O: s.players[1], go: arg => apply(s, 0, { type: 'leader', arg }) }; };
  const ids = a => a.map(u => u.uid), args = s => legalMoves(s, 0).filter(m => m.type === 'leader').map(m => m.arg);
  { const { s, P, go } = mk('wei_caocao'), n = P.hand.length, x = P.hand[2], top = ids(P.deck.slice(0, 2)); assert.equal(args(s).length, n); go(x.uid); assert.equal(P.hand.length, n + 1); assert.deepEqual(ids(P.hand.slice(-2)), top); assert.ok(P.grave.includes(x)); }
  { const { P, go } = mk('wei_caocao'), n = P.hand.length; P.deck = P.deck.slice(0, 1); go(P.hand[0].uid); assert.equal(P.hand.length, n); } // 덱이 1장이면 1장만
  { const { s, P, O, go } = mk('wei_simayi'), three = ids(O.hand.slice(0, 3)), far = O.hand[3].uid, n = O.hand.length; assert.deepEqual([...args(s)].sort(), [...three].sort()); for (const x of [far, null]) assert.throws(() => go(x)); assert.equal(P.leader.used, false);
    go(three[1]); assert.equal(O.hand.length, n - 1); assert.ok(ids(O.grave).includes(three[1])); assert.deepEqual(P.revealed, [three[0], three[2]]); }
  { const { s, P, go } = mk('wei_guojia'), three = ids(P.deck.slice(0, 3)), far = P.deck[3].uid, n = P.hand.length, d = P.deck.length; assert.deepEqual([...args(s)].sort(), [...three].sort()); assert.throws(() => go(far));
    go(three[2]); assert.equal(P.hand.length, n + 1); assert.equal(P.hand.at(-1).uid, three[2]); assert.equal(P.deck.length, d - 1); assert.equal(P.deck[0].uid, far); assert.deepEqual(ids(P.deck.slice(-2)), three.slice(0, 2)); }
  { const { s, P, O } = mk('wei_simayi'); O.hand = []; assert.ok(leaderState(s, 0).why); assert.deepEqual(args(s), []); P.leader = { ...leaders.find(l => l.id === 'wei_guojia') }; P.deck = []; assert.ok(leaderState(s, 0).why); }
});
test('지도자 유비: 버린 더미에서 등급과 상관없이 무작위 부활, 없으면 쓰이지 않음', () => {
  const got = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = newGame({ decks: [cards.filter(c => c.faction === 'shu'), cards.filter(c => c.faction === 'wei')], factions: ['shu', 'wei'], leaders: [leaders.find(l => l.id === 'shu_liubei'), null], bonds, seed, grid: true }); s.turn = 0; const P = s.players[0];
    if (seed === 1) { assert.equal(leaderState(s, 0).why, '버린 더미에 장수가 없어요'); assert.ok(!legalMoves(s, 0).some(m => m.type === 'leader')); assert.throws(() => apply(s, 0, { type: 'leader', arg: null })); assert.equal(P.leader.used, false); }
    ['S', 'A', 'B'].forEach((t, i) => { const c = cards.find(x => x.faction === 'shu' && x.tier === t); P.grave.push({ uid: 900 + i, card: c, power: 1, owner: 0, home: 0, row: null, used: true }); });
    P.grave.push({ uid: 950, card: cards.find(x => x.faction === 'wei'), power: 1, owner: 1, home: 1, row: null });
    apply(s, 0, { type: 'leader', arg: null }); const u = Object.values(P.board).flat(); assert.equal(u.length, 1); assert.equal(u[0].owner, 0); assert.ok(u[0].power >= u[0].card.power); assert.equal(u[0].used, false); assert.equal(P.grave.length, 3); got.add(u[0].card.tier);
  }
  assert.equal(got.size, 3);
});
test('파괴: 피해가 보이는 전력 이상이면 파괴, 영웅은 제외', () => {
  const base = cards.find(c => c.tier === 'B' && c.troop === 6 && c.faction === 'qun');
  const game = (leader = null, me = 'qun', foe = 'wei') => {
    const s = newGame({ decks: [cards.filter(c => c.faction === me), cards.filter(c => c.faction === foe)], factions: [me, foe], leaders: [leader && leaders.find(l => l.id === leader), null], bonds: [], seed: 5, grid: true }); s.turn = 0; let n = 900;
    const put = (p, row, col, power, o = {}) => { const u = { uid: n++, card: { ...base, name: 'T' + n, faction: 'x', troop: 6, kw: [], bond: [], ability: null, immune: false, power, ...o }, power, row, col, owner: p, home: p, fresh: false, used: false }; s.players[p].board[row].push(u); return u; };
    const cast = kind => { const w = weather.find(x => x.kind === kind), u = { uid: n++, card: w, power: 0, owner: 0, home: 0 }; s.players[0].hand.push(u); s.turn = 0; apply(s, 0, { type: 'play', uid: u.uid, row: w.row[0] }); };
    return { s, put, cast, on: u => s.players[1].board[u.row].includes(u) };
  };
  const van = { tier: 'A', ability: { key: 'vanguard', val: 3 } };
  for (const [pw, dead] of [[2, true], [3, true], [4, false], [6, false]]) { // 같아도 파괴
    const g = game(), a = g.put(0, 'front', 0, 5, van), t = g.put(1, 'front', 0, pw); apply(g.s, 0, { type: 'skill', uid: a.uid, target: t.uid });
    assert.equal(g.on(t), !dead); if (dead) assert.ok(g.s.players[1].grave.includes(t)); else assert.equal(t.power, pw - 3);
  }
  { const g = game(), a = g.put(0, 'front', 0, 5, van), t = g.put(1, 'front', 0, 3); g.put(1, 'front', 1, 4, { ability: { key: 'morale', val: 1 } }); assert.equal(unitPower(g.s, 1, t), 4); apply(g.s, 0, { type: 'skill', uid: a.uid, target: t.uid }); assert.ok(g.on(t)); assert.equal(unitPower(g.s, 1, t), 1); } // 응원으로 보이는 전력이 4면 버팀
  { const g = game(), x = g.put(1, 'front', 0, 3), y = g.put(1, 'front', 1, 4), z = g.put(1, 'front', 2, 5); g.cast('flood'); assert.deepEqual([x, y, z].map(g.on), [false, true, true]); assert.equal(unitPower(g.s, 1, y), 1); // 날씨: 가장 약한 1명만
    const a = g.put(0, 'front', 0, 5, van); g.s.turn = 0; apply(g.s, 0, { type: 'skill', uid: a.uid, target: z.uid }); assert.ok(!g.on(z)); } // 날씨로 약해진 장수는 선제공격에 쓰러짐
  { const g = game(), x = g.put(1, 'front', 0, 6), h = g.put(1, 'front', 1, 2, { immune: true, tier: 'S' }), w = g.put(1, 'front', 2, 2, { ability: { key: 'ironwall', val: 0 } }); g.cast('flood'); assert.ok([x, h, w].every(g.on)); } // 6은 버티고, 영웅·날씨 면역은 무사
  { const g = game(), f = g.put(1, 'front', 0, 9), r = g.put(1, 'ranged', 0, 2), r2 = g.put(1, 'ranged', 1, 3); g.cast('fog'); assert.ok(g.on(f) && g.on(r) && !g.on(r2)); } // 앞 장수가 지키는 중열은 남고, 드러난 쪽이 쓰러짐
  { const g = game('shu_zhuge', 'shu'), x = g.put(1, 'front', 0, 1); apply(g.s, 0, { type: 'leader', arg: x.uid }); assert.ok(!g.on(x)); } // 1까지 깎인 장수도 제갈량이 쓰러뜨림
  { const g = game('wu_zhouyu', 'wu'), x = g.put(1, 'front', 0, 1), y = g.put(1, 'front', 1, 1); apply(g.s, 0, { type: 'leader', arg: 'front' }); assert.equal([x, y].filter(g.on).length, 0); } // 한꺼번에 맞으면 모두 판정
  { const g = game('wu_zhouyu', 'wu'), x = g.put(1, 'front', 0, 1, { ability: { key: 'morale', val: 1 } }), y = g.put(1, 'front', 1, 2); assert.equal(unitPower(g.s, 1, y), 3); apply(g.s, 0, { type: 'leader', arg: 'front' }); assert.deepEqual([x, y].map(g.on), [false, true]); assert.equal(unitPower(g.s, 1, y), 1); } // 맞기 전 전력으로 판정: 옆 장수가 먼저 쓰러져 응원이 사라져도 함께 쓰러지지 않음
  { const g = game(), f = g.put(1, 'front', 0, 9), r = g.put(1, 'ranged', 0, 3); g.cast('rain'); assert.ok(g.on(f) && !g.on(r)); assert.equal(f.power, 5); } // 폭우는 적힌 숫자대로
});
test('피해: 인연·응원 보너스가 있어도 보이는 전력에서 적힌 숫자만큼 깎이고, 보너스가 사라져도 1 밑으로 남지 않음', () => {
  const base = cards.find(c => c.tier === 'B' && c.troop === 6 && c.faction === 'qun');
  const mk = (pw, o = {}) => { const s = newGame({ decks: [cards.filter(c => c.faction === 'qun'), cards.filter(c => c.faction === 'wei')], factions: ['qun', 'wei'], leaders: [leaders.find(l => l.id === 'qun_dongzhuo'), null], bonds: [{ name: 'Z', who: ['A', 'B'], k: 2, bonus: 5 }], seed: 5, grid: true }); s.turn = 0; let n = 900;
    const put = (row, col, power, name, x = {}) => { const u = { uid: n++, card: { ...base, name, faction: 'x', kw: [], bond: ['Z'], ability: null, immune: false, power, ...x }, power, row, col, owner: 1, home: 1, fresh: false, used: false }; s.players[1].board[row].push(u); return u; };
    const a = put('front', 0, pw, 'A', o), b = put('front', 1, 9, 'B'); return { s, a, b, v: () => unitPower(s, 1, a), hit: () => apply(s, 0, { type: 'leader', arg: a.uid }), on: () => s.players[1].board.front.includes(a) }; };
  for (const pw of [1, 2, 6]) { const g = mk(pw), v = g.v(); assert.equal(v, pw + 5); g.hit(); assert.equal(g.v(), v - 4); }
  { const g = mk(1); g.hit(); assert.equal(g.a.power, -3); g.s.players[1].board.front = [g.a]; assert.equal(g.v(), 1); g.s.turn = 0; apply(g.s, 0, { type: 'pass' }); assert.equal(g.a.power, 1); } // 인연이 깨지면 1에서 다시 시작
  { const g = mk(1, { immune: true, tier: 'S' }); g.a.power = -2; assert.equal(g.v(), 3); g.hit(); assert.ok(g.on()); assert.equal(g.v(), 1); } // S급은 1이 남음
});
test('영웅: 공격 피해와 날씨 피해는 받지만 파괴·탈취되지 않음', () => {
  const mkS = (sk, troop = 6) => {
    const s = newGame({ decks: [cards.filter(c => c.faction === 'qun'), cards.filter(c => c.faction === 'wei')], factions: ['qun', 'wei'], bonds: [], seed: 5, grid: true }), b = cards.find(c => c.tier === 'B'); let n = 900; s.turn = 0;
    const put = (p, row, col, power, o = {}) => { const u = { uid: n++, card: { ...b, name: 'T' + n, faction: 'x', troop, kw: [], bond: [], ability: null, immune: false, power, ...o }, power, row, col, owner: p, home: p, fresh: false, used: false }; s.players[p].board[row].push(u); return u; };
    return { s, put, a: put(0, 'front', 0, 5, sk), on: u => s.players[1].board[u.row].includes(u), fire: (a, t) => { s.turn = 0; apply(s, 0, { type: 'skill', uid: a.uid, ...(t ? { target: t.uid } : {}) }); } };
  };
  const van3 = { tier: 'A', ability: { key: 'vanguard', val: 3 } }, H = { immune: true, tier: 'S' };
  { const g = mkS(van3), h = g.put(1, 'front', 0, 9, H); g.fire(g.a, h); assert.equal(h.power, 6); } // 공격 피해
  { const g = mkS(van3), h = g.put(1, 'front', 0, 2, H); g.fire(g.a, h); assert.ok(g.on(h)); assert.equal(h.power, 1); } // 파괴되지 않고 1이 남음
  for (const sk of ['duel', 'igan']) { const g = mkS({ tier: 'S', immune: true, sk }), h = g.put(1, 'front', 0, 1, H); assert.equal(skillState(g.s, 0, g.a).state, 'cond'); assert.ok(g.on(h)); }
  { const g = mkS(van3), h = g.put(1, 'front', 0, 9, H), low = g.put(1, 'front', 1, 3, H), dry = g.put(1, 'front', 2, 9, { ...H, ability: { key: 'ironwall', val: 0 } }), w = weather.find(x => x.kind === 'flood'); g.s.players[0].hand.push({ uid: 990, card: w, power: 0, owner: 0, home: 0 });
    apply(g.s, 0, { type: 'play', uid: 990, row: 'front' }); assert.deepEqual([h, low, dry].map(u => unitPower(g.s, 1, u)), [4, 1, 9]); assert.equal(h.power, 9); g.s.weather[1].front = null; assert.equal(unitPower(g.s, 1, h), 9); } // 날씨가 걷히면 돌아옴
});
test('파괴로 진형의 장수가 쓰러지면 결속이 깨지고 그 라운드에는 다시 결속되지 않음', () => {
  const s = newGame({ decks: [cards.filter(c => c.faction === 'qun'), cards.filter(c => c.faction === 'shu')], factions: ['qun', 'shu'], bonds: [], seed: 5, grid: true }); let n = 900;
  const b = cards.find(c => c.tier === 'B'), put = (p, row, col, power, o = {}) => { const u = { uid: n++, card: { ...b, name: 'T' + n, faction: 'x', troop: 2, kw: [], bond: [], ability: null, immune: false, power, ...o }, power, row, col, owner: p, home: p, fresh: false, used: false }; s.players[p].board[row].push(u); return u; };
  const a = put(0, 'front', 0, 5, { tier: 'A', ability: { key: 'vanguard', val: 3 } }), t = [1, 5, 5].map((v, i) => put(1, 'front', i, v)); s.turn = 1; put(1, 'ranged', 0, 1);
  s.players[1].hand.length && apply(s, 1, legalMoves(s, 1).find(m => m.type === 'play' && s.players[1].hand.find(u => u.uid === m.uid).card.type !== 'weather' && m.row !== 'front')); assert.equal(s.players[1].bond?.id, 'bangjin');
  apply(s, 0, { type: 'skill', uid: a.uid, target: t[0].uid }); assert.equal(s.players[1].bond, null); assert.equal(s.players[1].broken.bangjin, 'lost');
  put(1, 'front', 0, 5); apply(s, 1, legalMoves(s, 1).find(m => m.type === 'play')); assert.equal(s.players[1].bond, null);
});
test('모든 진영 매치업 랜덤 플레이가 종료(지도자 포함)', () => {
  let n = 0;
  for (const a of F) for (const b of F) for (let seed = 1; seed <= 25; seed++) {
    const L = f => leaders.filter(l => l.faction === f)[seed % 3];
    const s = mk(a, b, seed, L(a), L(b)); let k = 0;
    while (s.phase === 'play' && k++ < 800) { const m = legalMoves(s, s.turn); assert.ok(m.length); apply(s, s.turn, m[(seed * 7 + k * 13) % m.length]); }
    assert.equal(s.phase, 'over', `${a}-${b} seed ${seed}`); n++;
  }
  assert.equal(n, 400);
});

test('병종: 극병은 상대 전열 최강 -2, 연노병은 최강 -2, 창병은 상대 기병 있으면 +2', () => {
  const t = (f, n) => ({ ...card(n), faction: f, tier: 'B', immune: false, power: 5, kw: [], ability: { key: 'none', val: 0 }, bond: [] });
  const mkc = (f, ...n) => n.map(x => t(f, x));
  let s = fixture('wei', 'shu', ['조인'], ['조인', '조인']);
  const [a] = s.players[0].hand, [b, c] = s.players[1].hand;
  a.card = { ...t('wei', '조인'), troop: 2, row: ['front'] }; b.card = { ...t('shu', '조인'), troop: 3, row: ['front'] }; c.card = { ...t('shu', '조인'), troop: 4, row: ['front'] };
  b.power = 5; s.turn = 1; apply(s, 1, { type: 'play', uid: b.uid, row: 'front' }); apply(s, 0, { type: 'play', uid: a.uid, row: 'front' });
  assert.equal(b.power, 3); // 극병 파쇄 -2
});
test('병종: 창병은 상대 기병이 있으면 +2', () => {
  const s = fixture('wei', 'shu', ['조인', '조인'], ['조인']);
  const [a, a2] = s.players[0].hand, [b] = s.players[1].hand;
  a.card = { ...a.card, troop: 5, kw: [], ability: { key: 'none', val: 0 }, power: 4, immune: false }; a2.card = { ...a2.card, troop: 0, kw: [], ability: { key: 'none', val: 0 } };
  b.card = { ...b.card, troop: 1, row: ['front'], kw: [], ability: { key: 'none', val: 0 }, immune: false };
  s.turn = 0; apply(s, 0, { type: 'play', uid: a.uid, row: 'front' }); const before = unitPower(s, 0, a);
  apply(s, 1, { type: 'play', uid: b.uid, row: 'front' }); assert.equal(unitPower(s, 0, a), before + 2);
});

test('S스킬: 장비 호통은 상대 차례 1번을 넘긴다', () => {
  const s = fixture('shu', 'wei', ['장비', '조운'], ['조인']); s.turn = 0;
  play(s, 0, '장비'); assert.equal(s.turn, 0);
});
test('S스킬: 동탁 폭정은 양측 최약 일반 유닛을 파괴', () => {
  const s = fixture('qun', 'wei', ['조인', '동탁'], ['조인']); play(s, 0, '조인'); s.turn = 1; play(s, 1, '조인'); s.turn = 0;
  play(s, 0, '동탁'); assert.equal(s.players[0].grave.length, 1); assert.equal(s.players[1].grave.length, 1);
});
test('S스킬: 초선 이간은 상대 최강 일반 유닛을 가져온다', () => {
  const s = fixture('qun', 'wei', ['초선', '황보숭'], ['황보숭', '황보숭']); s.turn = 1; const t = play(s, 1, '황보숭', 'front'); s.turn = 0;
  play(s, 0, '초선'); assert.equal(t.owner, 0); assert.ok(s.players[0].board[t.row].includes(t));
});
test('S스킬: 조운 장판파는 패배해도 최강 유닛이 잔류', () => {
  const s = fixture('shu', 'wei', ['조운'], ['조인', '조조']); play(s, 0, '조운'); s.turn = 1; play(s, 1, '조조'); passTurn(s, 0); passTurn(s, 1);
  while (s.phase === 'play' && s.round === 1) { passTurn(s, s.turn); }
  assert.ok(s.players[0].board.front.length + s.players[0].board.ranged.length + s.players[0].board.tactic.length >= 1);
});

// ── 삼국 전선 모드 ──
const mkL = (a, b, ha, hb) => { const s = fixture(a, b, ha, hb); s.lanes = 3; s.players.forEach(P => { P.laneMode = true; }); return s; };
const T = (n, troop, row = 'front', power = 5) => ({ ...card(n), troop, row: [row], power, tier: 'B', immune: false, kw: [], ability: { key: 'none', val: 0 }, bond: [], sk: undefined });
const putL = (s, p, name, troop, lane, row = 'front') => { const u = s.players[p].hand.find(x => x.card.name === name && !x.t) ; u.t = 1; u.card = T(name, troop, row); u.power = 5; s.turn = p; apply(s, p, { type: 'play', uid: u.uid, row, lane }); return u; };
test('전선: 창병은 같은 전선의 기병에게 상성 우위(+2), 기병은 열세(-2)', () => {
  const s = mkL('shu', 'wei', ['조인', '조인'], ['조인', '조인']); const sp = putL(s, 0, '조인', 5, 0), cv = putL(s, 1, '조인', 1, 0);
  assert.equal(unitPower(s, 0, sp), 7); assert.equal(unitPower(s, 1, cv), 3);
  const cv2 = putL(s, 1, '조인', 1, 1); assert.equal(unitPower(s, 1, cv2), 5); // 다른 전선이면 영향 없음
});
test('전선: 전위가 있으면 후위는 공격 효과 대상에서 보호', () => {
  const s = mkL('wei', 'shu', ['조인', '조인'], ['조인', '조인', '조인']);
  const fr = putL(s, 1, '조인', 3, 0), bk = putL(s, 1, '조인', 6, 0, 'ranged');
  const ox = putL(s, 0, '조인', 4, 1); // 연노병 정밀사격: 최강 일반 유닛 -2 (노출된 대상만)
  assert.equal(bk.power, 5); assert.equal(fr.power <= 5, true);
});
test('전선: 라운드는 전선 2개를 이긴 쪽이 이긴다', () => {
  const s = mkL('wei', 'shu', ['조인', '조인', '조인'], ['조인', '조인', '조인']);
  putL(s, 0, '조인', 3, 0); putL(s, 1, '조인', 3, 0); putL(s, 0, '조인', 3, 1); putL(s, 1, '조인', 3, 1);
  const a = s.players[0].board.front.find(u => u.lane === 1); a.power = 9; const b0 = s.players[1].board.front.find(u => u.lane === 0); b0.power = 12;
  assert.equal(laneWins(s, 0), 1); assert.equal(laneWins(s, 1), 1);
});
test('지형: 해당 병종은 그 전선에서 +2, 지형은 라운드마다 3전선에 하나씩', () => {
  const s = newGame({ decks: [starterDeck(cards, weather, 'shu'), starterDeck(cards, weather, 'wei')], factions: ['shu', 'wei'], bonds, seed: 5, lanes: true });
  assert.deepEqual([...s.terrain].sort(), ['mount', 'pass', 'plain']);
  s.terrain = ['plain', 'mount', 'pass'];
  const mk2 = (lane, troop) => ({ uid: 900 + lane, card: { ...card('조인'), troop, kw: [], bond: [], ability: { key: 'none', val: 0 }, immune: false, power: 5 }, power: 5, row: 'front', lane, owner: 0 });
  const a = mk2(0, 1), b = mk2(1, 1); s.players[0].board.front.push(a, b);
  assert.equal(unitPower(s, 0, a), 7); assert.equal(unitPower(s, 0, b), 5);
});

// ── 3x3 진형 모드 ──
const mkG = (a, b, ha, hb) => { const s = fixture(a, b, ha, hb); s.grid = true; s.players.forEach(P => { P.gridMode = true; }); return s; };
const putG = (s, p, name, troop, row, col, power = 5) => { const u = s.players[p].hand.find(x => x.card.name === name && !x.t); u.t = 1; u.card = T(name, troop, row === 'tactic' ? 'tactic' : row, power); u.power = power; s.turn = p; apply(s, p, { type: 'play', uid: u.uid, row, col }); return u; };
const names = (s, p) => formationsOf(s.players[p]).filter(x => x.inst.length).map(x => x.f.id);
test('진형: 같은 칸 줄의 앞 유닛이 있으면 뒤 유닛은 공격 효과에서 보호', () => {
  const s = mkG('wei', 'shu', ['조인', '조인', '조인'], ['조인', '조인', '조인']);
  const f = putG(s, 1, '조인', 3, 'front', 0), bk = putG(s, 1, '조인', 6, 'ranged', 0), other = putG(s, 1, '조인', 6, 'ranged', 1);
  putG(s, 0, '조인', 4, 'ranged', 0); // 연노병: 노출된 최강 일반 유닛 -2
  assert.equal(bk.power, 5); assert.equal(other.power <= 5, true);
});
test('진형: 이미 찬 칸에는 낼 수 없고, 낼 수 있는 칸만 합법 수로 나온다', () => {
  const s = mkG('wei', 'shu', ['조인', '조인'], ['조인']);
  putG(s, 0, '조인', 3, 'front', 0); s.turn = 0;
  const mv = legalMoves(s, 0).filter(m => m.type === 'play'); assert.equal(mv.some(m => m.row === 'front' && m.col === 0), false); assert.equal(mv.some(m => m.row === 'front' && m.col === 1), true);
  s.turn = 0; assert.throws(() => apply(s, 0, { type: 'play', uid: s.players[0].hand[0].uid, row: 'front', col: 0 }));
});

test('포로·용병: 뺏겨 적 필드에 간 카드는 시너지를 받지도 주지도 못한다', () => {
  const s = fixture('shu', 'wei', ['유비', '관우', '장비', '조인'], ['조인', '조인']);
  const [a, b, c] = ['유비', '관우', '장비'].map(n => { const u = s.players[0].hand.find(x => x.card.name === n); s.players[0].hand.splice(s.players[0].hand.indexOf(u), 1); u.row = 'front'; s.players[0].board.front.push(u); return u; });
  const withBond = unitPower(s, 0, a); assert.ok(withBond > a.power, '도원결의 결속 보너스');
  // 관우를 상대가 뺏음 → 상대 필드에서는 기본 전력만, 내 쪽 결속은 2명이라 해제
  s.players[0].board.front = s.players[0].board.front.filter(x => x !== b); b.row = 'front'; b.owner = 1; s.players[1].board.front.push(b);
  assert.equal(unitPower(s, 1, b), b.power, '포로는 기본 전력만');
  assert.ok(unitPower(s, 0, a) < withBond, '뺏긴 카드는 내 결속 인원에서 빠짐');
});

// ── 재미 강화: 성장·보상·진형 상성·손패 간섭 ──
const raw = J('cards.json'), rcard = n => raw.find(c => c.name === n);
const kwCard = (k, f) => raw.find(c => c.faction === f && c.kw.includes(k));
const fixG = (a, b, ha, hb) => { const s = newGame({ decks: [deck(a), deck(b)], factions: [a, b], bonds, seed: 3, grid: true }); const put = (p, cs) => { const P = s.players[p]; P.deck.push(...P.hand.splice(0)); P.hand.push(...cs.map(c => ({ uid: ++s.uid, card: c, power: c.power, row: null, owner: p, home: p }))); }; put(0, ha); put(1, hb); s.turn = 0; s.bonus = [0, 0]; return s; };
const pg = (s, p, c, row, col) => { const u = s.players[p].hand.find(x => x.card === c); apply(s, p, { type: 'play', uid: u.uid, row, col }); return u; };
const van = (f, troop = 3, power = 3, kw = []) => ({ id: 'v' + Math.random(), name: 'v', faction: f, tier: 'B', troop, row: ['front'], power, immune: false, ability: { key: 'none', val: 0 }, bond: [], kw });
test('성장: 내 차례가 끝날 때마다 +1(최대 +4), 대기만성: 라운드 후 잔류하며 +2', () => {
  const g = van('wei', 3, 3, ['seongjang']), m = van('wei', 3, 3, ['manseong']), x = [1, 2, 3, 4, 5, 6].map(() => van('wei'));
  const s = fixG('wei', 'shu', [g, m, ...x], [van('shu'), van('shu'), van('shu'), van('shu'), van('shu'), van('shu')]);
  const ug = pg(s, 0, g, 'front', 0); assert.equal(ug.power, 3); s.turn = 1; pg(s, 1, s.players[1].hand[0].card, 'front', 0); s.turn = 0; pg(s, 0, x[0], 'front', 1); assert.equal(ug.power, 4);
  for (let i = 1; i < 6; i++) { s.turn = 0; pg(s, 0, x[i], i < 2 ? 'front' : 'ranged', i < 2 ? 2 : i - 2); }
  assert.equal(ug.power, 7); // 상한 +4
});
test('눈덩이: 이번 판에 낸 카드 수에 비례', () => {
  const n = van('shu', 1, 3, ['nundeongi']), a = van('shu', 1), b = van('shu', 1);
  const s = fixG('shu', 'wei', [n, a, b], [van('wei')]);
  const un = pg(s, 0, n, 'front', 0); const v0 = unitPower(s, 0, un); s.turn = 0; pg(s, 0, a, 'front', 1); s.turn = 0; pg(s, 0, b, 'front', 2);
  assert.equal(unitPower(s, 0, un), v0 + 2);
});
test('보상: 판 사이에 3장 중 1장 영입(+강화), 자동 선택 플레이어는 즉시 처리', () => {
  const s = newGame({ decks: [deck('wei'), deck('shu')], factions: ['wei', 'shu'], bonds, seed: 5, grid: true, reward: true, pool: [raw.filter(c => c.faction === 'wei'), raw.filter(c => c.faction === 'shu')], auto: [false, true] });
  apply(s, s.turn, { type: 'pass' }); apply(s, s.turn, { type: 'pass' });
  assert.equal(s.phase, 'reward'); assert.equal(s.offers[0].length, 3); assert.equal(s.offers[1], null);
  const h = s.players[0].hand.length, o = s.offers[0][0]; pickReward(s, 0, 0);
  assert.equal(s.phase, 'play'); assert.equal(s.players[0].hand.length, h + 1); assert.equal(s.players[0].hand.at(-1).power, o.card.power + o.bonus);
});
test('손패 간섭: 정찰·파기·교체는 다음 차례 발동으로', () => {
  const A = (...kw) => ({ ...van('wei', 3, 3, kw), tier: 'A' }), sc = A('jeongchal'), pk = A('pagi'), gy = A('gyoche');
  const hb = [1, 2, 3, 4].map(() => van('shu')), s = fixG('wei', 'shu', [sc, pk, gy, van('wei')], hb), act = u => { s.turn = 0; u.fresh = false; apply(s, 0, { type: 'skill', uid: u.uid }); };
  const [us, up, ug] = [sc, pk, gy].map((c, i) => { s.turn = 0; return pg(s, 0, c, 'front', i); }); assert.equal(s.players[0].revealed.length, 0);
  act(us); assert.equal(s.players[0].revealed.length, 2);
  const known = s.players[1].hand.filter(x => s.players[0].revealed.includes(x.uid)).map(x => x.uid);
  act(up); assert.equal(s.players[1].grave.length, 1); assert.ok(known.includes(s.players[1].grave[0].uid));
  const hl = s.players[1].hand.length; act(ug);
  assert.equal(s.players[1].grave.length, 3); assert.equal(s.players[1].hand.length, hl);
});
test('날씨: 낸 사람 유닛은 영향 없고 상대 열만 전력 1', () => {
  const a = van('shu', 3, 5), b = van('wei', 3, 5), wx = weather.find(w => w.id === 'w_flood');
  const s = fixG('shu', 'wei', [a, van('shu'), { ...wx }], [b, van('wei')]);
  pg(s, 0, a, 'front', 0); s.turn = 1; const ub = pg(s, 1, b, 'front', 0); s.turn = 0;
  const ua = s.players[0].board.front[0], pa = unitPower(s, 0, ua), pb = unitPower(s, 1, ub);
  const h = s.players[0].hand.find(x => x.card.type === 'weather'); apply(s, 0, { type: 'play', uid: h.uid, row: 'front' });
  assert.equal(unitPower(s, 0, ua), pa); assert.equal(unitPower(s, 1, ub), 1); assert.ok(pb > 1);
});
test('남만 연합: 2명이면 야수 1마리(합계 +5), 3명이면 남만 +1, 4명이면 야수 3마리 전력 +2', () => {
  const nm = n => rcard(n), pw = n => ({ ...nm(n), immune: false, kw: [], ability: { key: 'none', val: 0 }, bond: [], tier: 'B', power: 3, row: ['front', 'ranged'], troop: 3 });
  const names = ['맹획', '축융', '타사대왕', '올돌골'], hand = [...names.map(pw), van('qun'), van('qun'), van('qun')], s = fixG('qun', 'wei', hand, [van('wei'), van('wei')]);
  const at = (c, i) => { s.turn = 0; pg(s, 0, c, i < 3 ? 'front' : 'ranged', i % 3); };
  const base0 = score(s, 0); at(hand[0], 0); assert.equal(beastsOf(s.players[0]).length, 0);
  at(hand[1], 1); assert.equal(beastsOf(s.players[0]).length, 1); const sc2 = score(s, 0), units2 = [0, 1].reduce((a, i) => a + unitPower(s, 0, s.players[0].board.front[i]), 0); assert.equal(sc2, units2 + s.bonus[0] + 5);
  at(hand[2], 2); assert.equal(beastsOf(s.players[0]).length, 2); assert.equal(unitPower(s, 0, s.players[0].board.front[0]) >= 3 + 1, true);
  at(hand[3], 3); assert.deepEqual(beastsOf(s.players[0]).map(b => b.power), [7, 6, 5]);
});
test('군웅 콤보: 연환계(여포+12·초선+2, 동탁 제거), 하북 맹장 +2, 전풍의 간언 -3', () => {
  const pw = (n, row = ['front']) => ({ ...rcard(n), kw: [], ability: { key: 'none', val: 0 }, bond: [], sk: undefined, immune: false, tier: 'B', power: 5, row, troop: 3 });
  const lb = pw('여포'), dt = pw('동탁'), cs = pw('초선', ['front', 'ranged']);
  const s = fixG('qun', 'wei', [lb, dt, cs], [van('wei'), van('wei')]);
  pg(s, 0, lb, 'front', 0); s.turn = 0; pg(s, 0, dt, 'front', 1); s.turn = 0;
  assert.equal(combosOf(s.players[0]).find(x => x.c.id === 'yeonhwan').have, 2);
  pg(s, 0, cs, 'front', 2); const B = s.players[0].board.front;
  assert.equal(B.some(u => u.card.name === '동탁'), false); assert.equal(s.comboLog[0].id, 'yeonhwan');
  assert.equal(B.find(u => u.card.name === '여포').power, 17); assert.equal(B.find(u => u.card.name === '초선').power, 7);
  assert.equal(combosOf(s.players[0]).find(x => x.c.id === 'miin').on, true);
  const w = ['원소', '안량', '문추'].map(n => pw(n)), s2 = fixG('qun', 'wei', w, [van('wei')]);
  w.forEach((c, i) => { s2.turn = 0; pg(s2, 0, c, 'front', i); });
  assert.equal(combosOf(s2.players[0]).find(x => x.c.id === 'hebuk').on, true);
  assert.ok(s2.players[0].board.front.every(u => unitPower(s2, 0, u) >= 5 + 2));
});
test('연승 보스 규칙: 유비 +1드로우·동탁 최강패 파기·조조 손패 교체·손권 날씨', () => {
  const mkB = rule => { const s = newGame({ decks: [deck('wei'), deck('shu')], factions: ['wei', 'shu'], bonds, seed: 5, grid: true, boss: { p: 1, rule } }); return s; };
  const base = newGame({ decks: [deck('wei'), deck('shu')], factions: ['wei', 'shu'], bonds, seed: 5, grid: true });
  assert.equal(mkB('liu').players[1].hand.length, base.players[1].hand.length + 1);
  const d = mkB('dong'), top = Math.max(...base.players[0].hand.filter(u => u.card.type !== 'weather').map(u => u.power));
  assert.equal(d.players[0].hand.length, base.players[0].hand.length - 1); assert.equal(d.players[0].grave.length, 1); assert.equal(d.players[0].grave[0].power, top);
  const c = mkB('cao'); assert.equal(c.players[1].hand.length, base.players[1].hand.length); assert.ok(c.players[1].hand.reduce((a, u) => a + u.power, 0) >= base.players[1].hand.reduce((a, u) => a + u.power, 0) - 12);
  const w = mkB('sun'); assert.deepEqual(w.weather.map(x => Object.values(x).filter(Boolean).length), [1, 0]); assert.ok(BOSS_RULES.sun.name);
  for (const r of Object.keys(BOSS_RULES)) { const s = mkB(r); let k = 0; while (s.phase === 'play' && k++ < 300) apply(s, s.turn, { type: 'pass' }); assert.ok(s.round >= 2 && s.bossLog.length >= 2, r); }
});

// ── 병종 개편: 극·검·창, 연노·궁 역할 분리 ──
const at = (s, p, c, row, col) => { s.turn = p; s.players[p].passed = false; return pg(s, p, c, row, col); };
test('병종: 창병은 상대 기병 1기당 +2(최대 +4), 낼 때 피해는 없음', () => {
  const cav = [van('shu', 1, 6), van('shu', 1, 6)], sp = van('wei', 5, 4), s = fixG('wei', 'shu', [sp, van('wei')], [...cav, van('shu')]);
  const c0 = at(s, 1, cav[0], 'front', 0), c1 = at(s, 1, cav[1], 'front', 1), u = at(s, 0, sp, 'front', 0);
  assert.equal(unitPower(s, 0, u), 4 + 4); assert.equal(c0.power + c1.power, 12);
});



test('결속은 같은 편 필드의 장수끼리만 성립한다(적 장수와는 이어지지 않음)', () => {
  const s = newGame({ decks: [deck('shu'), deck('shu')], factions: ['shu', 'shu'], bonds, seed: 3, grid: true });
  const by = n => cards.find(c => c.name === n);
  const put = (p, n, r, c) => { const u = { uid: ++s.uid, card: by(n), power: by(n).power, row: r, col: c, owner: p, home: p }; s.players[p].board[r].push(u); return u; };
  const a = put(0, '유비', 'front', 0); put(1, '관우', 'front', 0); put(1, '장비', 'front', 1);
  assert.equal(unitPower(s, 0, a), a.power); // 적에게 관우·장비가 있어도 내 유비는 도원결의 보너스 없음
  put(0, '관우', 'front', 1); put(0, '장비', 'front', 2);
  assert.ok(unitPower(s, 0, a) > a.power); // 내 편에 모이면 보너스
});


test('HOOK.end: 라운드 정리 전 필드를 넘겨주고 규칙 결과는 바꾸지 않음', async () => {
  const E = await import('../src/engine.js');
  const c = { id: 'x', name: '시험', faction: 'wei', tier: 'B', troop: 3, row: ['front'], power: 5, kw: [] };
  const mk = () => { const s = E.newGame({ decks: [Array(12).fill(c), Array(12).fill(c)], factions: ['wei', 'wei'], grid: true, seed: 3 }); s.turn = 0; E.apply(s, 0, { type: 'play', uid: s.players[0].hand[0].uid, row: 'front', col: 0 }); E.apply(s, 1, { type: 'pass' }); return s; };
  const a = mk(), b = mk(); let seen = null;
  E.HOOK.end = s => { seen = structuredClone(s); };
  try { E.apply(a, 0, { type: 'pass' }); } finally { E.HOOK.end = null; }
  E.apply(b, 0, { type: 'pass' });
  assert.equal(seen.players[0].board.front.length, 1);
  assert.equal(a.players[0].board.front.length, 0);
  assert.deepEqual(a, b);
});

// ── 진형 14종(병종 지정)과 결속 ──
const IN = 3, CAV = 1, ARC = 6, RN = ['front', 'ranged', 'tactic'];
const bd = (a = 'wu', b = 'wu') => fixG(a, b, Array.from({ length: 9 }, () => van(a)), Array.from({ length: 9 }, () => van(b)));
/** 'i@01' = 전열 가운데 보병. 원하는 칸에 병종 유닛을 차례대로 배치 */
const lay = (s, p, spec, over = {}) => spec.split(' ').map(x => { const [k, rc] = x.split('@'), [r, c] = [+rc[0], +rc[1]], P = s.players[p], u = P.hand.shift();
  u.card = { ...van(P.faction, { i: IN, c: CAV, a: ARC }[k], 5), row: [r === 2 ? 'tactic' : r === 1 ? 'ranged' : 'front'], ...over }; u.power = 5; P.hand.unshift(u); s.turn = p; s.players[1 - p].passed = false; apply(s, p, { type: 'play', uid: u.uid, row: RN[r], col: c }); return u; });
const bond = (s, p) => s.players[p].bond?.id ?? null;
test('진형: 모든 칸의 병종이 맞아야 완성되고 좌우 반전도 인정', () => {
  const S14 = { bangjin: 'i@00 i@01 i@02', jangsa: 'i@01 i@11 a@21', hakik: 'c@00 i@11 a@22', chuhaeng: 'c@01 i@10 i@12', eorin: 'i@01 i@11 i@10 a@21', hagik: 'c@00 c@02 i@11 a@21', wonjin: 'i@01 i@11 c@10 c@12 a@21', bongsi: 'c@01 i@10 i@12 a@20 a@22', eonwol: 'c@00 c@02 i@10 i@12 a@21', palmun: 'i@00 i@01 i@02 c@10 c@12 a@20 a@21 a@22' };
  for (const [id, sp] of Object.entries(S14)) { const s = bd(); lay(s, 0, sp); assert.equal(bond(s, 0), id, id); const m = bd(); lay(m, 0, sp.split(' ').map(x => x.slice(0, 3) + (2 - +x[3])).join(' ')); assert.equal(bond(m, 0), id, id + ' 반전'); }
  const s = bd(); lay(s, 0, 'i@00 c@01 i@02'); assert.equal(bond(s, 0), null); assert.ok(formationsOf(s.players[0]).find(x => x.f.id === 'bangjin').blocked);
});
test('진형: 진영 고유 진형 4종', () => {
  let s = bd('wei'); lay(s, 0, 'c@00 i@01 c@02'); assert.equal(bond(s, 0), 'gundan');
  s = bd('qun'); lay(s, 0, 'c@00 c@02'); lay(s, 0, 'i@01', { tier: 'S' }); assert.equal(bond(s, 0), 'hamjin');
  s = bd('wu'); lay(s, 0, 'i@00', { name: '손견' }); lay(s, 0, 'i@01'); lay(s, 0, 'c@02', { name: '손권' }); assert.equal(bond(s, 0), 'gangdong');
  s = bd('shu'); lay(s, 0, 'i@01 a@10 a@12'); lay(s, 0, 'a@11', { name: '제갈량' }); assert.equal(bond(s, 0), 'paljin');
});
test('결속: 구성 카드 전력 합에 배율(소수점 버림), 진형은 하나만', () => {
  const s = bd(); lay(s, 0, 'i@01 i@11 a@21'); const b = bondScore(s, 0), raw = s.players[0].board; const sum = RN.flatMap(r => raw[r]).reduce((t, u) => t + unitPower(s, 0, u), 0);
  assert.equal(b.sum, sum); assert.equal(b.total, Math.floor(sum * 1.2)); assert.equal(score(s, 0), sum + b.gain);
  lay(s, 0, 'i@00 i@02'); assert.equal(formationsOf(s.players[0]).filter(x => x.inst.length).length, 1); assert.equal(bond(s, 0), 'jangsa'); // 가로 방진까지 갖춰도 하나만(쓰던 것 유지)
  assert.ok(formationsOf(s.players[0]).find(x => x.f.id === 'bangjin').sub);
});
test('결속: 2·4·6·8을 두고 5를 두면 원진만', () => { const s = bd(); lay(s, 0, 'i@01 c@10 c@12 a@21'); assert.equal(bond(s, 0), null); lay(s, 0, 'i@11'); assert.equal(bond(s, 0), 'wonjin'); assert.equal(bondScore(s, 0).mult, 1.6); });
test('상성: 형마다 하나만 이기고 한 바퀴 돈다', () => { let k = 'bang'; const seen = []; for (let i = 0; i < 5; i++) { assert.equal(FBEATS[k].length, 1); seen.push(k); k = FBEATS[k][0]; } assert.equal(k, 'bang'); assert.equal(new Set(seen).size, 5); });
test('결속 파괴: 상대가 상성 진형을 갖추면 깨지고 그 라운드엔 같은 진형으로 복구 불가, 더 키우면 새로 결속', () => {
  const s = bd(); lay(s, 1, 'i@01 i@11 a@21'); assert.equal(bond(s, 1), 'jangsa');
  lay(s, 0, 'i@00 i@01 i@02'); assert.equal(bond(s, 1), null); assert.equal(s.players[1].broken.jangsa, 'counter'); assert.equal(bond(s, 0), 'bangjin'); assert.equal(bondScore(s, 1), null);
  s.players[0].board.front = []; lay(s, 0, 'a@20'); assert.equal(s.players[0].broken.bangjin, 'lost'); assert.equal(bond(s, 1), null); // 상성이 사라져도 그대로
  lay(s, 1, 'i@10'); assert.equal(bond(s, 1), 'eorin'); // 어린진으로 승급
});
test('결속 파괴: 상대가 이미 상성 진형을 갖고 있으면 완성해도 결속되지 않음, 라운드가 바뀌면 초기화', () => {
  const s = bd(); lay(s, 0, 'i@00 i@01 i@02'); lay(s, 1, 'i@01 i@11 a@21'); assert.equal(bond(s, 1), null); assert.equal(s.players[1].broken.jangsa, 'counter');
  s.turn = 0; apply(s, 0, { type: 'pass' }); apply(s, 1, { type: 'pass' }); assert.equal(s.round, 2); assert.deepEqual(s.players[1].broken, {});
});
test('결속 파괴: 구성 카드가 쓰러지면 깨지고, 깨진 진형의 일부로는 되살아나지 않음', () => {
  const s = bd(); lay(s, 0, 'i@01 i@11 i@10 a@21'); assert.equal(bond(s, 0), 'eorin');
  lay(s, 1, 'c@01 c@10'); // 아무 일 없음
  const P = s.players[0]; P.broken = { eorin: 'counter' }; P.bond = null; lay(s, 0, 'a@20'); assert.equal(bond(s, 0), null);
});

// ── 턴 분리: 배치와 발동 ──
const hero = (f, sk, o = {}) => ({ ...van(f, 3, 6), tier: 'S', sk, ...o });
test('발동: 배치할 때는 아무 일도 없고, 다음 내 차례부터 대상을 골라 한 번만', () => {
  const h = hero('qun', 'huaxiong'), s = fixG('qun', 'qun', [h, van('qun'), van('qun')], [van('qun', 3, 9), van('qun', 3, 4), van('qun'), van('qun')]);
  const foe = s.players[1].hand.map(u => u); s.turn = 1; apply(s, 1, { type: 'play', uid: foe[0].uid, row: 'front', col: 0 });
  const u = pg(s, 0, h, 'front', 0); assert.equal(foe[0].power, 9); assert.equal(skillState(s, 0, u).state, 'wait');
  apply(s, 1, { type: 'play', uid: foe[1].uid, row: 'front', col: 1 });
  assert.deepEqual(skillState(s, 0, u).targets.sort(), [foe[0].uid, foe[1].uid].sort());
  assert.throws(() => apply(s, 0, { type: 'skill', uid: u.uid }));
  assert.equal(legalMoves(s, 0).filter(m => m.type === 'skill').length, 2);
  apply(s, 0, { type: 'skill', uid: u.uid, target: foe[1].uid }); assert.ok(s.players[1].grave.includes(foe[1])); assert.equal(foe[0].power, 9); assert.equal(s.turn, 1);
  apply(s, 1, { type: 'play', uid: foe[2].uid, row: 'front', col: 2 }); assert.equal(skillState(s, 0, u).state, 'used'); assert.throws(() => apply(s, 0, { type: 'skill', uid: u.uid, target: foe[0].uid }));
});
test('발동: 상대가 패스한 뒤 놓은 장수는 바로 이어지는 내 차례에 발동할 수 있음', () => {
  const h = hero('wei', 'supply'), s = fixG('wei', 'shu', [h], [van('shu')]); s.turn = 1; apply(s, 1, { type: 'pass' });
  const u = pg(s, 0, h, 'front', 0); assert.equal(s.turn, 0); assert.ok(legalMoves(s, 0).some(m => m.type === 'skill' && m.uid === u.uid));
});
/** 필드 9칸이 모두 찬 판. n: 양쪽 손패 수 */
const full = (n = [2, 2]) => {
  const s = fixG('wei', 'shu', Array.from({ length: n[0] }, () => van('wei')), Array.from({ length: n[1] }, () => van('shu'))); let id = 5000;
  for (const P of s.players) { P.leader = null; for (const row of ['front', 'ranged', 'tactic']) for (let col = 0; col < 3; col++) P.board[row].push({ uid: id++, card: van(P.faction), power: 3, row, col, owner: P.idx, home: P.idx, fresh: false, used: false }); }
  s.turn = 0; return s;
};
test('차례 넘기기: 할 수 있는 일이 없고 상대가 패스하지 않았을 때만, 빈칸이 생기면 다시 놓을 수 있음', () => {
  const s = full(); s.players[1].board.ranged = []; assert.deepEqual(legalMoves(s, 0).map(m => m.type), ['pass', 'wait']); assert.ok(!legalMoves({ ...s, turn: 1 }, 1).some(m => m.type === 'wait'));
  apply(s, 0, { type: 'wait' }); assert.equal(s.players[0].passed, false); assert.equal(s.turn, 1); assert.throws(() => apply(s, 1, { type: 'wait' }));
  s.players[0].board.front.pop(); apply(s, 1, legalMoves(s, 1).find(m => m.type === 'play')); assert.equal(s.turn, 0); assert.ok(legalMoves(s, 0).some(m => m.type === 'play')); assert.ok(!legalMoves(s, 0).some(m => m.type === 'wait'));
  const t = full(); t.turn = 1; apply(t, 1, { type: 'pass' }); assert.deepEqual(legalMoves(t, 0).map(m => m.type), ['pass']);
});
test('차례 넘기기: 둘 다 할 일이 없어 잇따라 넘기면 라운드가 끝남, AI도 패스 대신 넘김', () => {
  const s = full(); assert.equal(chooseMove(s, 0).type, 'wait'); apply(s, 0, chooseMove(s, 0)); assert.equal(s.round, 1); apply(s, 1, chooseMove(s, 1)); assert.equal(s.round, 2); assert.equal(s.history.length, 1); assert.equal(s.waits, 0);
});
test('발동: B급·병사와 병종 등장 공격은 없고, S급 일반 능력은 쓰이지 않음', () => {
  assert.equal(skillParts({ ...van('wei'), ability: { key: 'vanguard', val: 3 } }), null); assert.equal(skillParts(hero('shu', 'yi', { ability: { key: 'vanguard', val: 3 } })), null);
  const s = fixG('wei', 'shu', [van('wei', 4), van('wei', 1)], [van('shu', 3, 9), van('shu')]), f = s.players[1].hand[0]; s.turn = 1; apply(s, 1, { type: 'play', uid: f.uid, row: 'front', col: 0 });
  apply(s, 0, { type: 'play', uid: s.players[0].hand[0].uid, row: 'front', col: 1 }); assert.equal(f.power, 9);
});
test('발동: 조건이 안 맞으면 이유를 알려주고, 손패가 없어도 발동할 장수가 있으면 자동 패스하지 않음', () => {
  const h = hero('qun', 'bijang'), s = fixG('qun', 'wei', [h], [van('wei', 3, 3), van('wei'), van('wei')]); const u = pg(s, 0, h, 'front', 0); assert.equal(s.players[0].passed, false);
  apply(s, 1, { type: 'play', uid: s.players[1].hand[0].uid, row: 'front', col: 0 }); u.fresh = false; const st = skillState(s, 0, u); assert.equal(st.state, 'cond'); assert.ok(st.why);
});
test('발동: 고를 적이 없으면 비었는지·영웅인지·앞 장수가 지키는지 구별해 알려줌', () => {
  const why = (sk, foes) => {
    const s = fixG('qun', 'shu', [], []), put = (p, c, row, col) => { const u = { uid: ++s.uid, card: c, power: c.power, row, col, owner: p, home: p }; s.players[p].board[row].push(u); return u; };
    const u = put(0, hero('qun', sk), 'front', 0); foes.forEach(x => put(1, ...x)); return skillState(s, 0, u).why;
  };
  const S = hero('shu', 'yi', { immune: true, power: 9 });
  assert.match(why('huaxiong', []), /상대 전열에 적이 없어요/); assert.match(why('duel', [[S, 'front', 0]]), /영웅/); assert.equal(why('huaxiong', [[S, 'front', 0]]), undefined); // 피해 능력은 영웅도 고를 수 있음
  assert.match(why('ambush', [[S, 'front', 0], [van('shu'), 'tactic', 0]]), /앞 장수가 지키고/);
  assert.match(why('duel', [[S, 'front', 0], [van('shu'), 'tactic', 0]]), /앞 장수가 지키고/);
  assert.equal(why('night', [[S, 'front', 0]]), undefined);
});
test('발동: 라운드가 바뀌면 다시 쓸 수 있음', () => {
  const h = hero('wei', 'supply', { kw: ['manseong'] }), s = fixG('wei', 'shu', [h, van('wei')], [van('shu'), van('shu')]); const u = pg(s, 0, h, 'front', 0); apply(s, 1, { type: 'pass' });
  apply(s, 0, { type: 'skill', uid: u.uid }); assert.equal(s.bonus[0], TUNE.sk.supply); assert.equal(u.used, true); apply(s, 0, { type: 'pass' }); assert.equal(s.round, 2); assert.equal(u.used, false); assert.equal(u.row, 'front');
});
test('점수 이유: 보너스 이유의 합은 라운드 보너스와 같고, 카드별 이유는 전력을 바꾸지 않음', () => {
  const D = ['wei', 'shu', 'wu', 'qun'];
  for (let i = 0; i < 8; i++) {
    const s = newGame({ decks: [deck(D[i % 4]), deck(D[(i + 1) % 4])], factions: [D[i % 4], D[(i + 1) % 4]], leaders: [null, null], bonds, seed: 40 + i, grid: true, handicap: [0, -2], boss: { p: 1, rule: ['yuan', 'zhuge', 'sima'][i % 3] } });
    for (let k = 0; k < 60 && s.phase === 'play'; k++) {
      for (const p of [0, 1]) {
        assert.equal(Object.values(s.bonusWhy?.[p] || {}).reduce((a, b) => a + b, 0), s.bonus[p]);
        for (const u of Object.values(s.players[p].board).flat()) { const w = { cheer: 0, rx: 0, trait: 0, sk: 0 }; assert.equal(unitPower(s, p, u, w), unitPower(s, p, u)); assert.ok(Object.values(w).every(Number.isFinite)); }
      }
      const m = legalMoves(s, s.turn).filter(x => x.type !== 'pass' || k % 9 === 8); apply(s, s.turn, m[(k * 7) % m.length] || { type: 'pass' });
    }
  }
});
test('병종 역할: 극병은 전열, 궁병은 아군 뒤, 연노병은 연노병끼리 있을 때 오르고 영웅·날씨는 제외', () => {
  const s = newGame({ decks: [cards.filter(c => c.faction === 'qun'), cards.filter(c => c.faction === 'wei')], factions: ['qun', 'wei'], bonds: [], seed: 5, grid: true }), b = cards.find(c => c.tier === 'B'); let n = 900;
  const put = (troop, row, col, o = {}) => { const u = { uid: n++, card: { ...b, name: 'T' + n, faction: 'x', troop, kw: [], bond: [], ability: null, immune: false, power: 5, ...o }, power: 5, row, col, owner: 0, home: 0 }; s.players[0].board[row].push(u); return u; }, v = u => unitPower(s, 0, u);
  const h = put(2, 'front', 0), h2 = put(2, 'ranged', 2), a = put(6, 'ranged', 0), a2 = put(6, 'ranged', 1);
  assert.deepEqual([h, h2, a, a2].map(v), [6, 5, 6, 5]);
  const c = [0, 1, 2].map(i => put(4, 'tactic', i)); assert.deepEqual(c.map(v), [7, 7, 7]);
  s.players[0].board.tactic.pop(); assert.deepEqual([v(c[0]), v(c[1])], [6, 6]);
  assert.equal(v(put(2, 'front', 1, { immune: true, tier: 'S' })), 5); assert.equal(v(a2), 6); // 영웅은 받지 않지만 뒤 궁병은 지켜 줌
  s.weather[0].front = 'flood'; assert.equal(v(h), 1); assert.equal(v(a), 6);
});
test('S급 스킬 보완: 인연이 약한 장수의 새 조건과 수치', () => {
  const pl = (s, p, c, row, col) => { const u = { uid: ++s.uid, card: c, power: c.power, row, col, owner: p, home: p, fresh: false, used: false }; s.players[p].board[row].push(u); return u; }; // 차례와 상관없이 필드에 바로 놓음
  const K = TUNE.sk, run = (sk, mine, foes, target) => { // 0번이 상대 패스 뒤 발동
    const h = hero('wei', sk), s = fixG('wei', 'shu', [h, van('wei')], [van('shu'), van('shu')]), u = pl(s, 0, h, 'front', 0);
    mine.forEach(([r, c]) => pl(s, 0, van('wei'), r, c)); const T = foes.map(([r, c, pw]) => { const x = pl(s, 1, van('shu'), r, c); if (pw) x.power = pw; return x; });
    s.turn = 0; const st = skillState(s, 0, u), p0 = u.power; return { s, u, T, st, go: t => { apply(s, 0, { type: 'skill', uid: u.uid, ...(t ? { target: t.uid } : {}) }); return u.power - p0; } };
  };
  assert.equal(run('first', [], [['front', 0]]).go(), K.first); // 마초: 수가 같으면 발동
  assert.equal(run('first', [['ranged', 0]], [['front', 0]]).st.state, 'cond'); // 더 많으면 불가
  assert.equal(run('yinping', [], [['ranged', 0], ['ranged', 1]]).go(), K.yinping.up);
  assert.equal(run('yinping', [], [['ranged', 0], ['ranged', 1], ['ranged', 2]]).st.state, 'cond');
  assert.equal(run('swift', [], [['front', 0]]).go(), K.swift);
  { const r = run('ambush', [], [['ranged', 0, 9], ['front', 1, 9]]); assert.deepEqual(r.st.targets, [r.T[0].uid]); r.go(r.T[0]); assert.equal(r.T[0].power, 9 - K.ambush); } // 위연: 중열도 노림, 전열은 못 노림
  { const r = run('seal', [], [['front', 0]]); r.s.players[1].leader = { id: 'shu_liubei', used: true }; const n = r.s.players[0].hand.length, d = r.s.players[0].deck.length; if (d) { r.go(); assert.equal(r.s.players[0].hand.length, n + 1); } else assert.equal(r.st.state, 'cond'); } // 순욱: 지도자가 이미 쓴 뒤에는 1장 뽑기
  const s = fixG('qun', 'shu', [van('qun')], [van('shu')]), g = pl(s, 0, hero('qun', 'xianzhen'), 'front', 0); const v = unitPower(s, 0, g); pl(s, 0, { ...hero('qun', 'bijang'), name: '여포', troop: 1 }, 'front', 1); assert.equal(unitPower(s, 0, g) - v, K.xianzhen.lubu - K.xianzhen.solo); // 고순
});
test('봉추(방통): 덱에서 궁병·연노병 장수만 손패로(궁병 보즐도 포함, 병사·보병은 아님)', () => {
  const sol = J('soldiers.json'), pang = cards.find(c => c.sk === 'fengchu'), s = mk('shu', 'wei'), P = s.players[0], X = P.deck[0], unit = (c, uid) => ({ ...X, uid, card: c, power: c.power });
  s.turn = 0; const u = unit(pang, 9001); u.row = pang.row[0]; P.hand.push(u);
  P.deck = [unit(sol.find(c => c.troop === 6), 9002), unit(card('관평'), 9003), unit(card('보즐'), 9004), unit(card('제갈근'), 9005)];
  apply(s, 0, { type: 'play', uid: 9001, row: u.row });
  assert.ok(P.hand.some(x => x.uid === 9004)); assert.deepEqual(P.deck.map(x => x.uid), [9002, 9003, 9005]);
});

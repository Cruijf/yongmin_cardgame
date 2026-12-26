import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newGame, apply, beastsOf } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
import { starterKit, DECK_N } from '../src/deck.js';
import { scnSetup, scnResult, scnReward, scnUnlocked, scnAllyDeck, inEra, scnConsolation } from '../src/scenario.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), soldiers = J('soldiers.json'), weather = J('weather.json'), leaders = J('leaders.json'), bonds = J('bonds.json'), S = J('scenarios.json');
const data = owned => ({ owned, cards, soldiers, weather, leaders, bonds });
const sc = id => S.find(s => s.id === id);

test('시나리오 29개: 위8·촉8·오7·군웅6, 이름·지도자·다음 단계가 모두 유효', () => {
  const n = f => S.filter(s => s.nation === f).length;
  assert.deepEqual([n('wei'), n('shu'), n('wu'), n('qun')], [8, 8, 7, 6]);
  for (const s of S) {
    for (const x of [...s.enemy.cards, ...(s.ally.must || []), ...(s.ally.support || [])]) assert.ok(cards.some(c => c.name === x), s.id + ' ' + x);
    for (const l of [s.leader, s.enemy.leader]) assert.ok(leaders.some(x => x.id === l), s.id + ' ' + l);
    if (s.next) assert.ok(S.some(x => x.id === s.next));
  }
});
test('내 덱: 그 시대 장수만, 24장 + 날씨, 필수 장수 포함', () => {
  for (const s of S) {
    const d = scnAllyDeck(s, data(cards)), units = d.filter(c => c.type !== 'weather');
    assert.equal(units.length, DECK_N, s.id);
    const free = new Set([...(s.ally.must || []), ...(s.ally.support || [])]);
    for (const c of units) if (!c.soldier && !free.has(c.name)) assert.ok(inEra(c, s.years) && c.faction === s.nation, `${s.id} ${c.name}`);
    for (const m of s.ally.must || []) assert.ok(units.some(c => c.name === m), s.id + ' must ' + m);
  }
});
test('필수 출전 장수는 첫 손패에 있음', () => {
  for (let seed = 1; seed < 6; seed++) { const s = newGame(scnSetup(sc('wei_06'), data(starterKit(cards, 'wei')), seed)); assert.ok(s.players[0].hand.some(u => u.card.name === '장료')); }
});
test('방어전: 점수차 한도를 넘겨 지면 즉시 실패, 한도 안이면 지더라도 클리어', () => {
  const s = newGame(scnSetup(sc('shu_03'), data(cards), 3)); s.turn = 0;
  s.bonus = [0, 20]; apply(s, 0, { type: 'pass' }); if (s.phase === 'play') apply(s, s.turn, { type: 'pass' });
  assert.equal(s.phase, 'over'); assert.ok(s.holdFail); assert.equal(scnResult(sc('shu_03'), s).clear, false);
  const t = newGame(scnSetup(sc('shu_03'), data(cards), 4)); t.players[0].lives = 1; t.turn = 0;
  t.bonus = [0, 3]; apply(t, 0, { type: 'pass' }); if (t.phase === 'play') apply(t, t.turn, { type: 'pass' });
  assert.equal(t.phase, 'over'); assert.ok(!t.holdFail); assert.equal(scnResult(sc('shu_03'), t).clear, true);
});
test('여포 천하무쌍은 전력 8 이하 최강 장수 파기, 맹획 남만왕은 그 라운드 야수 소환', () => {
  const s = newGame(scnSetup(sc('qun_04'), data(cards), 5)); const O = s.players[1];
  O.board.front = [{ uid: 900, card: { ...cards.find(c => c.name === '하후돈'), immune: false }, power: 7, row: 'front', col: 0, owner: 1, home: 1 }, { uid: 901, card: { ...cards.find(c => c.name === '악진'), immune: false }, power: 9, row: 'front', col: 1, owner: 1, home: 1 }];
  s.turn = 0; apply(s, 0, { type: 'leader', arg: 'front' });
  assert.deepEqual(O.board.front.map(u => u.uid), [901]);
  const m = newGame(scnSetup(sc('qun_06'), data(cards), 5)); m.turn = 0; const b0 = beastsOf(m.players[0]).length;
  apply(m, 0, { type: 'leader', arg: null }); assert.equal(beastsOf(m.players[0]).length, b0 + 1);
});
test('보상: 첫 클리어 20×단계, 다시 하면 5, 위→촉→오→군웅 순서 해금', () => {
  const r = scnReward(sc('wei_04'), { clear: true, reverse: false }, { cleared: 3 }); assert.equal(r.merit, 80); assert.equal(r.tickets, 1);
  assert.equal(scnReward(sc('wei_04'), { clear: true }, { cleared: 4 }).merit, 5);
  assert.equal(scnReward(sc('wei_05'), { clear: true, reverse: true }, { cleared: 4 }).merit, 150);
  assert.equal(scnUnlocked(S, {}, 'wei'), true); assert.equal(scnUnlocked(S, { wei: { cleared: 7 } }, 'shu'), false);
  assert.equal(scnUnlocked(S, { wei: { cleared: 8 } }, 'shu'), true); assert.equal(scnUnlocked(S, { wei: { cleared: 8 } }, 'wu'), false);
  assert.equal(scnUnlocked(S, { wei: { cleared: 8 }, shu: { cleared: 8 } }, 'wu'), true);
  assert.equal(scnUnlocked(S, { wei: { cleared: 8 }, shu: { cleared: 8 }, wu: { cleared: 6 } }, 'qun'), false);
  assert.equal(scnUnlocked(S, { wei: { cleared: 8 }, shu: { cleared: 8 }, wu: { cleared: 7 } }, 'qun'), true);
});

test('시나리오 패배: 한 라운드라도 이겼을 때만 위로 공훈', () => {
  assert.equal(scnConsolation({ history: [{ winner: 1 }, { winner: 1 }] }), 0);
  assert.equal(scnConsolation({ history: [{ winner: 0 }, { winner: 1 }, { winner: 1 }] }), 3);
  assert.equal(scnConsolation({ history: [{ winner: -1 }, { winner: 1 }] }), 0);
});

test('순차 해금: 꺼 둔 규칙은 적용되지 않고 위 5단계부터 모두 열림', () => {
  const off = n => S.find(s => s.id === `wei_0${n}`).rules.off || [];
  assert.deepEqual([1, 2, 3, 4, 5].map(n => off(n).length), [3, 3, 2, 1, 0]);
  const g = scnSetup(S.find(s => s.id === 'wei_01'), { owned: cards, cards, soldiers, weather, leaders, bonds }, 5);
  assert.equal(g.decks.flat().some(c => c.type === 'weather'), false);
  const s = newGame(g); let k = 0, mine = 0;
  while (s.phase === 'play' && k++ < 600) { apply(s, s.turn, chooseMove(s, s.turn)); mine += !!s.players[0].bond; assert.equal(!!s.players[1].bond, false); } // 위 1: 나는 진형을 쓰고 적은 못 씀
  assert.ok(mine > 0);
  assert.equal(s.phase, 'over'); assert.equal((s.comboLog || []).length, 0);
});

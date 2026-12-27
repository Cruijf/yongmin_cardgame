import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { newGame, apply, syncBonds } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
import { starterKit } from '../src/deck.js';
import { scnSetup } from '../src/scenario.js';
import { tipSnap, nextTip } from '../src/tips.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const T = J('tips.json'), cards = J('cards.json'), S = J('scenarios.json'), D = f => ({ owned: starterKit(cards, f), cards, soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), bonds: J('bonds.json') });
const by = n => cards.find(c => c.name === n), unit = (n, uid, row, col, o = 0) => ({ uid, card: by(n), power: by(n).power, row, col, owner: o, home: o });
/** 전투 하나를 봇끼리 두며 뜬 안내를 차례로 모음 */
function watch(id, seed) {
  const sc = S.find(x => x.id === id), s = newGame(scnSetup(sc, D(sc.nation), seed)), seen = new Set(), out = []; s.auto = [true, true];
  const ask = (when, x = {}) => { const t = nextTip(T, seen, when, { s, scn: id, ...x }); if (t) { assert.ok(!seen.has(t.id)); assert.ok(!t.say.includes('{')); seen.add(t.id); out.push(t.id); } };
  ask('mull'); for (let k = 0; s.phase === 'play' && k < 400; k++) { ask('turn'); const prev = tipSnap(s), p = s.turn, mv = chooseMove(s, p); apply(s, p, mv); ask('after', { prev, p, mv }); }
  return out;
}
test('안내: 복양 전투는 교체 → 선공·사기 → 지도자 능력 순서로 뜨고, 다른 전투에는 뜨지 않음', () => {
  const all = new Set(); for (let i = 1; i <= 12; i++) { const o = watch('wei_01', i * 31); assert.equal(o[0], 'mull'); assert.equal(o.filter(x => ['edge', 'leader'].includes(x))[0], 'edge'); o.forEach(x => all.add(x)); }
  for (const id of ['mull', 'edge', 'leader', 'foeLeader', 'round2']) assert.ok(all.has(id), id); assert.ok(all.has('pass') || all.has('passWin')); assert.ok(!all.has('bondOn')); // 복양은 인연이 꺼져 있음
  const mine = new Set(T.filter(t => t.scn).map(t => t.id)); assert.ok(!watch('wei_04', 31).some(x => mine.has(x)));
});
const blank = (f = ['shu', 'wei']) => { const s = newGame({ decks: f.map(x => cards.filter(c => c.faction === x).slice(0, 22)), factions: f, bonds: J('bonds.json'), leaders: [null, null], seed: 3, grid: true }); s.turn = 0; return s; };
test('안내: 인연 완성, 상성 승패, 용병은 그 일이 일어난 수에서만 뜸', () => {
  let s = blank(); const P = s.players[0]; P.board.front = [unit('유비', 901, 'front', 0), unit('관우', 902, 'front', 1)]; P.hand = [unit('장비', 903), ...P.hand.slice(0, 2)];
  let prev = tipSnap(s), mv = { type: 'play', uid: 903, row: 'front', col: 2 }; apply(s, 0, mv); assert.equal(nextTip(T, new Set(), 'after', { s, prev, p: 0, mv })?.id, 'bondOn');
  prev = tipSnap(s); assert.equal(nextTip(T, new Set(), 'after', { s, prev, p: 0, mv }), null); // 이미 켜져 있던 인연
  s = blank(); prev = tipSnap(s); s.players[1].broken = { jangsa: 'counter' }; assert.equal(nextTip(T, new Set(), 'after', { s, prev, p: 0, mv }).id, 'ctrWin');
  s = blank(); prev = tipSnap(s); s.players[0].broken = { jangsa: 'counter' }; assert.equal(nextTip(T, new Set(), 'after', { s, prev, p: 1, mv }).id, 'ctrLose');
  s = blank(['qun', 'wei']); s.players[0].hand = [unit('순우경', 950)]; const m = nextTip(T, new Set(), 'turn', { s }); assert.equal(m.id, 'merc'); assert.equal(m.uid, 950); assert.equal(nextTip(T, new Set(['merc']), 'turn', { s }), null);
});
test('안내: 공격으로 쓰러졌을 때만 파괴를 알리고, 여포 능력처럼 규칙이 다른 파괴에는 뜨지 않음', () => {
  const atk = cards.find(c => c.tier === 'A' && c.ability?.key === 'vanguard' && c.row.includes('front')), s = blank();
  s.players[0].board.front = [{ ...unit('유봉', 901, 'front', 0), power: 1 }]; s.players[1].board.front = [{ uid: 911, card: atk, power: 20, row: 'front', col: 0, owner: 1, home: 1 }]; syncBonds(s); s.turn = 1;
  const s2 = structuredClone(s), prev = tipSnap(s), mv = { type: 'skill', uid: 911, target: 901 }; apply(s, 1, mv); assert.equal(s.players[0].board.front.length, 0); assert.equal(nextTip(T, new Set(), 'after', { s, prev, p: 1, mv }).id, 'lost');
  s2.players[1].leader = { ...J('leaders.json').find(l => l.id === 'qun_lubu'), used: false }; const pv = tipSnap(s2), lv = { type: 'leader', arg: 'front' }; apply(s2, 1, lv); assert.equal(s2.players[0].board.front.length, 0); assert.equal(nextTip(T, new Set(), 'after', { s: s2, prev: pv, p: 1, mv: lv }), null);
});
test('인연 발동 안내: 지도자를 더해 켜진 인연에도 뜬다', () => {
  const s = { round: 1, bonds: J('bonds.json'), history: [], players: [0, 1].map(idx => ({ idx, hand: [], leader: idx ? null : J('leaders.json').find(l => l.id === 'wei_caocao'), board: { front: [], ranged: [], tactic: [] } })) };
  const F = s.players[0].board.front; F.push(unit('조인', 901, 'front', 0)); const a = tipSnap(s).bonds; F.push(unit('조홍', 902, 'front', 1)); assert.deepEqual([a, tipSnap(s).bonds], [[], ['조씨·하후씨']]);
});

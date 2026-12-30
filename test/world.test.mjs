import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newGame, apply, legalMoves, formationsOf } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
import { worldSetup, worldWon, wildLeader, LOCALS, WLEAD, WLEADERS, WFORM, WHOLD } from '../src/world.js';
import { FORMATIONS } from '../src/engine.js';
const R = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), J = f => JSON.parse(R('data/' + f));
const C = new Function(['data', 'castle', 'war'].map(f => R(`castle/${f}.js`)).join('\n') + ';return{HEROES,BONDS,CASTLE,WAR}')();
const xbonds = C.BONDS.filter(z => z.x).map(z => ({ name: z.n, who: z.who, k: 2, bonus: 1 })), D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), bonds: [...J('bonds.json'), ...xbonds], xbonds };
const id = n => D.cards.find(c => c.name === n).id, side = (lord, nat, who, form = []) => ({ lord, nat, ids: who.map(id), rank: { 1: 2, 5: 1 }, form });
test('내정의 장수·군주·진형이 카드 게임과 맞음', () => {
  for (const h of C.HEROES) { const c = D.cards.find(x => x.id === h.id); assert.ok(c, h.n); assert.deepEqual([c.name, c.faction, c.troop, c.tier], [h.n, h.f, h.t, h.r]); }
  for (const l of [...Object.keys(C.WAR.LORD), '']) assert.ok([...D.leaders, ...WLEADERS].some(x => x.id === WLEAD[l]), l);
  assert.deepEqual(Object.keys(WFORM).sort(), Object.keys(C.CASTLE.FORM).sort()); for (const f of Object.values(WFORM)) assert.ok(FORMATIONS.some(x => x.id === f), f);
});
test('출진: 장수는 섬기는 나라 소속, 군주는 지도자, 병사는 진급한 만큼 강함', () => {
  const o = worldSetup({ kind: 'atk', lands: 5, me: side('유비', 'shu', ['유비', '관우', '장료']), foe: side('', 'qun', []) }, D, 3), d = o.decks[0];
  assert.equal(d.filter(c => c.type !== 'weather').length, 24); assert.ok(!d.some(c => c.name === '유비')); assert.equal(o.leaders[0].name, '유비'); assert.equal(o.leaders[1].name, '장각');
  assert.equal(d.find(c => c.name === '장료').faction, 'shu'); assert.ok(d.find(c => c.name === '장료').bond.includes('의리의 벗')); assert.equal(D.cards.find(c => c.name === '장료').faction, 'wei');
  assert.equal(d.find(c => c.soldier && c.troop === 1).power, 4); assert.equal(o.scn.hold, null); const s = newGame(o); assert.ok(s.players[0].hand.some(u => u.card.name === '관우' || u.card.name === '장료'));
});
test('배우지 않은 진형은 쓸 수 없음', () => {
  const s = newGame(worldSetup({ kind: 'atk', lands: 5, me: side('유비', 'shu', ['관우'], ['eorin']), foe: side('조조', 'wei', ['장료']) }, D, 3)), has = p => new Set(formationsOf(s.players[p]).map(f => (f.f || f).id));
  assert.ok(has(0).has('eorin') && has(0).has('wonjin') && !has(0).has('hagik') && !has(0).has('six1')); assert.ok(!has(1).has('eorin'));
});
test('방어전: 끝까지 두면 결판이 나고 저장해도 같음', () => {
  for (let i = 0; i < 3; i++) { const spec = { kind: 'def', lands: 12, me: side('유비', 'shu', ['관우', '장비']), foe: side('마등', 'qun', ['마초', '한수']) }; let s = newGame(worldSetup(spec, D, i)); s.auto = [true, true]; assert.equal(s.scn.hold, WHOLD);
    let g = 0; while (s.phase !== 'over' && g++ < 600) { s = JSON.parse(JSON.stringify(s)); apply(s, s.turn, chooseMove(s, s.turn)); } assert.equal(s.phase, 'over'); assert.equal(typeof worldWon(spec, s), 'boolean'); }
});
test('주인 없는 땅: 재야 장수가 자기 스킬을 쓰는 지도자로 나오고, 네 도시는 지역 세력이 지휘함', () => {
  const s = C.CASTLE.fresh(0), V = C.WAR.make(C.HEROES, C.BONDS, C.CASTLE, C.CASTLE), w = V.fresh('유비'); assert.ok(s);
  const free = Object.keys(C.WAR.CITY).filter(c => !w.own[c]), names = Object.fromEntries(free.map(c => [c, V.chief(w, c).n]));
  assert.deepEqual([names.북해, names.양평, names.무릉, names.계양, names.진양, names.장사], ['관해', '가비능', '목록대왕', '엄백호', '장료', '황충']); assert.equal(V.chief(w, '성도'), null);
  for (const c of free) { const spec = { kind: 'atk', lands: 3, me: side('유비', 'shu', ['관우', '장비', '조운']), foe: { ...side('', 'qun', []), rank: {}, lead: V.chief(w, c).id } }, o = worldSetup(spec, D, 5);
    assert.equal(o.leaders[1].name, names[c]); assert.ok(!o.decks[1].some(x => x.name === names[c])); }
  for (const h of V.wild(w, '한중')) { w.at[h.id] = '신야'; } assert.equal(V.chief(w, '한중').n, '관해');
});
test('재야 지도자의 스킬: 빈 땅의 지도자마다 끝까지 싸울 수 있고, 표에 있는 스킬은 그대로 씀', () => {
  const lead = n => wildLeader(D.cards.find(c => c.name === n)).as; assert.deepEqual(['장료', '태사자', '위연', '감녕', '여몽', '황충', '황개', '마량', '보즐', '한당', '유봉'].map(lead), ['sk_hefei', 'sk_arrow', 'sk_ambush', 'sk_night', 'sk_baiyi', 'sk_dingjun', 'sk_goyuk', 'sk_pagi', 'sk_ironwall', 'shu_zhuge', 'shu_zhuge']);
  const used = {}; for (const [i, L] of [...['장료', '태사자', '위연', '감녕', '여몽', '황충', '황개', '마량', '보즐', '한당'].map(id), ...LOCALS.map(l => l.name)].entries()) for (let k = 0; k < 3; k++) {
    const s = newGame(worldSetup({ kind: 'atk', lands: 3, me: side('유비', 'shu', ['관우', '장비', '조운']), foe: { ...side('', 'qun', []), rank: {}, lead: L } }, D, i * 9 + k)), as = s.players[1].leader.as; s.auto = [true, true];
    let g = 0; while (s.phase !== 'over' && g++ < 600) { const p = s.turn, was = p === 1 && !s.players[1].leader.used && legalMoves(s, 1).find(m => m.type === 'leader'), r = s.round, n = s.players[1].hand.length, ho = s.players[0].hand.length;
      if (!was) { apply(s, p, chooseMove(s, p)); continue; } apply(s, 1, was); used[as] = 1; if (s.round !== r) continue;
      if (as === 'sk_baiyi') assert.equal(s.players[1].hand.length, n + 1); if (as === 'sk_pagi') assert.equal(s.players[0].hand.length, ho - 1); if (as === 'sk_dingjun') assert.equal(s.bonusWhy[1].지도자, 4); if (as === 'sk_tiger') assert.equal(s.players[1].summon[0].name, '호랑이'); if (as === 'sk_goyuk') assert.equal(s.bonusWhy[1].지도자, -2); }
    assert.equal(s.phase, 'over'); }
  assert.equal(Object.keys(used).length, 14);
});
test('마을을 걷는 장수: 장수마다 자기만의 대사가 있음', () => {
  const t = R('castle/talk.js'), a = t.indexOf('HERO_SAY = ') + 11, say = new Function('return ' + t.slice(a, t.indexOf('};', a) + 1))(); assert.deepEqual(C.HEROES.filter(h => !say[h.n]).map(h => h.n), []);
  const all = Object.values(say).flatMap(s => s.split('|')); assert.equal(new Set(all).size, all.length);
});

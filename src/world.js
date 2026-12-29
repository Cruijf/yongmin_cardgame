// 천하 모드: 내정·천하 지도(castle/)에서 넘어온 출진·방어전을 카드 배틀 한 판으로 바꿈. 화면과 상관없는 순수 로직
import { DECK_N, soldierFill, weatherOf } from './deck.js';
/** 군주 → 지도자. 군주마다 하나씩이고, 주인 없는 땅은 재야 장수나 지역 세력이 지휘함(옛 저장은 장각) */
export const WLEAD = { 조조: 'wei_caocao', 유비: 'shu_liubei', 손권: 'wu_sunquan', 원소: 'qun_yuanshao', 동탁: 'qun_dongzhuo', 여포: 'qun_lubu', 맹획: 'qun_menghuo', 공손찬: 'scn_gongsunzan', 마등: 'w_mateng', 유표: 'scn_liubiao', 원술: 'scn_yuanshu', 장수: 'scn_zhangxiu', '': 'qun_zhangjiao' };
/** 천하에만 나오는 지도자(카드 게임의 다른 모드에는 없음) */
export const WLEADERS = [{ id: 'w_mateng', name: '마등', faction: 'qun', arg: 'none', text: '이번 라운드 내 합계 +5', as: 'qun_yuanshao', scenarioOnly: true }];
/** 주인 없는 땅은 그곳 재야 장수가 지휘하고, 지도자 능력은 그 장수의 스킬. 표에 없는 장수는 일반 능력으로 */
const SKILL = {
  hefei: ['none', '합비 방어: 상대 장수 수만큼 이번 라운드 합계 상승 (최대 +4)'], arrow: ['target', '신사: 상대 전력 2 이하 일반 장수 1명 파괴'], ambush: ['target', '자오곡 기책: 상대 중열이나 후열 장수 1명 -4'],
  night: ['none', '백기야습: 지고 있을 때 상대 장수 전체 -1'], baiyi: ['none', '백의도강: 상대 손패 3장 공개, 1장 뽑기'], dingjun: ['none', '노장의 일격: 상대 필드에 영웅(S급)이 있으면 이번 라운드 합계 +4'],
  goyuk: ['none', '고육지계: 이번 라운드 내 합계 -2, 앞에 나온 상대 장수 모두 -1'], pagi: ['none', '파기: 상대 손패 1장을 버리게 함'], ironwall: ['none', '면역: 이번 라운드 내 장수 모두 날씨를 받지 않음'] };
/** 지역 세력의 우두머리. 등용할 수 없는 지도자 전용. face는 assets/portraits의 초상화(장수 카드는 없음) */
export const LOCALS = [
  { id: 'w_guanhai', name: '관해', arg: 'none', text: '황건적: 이번 라운드 내 합계 +5', as: 'qun_yuanshao', face: 'qun_201' },
  { id: 'w_kebineng', name: '가비능', arg: 'none', text: '유목민: 내 필드 기병 1장마다 이번 라운드 합계 +2 (최대 +6)', as: 'sk_cavalry', face: 'qun_204' },
  { id: 'w_mulu', name: '목록대왕', arg: 'none', text: '남만: 이번 라운드 내 쪽에 야수(코끼리 5) 소환', as: 'qun_menghuo', face: 'qun_203' },
  { id: 'w_yanbaihu', name: '엄백호', arg: 'none', text: '산월: 이번 라운드 내 쪽에 야수(호랑이 4) 소환', as: 'sk_tiger', face: 'qun_202' }].map(l => ({ ...l, faction: 'qun', scenarioOnly: true }));
export function wildLeader(c) {
  const k = [c.sk, ...(c.kw || []), c.ability?.key].find(x => SKILL[x]), [arg, text] = SKILL[k] || ['target', '선제공격: 상대 장수 1명 -3, 전력이 3 이하면 파괴 (S급은 파괴 불가)'];
  return { id: 'w_' + c.id, name: c.name, faction: c.faction, arg, text, as: k ? 'sk_' + k : 'shu_zhuge', scenarioOnly: true };
}
/** 배워야 쓰는 진형: 내정의 진형 이름 → 카드 배틀의 진형. 여기 없는 진형은 처음부터 씀 */
export const WFORM = { eorin: 'eorin', hagik: 'hagik', bongsi: 'bongsi', eonwol: 'eonwol', palmun: 'palmun', t1: 'six1', t2: 'six2', t3: 'six3', t4: 'six4', t5: 'six5', t6: 'six6' };
export const WHOLD = 14;   // 방어전 점수차 한도
export const WMUST = 4;    // 첫 손패에 꼭 들어오는 장수 수(데려간 장수의 절반, 많아도 이만큼)
export const worldAi = n => (n >= 25 ? 2 : n >= 12 ? 1 : 0); // 내 땅 수 → 적 AI 단계(SCN_AI)
const TIER = { S: 0, A: 1, B: 2 };
/** 한쪽 군대. side = { lord, nat, ids: 장수 id, rank: {병종: 0~2}, form: 배운 진형 이름, lead: 지휘하는 재야 장수의 id나 지역 세력 우두머리의 이름 } → { deck, leader, must } */
export function worldArmy(side, { cards, soldiers, weather, leaders, xbonds = [] }) {
  const heroes = side.ids.map(id => cards.find(c => c.id === id)).filter(c => c && c.name !== side.lord && c.id !== side.lead).sort((a, b) => TIER[a.tier] - TIER[b.tier] || b.power - a.power).slice(0, DECK_N)
    .map(c => ({ ...c, faction: side.nat, bond: [...(c.bond || []), ...xbonds.filter(z => z.who.includes(c.name)).map(z => z.name)] })); // 거느린 장수는 그 나라 소속으로 싸움
  const boss = side.lead && cards.find(c => c.id === side.lead), men = soldierFill(soldiers, side.nat, DECK_N - heroes.length, heroes).map(c => ({ ...c, power: c.power + (side.rank?.[c.troop] || 0) }));
  return { deck: [...heroes, ...men, ...weatherOf(weather, side.nat)], leader: boss ? wildLeader(boss) : LOCALS.find(l => l.name === side.lead) || [...leaders, ...WLEADERS].find(l => l.id === WLEAD[side.lord || '']), must: heroes.slice(0, Math.min(WMUST, Math.ceil(heroes.length / 2))).map(c => c.name) };
}
/** newGame 옵션. data.bonds에는 나라를 넘는 인연까지, data.xbonds에는 그것만. spec = { kind: 'atk'|'def', to, lands, me, foe } (me·foe는 worldArmy의 side). 플레이어는 0번 */
export function worldSetup(spec, data, seed = 1) {
  const A = worldArmy(spec.me, data), B = worldArmy(spec.foe, data), lock = s => Object.keys(WFORM).filter(k => !s.form.includes(k)).map(k => WFORM[k]);
  return { decks: [A.deck, B.deck], factions: [spec.me.nat, spec.foe.nat], leaders: [A.leader, B.leader], bonds: data.bonds, seed, grid: true,
    scn: { must: [A.must, B.must], lock: [lock(spec.me), lock(spec.foe)], hold: spec.kind === 'def' ? WHOLD : null } };
}
/** 이겼는지. 방어전은 점수차 한도 안에서 끝까지 버티면 이긴 것 */
export const worldWon = (spec, s) => s.winner === 0 || (spec.kind === 'def' && s.phase === 'over' && !s.holdFail);

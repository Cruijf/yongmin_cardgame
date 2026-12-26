// 시나리오 모드: 국가별 역사 전투. 그 시대에 활동한 장수만 출전(cards.json의 years), 적은 역사 명단으로 고정.
import { DECK_N, COST, costOf, soldierFill, weatherOf, RULES } from './deck.js';
export const SCN_AI = [[0, 0], [4, 4], [8, 5], [14, 5], [22, 6]]; // 단계별 탐색 AI [롤아웃, 후보 수] (연승 모드 AILV와 같은 표)
export const MIN_HEROES = 0; // 0 = 임시 참전 없음(장수가 모자라면 병사로 채움)
export const SCN_NATIONS = ['wei', 'shu', 'wu', 'qun'];
export const inEra = (c, [a, b]) => !!(c.years && c.years.length === 2 && c.years[0] <= b && a <= c.years[1]);
const byName = (cards, n) => cards.find(c => c.name === n);
const leaderName = (leaders, id) => leaders.find(l => l.id === id)?.name || '';

/** 내 덱: 보유 장수 중 그 시대 장수 + 필수·지원 장수(무료) + 병사. owned: 보유 장수 카드 배열 */
export function scnAllyDeck(sc, { owned, cards, soldiers, weather, leaders, cap = 60 }) {
  const ln = leaderName(leaders, sc.leader), foe = new Set(sc.enemy.cards);
  const forced = [...new Set([...(sc.ally.must || []), ...(sc.ally.support || [])])].filter(n => n !== ln).map(n => byName(cards, n)).filter(Boolean);
  const fn = new Set(forced.map(c => c.name));
  const pool = owned.filter(c => c.faction === sc.nation && !c.soldier && inEra(c, sc.years) && !foe.has(c.name) && c.name !== ln && !fn.has(c.name))
    .sort((a, b) => b.power - a.power || (b.bond?.length || 0) - (a.bond?.length || 0) || a.id.localeCompare(b.id));
  // 보관함이 빈약하면 그 시대 A·B급 장수를 임시 참전시켜 장수 8명을 맞춤(S급은 제외)
  const have = new Set(pool.map(c => c.id)), temp = cards.filter(c => c.faction === sc.nation && c.tier !== 'S' && inEra(c, sc.years) && !have.has(c.id) && !foe.has(c.name) && c.name !== ln && !fn.has(c.name))
    .sort((a, b) => b.power - a.power || a.id.localeCompare(b.id)).slice(0, Math.max(0, MIN_HEROES - forced.length - pool.length));
  pool.push(...temp);
  const out = [...forced]; let cost = 0, s = forced.filter(c => c.tier === 'S').length;
  for (const c of pool) {
    if (out.length >= DECK_N) break;
    if (cost + costOf(c) + (DECK_N - out.length - 1) * COST.T > cap) continue;
    if (c.tier === 'S' && s >= RULES.maxS) continue;
    out.push(c); cost += costOf(c); if (c.tier === 'S') s++;
  }
  const units = [...out, ...soldierFill(soldiers, sc.nation, DECK_N - out.length, out)];
  const wx = [...weatherOf(weather, sc.nation), ...(sc.ally.weather || []).map(id => weather.find(w => w.id === id))].filter(Boolean);
  return units.map(c => (sc.ally.boost?.[c.name] ? { ...c, power: c.power + sc.ally.boost[c.name] } : c)).concat(wx);
}
/** 적 덱: 역사 명단(지도자 본인 제외) + 적 진영 병사 + 적 진영 날씨 */
export function scnEnemyDeck(sc, { cards, soldiers, weather, leaders }) {
  const ln = leaderName(leaders, sc.enemy.leader);
  const heroes = sc.enemy.cards.filter(n => n !== ln).map(n => byName(cards, n)).filter(Boolean).slice(0, DECK_N);
  return [...heroes, ...soldierFill(soldiers, sc.enemy.faction, DECK_N - heroes.length, heroes), ...weatherOf(weather, sc.enemy.faction)];
}
/** newGame 옵션. 플레이어는 0번, 적은 1번 */
export function scnSetup(sc, data, seed = 1) {
  const L = id => data.leaders.find(l => l.id === id), r = sc.rules || {};
  return {
    decks: [scnAllyDeck(sc, data), scnEnemyDeck(sc, data)].map(d => (r.off?.includes('wx') ? d.filter(c => c.type !== 'weather') : d)), factions: [sc.nation, sc.enemy.faction], leaders: [L(sc.leader), L(sc.enemy.leader)], bonds: data.bonds, seed,
    grid: true, handicap: [0, sc.enemy.handicap || 0], boss: sc.enemy.boss ? { p: 1, rule: sc.enemy.boss } : null, lives: r.lives || 2,
    scn: { must: [sc.ally.must || [], []], handCut: r.handCut, reveal: r.reveal, wx: r.wx, off: r.off, foeOff: r.foeOff, hold: r.win === 'hold' ? r.margin : null },
  };
}
/** 결과 판정: clear(클리어 여부), reverse(역사 뒤집기 = 방어전 또는 reverse 전투에서 승리) */
export function scnResult(sc, s) {
  const hold = sc.rules?.win === 'hold', won = s.winner === 0;
  const clear = won || (hold && s.phase === 'over' && !s.holdFail);
  return { clear, won, reverse: won && (hold || !!sc.rules?.reverse), holdFail: !!s.holdFail };
}
/** 보상 계산: 첫 클리어 = 데이터 보상(+역사 뒤집기 50), 다시 클리어 = 공훈 5(+역사 뒤집기 처음이면 50) */
export const REVERSE_BONUS = 50, REPLAY_MERIT = 5;
export function scnReward(sc, res, prog) {
  const first = !(prog?.cleared >= sc.step), newRev = res.reverse && !(prog?.reversed || []).includes(sc.id);
  if (!res.clear) return null;
  const r = first ? { merit: sc.reward.merit, tickets: sc.reward.tickets || 0, leader: sc.reward.leader || null, card: sc.reward.card || null } : { merit: REPLAY_MERIT, tickets: 0, leader: null, card: null };
  if (newRev) r.merit += REVERSE_BONUS;
  return { ...r, first, reverse: newRev };
}
/** 해금: 위 → 촉 → 오 → 군웅 순서. 앞 국가의 시나리오를 모두 깨야 다음 국가가 열림 */
export function scnUnlocked(all, prog, nation) {
  const i = SCN_NATIONS.indexOf(nation); if (i <= 0) return true;
  const prev = SCN_NATIONS[i - 1];
  return (prog?.[prev]?.cleared || 0) >= all.filter(s => s.nation === prev).length;
}

/** 위로 공훈: 클리어 실패여도 한 라운드라도 이겼으면 약소하게 지급 */
export const CONSOLATION_MERIT = 3;
export const scnConsolation = s => (s.history.some(h => h.winner === 0) ? CONSOLATION_MERIT : 0);

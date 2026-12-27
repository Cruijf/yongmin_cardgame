// 튜토리얼(연습 전투): 정해진 손패·적의 수로 도는 한 판. 내용은 data/tutorial.json, 규칙은 엔진 그대로 쓴다
import { newGame, legalMoves } from './engine.js';

/** 연습 판 상태를 만든다. D = { cards, soldiers, weather, leaders }. 내가 선공이고 선공 보너스·카드 교체는 없음 */
export function tutGame(T, D) {
  const find = (f, n) => D.cards.find(c => c.faction === f && c.name === n) || D.soldiers.find(c => c.faction === f && c.name === n) || D.weather.find(c => c.name === n);
  const lists = [0, 1].map(p => [...T.hands[p], ...T.decks[p]]);
  const s = newGame({ decks: lists.map((l, p) => l.map(n => find(T.factions[p], n))), factions: T.factions, leaders: T.leaders.map(id => D.leaders.find(l => l.id === id)), seed: T.seed, grid: true, scn: { off: T.off } });
  s.players.forEach((P, p) => { // 섞인 손패·덱을 정해진 순서로 되돌림
    const all = [...P.hand, ...P.deck], take = n => all.splice(all.findIndex(u => u.card.name === n), 1)[0];
    P.hand = T.hands[p].map(take); P.deck = T.decks[p].map(take); P.mulligans = 0;
  });
  s.turn = s.first = 0; s.tempo = 0; s.bonus = [0, 0]; s.bonusWhy = null;
  return s;
}
const same = (s, p, want, mv) => {
  if (!want || want.type !== mv.type) return false; if (mv.type === 'pass') return true;
  const P = s.players[p], u = [...P.hand, ...Object.values(P.board).flat()].find(x => x.uid === mv.uid);
  return u?.card.name === want.name && (mv.type !== 'play' || want.row === mv.row && (want.col == null || want.col === mv.col));
};
/** 지금 단계(step)에서 받아 줄 내 수인지. do가 null인 단계는 자유, ui 단계(화면 둘러보기)는 아무 수도 받지 않음 */
export const tutOk = (s, step, mv) => !step?.ui && (!step?.do || same(s, 0, step.do, mv));
/** 단계가 시키는 내 수(강조 표시용). 자유 단계는 null */
export const tutMove = (s, step) => (step?.do ? legalMoves(s, 0).find(m => same(s, 0, step.do, m)) || null : null);
/** 적의 i번째 수(0부터). 준비된 수가 끝났거나 둘 수 없으면 null → 부르는 쪽에서 패스시킨다 */
export const tutFoe = (T, s, i) => (T.foe[i] ? legalMoves(s, 1).find(m => same(s, 1, T.foe[i], m)) || null : null);

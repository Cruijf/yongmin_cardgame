// 처음 만난 순간의 한 줄 안내. 문구·순서는 data/tips.json, 여기서는 뜨는 조건만 정한다(화면·저장은 부르는 쪽 몫)
import { units, score, combosOf, bondNeed, leaderState } from './engine.js';

const tipBonds = (s, p) => { // 켜진 인연 이름들(동료 인연 + 조합)
  const P = s.players[p], names = new Set(units(P).filter(u => (u.home ?? u.owner) === p && u.owner === p && !u.card.alien).map(u => u.card.name));
  return [...s.bonds.filter(z => z.who.filter(n => names.has(n)).length >= bondNeed(P.relics, z)).map(z => z.name), ...combosOf(P).filter(x => x.on).map(x => x.c.id)];
};
const tipCtr = P => Object.values(P.broken || {}).filter(x => x === 'counter').length;
/** 수를 두기 직전에 떠 두는 값. nextTip의 prev로 넘긴다 */
export const tipSnap = s => ({ round: s.round, mine: units(s.players[0]).map(u => u.uid), bonds: tipBonds(s, 0), ctr: s.players.map(tipCtr), cards: Object.fromEntries(s.players.flatMap(P => [...P.hand, ...units(P)]).map(u => [u.uid, u.card])) });

const TIP_AB = ['vanguard', 'firestrike'], TIP_LD = ['shu_zhuge', 'qun_dongzhuo', 'wu_zhouyu']; // '공격이 전력보다 크면 파괴' 규칙을 쓰는 능력들
const TIP_LEAD = 3; // 앞선 점수가 적 손패 1장당 이만큼이면 패스를 권함(복양 봇 53번 중 53번 그 라운드 승리)
const TIP_IF = {
  mull: () => true,
  edge: ({ s }) => s.round === 1 && s.handicap?.[1] < 0 && { n: s.handicap[1] },
  leader: ({ s }) => s.round === 1 && s.players[0].leader?.id === 'wei_caocao' && !leaderState(s, 0).why,
  passWin: ({ s }) => s.players[1].passed && score(s, 0) > score(s, 1),
  pass: ({ s }) => { const d = score(s, 0) - score(s, 1); return !s.players[1].passed && d >= 8 && d >= TIP_LEAD * s.players[1].hand.length; },
  round2: ({ s }) => s.round === 2,
  merc: ({ s }) => { const u = s.grid && s.players[0].hand.find(x => x.card.kw?.includes('yongbyeong')); return u && { uid: u.uid }; },
  foeLeader: ({ p, mv }) => p === 1 && mv.type === 'leader',
  lost: ({ s, prev, p, mv }) => { // 즉시 파괴(여포·조합 등)는 규칙이 달라 뺀다
    if (p !== 1) return false; const c = prev.cards[mv.uid], L = s.players[1].leader;
    if (!(mv.type === 'skill' && c?.tier === 'A' && TIP_AB.includes(c.ability?.key) || mv.type === 'leader' && TIP_LD.includes(L?.as || L?.id))) return false;
    const grave = new Set(s.players[0].grave.map(u => u.uid)); return prev.mine.some(id => grave.has(id));
  },
  bondOn: ({ s, prev }) => tipBonds(s, 0).some(x => !prev.bonds.includes(x)),
  ctrWin: ({ s, prev }) => tipCtr(s.players[1]) > prev.ctr[1],
  ctrLose: ({ s, prev }) => tipCtr(s.players[0]) > prev.ctr[0],
};
/** 지금 띄울 안내 하나 또는 null. T: tips.json, seen: 이미 본 id의 Set
 *  when: 'mull' 교체 창이 열릴 때 | 'turn' 내 차례가 시작될 때 | 'after' 수가 끝난 뒤(prev=tipSnap, p=둔 쪽, mv=둔 수)
 *  반환 { id, at, say, uid? }. say의 {n}은 채워져 있고 *별표*는 강조 */
export function nextTip(T, seen, when, { s, scn = null, prev = null, p = 0, mv = null }) {
  if (s.phase !== 'play' || when === 'turn' && s.turn !== 0 || when === 'after' && (!prev || !mv || prev.round !== s.round)) return null; // 라운드가 끝난 수는 필드가 비어 비교할 수 없음
  for (const t of T) {
    if (t.when !== when || seen.has(t.id) || t.scn && t.scn !== scn) continue;
    const r = TIP_IF[t.id]({ s, prev, p, mv }); if (!r) continue;
    return { id: t.id, at: t.at, say: t.say.replace('{n}', r.n ?? ''), ...(r.uid != null ? { uid: r.uid } : {}) };
  }
  return null;
}

// 규칙 기반 AI: 복제 상태에서 각 수의 점수차 변화를 평가한다.
import { legalMoves, apply, score } from './engine.js';
const diff = (s, p) => score(s, p) - score(s, 1 - p);
const cost = u => (u ? (u.card.power || 3) + (u.card.tier === 'S' ? 4 : u.card.tier === 'A' ? 1 : 0) : 0);

export function chooseMove(s, p, opt = {}) {
  const me = s.players[p], op = s.players[1 - p], moves = legalMoves(s, p);
  const base = diff(s, p), lead = base, margin = opt.margin ?? 6;
  const lastLife = me.lives === 1, oppLast = op.lives === 1;
  const scored = [];
  for (const m of moves) {
    if (m.type === 'pass') continue;
    const c = structuredClone(s);
    try { apply(c, p, m); } catch { continue; }
    if (c.round !== s.round || c.phase !== 'play') continue; // 라운드가 끝난 수는 제외(자동 패스)
    const u = m.type === 'play' ? me.hand.find(x => x.uid === m.uid) : null;
    scored.push({ m, gain: diff(c, p) - base, cost: m.type === 'leader' ? 6 : cost(u) });
  }
  const pass = { type: 'pass' };
  if (!scored.length) return pass;
  const need = op.passed ? -lead + 1 : 0; // 상대가 패스했으면 이길 만큼만
  if (op.passed) {
    if (lead > 0) return pass;
    const ok = scored.filter(x => x.gain >= need).sort((a, b) => a.cost - b.cost)[0];
    if (ok) return ok.m;
    const totalGain = scored.reduce((a, x) => a + Math.max(0, x.gain), 0);
    return (lastLife || totalGain >= need) ? scored.sort((a, b) => b.gain - a.gain)[0].m : pass; // 이길 수 없으면 카드 아끼기
  }
  if (lead > margin && me.hand.length <= op.hand.length + 1 && !(me.lives > 1 && op.hand.length > me.hand.length + 3)) return pass;
  if (lead > margin * 2) return pass;
  // 라운드 1에서 크게 밀리고 손패도 부족하면 포기해서 카드 아낌
  if (s.round === 1 && lead < -12 && me.hand.length <= op.hand.length && me.lives === 2 && !oppLast) return pass;
  const useful = scored.filter(x => x.gain > 0);
  if (!useful.length) return pass;
  const urgent = lead <= 0 || lastLife;
  if (urgent) return useful.sort((a, b) => (b.gain / (1 + b.cost * .35)) - (a.gain / (1 + a.cost * .35)))[0].m;
  return useful.sort((a, b) => a.cost - b.cost || b.gain - a.gain)[0].m; // 여유 있으면 약한 카드부터
}

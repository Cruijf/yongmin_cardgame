// 규칙 기반 AI: 복제 상태에서 각 수의 점수차 변화를 평가한다.
import { legalMoves, apply, margin } from './engine.js';
const diff = (s, p) => margin(s, p);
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
  const hold = s.scn?.hold != null && p === 1 ? s.scn.hold : 0; // 시나리오 방어전: 적은 점수차 한도를 넘겨야 이김
  const need = op.passed ? -lead + 1 + hold : 0; // 상대가 패스했으면 이길 만큼만
  if (op.passed) {
    if (lead > hold) return pass;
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

// ── 시뮬 탐색 AI(연승 모드): 후보 수마다 상대 손패를 무작위로 가정(결정화)하고 라운드 끝까지 빠른 정책으로 여러 번 돌려 승률이 높은 수를 고른다 ──
const aiShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function aiDeterminize(s, p) { // p가 모르는 정보(상대 손패·양쪽 덱 순서)를 무작위로 다시 섞는다
  const c = structuredClone(s), O = c.players[1 - p], pool = aiShuffle([...O.hand, ...O.deck]), n = O.hand.length;
  O.hand = pool.slice(0, n); O.deck = pool.slice(n); aiShuffle(c.players[p].deck); return c;
}
function aiFastMove(c, q) { // 롤아웃용 빠른 정책: 뒤지면 강한 카드, 앞서면 약한 카드, 크게 앞서면 패스
  const me = c.players[q], op = c.players[1 - q], mv = legalMoves(c, q), lead = margin(c, q);
  const plays = mv.filter(m => m.type === 'play');
  if (!plays.length || (op.passed && lead > (c.scn?.hold != null && q === 1 ? c.scn.hold : 0)) || (!op.passed && lead > 9 && me.hand.length <= op.hand.length + 1)) return { type: 'pass' };
  if (lead < 0 && Math.random() < .12) { const l = mv.find(m => m.type === 'leader'); if (l) return l; }
  const pw = new Map(); for (const m of plays) { const u = me.hand.find(x => x.uid === m.uid); pw.set(m.uid, u.card.type === 'weather' ? 4 : u.power); }
  const ids = [...pw.keys()].sort((a, b) => lead < 0 ? pw.get(b) - pw.get(a) : pw.get(a) - pw.get(b)), pick = ids[Math.random() < .25 ? Math.min(1, ids.length - 1) : 0];
  const opts = plays.filter(m => m.uid === pick); return opts[Math.floor(Math.random() * opts.length)];
}
export function chooseMoveSearch(s, p, { rollouts = 8, top = 5 } = {}) {
  const me = s.players[p], moves = legalMoves(s, p), base = margin(s, p), cand = new Map();
  for (const m of moves) {
    if (m.type === 'pass') continue;
    const c = structuredClone(s); try { apply(c, p, m); } catch { continue; }
    if (c.round !== s.round || c.phase !== 'play') continue;
    const g = margin(c, p) - base, key = m.type === 'leader' ? 'L' + (m.arg ?? '') : m.uid;
    if (!cand.has(key) || g > cand.get(key).g) cand.set(key, { m, g });
  }
  const list = [...cand.values()].sort((a, b) => b.g - a.g), pick = list.slice(0, top);
  const low = list.filter(x => x.g > 0).sort((a, b) => ((me.hand.find(h => h.uid === a.m.uid)?.power ?? 9) - (me.hand.find(h => h.uid === b.m.uid)?.power ?? 9)))[0];
  if (low && !pick.includes(low)) pick.push(low);
  const options = [{ m: { type: 'pass' } }, ...pick]; let best = null, bv = -1;
  for (const o of options) {
    let v = 0;
    for (let i = 0; i < rollouts; i++) { const c = aiDeterminize(s, p); try { apply(c, p, o.m); } catch { continue; } v += aiRollout(c, p, s.round); }
    v /= rollouts; if (v > bv) { bv = v; best = o.m; }
  }
  return best || { type: 'pass' };
}
function aiRollout(c, p, r0) {
  let k = 0; while (c.phase === 'play' && c.round === r0 && k++ < 80) { try { apply(c, c.turn, aiFastMove(c, c.turn)); } catch { break; } }
  const h = c.history[c.history.length - 1]; if (!h || h.round !== r0) return .5;
  let w = h.winner === p ? 1 : h.winner < 0 || h.winner == null ? .5 : 0;
  if (c.scn?.hold != null) w = c.holdFail ? (p === 1 ? 1 : 0) : p === 1 && h.winner === 1 ? .55 : w; // 방어전: 한도를 넘겨야 진짜 승리
  return w + .03 * (c.players[p].hand.length - c.players[1 - p].hand.length) + .003 * Math.max(-20, Math.min(20, h.scores[p] - h.scores[1 - p]));
}

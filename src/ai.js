// 규칙 기반 AI: 복제 상태에서 각 수의 점수차 변화를 평가한다.
import { legalMoves, apply, margin, score, leaderState, unitPower } from './engine.js';
const diff = (s, p) => margin(s, p);
/** 둘 만한 수: 여포가 지거나 비기는 일기토는 뺀다 */
const aiMoves = (s, p) => legalMoves(s, p).filter(m => {
  if (m.type !== 'skill' || m.target == null) return true;
  const at = (q, id) => Object.values(s.players[q].board).flat().find(x => x.uid === id), u = at(p, m.uid), t = at(1 - p, m.target);
  return u?.card.sk !== 'bijang' || !t || unitPower(s, p, u) > unitPower(s, 1 - p, t);
});
const waitOf = moves => moves.find(m => m.type === 'wait'); // 할 수 있는 일이 없어 차례만 넘길 수 있는 상황. 패스보다 늘 낫다
/** 쓰는 때가 이를수록 이득인 지도자(손권: 다음 라운드부터 매번 1장)는 쓸 수 있으면 바로 쓴다 */
const openLead = (s, p, moves) => (s.players[p].leader?.id === 'wu_sunquan' ? moves.find(m => m.type === 'leader') : null);
const cost = u => (u ? (u.card.power || 3) + (u.card.tier === 'S' ? 4 : u.card.tier === 'A' ? 1 : 0) : 0);

// 점수에 바로 안 잡히는 발동 효과의 값어치: 내 손패 +, 상대 손패 -, 상대 지도자 봉인, 상대 차례 건너뜀, 손패 공개
const known = P => P.revealed.length;
function sideValue(s, c, p) {
  const a = s.players[p], b = c.players[p], x = s.players[1 - p], y = c.players[1 - p];
  return 3 * (b.hand.length - a.hand.length) + 3 * (x.hand.length - y.hand.length) + (x.leader && !x.leader.used && y.leader.used ? 4 : 0)
    + (c.turn === p && !y.passed && !s.players[1 - p].passed ? 1 : 0) + .3 * Math.max(0, known(b) - known(a));
}
// 적(1번)이 방어전에서 넘겨야 하는 점수차. 방어전이 아니면 0
const holdOf = (s, p) => (s.scn?.hold != null && p === 1 ? s.scn.hold : 0);
// 지면 끝나는 라운드(방어전의 적은 이겨도 끝나는 라운드 포함). 다음 라운드가 없으니 손패를 아낄 이유가 없다
const isFinal = (s, p) => s.players[p].lives === 1 || (holdOf(s, p) > 0 && s.players[1 - p].lives === 1);
// 수를 둔 뒤의 점수차. 그 수로 라운드가 끝났으면(마지막 카드 → 자동 패스) 정산된 점수로 잰다
const leadAfter = (s, c, p) => { const h = c.history[s.history.length]; return h ? h.scores[p] - h.scores[1 - p] : score(c, p) - score(c, 1 - p); };
export function chooseMove(s, p, opt = {}) {
  const me = s.players[p], op = s.players[1 - p], moves = aiMoves(s, p);
  if (waitOf(moves)) return waitOf(moves);
  if (openLead(s, p, moves)) return openLead(s, p, moves);
  const base = diff(s, p), lead = s.grid ? score(s, p) - score(s, 1 - p) : base, margin = opt.margin ?? 6;
  const hold = holdOf(s, p), final = isFinal(s, p), oppLast = op.lives === 1;
  // 관우: 한 판에 한 번이라 줄에 장수가 모일 때까지 아낀다(마지막 라운드거나 상대가 패스했으면 바로)
  const early = m => m.type === 'leader' && me.leader.id === 'shu_guanyu' && !final && !op.passed && (leaderState(s, p).hits[m.arg]?.length || 0) < 2;
  const scored = [];
  for (const m of moves) {
    if (m.type === 'pass' || early(m)) continue;
    const c = structuredClone(s);
    if (m.type === 'leader') c.seed += 7919; // 무작위 능력(유비)의 실제 결과를 미리 보지 않게
    try { apply(c, p, m); } catch { continue; }
    const ended = c.history.length > s.history.length, real = leadAfter(s, c, p) - (score(s, p) - score(s, 1 - p));
    const u = m.type === 'play' ? me.hand.find(x => x.uid === m.uid) : null;
    const side = (m.type === 'skill' || m.type === 'leader') && !ended ? sideValue(s, c, p) : m.foe && !ended ? sideValue(s, c, p) + 3 : 0; // 용병을 상대 필드에 내면 낸 카드만큼 새로 뽑음
    scored.push({ m, side, real, gain: (ended ? real : diff(c, p) - base) + side, cost: m.type === 'leader' ? 6 : m.type === 'skill' ? 0 : cost(u) });
  }
  if (!scored.length) return { type: 'pass' };
  // 패스하기 전에 손해 없는 발동(드로우·손패 견제 등)이 남아 있으면 먼저 쓴다
  const free = scored.filter(x => x.side >= 1 && !x.m.foe && (!op.passed || lead + x.real > hold || lead <= 0)).sort((a, b) => b.gain - a.gain)[0];
  const pass = free ? free.m : { type: 'pass' };
  const need = op.passed ? -lead + 1 + hold : 0; // 상대가 패스했으면 이길 만큼만
  if (op.passed) {
    if (lead > hold) return pass;
    const ok = scored.filter(x => (s.grid ? x.real : x.gain) >= need).sort((a, b) => a.cost - b.cost)[0];
    if (ok) return ok.m;
    const totalGain = scored.reduce((a, x) => a + Math.max(0, x.gain), 0);
    return (final || totalGain >= need) ? scored.sort((a, b) => b.gain - a.gain)[0].m : pass; // 이길 수 없으면 카드 아끼기
  }
  if (final) { // 마지막 라운드: 상대가 아직 낼 수 있으면 앞서고 있어도 손해 없는 수를 끝까지 낸다
    const good = scored.filter(x => x.gain > 0 || x.real >= 0);
    if (!good.length) return lead > hold ? pass : scored.sort((a, b) => b.gain - a.gain)[0].m;
    return good.sort((a, b) => (b.gain / (1 + b.cost * .35)) - (a.gain / (1 + a.cost * .35)))[0].m;
  }
  if (lead > margin && me.hand.length <= op.hand.length + 1 && !(me.lives > 1 && op.hand.length > me.hand.length + 3)) return pass;
  if (lead > margin * 2) return pass;
  // 라운드 1에서 크게 밀리고 손패도 부족하면 포기해서 카드 아낌
  if (s.round === 1 && lead < -12 && me.hand.length <= op.hand.length && me.lives === 2 && !oppLast && !scored.some(x => x.m.type === 'skill' && lead + x.gain >= -12)) return pass; // 카드를 쓰지 않는 발동으로 따라붙을 수 있으면 포기하지 않는다
  const useful = scored.filter(x => x.gain > (x.m.type === 'skill' ? .5 : 0));
  if (!useful.length) return pass;
  if (lead <= 0) return useful.sort((a, b) => (b.gain / (1 + b.cost * .35)) - (a.gain / (1 + a.cost * .35)))[0].m;
  return useful.sort((a, b) => a.cost - b.cost || b.gain - a.gain)[0].m; // 여유 있으면 약한 카드부터
}

// ── 시뮬 탐색 AI(연승 모드): 후보 수마다 상대 손패를 무작위로 가정(결정화)하고 라운드 끝까지 빠른 정책으로 여러 번 돌려 승률이 높은 수를 고른다 ──
const aiShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function aiDeterminize(s, p) { // p가 모르는 정보(상대 손패·양쪽 덱 순서)를 무작위로 다시 섞는다
  const c = structuredClone(s), O = c.players[1 - p], pool = aiShuffle([...O.hand, ...O.deck]), n = O.hand.length;
  O.hand = pool.slice(0, n); O.deck = pool.slice(n); aiShuffle(c.players[p].deck); return c;
}
function aiFastMove(c, q) { // 롤아웃용 빠른 정책: 뒤지면 강한 카드, 앞서면 약한 카드, 크게 앞서면 패스
  const me = c.players[q], op = c.players[1 - q], mv = aiMoves(c, q), lead = c.grid ? score(c, q) - score(c, 1 - q) : margin(c, q);
  if (waitOf(mv)) return waitOf(mv);
  if (openLead(c, q, mv)) return openLead(c, q, mv);
  const plays = mv.filter(m => m.type === 'play');
  const skills = mv.filter(m => m.type === 'skill');
  if (skills.length && Math.random() < (plays.length ? .4 : .8) && !(op.passed && lead > 0)) return skills[Math.floor(Math.random() * skills.length)];
  if (!plays.length || (op.passed && lead > (c.scn?.hold != null && q === 1 ? c.scn.hold : 0)) || (!op.passed && !isFinal(c, q) && lead > 9 && me.hand.length <= op.hand.length + 1)) return { type: 'pass' };
  if (lead < 0 && Math.random() < .12) { const l = mv.find(m => m.type === 'leader'); if (l) return l; }
  const pw = new Map(); for (const m of plays) { const u = me.hand.find(x => x.uid === m.uid); pw.set(m.uid, u.card.type === 'weather' ? 4 : u.power); }
  const ids = [...pw.keys()].sort((a, b) => lead < 0 ? pw.get(b) - pw.get(a) : pw.get(a) - pw.get(b)), pick = ids[Math.random() < .25 ? Math.min(1, ids.length - 1) : 0];
  const opts = plays.filter(m => m.uid === pick); return opts[Math.floor(Math.random() * opts.length)];
}
export function chooseMoveSearch(s, p, { rollouts = 8, top = 5 } = {}) {
  const me = s.players[p], moves = aiMoves(s, p), base = margin(s, p), cand = new Map(), op = s.players[1 - p], lead = score(s, p) - score(s, 1 - p), final = isFinal(s, p);
  if (final && op.passed && lead > holdOf(s, p)) return { type: 'pass' }; // 이미 이긴 마지막 라운드
  if (waitOf(moves)) return waitOf(moves);
  if (openLead(s, p, moves)) return openLead(s, p, moves);
  for (const m of moves) {
    if (m.type === 'pass') continue;
    const c = structuredClone(s); if (m.type === 'leader') c.seed += 7919; try { apply(c, p, m); } catch { continue; }
    const ended = c.history.length > s.history.length, real = leadAfter(s, c, p) - lead;
    const g = ended ? real : margin(c, p) - base + (m.type === 'skill' || m.type === 'leader' ? sideValue(s, c, p) : 0), key = m.type === 'leader' ? 'L' + (m.arg ?? '') : m.type === 'skill' ? 'S' + m.uid : m.uid;
    if (!cand.has(key) || g > cand.get(key).g) cand.set(key, { m, g, real });
  }
  const list = [...cand.values()].sort((a, b) => b.g - a.g), pick = list.slice(0, top);
  const low = list.filter(x => x.g > 0 && x.m.type === 'play').sort((a, b) => ((me.hand.find(h => h.uid === a.m.uid)?.power ?? 9) - (me.hand.find(h => h.uid === b.m.uid)?.power ?? 9)))[0];
  if (low && !pick.includes(low)) pick.push(low);
  // 마지막 라운드에는 손해 없는 수가 있거나 뒤지고 있으면 패스를 후보에서 뺀다(상대가 패스했고 이미 앞선 경우는 위에서 끝남)
  const noPass = final && pick.length && (lead <= holdOf(s, p) || pick.some(x => x.g > 0 || x.real >= 0));
  const options = [...(noPass ? [] : [{ m: { type: 'pass' } }]), ...pick]; let best = null, bv = -1;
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
  const keep = c.phase === 'over' ? 0 : c.players[p].hand.length - c.players[1 - p].hand.length; // 판이 끝났으면 남긴 손패는 값어치가 없음
  return w + .03 * keep + .003 * Math.max(-20, Math.min(20, h.scores[p] - h.scores[1 - p]));
}

// ── 난이도 시험판(ui/lab)에서 고르는 적 실력 ──
/** 쉬움: 카드를 거의 아무렇게나 낸다. 크게 앞서거나 상대가 패스한 뒤 앞서면 패스 */
export function chooseMoveLoose(s, p, rnd = Math.random) {
  const plays = aiMoves(s, p).filter(m => m.type !== 'pass'), lead = score(s, p) - score(s, 1 - p);
  if (waitOf(plays)) return waitOf(plays);
  if (openLead(s, p, plays)) return openLead(s, p, plays);
  if (!plays.length || (s.players[1 - p].passed && lead > holdOf(s, p)) || lead > 15 + holdOf(s, p)) return { type: 'pass' };
  const ids = [...new Set(plays.filter(m => m.type === 'play').map(m => m.uid))], k = ids[Math.floor(rnd() * ids.length)];
  const o = k && rnd() < .85 ? plays.filter(m => m.uid === k) : plays; return o[Math.floor(rnd() * o.length)];
}
const aiCopy = o => { // 빠른 복제: 카드 정의는 바뀌지 않으므로 함께 쓴다
  if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(aiCopy);
  const r = {}; for (const k in o) r[k] = k === 'card' || k === 'bonds' || k === 'pool' ? o[k] : aiCopy(o[k]); return r;
};
/** 어려움: 좋아 보이는 수 몇 개를 판 끝까지 여러 번 두어 보고 가장 많이 이기는 수를 고른다. ms가 지나면 그때까지의 결과로 정한다 */
export function chooseMoveDeep(s, p, { rolls = 12, ms = 1200 } = {}) {
  const t0 = performance.now(), base = chooseMove(s, p), moves = aiMoves(s, p), me = s.players[p]; if (moves.length <= 1 || base.type === 'wait' || openLead(s, p, moves)) return base;
  const by = new Map(), lead = score(s, p) - score(s, 1 - p);
  for (const m of moves) {
    if (m.type === 'pass') continue; const c = aiCopy(s); if (m.type === 'leader') c.seed += 7919; try { apply(c, p, m); } catch { continue; }
    const g = leadAfter(s, c, p) - lead, k = m.type + (m.type === 'leader' ? JSON.stringify(m.arg ?? '') : m.uid); if (!by.has(k) || g > by.get(k).g) by.set(k, { m, g });
  }
  const list = [...by.values()].sort((a, b) => b.g - a.g), pw = x => me.hand.find(h => h.uid === x.m.uid)?.power ?? 99, low = list.filter(x => x.m.type === 'play' && x.g > 0).sort((a, b) => pw(a) - pw(b))[0];
  const seen = new Set(), cand = [base, ...list.slice(0, 4).map(x => x.m), { type: 'pass' }, ...(low ? [low.m] : [])].filter(m => { const k = JSON.stringify(m); return !seen.has(k) && seen.add(k); });
  if (cand.length < 2) return base;
  const v = cand.map(() => 0); let n = 0;
  for (; n < rolls && (n < Math.min(3, rolls) || performance.now() - t0 < ms); n++) {
    const d = aiDeterminize(s, p);
    cand.forEach((m, j) => { const c = aiCopy(d); c.seed = (c.seed || 0) + n * 31; try { apply(c, p, m); } catch { v[j] -= 9; return; }
      let k = 0; while (c.phase === 'play' && k++ < 200) { try { apply(c, c.turn, aiFastMove(c, c.turn)); } catch { try { apply(c, c.turn, { type: 'pass' }); } catch { break; } } }
      v[j] += c.winner === p ? 1 : c.winner === 1 - p ? 0 : .5; });
  }
  v[0] += .12 * n; // 뚜렷하게 낫지 않으면 기본 판단을 따름(운으로 앞선 수를 고르면 오히려 약해짐: .04일 때 44%, .12일 때 61%)
  return cand[v.indexOf(Math.max(...v))];
}

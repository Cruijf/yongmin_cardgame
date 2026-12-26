// 장수 조합 룰렛(마구마구식): 잔여 장수 카드 3~5장을 넣으면 재료 등급 구성에 따라 결과 등급(S/A/B) 확률이 정해짐.
// - S 1장 이상 포함: S가 높은 확률(54%~), S·A가 많을수록 올라감
// - A 포함(S 없음): A 이상이 높은 확률, S는 희박(1~5%)
// - B만: S는 아주아주 희박(0.3~0.5%)
export const COMBO_MIN = 3, COMBO_MAX = 5, COMBO_BOOST = { cost: 50 };
const r4 = x => Math.round(x * 10000) / 10000;

// tiers: 재료 등급 배열(['S','B','B'] 등). boost: 공훈 부스트(B 결과 확률의 절반을 A로 옮김)
export function comboOdds(tiers, boost = false) {
  const n = tiers.length; if (n < COMBO_MIN || n > COMBO_MAX) return null;
  const nS = tiers.filter(t => t === 'S').length, nA = tiers.filter(t => t === 'A').length, nB = n - nS - nA;
  let S, A;
  if (nS) { S = Math.min(.95, .50 + .15 * (nS - 1) + .05 * nA + .02 * nB); A = (1 - S) * .9; }
  else if (nA) { S = .01 * nA + .002 * nB; A = Math.min(.97 - S, .50 + .12 * nA + .03 * nB); }
  else { S = .003 + .001 * (n - 3); A = .12 + .06 * (n - 3); }
  let B = 1 - S - A;
  if (boost) { A += B / 2; B /= 2; }
  return { S: r4(S), A: r4(A), B: r4(1 - r4(S) - r4(A)) };
}

// 자동 채우기: A급 1장과 B급 2장이 기본. 이미 고른 재료는 두고 3장이 될 때까지 모자란 만큼만 더하며, 등급이 모자라면 있는 만큼만.
// 많이 겹친 카드부터, 같으면 전력이 낮은 카드부터. S급은 넣지 않음. left(id): 더 넣을 수 있는 잔여 장수 → 더할 카드 id 목록
export function comboFill(cards, picked, left) {
  const add = [], rest = c => left(c.id) - add.filter(x => x === c.id).length, tierOf = new Map(cards.map(c => [c.id, c.tier]));
  const put = t => { const c = cards.filter(c => c.tier === t && !c.soldier && rest(c) > 0).sort((a, b) => rest(b) - rest(a) || a.power - b.power)[0]; if (c) add.push(c.id); return !!c; };
  let room = COMBO_MIN - picked.length; const nB = picked.filter(id => tierOf.get(id) === 'B').length; if (room <= 0) return add;
  if (nB === picked.length && put('A')) room--; else if (nB === picked.length) room = Math.min(room, 2 - nB); // A급이 없으면 그 자리는 비워 둠
  while (room-- > 0 && put('B'));
  return add;
}

// 결과 등급 뽑기(rnd: 0~1 난수)
export function rollTier(odds, rnd = Math.random()) { return rnd < odds.S ? 'S' : rnd < odds.S + odds.A ? 'A' : 'B'; }

// 결과 장수 고르기: 재료 중 가장 많은 진영의 해당 등급(재료 제외), 미보유 장수 2배 가중. 없으면 전 진영.
export function majorFaction(mats) { const m = {}; mats.forEach(c => m[c.faction] = (m[c.faction] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]; }
export function pickResult(cards, mats, tier, own = {}, rnd = Math.random) {
  const fac = majorFaction(mats), used = new Set(mats.map(c => c.id));
  let pool = cards.filter(c => c.faction === fac && c.tier === tier && !used.has(c.id));
  if (!pool.length) pool = cards.filter(c => c.tier === tier && !used.has(c.id));
  const w = pool.map(c => own[c.id] ? 1 : 2), t = w.reduce((a, b) => a + b, 0); let r = rnd() * t, i = 0;
  while ((r -= w[i]) > 0 && i < pool.length - 1) i++;
  return pool[i];
}

// 확률표(대표 조합): 문서·화면 표시용
export function comboTable() {
  const rows = [['B', 'B', 'B'], ['A', 'B', 'B'], ['A', 'A', 'B'], ['A', 'A', 'A'], ['S', 'B', 'B'], ['S', 'A', 'B'], ['S', 'A', 'A'], ['S', 'S', 'B'], ['S', 'S', 'A'], ['S', 'S', 'S'],
    ['B', 'B', 'B', 'B', 'B'], ['A', 'A', 'A', 'A', 'A'], ['S', 'B', 'B', 'B', 'B'], ['S', 'A', 'A', 'A', 'A']];
  return rows.map(t => ({ mats: t.join(''), ...comboOdds(t) }));
}

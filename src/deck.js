// 덱 구성 규칙: 유닛 22장 이상, 특수(날씨) ≤3, S급 ≤4, 용병 ≤2, 의형제 ≤4, 진영 카드 ≥ 절반
export const RULES = { minUnits: 22, maxWeather: 3, maxS: 4, maxMerc: 2, maxBrother: 4 };
const kw = (c, k) => (c.kw || []).includes(k);

export function validateDeck(deck, faction) {
  const errs = [], units = deck.filter(c => c.type !== 'weather'), wx = deck.filter(c => c.type === 'weather');
  if (units.length < RULES.minUnits) errs.push(`유닛 ${units.length}장 (최소 ${RULES.minUnits})`);
  if (wx.length > RULES.maxWeather) errs.push(`날씨 ${wx.length}장 (최대 ${RULES.maxWeather})`);
  if (units.filter(c => c.tier === 'S').length > RULES.maxS) errs.push('S급 초과');
  if (units.filter(c => kw(c, 'yongbyeong')).length > RULES.maxMerc) errs.push('용병 초과');
  if (units.filter(c => kw(c, 'uihyeongje')).length > RULES.maxBrother) errs.push('의형제 초과');
  if (units.filter(c => c.faction === faction).length * 2 < units.length) errs.push('진영 카드가 절반 미만');
  return errs;
}

const STARTER_PIN = { wu: ['손견', '손책', '손권', '주유', '황개', '여몽'], qun: ['축융', '올돌골'] }; // 오: 손씨 혈연 + 강동 결속
const WX = { wei: ['w_fog', 'w_wind', 'w_rain'], shu: ['w_fog', 'w_wind', 'w_rain'], wu: ['w_fire', 'w_flood', 'w_wind'], qun: ['w_rain', 'w_fog', 'w_wind'] };
/** 진영 시작 덱 자동 구성(전력 상위 우선). cards: cards.json, weather: weather.json */
export function starterDeck(cards, weather, faction) {
  const own = cards.filter(c => c.faction === faction).sort((a, b) => b.power - a.power || b.bond.length - a.bond.length || a.id.localeCompare(b.id));
  const pin = (STARTER_PIN[faction] || []).map(n => own.find(c => c.name === n)).filter(Boolean); // 결속 중심 시작 덱
  own.sort((a, c) => pin.includes(c) - pin.includes(a));
  const out = []; let s = 0, m = 0, b = 0;
  for (const c of own) {
    if (out.length >= 24) break;
    if (c.tier === 'S' && s >= 4) continue;
    if (kw(c, 'yongbyeong') && m >= 2) continue;
    if (kw(c, 'uihyeongje') && b >= 4) continue;
    out.push(c); if (c.tier === 'S') s++; if (kw(c, 'yongbyeong')) m++; if (kw(c, 'uihyeongje')) b++;
  }
  for (const c of own) { if (out.length >= 24) break; if (!out.includes(c) && c.tier !== 'S' && !kw(c, 'yongbyeong') && !kw(c, 'uihyeongje')) out.push(c); }
  return [...out, ...WX[faction].map(id => weather.find(w => w.id === id))];
}

// ── 보관함·덱 코스트 (공훈 뽑기 모드) ──
// 덱은 유닛 24장 + 진영 날씨 3장(자동). 빈칸은 무료 병사로 채움. 등급별 코스트 합이 상한(cap)을 넘으면 안 됨.
export const DECK_N = 24;
export const COST = { S: 5, A: 3, B: 2, T: 1 };
export const costOf = c => COST[c.tier] ?? 1;
export const deckCost = ids => ids.reduce((a, c) => a + costOf(c), 0);
/** 병사로 빈칸 채우기: 진형 재료(보병·기병·궁노)가 고르게 되도록 가장 모자란 병종부터, 같은 병종 안에서는 전력 높은 순으로 돌아가며. have: 이미 넣은 장수 */
const MIX = { i: 11, c: 5, a: 8 }, clsOf = c => (c.troop === 1 ? 'c' : c.troop === 4 || c.troop === 6 ? 'a' : 'i');
export function soldierFill(soldiers, faction, n, have = []) {
  const own = soldiers.filter(c => c.faction === faction).sort((a, b) => b.power - a.power), cnt = { i: 0, c: 0, a: 0 }, at = { i: 0, c: 0, a: 0 }, out = [];
  have.forEach(c => cnt[clsOf(c)]++);
  while (out.length < n) {
    const k = Object.keys(MIX).sort((a, b) => cnt[a] / MIX[a] - cnt[b] / MIX[b])[0], pool = own.filter(c => clsOf(c) === k);
    out.push(pool[at[k]++ % pool.length]); cnt[k]++;
  }
  return out;
}
/** 시작 보관함: 진영 B급 전부 + 전력 낮은 A급 3장 + S급 1장(전력 가장 낮은 장수) */
export function starterKit(cards, faction) {
  const own = cards.filter(c => c.faction === faction), by = t => own.filter(c => c.tier === t);
  const A = by('A').sort((a, b) => a.power - b.power || a.id.localeCompare(b.id)).slice(0, 3);
  const S = by('S').sort((a, b) => a.power - b.power || b.bond.length - a.bond.length || a.id.localeCompare(b.id)).slice(0, 1);
  return [...by('B'), ...A, ...S];
}
/** 코스트 상한 안에서 덱 자동 편성(전력 높은 장수 우선, 남는 칸은 병사). pool: 쓸 수 있는 장수 카드 */
export function autoDeck(pool, soldiers, faction, cap, { exclude = '', jitter = 0, rnd = Math.random } = {}) {
  const cand = pool.filter(c => c.faction === faction && c.name !== exclude && !c.soldier)
    .map(c => ({ c, v: c.power + (c.bond?.length || 0) * .3 + (jitter ? rnd() * jitter : 0) })).sort((a, b) => b.v - a.v).map(x => x.c);
  const out = []; let cost = 0, s = 0, m = 0, b = 0;
  for (const c of cand) {
    if (out.length >= DECK_N) break;
    const after = cost + costOf(c) + (DECK_N - out.length - 1) * COST.T; // 남은 칸은 병사(1)로 채운다고 가정
    if (after > cap) continue;
    if (c.tier === 'S' && s >= RULES.maxS) continue;
    if (kw(c, 'yongbyeong') && m >= RULES.maxMerc) continue;
    if (kw(c, 'uihyeongje') && b >= RULES.maxBrother) continue;
    out.push(c); cost += costOf(c); if (c.tier === 'S') s++; if (kw(c, 'yongbyeong')) m++; if (kw(c, 'uihyeongje')) b++;
  }
  return [...out, ...soldierFill(soldiers, faction, DECK_N - out.length, out)];
}
/** 보관함 덱 검사: 24장, 코스트 상한, 같은 장수 1장(병사 제외), S·용병·의형제 제한 */
export function checkDeck(deck, cap) {
  const errs = [], heroes = deck.filter(c => !c.soldier), c = deckCost(deck);
  if (deck.length !== DECK_N) errs.push(`${deck.length}/${DECK_N}장`);
  if (c > cap) errs.push(`코스트 ${c}/${cap}`);
  if (new Set(heroes.map(x => x.id)).size !== heroes.length) errs.push('같은 장수 중복');
  if (heroes.filter(x => x.tier === 'S').length > RULES.maxS) errs.push(`S급 ${RULES.maxS}장 초과`);
  if (heroes.filter(x => kw(x, 'yongbyeong')).length > RULES.maxMerc) errs.push('용병 초과');
  if (heroes.filter(x => kw(x, 'uihyeongje')).length > RULES.maxBrother) errs.push('의형제 초과');
  return errs;
}
export const weatherOf = (weather, faction) => WX[faction].map(id => weather.find(w => w.id === id));

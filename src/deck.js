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

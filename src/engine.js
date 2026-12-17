// 규칙 엔진: UI 없는 순수 로직. 덱·지도자·생명은 외부 입력(런 모드 대비). 상태는 JSON 직렬화 가능.
import { EVENTS } from './events.js';
export const ROWS = ['front', 'ranged', 'tactic'];
// 삼국 전선 모드(lanes): 전선 3개, 전선당 최대 4장, 병종 상성(창>기병>궁·연노>검·극>창), 후위는 같은 전선 전위가 비어야 공격받음
export const LANES = 3, LANE_CAP = 4;
// 지형: 라운드마다 전선 3개에 평야·산지·관문이 하나씩 배정. 평야=기병, 산지=궁·연노, 관문=창·검·극 +2
export const TERRAINS = ['plain', 'mount', 'pass'], TERR_TROOPS = { plain: [1], mount: [4, 6], pass: [2, 3, 5] };
export const terrBonus = (t, troop) => (t && TERR_TROOPS[t].includes(troop) ? 2 : 0);
export const beats = (a, b) => (a === 5 && b === 1) || (a === 1 && (b === 4 || b === 6)) || ((a === 4 || a === 6) && (b === 2 || b === 3)) || ((a === 2 || a === 3) && b === 5);
export const HAND = 10, MULLIGAN = 2, LIVES = 2;
const WEATHER_ROW = { fire: 'tactic', flood: 'front', fog: 'ranged' };

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const inst = (c, uid, owner) => ({ uid, card: c, power: c.power || 0, row: null, owner });
const rollTerrain = (seed, round) => shuffle(TERRAINS, rng((seed * 7 + round * 131 + 5) >>> 0));
const hasKw = (u, k) => (u.card.kw || []).includes(k);

/** setup: { decks:[cards[],cards[]], factions:['shu','wei'], leaders:[leader|null,..], bonds, seed, lives } */
export function newGame({ decks, factions = [null, null], leaders = [null, null], bonds = [], seed = 1, lives = LIVES, lanes = false }) {
  const r = rng(seed); let n = 0;
  const players = decks.map((d, i) => {
    const deck = shuffle(d.map(c => inst(c, ++n, i)), r);
    return { faction: factions[i], leader: leaders[i] ? { ...leaders[i], used: false } : null, deck, hand: deck.splice(0, HAND), grave: [],
      board: { front: [], ranged: [], tactic: [] }, lives, passed: false, mulligans: MULLIGAN, sunquan: false, revealed: [], laneMode: !!lanes };
  });
  const s = { lanes: lanes ? LANES : 0, players, bonds, round: 1, turn: r() < .5 ? 0 : 1, phase: 'play', winner: null, history: [], uid: n,
    weather: { front: null, ranged: null, tactic: null }, bonus: [0, 0], noStay: [false, false], eventUsed: [{}, {}], seed: Math.floor(r() * 2 ** 31) };
  if (lanes) players.forEach(P => fairHand(P, r)); // 초반 불운 완화: 강한 카드 최소 보장
  s.terrain = lanes ? rollTerrain(s.seed, 1) : null;
  s.first = s.turn; s.bonus[s.first] = 3; // 선공 보정: 1라운드 합계 +3
  return s;
}

// 첫 손패 보정: A급 이상 4장·S급 1장 이상을 보장(덱에 있을 때). 가장 약한 일반 카드를 덱의 강한 카드와 교환
const strongU = u => u.card.tier === 'S' || u.card.tier === 'A';
function fairHand(P, r) {
  const swap = (pred) => {
    const di = P.deck.map((u, i) => [u, i]).filter(([u]) => pred(u)).map(([, i]) => i); if (!di.length) return false;
    const cand = P.hand.map((u, i) => [u, i]).filter(([u]) => !strongU(u)).sort((a, b) => (a[0].card.type === 'weather') - (b[0].card.type === 'weather') || a[0].power - b[0].power);
    if (!cand.length) return false;
    const [, hi] = cand[0], dj = di[Math.floor(r() * di.length)]; [P.hand[hi], P.deck[dj]] = [P.deck[dj], P.hand[hi]]; return true;
  };
  if (!P.hand.some(u => u.card.tier === 'S')) swap(u => u.card.tier === 'S');
  while (P.hand.filter(strongU).length < 4 && swap(strongU));
}
export function mulligan(s, p, uid) {
  const P = s.players[p];
  if (s.round !== 1 || P.mulligans <= 0) throw new Error('멀리건 불가');
  const i = P.hand.findIndex(u => u.uid === uid); if (i < 0) throw new Error('손패에 없음');
  P.deck.push(...P.hand.splice(i, 1)); P.hand.push(P.deck.shift()); P.mulligans--;
  return s;
}

const units = P => ROWS.flatMap(r => P.board[r]);
const draw = (P, n = 1) => { for (let i = 0; i < n && P.deck.length; i++) P.hand.push(P.deck.shift()); };
const SUN = ['손견', '손책', '손권'];
const bondBonus = (s, P, u) => {
  let b = 0;
  for (const z of s.bonds) if (u.card.bond && u.card.bond.includes(z.name) && units(P).filter(x => z.who.includes(x.card.name)).length >= z.k) b += z.bonus + (hasKw(u, 'chungui') ? 1 : 0) + (P.faction === 'wu' ? 1 : 0); // 오: 결속 보너스 +1
  if (P.faction === 'wu' && SUN.includes(u.card.name)) b += units(P).filter(x => x !== u && SUN.includes(x.card.name)).length; // 손씨 혈연: 손견·손책·손권 서로 +1씩
  return b;
};
// 날씨 영향: 일반 유닛만. 철벽 면역. 오(장강): 후열·책략열은 화공·수공 면역
function weatherHits(s, P, u) {
  const k = s.weather[u.row]; if (units(P).some(x => x.card.sk === 'taiping' || (x.card.sk === 'palgin' && u.row === 'tactic'))) return false;
  if (!k || u.card.immune || u.card.ability?.key === 'ironwall') return false;
  if (P.faction === 'wu' && u.row !== 'front' && (k === 'fire' || k === 'flood')) return false;
  return true;
}
export function unitPower(s, p, u) {
  const P = s.players[p], row = P.board[u.row];
  const bond = bondBonus(s, P, u);
  const en = s.lanes ? units(s.players[1 - p]).filter(x => x.lane === u.lane) : [], T0 = u.card.troop;
  const cUp = en.some(x => beats(T0, x.card.troop)) ? 2 : 0, cDn = !u.card.immune && en.some(x => beats(x.card.troop, T0)) ? 2 : 0; // 전선 상성
  const aura = cUp - cDn + (s.lanes && s.terrain ? terrBonus(s.terrain[u.lane], T0) : 0) + (u.row === 'front' && units(P).some(x => x.card.sk === 'yi') && units(P).some(x => x.card.name === '유비' || x.card.name === '장비') ? 1 : 0) // 관우 의리
    + (u.card.sk === 'hubal' && s.players[1 - p].passed ? 4 : 0) // 사마의 후발제인
    + (u.card.sk === 'twin' && units(P).some(x => x !== u && x.card.sk === 'twin') ? 3 : 0) // 안량·문추 쌍웅
    + (u.card.faction === 'wu' && units(P).some(x => x.card.sk === 'tiger') ? 1 : 0) // 손견 강동의 호랑이
    + (u.card.sk === 'baima' ? Math.min(4, 2 * units(P).filter(x => x !== u && x.card.troop === 1).length) : 0) // 공손찬 백마의종
    + (u.card.sk === 'xianzhen' && units(P).some(x => x.card.name === '여포') ? 4 : 0) // 고순 함진영
    + (u.card.sk === 'ally' ? Math.min(4, units(P).filter(x => x !== u && x.card.faction === 'qun').length) : 0) // 원소 연합
    + (u.card.sk === 'dingjun' && units(s.players[1 - p]).some(x => x.card.tier === 'S') ? 4 : 0); // 황충 노장
  if (u.card.immune) return u.power + bond + aura;
  if (weatherHits(s, P, u)) return 1;
  let v = u.power + bond + aura;
  v += row.filter(x => x !== u && x.card.ability?.key === 'morale').length;
  if (hasKw(u, 'jeongbyeong') && row.some(x => x !== u && (x.card.tier === 'A' || x.card.tier === 'S'))) v += 2;
  const O = s.players[1 - p], T = u.card.troop;
  if (T === 5 && !s.lanes && units(O).some(x => x.card.troop === 1)) v += 2; // 창병: 상대 기병 있으면 +2(전선 모드는 상성으로 대체)
  if (T === 3 && row.some(x => x !== u && x.card.troop === 3)) v += 1; // 검병: 방진(같은 열 다른 검병)
  if (P.faction === 'wei' && u.card.faction === 'wei' && row.filter(x => x.card.faction === 'wei').length >= 3) v += 1; // 위 군단
  if (P.faction === 'shu' && T === 4 && !s.lanes) v += 1; // 촉 제갈연노(전선 모드 제외)
  if (P.faction === 'wu' && u.row === 'tactic') v += 1; // 오 수전
  if (P.faction === 'qun' && T === 1) v += 1; // 군웅 경기병
  if (hasKw(u, 'yeonhwan') && row.filter(x => x.card.faction === 'wu').length >= 2) v += 2;
  return Math.max(1, v);
}
export const rowScore = (s, p, row) => s.players[p].board[row].reduce((a, u) => a + unitPower(s, p, u), 0);
export const score = (s, p) => ROWS.reduce((a, r) => a + rowScore(s, p, r), 0) + s.bonus[p];

const exposed = (Q, u) => !Q.laneMode || u.row === 'front' || !Q.board.front.some(x => x.lane === u.lane);
const normals = (P, row) => (row === 'any' ? units(P) : P.board[row]).filter(u => !u.card.immune);
const foes = (Q, row) => normals(Q, row).filter(u => exposed(Q, u));
const pickBy = (arr, how) => how === 'max' ? [...arr].sort((a, b) => b.power - a.power)[0] : [...arr].sort((a, b) => a.power - b.power)[0];
const kill = (P, u) => { P.board[u.row] = P.board[u.row].filter(x => x !== u); P.grave.push(u); };
const dmg = (P, u, n, byFire) => { if (!u) return; if (byFire && P.faction === 'wu' && u.row !== 'front') return; u.power = Math.max(1, u.power - n); };

function fireEvents(s, p, u) {
  const P = s.players[p], O = s.players[1 - p];
  for (const e of EVENTS) {
    if (e.owner !== P.faction || e.vs !== O.faction || s.eventUsed[p][e.id] || u.owner !== p || !e.when(u.card, u.row)) continue;
    s.eventUsed[p][e.id] = true;
    if (e.gain) s.bonus[p] += e.gain; // 사건 발동 시 아군 사기(합계 보너스)
    if (e.hit.stay) { s.noStay[1 - p] = true; continue; }
    const pool = foes(O, e.hit.row);
    if (e.hit.pick === 'all') pool.forEach(t => dmg(O, t, e.hit.n));
    else dmg(O, pickBy(pool, e.hit.pick), e.hit.n);
  }
}

function applyWeather(s, p, kind) {
  if (kind === 'clear') s.weather = { front: null, ranged: null, tactic: null };
  else if (kind === 'rain') s.players.forEach(P => { const t = pickBy(units(P).filter(x => !x.card.immune), 'max'); if (t) t.power = Math.max(1, t.power - 3); });
  else s.weather[WEATHER_ROW[kind]] = kind;
}

function onPlay(s, p, u) {
  const P = s.players[p], O = s.players[1 - p], c = u.card, row = u.row;
  const orow = row === 'tactic' ? 'front' : row;
  const behind = score(s, p) < score(s, 1 - p);
  const { key, val } = c.ability || {};
  if (key === 'desperate' && behind) u.power += Math.ceil(val);
  if (key === 'vanguard') dmg(O, pickBy(foes(O, orow), 'min'), Math.floor(val));
  if (key === 'firestrike') foes(O, orow).forEach(t => dmg(O, t, 1, true));
  if (key === 'breakthrough' && rowScore(s, 1 - p, orow) >= 10) { const t = pickBy(foes(O, orow), 'max'); if (t) kill(O, t); }
  const T = c.troop; // 병종 고유효과
  if (T === 1) dmg(O, pickBy([...foes(O, 'ranged'), ...foes(O, 'tactic')], 'min'), 1); // 기병 돌격: 상대 후방 최약 -1
  if (T === 2) dmg(O, pickBy(foes(O, 'front'), 'max'), 2); // 극병 파쇄: 상대 전열 최강 -2
  if (T === 4) dmg(O, pickBy(foes(O, 'any'), 'max'), 2); // 연노병 정밀사격: 상대 최강 1장 -2
  if (T === 6) [...foes(O, 'ranged'), ...foes(O, 'tactic')].forEach(t => dmg(O, t, 1, true)); // 궁병 일제사격: 상대 후방 전체 -1
  switch (c.sk) { // S급 고유 스킬
    case 'inden': { const i = P.grave.findIndex(x => x.card.tier === 'B' && x.owner === p); if (i >= 0) { const [r] = P.grave.splice(i, 1); r.row = r.card.row[0]; r.lane = u.lane; r.power = r.card.power; P.board[r.row].push(r); } break; }
    case 'roar': (s.skip ||= [false, false])[1 - p] = true; break;
    case 'palgin': draw(P); break;
    case 'tianxia': { const i = P.deck.findIndex(d => d.card.faction === 'wei' && d.card.type !== 'weather'); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'sinsan': { const top = P.deck.splice(0, 3).sort((a, b) => b.power - a.power); if (top.length) { P.hand.push(top.shift()); P.deck.push(...top); } break; }
    case 'dokssa': if (O.hand.length) O.grave.push(...O.hand.splice(Math.floor(rng(s.seed + u.uid)() * O.hand.length), 1)); break;
    case 'fireloop': applyWeather(s, p, 'fire'); break;
    case 'goyuk': u.power = Math.max(1, u.power - 4); foes(O, 'any').forEach(t => dmg(O, t, 1)); break;
    case 'bijang': if (behind) u.power += 3; break;
    case 'pogjeong': for (const Q of [P, O]) { const t = pickBy(normals(Q, 'any').filter(x => x !== u), 'min'); if (t) kill(Q, t); } break;
    case 'igan': { const t = pickBy(foes(O, 'any'), 'max'); if (t) { O.board[t.row] = O.board[t.row].filter(x => x !== t); t.owner = p; P.board[t.row].push(t); } break; }
    case 'huaxiong': dmg(O, pickBy(foes(O, 'front'), 'max'), 3); break;
    case 'chen': draw(P); if (O.hand.length) P.revealed.push(O.hand[0].uid); break;
    case 'first': if (units(P).length === 1) u.power += 3; break;
    case 'yinping': if (O.board.ranged.length <= 1) u.power += 3; break;
    case 'arrow': { const t = foes(O, 'any').find(x => x.power <= 2); if (t) kill(O, t); break; }
    case 'night': if (behind) foes(O, 'any').forEach(t => dmg(O, t, 1)); break;
    case 'hefei': u.power += Math.min(4, units(O).length); break;
    case 'baiyi': O.hand.slice(0, 3).forEach(x => P.revealed.push(x.uid)); draw(P); break;
    case 'berserk': u.power += Math.min(3, units(P).length - 1); break;
    case 'ward': P.board[row].forEach(x => { if (x !== u && !x.card.immune) x.power += 1; }); break;
    case 'duel': { const t = pickBy(foes(O, 'any'), 'max'); if (t) { if (u.power >= t.power) kill(O, t); else u.power = Math.max(1, u.power - 2); } break; }
    case 'prom': { const i = P.deck.findIndex(d => d.card.faction === 'wu' && d.card.type !== 'weather'); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'fireriver': if (units(O).reduce((a, x) => a + unitPower(s, 1 - p, x), 0) >= 15) dmg(O, pickBy(foes(O, 'any'), 'max'), 4); break;
    case 'supply': s.bonus[p] += 3; break;
    case 'recall': { let bi = -1; P.grave.forEach((x, i) => { if (x.owner === p && x.card.tier !== 'S' && x.card.type !== 'weather' && (bi < 0 || x.card.power > P.grave[bi].card.power)) bi = i; }); if (bi >= 0) { const [x] = P.grave.splice(bi, 1); x.row = null; x.power = x.card.power; P.hand.push(x); } break; }
    case 'swift': (s.skip ||= [false, false])[1 - p] = true; break;
    case 'fengchu': { const i = P.deck.findIndex(d => d.card.type !== 'weather' && d.card.row.includes('tactic')); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'seal': if (O.leader) O.leader.used = true; break;
    case 'ambush': if (O.board.tactic.length) dmg(O, pickBy(foes(O, 'tactic'), 'max'), 3); break;
    case 'taiping': { const rs = ROWS.map(r => [rowScore(s, 1 - p, r), r]).sort((a, b) => b[0] - a[0])[0][1]; applyWeather(s, p, { front: 'flood', ranged: 'fog', tactic: 'fire' }[rs]); break; }
  }
  if (hasKw(u, 'mojak') && O.hand.length) { const r = O.hand[Math.floor(rng(s.seed + u.uid)() * O.hand.length)]; P.revealed.push(r.uid); }
  if (hasKw(u, 'uihyeongje')) {
    const i = P.deck.findIndex(d => d.card.bond && d.card.bond.some(b => c.bond.includes(b)) && d.card.name !== c.name);
    if (i >= 0) P.hand.push(...P.deck.splice(i, 1));
  }
  fireEvents(s, p, u);
}

export const LEADER_ARGS = { hand: null, oprow: ROWS, myrow: ROWS, weather: ['fire', 'flood', 'fog'], none: [null] };
export function legalMoves(s, p) {
  if (s.phase !== 'play' || s.turn !== p) return [];
  const P = s.players[p], m = [{ type: 'pass' }];
  for (const u of P.hand) for (const row of u.card.row) {
    if (!s.lanes || u.card.type === 'weather') m.push({ type: 'play', uid: u.uid, row });
    else for (let lane = 0; lane < s.lanes; lane++) if (units(P).filter(x => x.lane === lane).length < LANE_CAP) m.push({ type: 'play', uid: u.uid, row, lane });
  }
  if (P.leader && !P.leader.used) {
    if (P.leader.arg === 'hand') P.hand.forEach(u => m.push({ type: 'leader', arg: u.uid }));
    else LEADER_ARGS[P.leader.arg].forEach(a => m.push({ type: 'leader', arg: a }));
  }
  return m;
}

function useLeader(s, p, arg) {
  const P = s.players[p], O = s.players[1 - p], L = P.leader;
  if (!L || L.used) throw new Error('지도자 사용 불가');
  L.used = true;
  switch (L.id) {
    case 'wei_caocao': { const i = P.hand.findIndex(u => u.uid === arg); if (i < 0) throw new Error('손패에 없음'); P.grave.push(...P.hand.splice(i, 1)); draw(P); break; }
    case 'wei_simayi': O.hand.slice(0, 3).forEach(u => P.revealed.push(u.uid)); break;
    case 'wei_guojia': { const top = P.deck.splice(0, 3); if (top.length) { P.hand.push(top.shift()); P.deck.push(...top); } break; }
    case 'shu_liubei': { const i = P.grave.findIndex(u => u.card.tier === 'B' && u.owner === p); if (i >= 0) { const [u] = P.grave.splice(i, 1); u.row = u.card.row[0]; u.power = u.card.power; P.board[u.row].push(u); } break; }
    case 'shu_zhuge': dmg(O, pickBy(foes(O, arg), 'max'), 3); break;
    case 'shu_guanyu': normals(P, arg).forEach(u => u.power += 1); break;
    case 'wu_zhouyu': foes(O, arg).forEach(t => dmg(O, t, 2, true)); break;
    case 'wu_sunquan': P.sunquan = true; break;
    case 'wu_luxun': if (units(O).reduce((a, u) => a + unitPower(s, 1 - p, u), 0) >= 15) { const t = pickBy(foes(O, 'any'), 'max'); if (t) kill(O, t); } break;
    case 'qun_dongzhuo': dmg(O, pickBy(foes(O, 'any'), 'max'), 4); break;
    case 'qun_yuanshao': s.bonus[p] += 5; break;
    case 'qun_zhangjiao': applyWeather(s, p, arg); break;
    default: throw new Error('알 수 없는 지도자');
  }
}

export function apply(s, p, mv) {
  if (s.phase !== 'play' || s.turn !== p) throw new Error('차례가 아님');
  const P = s.players[p], O = s.players[1 - p];
  if (mv.type === 'pass') P.passed = true;
  else if (mv.type === 'leader') useLeader(s, p, mv.arg);
  else {
    const i = P.hand.findIndex(u => u.uid === mv.uid); if (i < 0) throw new Error('손패에 없음');
    const u = P.hand[i]; if (!u.card.row.includes(mv.row)) throw new Error('배치 불가 열');
    if (s.lanes && u.card.type !== 'weather') { const lane = mv.lane ?? 0; if (units(P).filter(x => x.lane === lane).length >= LANE_CAP) throw new Error('전선이 가득 참'); u.lane = lane; }
    P.hand.splice(i, 1); u.row = mv.row;
    if (u.card.type === 'weather') { P.grave.push(u); applyWeather(s, p, u.card.kind); }
    else if (hasKw(u, 'yongbyeong')) { u.owner = 1 - p; O.board[mv.row].push(u); draw(P); } // 용병: 상대 필드에 내고 1장 드로우
    else { P.board[mv.row].push(u); onPlay(s, p, u); }
  }
  if (!P.passed && P.hand.length === 0 && !(P.leader && !P.leader.used)) P.passed = true;
  if (s.players.every(x => x.passed)) return endRound(s);
  s.turn = O.passed ? p : 1 - p;
  if (s.skip?.[1 - p] && !O.passed) { s.skip[1 - p] = false; s.turn = p; } // 장비 호통: 상대 차례 건너뜀
  return s;
}

export const laneScore = (s, p, l) => units(s.players[p]).filter(u => u.lane === l).reduce((a, u) => a + unitPower(s, p, u), 0);
export const laneWins = (s, p) => { let w = 0; for (let l = 0; l < s.lanes; l++) if (laneScore(s, p, l) > laneScore(s, 1 - p, l)) w++; return w; };
export const margin = (s, p) => (s.lanes ? 8 * (laneWins(s, p) - laneWins(s, 1 - p)) : 0) + score(s, p) - score(s, 1 - p);
function roundWinner(s) {
  if (s.lanes) { const w0 = laneWins(s, 0), w1 = laneWins(s, 1); if (w0 !== w1) return w0 > w1 ? 0 : 1; }
  const a = score(s, 0), b = score(s, 1);
  if (a !== b) return a > b ? 0 : 1;
  const [f0, f1] = s.players.map(P => P.faction);
  if ((f0 === 'wei') !== (f1 === 'wei')) { // 유재시거: 동점이면 S급(영웅) 많은 쪽, 같으면 위
    const wei = f0 === 'wei' ? 0 : 1, sc = [0, 1].map(i => units(s.players[i]).filter(u => u.card.tier === 'S').length);
    return sc[wei] >= sc[1 - wei] ? wei : 1 - wei;
  }
  return -1;
}

function endRound(s) {
  const a = score(s, 0), b = score(s, 1), w = roundWinner(s);
  s.history.push({ round: s.round, scores: [a, b], winner: w, lanes: s.lanes ? [0, 1].map(p => laneWins(s, p)) : undefined });
  if (w !== 0) s.players[0].lives--;
  if (w !== 1) s.players[1].lives--;
  const r = rng(s.seed + s.round * 977);
  s.players.forEach((P, i) => {
    const stays = new Set(), own = units(P).filter(u => u.owner === i);
    if (P.faction === 'qun' && !s.noStay[i]) { const pick = own[Math.floor(r() * 99) % Math.max(1, own.length)]; const m = own.find(u => u.card.sk === 'mangwik'); if (m || pick) stays.add(m || pick); } // 할거(맹획은 반드시 잔류)
    if (w !== i && units(P).some(u => u.card.sk === 'changban')) { const best = [...units(P)].sort((a, b) => unitPower(s, i, b) - unitPower(s, i, a))[0]; if (best) stays.add(best); } // 조운 장판파
    for (const row of ROWS) for (const u of P.board[row]) {
      if (stays.has(u)) continue;
      if (hasKw(u, 'baesin') && r() < .15) { u.owner = 1 - i; u.row = null; s.players[1 - i].hand.push(u); } // 배신: 상대 손패로
      else { u.row = null; (P.grave).push(u); }
    }
    for (const row of ROWS) P.board[row] = P.board[row].filter(u => stays.has(u));
    P.passed = false; if (s.noStay[i]) s.noStay[i] = false;
  });
  s.weather = { front: null, ranged: null, tactic: null }; s.bonus = [0, 0]; s.eventUsed = [{}, {}]; s.skip = [false, false];
  const dead = s.players.map(P => P.lives <= 0);
  if (dead[0] || dead[1]) { s.phase = 'over'; s.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0; return s; }
  if (w >= 0 && s.players[w].faction === 'shu') draw(s.players[w]); // 인덕
  s.players.forEach(P => { if (P.sunquan) draw(P); });
  if (s.lanes) s.players.forEach((P, i) => { if (w !== i) draw(P); }); // 만회: 라운드에 진 쪽 1장 추가 드로우
  s.round++; s.turn = w >= 0 ? w : s.first;
  if (s.lanes) s.terrain = rollTerrain(s.seed, s.round);
  return s;
}

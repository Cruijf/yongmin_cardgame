// 규칙 엔진: UI 없는 순수 로직. 덱·지도자·생명은 외부 입력(런 모드 대비). 상태는 JSON 직렬화 가능.
import { EVENTS } from './events.js';
import { TUNE } from './tune.js';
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
const inst = (c, uid, owner) => ({ uid, card: c, power: c.power || 0, row: null, owner, home: owner }); // home: 원래 주인(뺏기거나 용병으로 상대 필드에 가면 owner와 달라짐)
const rollTerrain = (seed, round) => shuffle(TERRAINS, rng((seed * 7 + round * 131 + 5) >>> 0));
export const QUN_AID = 2; // 군웅 라운드 보너스 기본값(TUNE.qun.aid로 덮어씀)
const qunAid = s => s.players.forEach((P, i) => { if (P.faction === 'qun') s.bonus[i] += TUNE.qun.aid; s.bonus[i] += s.handicap?.[i] || 0; }); // 핸디캡: 연승 모드에서 AI에게 라운드마다 주는 보너스 // 군웅 지원군: 라운드 시작 합계 +2
const hasKw = (u, k) => (u.card.kw || []).includes(k);
export const GROW_CAP = { seongjang: 4, manseong: 6 };

/** setup: { decks:[cards[],cards[]], factions:['shu','wei'], leaders:[leader|null,..], bonds, seed, lives } */
export function newGame({ decks, factions = [null, null], leaders = [null, null], bonds = [], seed = 1, lives = LIVES, lanes = false, grid = false, reward = false, pool = [[], []], auto = [true, true], firstEdge = 0, handicap = [0, 0], boss = null, scn = null }) {
  const r = rng(seed); let n = 0;
  const players = decks.map((d, i) => {
    const deck = shuffle(d.map(c => inst(c, ++n, i)), r);
    return { faction: factions[i], leader: leaders[i] ? { ...leaders[i], used: false } : null, deck, hand: deck.splice(0, HAND), grave: [],
      idx: i, board: { front: [], ranged: [], tactic: [] }, lives: Array.isArray(lives) ? lives[i] : lives, passed: false, mulligans: MULLIGAN, sunquan: false, revealed: [], laneMode: !!lanes, gridMode: !!grid };
  });
  const s = { reward: !!reward, pool, auto, offers: [null, null], lanes: lanes ? LANES : 0, grid: !!grid, players, bonds, round: 1, turn: r() < .5 ? 0 : 1, phase: 'play', winner: null, history: [], uid: n,
    weather: { front: null, ranged: null, tactic: null }, bonus: [0, 0], noStay: [false, false], eventUsed: [{}, {}], seed: Math.floor(r() * 2 ** 31) };
  if (lanes || grid) players.forEach(P => fairHand(P, r)); // 초반 불운 완화: 강한 카드 최소 보장
  s.terrain = lanes ? rollTerrain(s.seed, 1) : null;
  s.first = s.turn; s.handicap = handicap; s.boss = boss; s.scn = scn;
  if (scn) scnInit(s, r);
  if (firstEdge > 0 && r() < firstEdge) { const P = players[s.first], k = P.deck.reduce((bi, u, i) => (u.card.type !== 'weather' && u.power < P.deck[bi].power ? i : bi), 0); P.hand.push(...P.deck.splice(k, 1)); } // 선공 보정: 확률적으로 가장 약한 카드 1장을 추가 지급(선공이 불리해서)
  s.tempo = 3; s.bonus[s.first] = s.tempo; qunAid(s); // 선공 보정: 1라운드 합계 +3
  bossRound(s); scnRound(s);
  return s;
}
// ── 시나리오 모드 특수 규칙. scn = { must:[[이름..],[..]] 첫 손패 고정, handCut:[n,n] 첫 라운드 손패 줄이기, reveal:[n,n] 상대 손패 n장 공개,
//    wx:{p, kind} 매 라운드 p쪽 줄에 날씨(낸 쪽은 1-p), hold: 방어전 점수차 한도(p=0 기준), aidBonus:[n,n] 매 라운드 합계 보너스 } ──
function scnInit(s, r) {
  const c = s.scn;
  s.players.forEach((P, i) => {
    for (const n of c.must?.[i] || []) {
      if (P.hand.some(u => u.card.name === n)) continue;
      const di = P.deck.findIndex(u => u.card.name === n); if (di < 0) continue;
      const k = P.hand.reduce((bi, u, j) => (!(c.must[i] || []).includes(u.card.name) && (bi < 0 || u.power < P.hand[bi].power) ? j : bi), -1); if (k < 0) continue;
      [P.hand[k], P.deck[di]] = [P.deck[di], P.hand[k]];
    }
    const cut = c.handCut?.[i] || 0;
    for (let j = 0; j < cut && P.hand.length > 1; j++) { const cand = P.hand.map((u, k) => k).filter(k => !(c.must?.[i] || []).includes(P.hand[k].card.name)); if (!cand.length) break; const k = cand[Math.floor(r() * cand.length)]; P.deck.push(...P.hand.splice(k, 1)); }
    const rv = c.reveal?.[i] || 0; if (rv) s.players[1 - i].hand.slice(0, rv).forEach(u => P.revealed.push(u.uid));
  });
}
function scnRound(s) {
  const c = s.scn; if (!c) return;
  if (c.wx) { const row = WEATHER_ROW[c.wx.kind]; s.weather[row] = c.wx.kind; (s.wsrc ||= { front: null, ranged: null, tactic: null })[row] = 1 - c.wx.p; }
  if (c.aidBonus) c.aidBonus.forEach((b, i) => { s.bonus[i] += b || 0; });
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
// 포로·용병: 원래 주인이 아닌 쪽 필드에 있는 유닛은 시너지(결속·진영·진형·오라)를 주지도 받지도 못함
const isAlien = (P, x) => x.home != null && P.idx != null && x.home !== P.idx;
const mates = P => units(P).filter(x => !isAlien(P, x));
const draw = (P, n = 1) => { for (let i = 0; i < n && P.deck.length; i++) P.hand.push(P.deck.shift()); };
const SUN = ['손견', '손책', '손권'];
const bondBonus = (s, P, u) => {
  let b = 0;
  for (const z of s.bonds) if (u.card.bond && u.card.bond.includes(z.name) && mates(P).filter(x => z.who.includes(x.card.name)).length >= z.k) b += z.bonus + (hasKw(u, 'chungui') ? 1 : 0) + (P.faction === 'wu' ? 1 : 0); // 오: 결속 보너스 +1
  if (P.faction === 'wu' && SUN.includes(u.card.name)) b += mates(P).filter(x => x !== u && SUN.includes(x.card.name)).length; // 손씨 혈연: 손견·손책·손권 서로 +1씩
  return b;
};
// 날씨 영향: 일반 유닛만. 철벽 면역. 오(장강): 후열·책략열은 화공·수공 면역
function weatherHits(s, P, u) {
  const k = s.weather[u.row]; if (s.wsrc && s.wsrc[u.row] === P.idx) return false; // 날씨는 낸 사람의 유닛에는 영향 없음(상대 열만)
  if (units(P).some(x => x.card.sk === 'taiping' || (x.card.sk === 'palgin' && u.row === 'tactic'))) return false;
  if (!k || u.card.immune || u.card.ability?.key === 'ironwall') return false;
  if (P.faction === 'wu' && u.row !== 'front' && (k === 'fire' || k === 'flood')) return false;
  return true;
}
export function unitPower(s, p, u) {
  const P = s.players[p];
  if (isAlien(P, u)) return !u.card.immune && weatherHits(s, P, u) ? 1 : Math.max(1, u.power); // 포로·용병: 기본 전력만
  const row = (P.board[u.row] || []).filter(x => !isAlien(P, x));
  const bond = bondBonus(s, P, u);
  const en = s.lanes ? units(s.players[1 - p]).filter(x => x.lane === u.lane) : [], T0 = u.card.troop;
  const cUp = en.some(x => beats(T0, x.card.troop)) ? 2 : 0, cDn = !u.card.immune && en.some(x => beats(x.card.troop, T0)) ? 2 : 0; // 전선 상성
  const aura = (s.grid ? formationBonus(s, p, u) : 0) + cUp - cDn + (s.lanes && s.terrain ? terrBonus(s.terrain[u.lane], T0) : 0) + (u.row === 'front' && mates(P).some(x => x.card.sk === 'yi') && mates(P).some(x => x.card.name === '유비' || x.card.name === '장비') ? 1 : 0) // 관우 의리
    + comboAura(P, u) // 조합(사건 콤보)
    + (NAMAN.includes(u.card.name) && namanN(P) >= 3 ? 1 : 0) // 남만 연합 3명 이상: 남만 유닛 +1
    + (u.card.sk === 'hubal' && s.players[1 - p].passed ? 4 : 0) // 사마의 후발제인
    + (u.card.sk === 'twin' && mates(P).some(x => x !== u && x.card.sk === 'twin') ? 3 : 0) // 안량·문추 쌍웅
    + (u.card.faction === 'wu' && mates(P).some(x => x.card.sk === 'tiger') ? 1 : 0) // 손견 강동의 호랑이
    + (u.card.sk === 'baima' ? Math.min(4, 2 * mates(P).filter(x => x !== u && x.card.troop === 1).length) : 0) // 공손찬 백마의종
    + (u.card.sk === 'xianzhen' && mates(P).some(x => x.card.name === '여포') ? 4 : 0) // 고순 함진영
    + (u.card.sk === 'ally' ? Math.min(4, mates(P).filter(x => x !== u && x.card.faction === 'qun').length) : 0) // 원소 연합
    + (u.card.sk === 'dingjun' && units(s.players[1 - p]).some(x => x.card.tier === 'S') ? 4 : 0); // 황충 노장
  if (u.card.immune) return u.power + bond + aura;
  if (weatherHits(s, P, u)) return 1;
  let v = u.power + bond + aura;
  v += row.filter(x => x !== u && x.card.ability?.key === 'morale').length;
  if (hasKw(u, 'nundeongi')) v += Math.min(4, Math.max(0, (P.plays || 0))); // 눈덩이: 이번 판에 낸 카드 수 비례
  if (hasKw(u, 'jeongbyeong') && row.some(x => x !== u && (x.card.tier === 'A' || x.card.tier === 'S'))) v += 1;
  const O = s.players[1 - p], T = u.card.troop;
  if (T === 5 && !s.lanes) v += Math.min(TUNE.spear.max, TUNE.spear.perCav * units(O).filter(x => x.card.troop === 1).length); // 창병 카운터: 상대 기병 1기당 +2 (최대 +4)
  if (T === 3) v += Math.min(TUNE.sword.max, TUNE.sword.per * row.filter(x => x !== u && [2, 3, 5].includes(x.card.troop)).length); // 검병 방어: 같은 줄 아군 보병 1명당 +1 (최대 +2)
  if (P.faction === 'wei' && u.card.faction === 'wei' && row.filter(x => x.card.faction === 'wei').length >= 3) v += 2; // 위 군단(12/20 +1→+2)
  if (P.faction === 'shu' && T === 4 && !s.lanes && row.filter(x => x.card.troop === 4).length >= TUNE.shu.jgMin) v += 1; // 촉 제갈연노(전선 모드 제외)
  if (P.faction === 'wu' && u.row === 'tactic') v += 1; // 오 수전
  if (P.faction === 'qun' && T === 1) v += 1; // 군웅 경기병
  if (hasKw(u, 'yeonhwan') && row.filter(x => x.card.faction === 'wu').length >= 2) v += 2;
  return Math.max(1, v);
}
// ── 남만 연합: 맹획·축융·타사대왕·올돌골 중 2명 이상이 내 필드에 모이면 야수(코끼리·호랑이·독사)가 나타남. 일반 칸을 쓰지 않고 합계에만 더해짐.
//    3명 이상이면 남만 유닛 전원 +1, 4명이면 야수 전력 +2. 남만 유닛이 쓰러지면 야수도 함께 사라짐.
export const NAMAN = ['맹획', '축융', '타사대왕', '올돌골'];
export const BEAST_DEF = [{ id: 'beast_elephant', name: '코끼리', power: 5 }, { id: 'beast_tiger', name: '호랑이', power: 4 }, { id: 'beast_snake', name: '독사', power: 3 }];
export const namanN = P => new Set(mates(P).filter(u => NAMAN.includes(u.card.name)).map(u => u.card.name)).size;
export function beastsOf(P) { const n = namanN(P), k = n >= 2 ? Math.min(3, n - 1) : 0; return [...BEAST_DEF.slice(0, k).map(b => ({ ...b, power: b.power + (n >= 4 ? 2 : 0) })), ...(P.summon || [])]; } // summon: 맹획 지도자가 부른 야수(그 라운드만)
// ── 군웅 조합: 지정한 장수가 내 필드에 모이면 효과. aura=유지되는 보너스, onComplete=마지막 장수를 낼 때 1번 발동 ──
export const COMBOS = [
  { id: 'yeonhwan', name: '연환계', who: ['여포', '동탁', '초선'], need: 3, onComplete: 'diaochan', desc: '세 명이 모이면 초선의 이간으로 여포가 동탁을 처단해요. 동탁은 사라지고 여포 +6, 초선 +2 (영구)' },
  { id: 'miin', name: '미인계', who: ['여포', '초선'], need: 2, aura: { 여포: 2 }, desc: '초선이 곁에 있으면 여포 +2' },
  { id: 'hebuk', name: '하북 맹장', who: ['원소', '안량', '문추'], need: 3, aura: { '*': 2 }, desc: '원소·안량·문추가 함께 있으면 세 명 모두 +2' },
  { id: 'ganeon', name: '전풍의 간언', who: ['원소', '전풍'], need: 2, onComplete: 'ganeon', desc: '둘이 모이면 전풍의 간언으로 상대 최강 일반 유닛 -3 (한 번)' },
  { id: 'mosa', name: '하북 모사', who: ['저수', '전풍', '심배'], need: 2, aura: { '*': 2 }, desc: '저수·전풍·심배 중 2명 이상이면 이 모사들 모두 +2' },
  { id: 'dongdang', name: '서량 도당', who: ['동탁', '이각', '곽사', '화웅', '이유'], need: 3, aura: { '*': 2 }, desc: '동탁·이각·곽사·화웅 중 3명 이상이면 이 장수들 모두 +2' },
  { id: 'seoryang', name: '서량 연합', who: ['마등', '한수'], need: 2, aura: { '*': 2 }, desc: '마등과 한수가 함께 있으면 둘 다 +2' },
  { id: 'hapbi', name: '합비 800 돌격', who: ['장료', '악진', '이전'], need: 3, onComplete: 'ganeon', desc: '장료·악진·이전이 모이면 상대 최강 일반 유닛 -3 (한 번)' },
  { id: 'beonseong', name: '번성 사수', who: ['조인', '만총', '서황'], need: 3, aura: { '*': 2 }, desc: '조인·만총·서황이 함께 있으면 셋 모두 +2' },
  { id: 'eupcham', name: '읍참마속', who: ['제갈량', '마속'], need: 2, onComplete: 'eupcham', desc: '제갈량이 마속을 벱니다. 마속은 사라지고 제갈량·왕평 +3 (영구)' },
  { id: 'chulsa', name: '출사표', who: ['제갈량', '위연', '왕평', '마대', '요화', '강유'], req: '제갈량', need: 3, aura: { '*': 2 }, desc: '제갈량과 북벌 장수 2명 이상이면 이들 모두 +2' },
  { id: 'jeokbyeok', name: '적벽 화공', who: ['주유', '황개', '감택'], need: 3, onComplete: 'jeokbyeok', desc: '주유·황개·감택이 모이면 상대 후열에 화공 (한 번)' },
  { id: 'baegui', name: '백의도강', who: ['여몽', '육손'], need: 2, onComplete: 'baegui', desc: '여몽·육손이 모이면 상대 최강 일반 유닛 -4 (한 번)' },
];
export const combosOf = P => { const names = new Set(mates(P).map(u => u.card.name)); return COMBOS.map(c => { const have = c.who.filter(n => names.has(n)).length; return { c, have, on: have >= c.need && (!c.req || names.has(c.req)) }; }); };
const comboAura = (P, u) => { let b = 0; for (const { c, on } of combosOf(P)) if (on && c.aura && c.who.includes(u.card.name)) b += c.aura[u.card.name] ?? c.aura['*'] ?? 0; return b; };
function comboFx(s, p, cb) {
  const P = s.players[p], O = s.players[1 - p]; (s.comboLog ||= []).push({ p, id: cb.id, round: s.round });
  if (cb.onComplete === 'diaochan') { const d = mates(P).find(u => u.card.name === '동탁'), l = mates(P).find(u => u.card.name === '여포'), c = mates(P).find(u => u.card.name === '초선'); if (d) kill(P, d); if (l) l.power += 6; if (c) c.power += 2; }
  if (cb.onComplete === 'ganeon') dmg(O, pickBy(foes(O, 'any'), 'max'), 3);
  if (cb.onComplete === 'baegui') dmg(O, pickBy(foes(O, 'any'), 'max'), 4);
  if (cb.onComplete === 'eupcham') { const m = mates(P).find(u => u.card.name === '마속'); if (m) kill(P, m); for (const u of mates(P)) if (u.card.name === '제갈량' || u.card.name === '왕평') u.power += 3; }
  if (cb.onComplete === 'jeokbyeok') { const r = WEATHER_ROW.fire; s.weather[r] = 'fire'; (s.wsrc ||= { front: null, ranged: null, tactic: null })[r] = p; }
}
// ── 연승 모드 보스 규칙: boss={p, rule}. 라운드 시작마다 발동(첫 라운드 포함). 효과는 s.bossLog에 남겨 UI가 알려줌 ──
export const BOSS_RULES = {
  cao: { name: '조조의 지략', text: '매 라운드 시작에 손패에서 약한 카드 2장을 덱으로 돌려보내고 새로 뽑아요' },
  liu: { name: '유비의 인덕', text: '매 라운드 시작에 카드를 1장 더 뽑아요' },
  sun: { name: '강동의 화계', text: '매 라운드 시작에 내 한 줄에 날씨(화공·수공·안개)가 내려요' },
  dong: { name: '동탁의 폭정', text: '매 라운드 시작에 내 손패에서 가장 강한 장수 1장이 버려져요' },
  yuan: { name: '원소의 대군', text: '매 라운드 시작에 적 합계 +3' },
  zhuge: { name: '제갈량의 신산', text: '매 라운드 시작에 적 합계 +2, 내 손패 2장을 엿봐요' },
  sima: { name: '사마의의 지구전', text: '2라운드부터 매 라운드 시작에 적 합계 +5' },
};
function bossRound(s) {
  const b = s.boss; if (!b) return; const P = s.players[b.p], O = s.players[1 - b.p]; const log = { round: s.round, rule: b.rule, note: '' };
  if (b.rule === 'liu') draw(P);
  if (b.rule === 'yuan') s.bonus[b.p] += 3;
  if (b.rule === 'zhuge') { s.bonus[b.p] += 2; O.hand.filter(u => !P.revealed.includes(u.uid)).slice(0, 2).forEach(u => P.revealed.push(u.uid)); }
  if (b.rule === 'sima' && s.round >= 2) s.bonus[b.p] += 5;
  if (b.rule === 'cao') { const un = P.hand.filter(u => u.card.type !== 'weather').sort((x, y) => x.power - y.power).slice(0, 2); for (const t of un) { P.hand.splice(P.hand.indexOf(t), 1); P.deck.push(t); } draw(P, un.length); }
  if (b.rule === 'dong') { const t = O.hand.filter(u => u.card.type !== 'weather').sort((x, y) => y.power - x.power)[0]; if (t) { O.hand.splice(O.hand.indexOf(t), 1); O.grave.push(t); log.note = t.card.name; } }
  if (b.rule === 'sun') { const kinds = ['fire', 'flood', 'fog'], kind = kinds[Math.floor(rng(s.seed + s.round * 7)() * 3)], r = WEATHER_ROW[kind]; s.weather[r] = kind; (s.wsrc ||= { front: null, ranged: null, tactic: null })[r] = b.p; log.note = kind; }
  (s.bossLog ||= []).push(log);
}
export const rowScore = (s, p, row) => s.players[p].board[row].reduce((a, u) => a + unitPower(s, p, u), 0);
export const score = (s, p) => ROWS.reduce((a, r) => a + rowScore(s, p, r), 0) + s.bonus[p] + beastsOf(s.players[p]).reduce((a, b) => a + b.power, 0);

// ── 3x3 진형: 필드 칸 (줄 0=전열·1=중열·2=후열) × (칸 0~2). 조건을 채우면 자동으로 시너지 ──
const isInf = u => [2, 3, 5].includes(u.card.troop), isCav = u => u.card.troop === 1, isRng = u => [4, 6].includes(u.card.troop);
export const matrixOf = P => ROWS.map(r => [0, 1, 2].map(c => P.board[r].find(u => u.col === c && !isAlien(P, u)) || null));
const cnt = a => a.filter(Boolean).length;
export const FORMATIONS = [
  { id: 'bangjin', name: '방진', shape: ['보보보', '...', '...'], need: 3, desc: '전열 3칸이 모두 보병(검·극·창)이면 가운데 +2, 양옆 +1 (합 +4)',
    have: m => m[0].filter(u => u && isInf(u)).length, find: m => (m[0].every(u => u && isInf(u)) ? [{ cells: [[0, 1]], v: 2 }, { cells: [[0, 0], [0, 2]], v: 1 }] : []) },
  { id: 'hakik', name: '안행진', shape: ['#..', '.#.', '..#'], need: 3, desc: '기러기가 날듯 사선 3칸(↘ 또는 ↙)을 모두 채우면 그 3칸 +1 (합 +3)',
    have: m => Math.max(cnt([m[0][0], m[1][1], m[2][2]]), cnt([m[0][2], m[1][1], m[2][0]])),
    find: m => [[[0, 0], [1, 1], [2, 2]], [[0, 2], [1, 1], [2, 0]]].filter(d => d.every(([r, c]) => m[r][c])).map(d => ({ cells: d, v: 1 })) },
  { id: 'jangsa', name: '장사진', shape: ['.#.', '.#.', '.#.'], need: 3, desc: '세로 한 줄 3칸을 모두 채우면 그 줄 +1 (합 +3)',
    have: m => Math.max(0, ...[0, 1, 2].map(c => cnt([m[0][c], m[1][c], m[2][c]]))), find: m => [0, 1, 2].filter(c => m[0][c] && m[1][c] && m[2][c]).map(c => ({ cells: [[0, c], [1, c], [2, c]], v: 1 })) },
  { id: 'eorin', name: '어린진', shape: ['.#.', '##.', '.#.'], need: 4, desc: '가운데 세로 3칸 + 중열 한쪽 옆칸을 채우면 그 칸들 +2 (합 +8). 장사진에서 이어 키우고, 양옆을 모두 채우면 원진이 돼요',
    have: m => cnt([m[0][1], m[1][1], m[2][1]]) + (m[1][0] || m[1][2] ? 1 : 0), find: m => (m[0][1] && m[1][1] && m[2][1] && (m[1][0] || m[1][2]) ? [{ cells: [[0, 1], [1, 1], [2, 1], ...(m[1][0] ? [[1, 0]] : []), ...(m[1][2] ? [[1, 2]] : [])], v: 2 }] : []) },
  { id: 'wonjin', name: '원진', shape: ['.#.', '###', '.#.'], need: 5, desc: '중앙과 상하좌우 십자 5칸을 채우면 중앙 +3, 나머지 4칸 +2 (합 +11)',
    have: m => cnt([m[0][1], m[1][0], m[1][1], m[1][2], m[2][1]]), find: m => (m[0][1] && m[1][0] && m[1][1] && m[1][2] && m[2][1] ? [{ cells: [[1, 1]], v: 3 }, { cells: [[0, 1], [1, 0], [1, 2], [2, 1]], v: 2 }] : []) },
  { id: 'bongsi', name: '봉시진', shape: ['.#.', '#.#', '#.#'], need: 5, desc: '화살촉 모양(전열 중앙, 중열·후열 양끝) 5칸을 채우면 전열 중앙 +3, 나머지 4칸 +2 (합 +11)',
    have: m => cnt([m[0][1], m[1][0], m[1][2], m[2][0], m[2][2]]), find: m => (m[0][1] && m[1][0] && m[1][2] && m[2][0] && m[2][2] ? [{ cells: [[0, 1]], v: 3 }, { cells: [[1, 0], [1, 2], [2, 0], [2, 2]], v: 2 }] : []) },
  { id: 'eonwol', name: '언월진', shape: ['#.#', '#.#', '.#.'], need: 5, desc: '초승달 모양(전열·중열 양끝, 후열 중앙) 5칸을 채우면 후열 중앙 +3, 나머지 4칸 +2 (합 +11)',
    have: m => cnt([m[0][0], m[0][2], m[1][0], m[1][2], m[2][1]]), find: m => (m[0][0] && m[0][2] && m[1][0] && m[1][2] && m[2][1] ? [{ cells: [[2, 1]], v: 3 }, { cells: [[0, 0], [0, 2], [1, 0], [1, 2]], v: 2 }] : []) },
  { id: 'palmun', name: '팔문금쇄진', shape: ['###', '#.#', '###'], need: 8, desc: '중앙을 비우고 바깥 8칸을 모두 채우면 8칸 모두 +2 (합 +16, 중앙에 내면 풀려요)',
    have: m => (m[1][1] ? 0 : cnt([...m[0], m[1][0], m[1][2], ...m[2]])), find: m => (!m[1][1] && [...m[0], m[1][0], m[1][2], ...m[2]].every(Boolean) ? [{ cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]], v: 2 }] : []) },
  { id: 'gundan', fac: 'wei', name: '군단진', shape: ['위위위', '...', '...'], need: 3, desc: '한 줄 3칸이 모두 위 유닛이면 그 줄 +1 (합 +3)',
    have: m => Math.max(...m.map(r => r.filter(u => u && u.card.faction === 'wei').length)), find: m => m.map((r, ri) => (r.every(u => u && u.card.faction === 'wei') ? [{ cells: [[ri, 0], [ri, 1], [ri, 2]], v: 1 }] : null)).filter(Boolean).flat() },
  { id: 'paljin', fac: 'shu', name: '팔진도', shape: ['...', '.제.', '...'], need: 7, desc: '제갈량이 중앙에 서고 필드가 6장 이상이면 전원 +2, 제갈량 +4',
    have: m => (m[1][1]?.card.name === '제갈량' ? 1 : 0) + Math.min(6, cnt(m.flat())), find: m => (m[1][1]?.card.name === '제갈량' && cnt(m.flat()) >= 6 ? [{ cells: m.flatMap((r, ri) => r.map((u, ci) => (u ? [ri, ci] : null)).filter(Boolean)), v: 2 }, { cells: [[1, 1]], v: 2 }] : []) },
  { id: 'gangdong', fac: 'wu', name: '강동진', shape: ['손손.', '...', '...'], need: 2, desc: '손견·손책·손권 중 2명이 같은 줄이면 그 줄 오 유닛 +3',
    have: m => Math.max(...m.map(r => r.filter(u => u && SUN.includes(u.card.name)).length)),
    find: m => m.map((r, ri) => (r.filter(u => u && SUN.includes(u.card.name)).length >= 2 ? { cells: r.map((u, ci) => (u && u.card.faction === 'wu' ? [ri, ci] : null)).filter(Boolean), v: 3 } : null)).filter(Boolean) },
  { id: 'hamjin', fac: 'qun', name: '함진영', shape: ['군영군', '...', '...'], need: 3, desc: '군웅 영웅(S급)이 전열 중앙에 서고 양옆에 군웅 유닛이 있으면 영웅 +2, 양옆 +1 (합 +4)',
    have: m => (m[0][1]?.card.faction === 'qun' && m[0][1].card.tier === 'S' ? 1 : 0) + (m[0][0]?.card.faction === 'qun' ? 1 : 0) + (m[0][2]?.card.faction === 'qun' ? 1 : 0),
    find: m => (m[0][1]?.card.faction === 'qun' && m[0][1].card.tier === 'S' && m[0][0]?.card.faction === 'qun' && m[0][2]?.card.faction === 'qun' ? [{ cells: [[0, 1]], v: 2 }, { cells: [[0, 0], [0, 2]], v: 1 }] : []) },
];
// ── 진형 빌드업: 진형은 계보를 따라 승급(방진→팔문금쇄진, 장사진→어린진→원진). 한 번에 한 계보만 유효: 먼저 완성한 계보가 잠그고, 다른 계보 진형은 효과가 없어요(진영 고유 진형은 잠기지 않지만, 둘 다 완성되면 더 강한 하나만). 계보가 모두 무너지면 풀려요.
export const LINEAGE = { bangjin: 'bang', palmun: 'bang', jangsa: 'jang', eorin: 'jang', wonjin: 'jang', hakik: 'hak', bongsi: 'bongsi', eonwol: 'eonwol' };
export const STAGE = { bangjin: 1, palmun: 2, jangsa: 1, eorin: 2, wonjin: 3 };
// 진형은 한 번에 딱 하나만 적용: 계보 안에서는 가장 높은 단계, 고유 진형까지 합쳐서는 합계 보너스가 가장 큰 것(같으면 쓰던 것 → 계보 진형).
// 같은 진형을 두 줄에 만들어도 한 줄만(먼저 만든 줄 유지). 모양은 갖췄지만 밀린 진형은 sub=true(inst 비움).
const LINE_FORMS = ['jangsa', 'hakik', 'gundan']; // find가 '줄마다 하나씩' 돌려주는 진형
const cellKey = i => i.cells.map(c => c.join('')).join();
export const instSum = inst => inst.reduce((t, i) => t + i.cells.length * i.v, 0);
export const formationsOf = (P) => {
  const m = matrixOf(P), all = FORMATIONS.filter(f => !f.fac || f.fac === P.faction).map(f => ({ f, inst: f.find(m), have: Math.min(f.need, f.have(m)) }));
  for (const x of all) if (x.inst.length > 1 && LINE_FORMS.includes(x.f.id)) x.inst = [(P.fmOn?.id === x.f.id && x.inst.find(i => cellKey(i) === P.fmOn.key)) || x.inst[0]];
  const val = x => instSum(x.inst), best = new Map();
  for (const x of all) if (x.inst.length && LINEAGE[x.f.id]) best.set(LINEAGE[x.f.id], Math.max(best.get(LINEAGE[x.f.id]) || 0, val(x)));
  if (P.fmLine && !best.has(P.fmLine)) P.fmLine = null;
  if (!P.fmLine && best.size) P.fmLine = [...best.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const locked = x => !!(LINEAGE[x.f.id] && P.fmLine && LINEAGE[x.f.id] !== P.fmLine), rank = x => [val(x), P.fmOn?.id === x.f.id ? 1 : 0, STAGE[x.f.id] || 0, LINEAGE[x.f.id] ? 1 : 0];
  let on = null;
  for (const x of all) if (x.inst.length && !locked(x)) { if (!on) { on = x; continue; } const a = rank(x), b = rank(on), k = a.findIndex((v, i) => v !== b[i]); if (k >= 0 && a[k] > b[k]) on = x; }
  P.fmOn = on ? { id: on.f.id, key: cellKey(on.inst[0]) } : null;
  return all.map(x => (locked(x) ? { ...x, inst: [], locked: true } : x !== on && x.inst.length ? { ...x, inst: [], sub: true } : x));
};
// 진형 상성: 5형 순환(각 형이 2개를 이기고 2개에 짐). 진영 고유 진형은 닮은 형을 따른다.
//  공격형(안행·어린·장사): 상성 우위면 내 진형 칸 유닛 +2 / 방어형(방진·원진): 상성 우위면 상대 해당 진형 칸 유닛 -1
export const FTYPE = { bangjin: 'bang', gundan: 'bang', hakik: 'hak', gangdong: 'hak', eorin: 'eor', hamjin: 'eor', wonjin: 'won', paljin: 'won', jangsa: 'jang', bongsi: 'jang', eonwol: 'hak', palmun: 'won' };
export const FBEATS = { bang: ['jang', 'eor'], hak: ['jang', 'bang'], eor: ['hak', 'won'], won: ['hak', 'bang'], jang: ['won', 'eor'] };
export const FATK = { hak: 1, eor: 1, jang: 1 };
export const FNAME = { bang: '방진', hak: '안행진', eor: '어린진', won: '원진', jang: '장사진' };
const doneTypes = P => new Set(formationsOf(P).filter(x => x.inst.length).map(x => FTYPE[x.f.id])); // 적용 중인 진형의 형(최대 1개)
/** 상성 현황: p 기준 [{mine,theirs,kind}] (mine이 theirs를 이김) — 양쪽 진형이 모두 완성된 경우만 */
export function matchupsOf(s, p) {
  if (!s.grid) return [];
  const mine = doneTypes(s.players[p]), foe = doneTypes(s.players[1 - p]), o = [];
  for (const a of mine) for (const b of FBEATS[a]) if (foe.has(b)) o.push({ mine: a, theirs: b, kind: FATK[a] ? 'atk' : 'def' });
  return o;
}
export function formationBonus(s, p, u) {
  const P = s.players[p], ri = ROWS.indexOf(u.row); if (ri < 0 || u.col == null) return 0;
  let best = null; // 칸마다 가장 강한 진형 하나만 적용(보너스·상성 모두)
  for (const { f, inst } of formationsOf(P)) for (const i of inst) if (i.cells.some(([r, c]) => r === ri && c === u.col)) { const k = [i.v, STAGE[f.id] || 1]; if (!best || k[0] > best.k[0] || (k[0] === best.k[0] && k[1] > best.k[1])) best = { k, t: FTYPE[f.id], v: i.v }; }
  if (!best) return 0;
  if (s.fmatch === false) return best.v;
  const foe = doneTypes(s.players[1 - p]);
  if (FATK[best.t] && FBEATS[best.t].some(x => foe.has(x))) return best.v + 2; // 공격 상성 우위
  if ([...foe].some(a => !FATK[a] && FBEATS[a].includes(best.t))) return best.v - 1; // 상대 방어 상성에 눌림
  return best.v;
}
const allowedRows = card => { const o = new Set(); for (const r of card.row) { if (r === 'front') { o.add('front'); o.add('ranged'); } else { o.add('ranged'); o.add('tactic'); } } return ROWS.filter(r => o.has(r)); };
const emptyCols = (P, row) => [0, 1, 2].filter(c => !P.board[row].some(x => x.col === c));
function place(P, u, rows) { for (const r of rows) { const e = emptyCols(P, r); if (e.length) { u.row = r; u.col = e[0]; P.board[r].push(u); return true; } } return false; }
const exposed = (Q, u) => Q.gridMode ? !ROWS.slice(0, ROWS.indexOf(u.row)).some(r => Q.board[r].some(x => x.col === u.col)) : !Q.laneMode || u.row === 'front' || !Q.board.front.some(x => x.lane === u.lane);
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
    const rec = { p, id: e.id, round: s.round, hits: [] }; (s.evLog ||= []).push(rec); // UI 표시용 기록(규칙 영향 없음)
    if (e.hit.stay) { s.noStay[1 - p] = true; continue; }
    const was = new Map(units(O).map(x => [x, x.power]));
    const pool = foes(O, e.hit.row);
    if (e.hit.pick === 'all') pool.forEach(t => dmg(O, t, e.hit.n));
    else dmg(O, pickBy(pool, e.hit.pick), e.hit.n);
    for (const [x, v] of was) if (x.power !== v) rec.hits.push([x.uid, x.power - v]);
  }
}

function applyWeather(s, p, kind) {
  // 날씨는 상대 쪽에만 큰 피해를 준다(낸 사람 유닛은 면역). 한 장으로 판을 뒤집을 수 있음
  s.wsrc ||= { front: null, ranged: null, tactic: null };
  if (kind === 'clear') { s.weather = { front: null, ranged: null, tactic: null }; s.wsrc = { front: null, ranged: null, tactic: null }; normals(s.players[p], 'any').forEach(u => { u.power += 1; }); } // 동남풍: 해제 + 내 일반 유닛 +1
  else if (kind === 'rain') { const O = s.players[1 - p]; normals(O, 'any').sort((a, b) => b.power - a.power).slice(0, 2).forEach(t => { t.power = Math.max(1, t.power - 4); }); } // 폭우: 상대 최강 2장 -4
  else { const r = WEATHER_ROW[kind]; s.weather[r] = kind; s.wsrc[r] = p; }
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
  if (T === 4) dmg(O, pickBy(foes(O, 'any'), 'max'), TUNE.crossbow.dmg); // 연노병 저격: 상대 최강 1장 -3
  if (T === 5) dmg(O, pickBy(normals(O, 'any').filter(x => x.card.troop === 1), 'max'), TUNE.spear.hit); // 창병: 낼 때 상대 기병 1기 -2
  if (T === 6) (s.grid && u.col != null ? normals(O, 'any').filter(t => t.col === u.col) : [...foes(O, 'ranged'), ...foes(O, 'tactic')]).forEach(t => dmg(O, t, TUNE.archer.col, true)); // 궁병 일제사격: 상대 같은 세로줄 전체 -1
  switch (c.sk) { // S급 고유 스킬
    case 'inden': { const i = P.grave.findIndex(x => x.card.tier === 'B' && x.owner === p); if (i >= 0) { const [r] = P.grave.splice(i, 1); r.lane = u.lane; r.power = r.card.power; if (s.grid) { if (!place(P, r, allowedRows(r.card))) P.grave.push(r); } else { r.row = r.card.row[0]; P.board[r.row].push(r); } } break; }
    case 'roar': (s.skip ||= [false, false])[1 - p] = true; break;
    case 'palgin': draw(P); break;
    case 'tianxia': { const i = P.deck.findIndex(d => d.card.faction === 'wei' && d.card.type !== 'weather'); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'sinsan': { const top = P.deck.splice(0, 3).sort((a, b) => b.power - a.power); if (top.length) { P.hand.push(top.shift()); P.deck.push(...top); } break; }
    case 'dokssa': if (O.hand.length) O.grave.push(...O.hand.splice(Math.floor(rng(s.seed + u.uid)() * O.hand.length), 1)); break;
    case 'fireloop': applyWeather(s, p, 'fire'); break;
    case 'goyuk': u.power = Math.max(1, u.power - 4); foes(O, 'any').forEach(t => dmg(O, t, 1)); break;
    case 'bijang': if (behind) u.power += 3; break;
    case 'pogjeong': for (const Q of [P, O]) { const t = pickBy(normals(Q, 'any').filter(x => x !== u), 'min'); if (t) kill(Q, t); } break;
    case 'igan': { const t = pickBy(foes(O, 'any'), 'max'); if (t) { if (s.grid) { const e = emptyCols(P, t.row); if (!e.length) break; O.board[t.row] = O.board[t.row].filter(x => x !== t); t.owner = p; t.col = e[0]; P.board[t.row].push(t); } else { O.board[t.row] = O.board[t.row].filter(x => x !== t); t.owner = p; P.board[t.row].push(t); } } break; }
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
  const rr = rng(s.seed + u.uid * 31 + s.round);
  if (hasKw(u, 'jeongchal')) O.hand.filter(x => !P.revealed.includes(x.uid)).sort(() => rr() - .5).slice(0, 2).forEach(x => P.revealed.push(x.uid)); // 정찰: 상대 손패 2장 공개
  if (hasKw(u, 'pagi') && O.hand.length) { // 파기: 공개된 상대 카드 중 가장 강한 1장(없으면 무작위)을 버림
    const known = O.hand.filter(x => P.revealed.includes(x.uid)).sort((a, b) => b.power - a.power || (b.card.tier === 'S') - (a.card.tier === 'S'));
    const t = known[0] || O.hand[Math.floor(rr() * O.hand.length)];
    O.hand.splice(O.hand.indexOf(t), 1); O.grave.push(t); P.revealed = P.revealed.filter(x => x !== t.uid);
  }
  if (hasKw(u, 'gyoche') && O.hand.length) { // 교체: 상대 손패 2장(공개된 카드 우선)을 버리고 덱에서 새로 뽑음 — 운에 따라 더 좋은 카드가 올 수도
    const n = Math.min(2, O.hand.length, O.deck.length), order = [...O.hand].sort((a, b) => (P.revealed.includes(b.uid) - P.revealed.includes(a.uid)) || rr() - .5);
    for (const t of order.slice(0, n)) { O.hand.splice(O.hand.indexOf(t), 1); O.grave.push(t); P.revealed = P.revealed.filter(x => x !== t.uid); }
    draw(O, n);
  }
  for (const { c: cb, have } of combosOf(P)) if (cb.onComplete && cb.who.includes(c.name) && have === cb.need) comboFx(s, p, cb); // 조합 완성 효과
  if (hasKw(u, 'mojak') && O.hand.length) { const r = O.hand[Math.floor(rng(s.seed + u.uid)() * O.hand.length)]; P.revealed.push(r.uid); }
  if (hasKw(u, 'uihyeongje')) {
    const i = P.deck.slice(0, TUNE.shu.broTop).findIndex(d => d.card.bond && d.card.bond.some(b => c.bond.includes(b)) && d.card.name !== c.name);
    if (i >= 0) P.hand.push(...P.deck.splice(i, 1));
  }
  fireEvents(s, p, u);
}

export const LEADER_ARGS = { hand: null, oprow: ROWS, myrow: ROWS, weather: ['fire', 'flood', 'fog'], none: [null] };
export function legalMoves(s, p) {
  if (s.phase !== 'play' || s.turn !== p) return [];
  const P = s.players[p], m = [{ type: 'pass' }];
  if (s.grid) {
    for (const u of P.hand) {
      if (u.card.type === 'weather') { m.push({ type: 'play', uid: u.uid, row: u.card.row[0] }); continue; }
      for (const row of allowedRows(u.card)) for (const col of emptyCols(P, row)) m.push({ type: 'play', uid: u.uid, row, col });
    }
  } else for (const u of P.hand) for (const row of u.card.row) {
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
  switch (L.as || L.id) { // as: 시나리오 전용 적 지도자는 기존 지도자 효과를 빌려 씀
    case 'wei_caocao': { const i = P.hand.findIndex(u => u.uid === arg); if (i < 0) throw new Error('손패에 없음'); P.grave.push(...P.hand.splice(i, 1)); draw(P); break; }
    case 'wei_simayi': O.hand.slice(0, 3).forEach(u => P.revealed.push(u.uid)); break;
    case 'wei_guojia': { const top = P.deck.splice(0, 3); if (top.length) { P.hand.push(top.shift()); P.deck.push(...top); } break; }
    case 'shu_liubei': { const i = P.grave.findIndex(u => u.card.tier === 'B' && u.owner === p); if (i >= 0) { const [u] = P.grave.splice(i, 1); u.power = u.card.power; if (s.grid) { if (!place(P, u, allowedRows(u.card))) P.grave.push(u); } else { u.row = u.card.row[0]; P.board[u.row].push(u); } } break; }
    case 'shu_zhuge': dmg(O, pickBy(foes(O, arg), 'max'), 3); break;
    case 'shu_guanyu': normals(P, arg).forEach(u => u.power += 1); break;
    case 'wu_zhouyu': foes(O, arg).forEach(t => dmg(O, t, 2, true)); break;
    case 'wu_sunquan': P.sunquan = true; break;
    case 'wu_luxun': if (units(O).reduce((a, u) => a + unitPower(s, 1 - p, u), 0) >= 15) { const t = pickBy(foes(O, 'any'), 'max'); if (t) kill(O, t); } break;
    case 'qun_dongzhuo': dmg(O, pickBy(foes(O, 'any'), 'max'), 4); break;
    case 'qun_yuanshao': s.bonus[p] += 5; break;
    case 'qun_zhangjiao': applyWeather(s, p, arg); break;
    case 'qun_lubu': { const t = pickBy(foes(O, arg).filter(x => x.power <= 8), 'max'); if (t) kill(O, t); break; } // 천하무쌍(시나리오 전용)
    case 'qun_menghuo': (P.summon ||= []).push({ id: 'beast_elephant', name: '코끼리', power: 5, summon: true }); break; // 남만왕(시나리오 전용)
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
    const u = P.hand[i];
    if (s.grid && u.card.type !== 'weather') { if (!allowedRows(u.card).includes(mv.row) || mv.col == null || P.board[mv.row].some(x => x.col === mv.col)) throw new Error('배치 불가 칸'); u.col = mv.col; }
    else if (!u.card.row.includes(mv.row)) throw new Error('배치 불가 열');
    if (s.lanes && u.card.type !== 'weather') { const lane = mv.lane ?? 0; if (units(P).filter(x => x.lane === lane).length >= LANE_CAP) throw new Error('전선이 가득 참'); u.lane = lane; }
    P.hand.splice(i, 1); u.row = mv.row;
    if (u.card.type === 'weather') { P.grave.push(u); applyWeather(s, p, u.card.kind); }
    else if (hasKw(u, 'yongbyeong')) { u.owner = 1 - p; if (s.grid) { if (!place(O, u, ROWS)) O.grave.push(u); } else O.board[mv.row].push(u); draw(P); } // 용병: 상대 필드에 내고 1장 드로우
    else { P.board[mv.row].push(u); onPlay(s, p, u); }
    if (u.card.type !== 'weather') P.plays = (P.plays || 0) + 1;
  }
  for (const x of mates(P)) if (hasKw(x, 'seongjang') && !(mv.type === 'play' && x.uid === mv.uid) && x.power < x.card.power + GROW_CAP.seongjang) x.power++; // 성장: 내 차례가 끝날 때마다 +1
  if (!P.passed && P.hand.length === 0 && !(P.leader && !P.leader.used)) P.passed = true;
  if (s.players.every(x => x.passed)) return endRound(s);
  s.turn = O.passed ? p : 1 - p;
  if (s.skip?.[1 - p] && !O.passed) { s.skip[1 - p] = false; s.turn = p; } // 장비 호통: 상대 차례 건너뜀
  return s;
}

export const laneScore = (s, p, l) => units(s.players[p]).filter(u => u.lane === l).reduce((a, u) => a + unitPower(s, p, u), 0);
export const laneWins = (s, p) => { let w = 0; for (let l = 0; l < s.lanes; l++) if (laneScore(s, p, l) > laneScore(s, 1 - p, l)) w++; return w; };
const fprog = P => formationsOf(P).reduce((t, x) => t + (x.inst.length || x.locked || x.sub ? 0 : (x.have / x.f.need) ** 2), 0); // 진형 진행도(미완성분)
export const margin = (s, p) => (s.lanes ? 8 * (laneWins(s, p) - laneWins(s, 1 - p)) : 0) + score(s, p) - score(s, 1 - p) + (s.grid ? 1.5 * (fprog(s.players[p]) - fprog(s.players[1 - p])) : 0);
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

// 라운드가 끝나는 순간(정산·카드 정리 전)을 UI가 받아 보는 자리. 규칙에는 영향 없음
export const HOOK = { end: null };
function endRound(s) {
  HOOK.end?.(s);
  const a = score(s, 0), b = score(s, 1), w = roundWinner(s);
  s.history.push({ round: s.round, scores: [a, b], winner: w, lanes: s.lanes ? [0, 1].map(p => laneWins(s, p)) : undefined });
  if (w !== 0) s.players[0].lives--;
  if (w !== 1) s.players[1].lives--;
  const r = rng(s.seed + s.round * 977);
  s.players.forEach((P, i) => {
    const stays = new Set(), own = units(P).filter(u => u.owner === i);
    if (P.faction === 'qun' && !s.noStay[i]) { const pick = own[Math.floor(r() * 99) % Math.max(1, own.length)]; const m = own.find(u => u.card.sk === 'mangwik'); if (m || pick) stays.add(m || pick); } // 할거(맹획은 반드시 잔류)
    if (w !== i && units(P).some(u => u.card.sk === 'changban')) { const best = [...units(P)].sort((a, b) => unitPower(s, i, b) - unitPower(s, i, a))[0]; if (best) stays.add(best); } // 조운 장판파
    for (const u of own) if (hasKw(u, 'manseong')) { stays.add(u); if (u.power < u.card.power + GROW_CAP.manseong) u.power += 2; } // 대기만성: 잔류하며 +2
    for (const row of ROWS) for (const u of P.board[row]) {
      if (stays.has(u)) continue;
      if (hasKw(u, 'baesin') && r() < .15) { u.owner = 1 - i; u.row = null; s.players[1 - i].hand.push(u); } // 배신: 상대 손패로
      else { u.row = null; (P.grave).push(u); }
    }
    for (const row of ROWS) P.board[row] = P.board[row].filter(u => stays.has(u));
    for (const u of P.grave.filter(x => x.owner === i && hasKw(x, 'bulsa'))) { P.grave.splice(P.grave.indexOf(u), 1); u.power = u.card.power; u.row = null; P.hand.push(u); } // 불사: 묘지에서 손패로 복귀
    P.passed = false; P.summon = null; if (s.noStay[i]) s.noStay[i] = false;
  });
  s.weather = { front: null, ranged: null, tactic: null }; s.wsrc = { front: null, ranged: null, tactic: null }; s.bonus = [0, 0]; s.eventUsed = [{}, {}]; s.skip = [false, false];
  if (s.scn?.hold != null && w === 1 && b - a > s.scn.hold) { s.phase = 'over'; s.winner = 1; s.holdFail = true; return s; } // 방어전: 점수차 한도를 넘기면 즉시 실패
  const dead = s.players.map(P => P.lives <= 0);
  if (dead[0] || dead[1]) { s.phase = 'over'; s.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0; return s; }
  if (w >= 0 && s.players[w].faction === 'shu' && s.players[w].hand.length <= TUNE.shu.deokK) draw(s.players[w]); // 인덕(손패 6장 이하일 때)
  s.players.forEach(P => { if (P.sunquan) draw(P); if (P.faction === 'qun') draw(P); }); // 군웅 징발: 라운드마다 1장 추가 드로우
  if (s.lanes || s.grid) s.players.forEach((P, i) => { if (w !== i) draw(P); }); // 만회: 라운드에 진 쪽 1장 추가 드로우
  s.round++; s.turn = w >= 0 ? w : s.first; qunAid(s); bossRound(s); scnRound(s);
  if (s.lanes) s.terrain = rollTerrain(s.seed, s.round);
  if (s.reward) makeOffers(s, w);
  return s;
}

// ── 판 사이 보상: 진영 카드 풀에서 3장을 보여주고 1장을 손패로 영입(+강화). 진 쪽은 S급 기회가 있음 ──
const OFFER_BONUS = { B: 2, A: 1, S: 0 };
function makeOffers(s, w) {
  const r = rng(s.seed + s.round * 4243);
  s.players.forEach((P, i) => {
    const have = new Set([...P.deck, ...P.hand, ...P.grave, ...units(P)].map(x => x.card.id));
    const pool = (s.pool[i] || []).filter(c => !have.has(c.id) && c.type !== 'weather');
    const by = t => shuffle(pool.filter(c => c.tier === t), r), b = by('B'), a = by('A'), h = by('S');
    const want = ['B', 'A', w !== i ? 'S' : 'A'], src = { B: b, A: a, S: h }, out = [];
    for (const t of want) { const c = src[t].shift() || ['B', 'A', 'S'].map(k => src[k].shift()).find(Boolean); if (c && !out.some(o => o.card.id === c.id)) out.push({ card: c, bonus: OFFER_BONUS[c.tier] }); } // 해당 등급이 바닥나면 다른 등급에서 하나 빼서 채움(중복 방지)
    s.offers[i] = out.length ? out : null;
    if (s.offers[i] && s.auto[i]) pickReward(s, i, bestOffer(s.offers[i]));
  });
  if (s.offers.some(Boolean)) s.phase = 'reward';
}
const bestOffer = offs => offs.reduce((bi, o, i) => (o.card.power + o.bonus + (o.card.tier === 'S' ? 3 : 0) > offs[bi].card.power + offs[bi].bonus + (offs[bi].card.tier === 'S' ? 3 : 0) ? i : bi), 0);
export function pickReward(s, p, idx) {
  const offs = s.offers[p]; if (!offs || !offs[idx]) throw new Error('보상 선택 불가');
  const o = offs[idx], u = inst(o.card, ++s.uid, p); u.power = o.card.power + o.bonus; s.players[p].hand.push(u); s.offers[p] = null;
  if (s.phase === 'reward' && !s.offers.some(Boolean)) s.phase = 'play';
  return s;
}

// 규칙 엔진: UI 없는 순수 로직. 덱·지도자·생명은 외부 입력(런 모드 대비). 상태는 JSON 직렬화 가능.
import { TUNE } from './tune.js';
import { RELICS } from './relic.js';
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
/** 줄마다 내리는 날씨. s.weather[p]는 p쪽 필드에 내린 날씨이고, 두 편이 따로 가진다 */
const noWeather = () => ({ front: null, ranged: null, tactic: null });
/** 날씨를 두 편이 함께 쓰던 때(12/28 이전)에 저장한 전투를 지금 형식으로 바꾼다 */
export function oldFight(s) {
  if (Array.isArray(s.weather)) return s;
  const w = s.weather, by = s.wsrc; s.weather = [0, 1].map(p => Object.fromEntries(ROWS.map(r => [r, w[r] && by?.[r] !== p ? w[r] : null]))); delete s.wsrc; return s;
}
const inst = (c, uid, owner) => ({ uid, card: c, power: c.power || 0, row: null, owner, home: owner }); // home: 원래 주인(뺏기거나 용병으로 상대 필드에 가면 owner와 달라짐)
const rollTerrain = (seed, round) => shuffle(TERRAINS, rng((seed * 7 + round * 131 + 5) >>> 0));
export const QUN_AID = 2; // 군웅 라운드 보너스 기본값(TUNE.qun.aid로 덮어씀)
/** 라운드 합계 보너스. 이유(k)를 bonusWhy에 남겨 화면이 '선공 +3'처럼 보여준다 */
const addBonus = (s, p, n, k) => { if (!n) return; s.bonus[p] += n; const w = (s.bonusWhy ||= [{}, {}])[p]; w[k] = (w[k] || 0) + n; };
const qunAid = s => s.players.forEach((P, i) => { if (P.faction === 'qun') addBonus(s, i, TUNE.qun.aid, '지원'); addBonus(s, i, s.handicap?.[i] || 0, '사기'); }); // 핸디캡: 연승 모드에서 AI에게 라운드마다 주는 보너스 // 군웅 지원군: 라운드 시작 합계 +2
const hasKw = (u, k) => (u.card.kw || []).includes(k);
export const GROW_CAP = { seongjang: 4, manseong: 6 };
/** 성장·대기만성: 지금까지 이 효과로 오른 양(u.grown)이 최대치가 될 때까지 n씩 오른다. 피해나 다른 효과로 바뀐 전력은 세지 않는다 */
const growBy = (u, kw, n) => { if ((u.grown || 0) >= GROW_CAP[kw]) return; u.power += n; u.grown = (u.grown || 0) + n; };
/** 필드를 떠났던 카드를 처음 전력으로 되돌린다 */
const renew = u => { u.power = u.card.power; delete u.grown; };

/** setup: { decks:[cards[],cards[]], factions:['shu','wei'], leaders:[leader|null,..], bonds, seed, lives } */
export function newGame({ decks, factions = [null, null], leaders = [null, null], bonds = [], seed = 1, lives = LIVES, lanes = false, grid = false, reward = false, pool = [[], []], auto = [true, true], firstEdge = 0, handicap = [0, 0], boss = null, scn = null, relics = null }) {
  const r = rng(seed); let n = 0;
  const players = decks.map((d, i) => {
    const deck = shuffle(d.map(c => inst(c, ++n, i)), r);
    return { faction: factions[i], leader: leaders[i] ? { ...leaders[i], used: false, ...(relics?.[i]?.includes('geumnang') ? { extra: 1 } : {}) } : null, deck, hand: deck.splice(0, HAND), grave: [],
      idx: i, board: { front: [], ranged: [], tactic: [] }, lives: Array.isArray(lives) ? lives[i] : lives, passed: false, mulligans: MULLIGAN, sunquan: false, revealed: [], laneMode: !!lanes, gridMode: !!grid, ...(relics?.[i]?.length ? { relics: [...relics[i]], rel: {} } : {}) };
  });
  const s = { reward: !!reward, pool, auto, offers: [null, null], lanes: lanes ? LANES : 0, grid: !!grid, players, bonds, round: 1, turn: r() < .5 ? 0 : 1, phase: 'play', winner: null, history: [], uid: n,
    weather: [noWeather(), noWeather()], bonus: [0, 0], seed: Math.floor(r() * 2 ** 31) };
  if (lanes || grid) players.forEach(P => fairHand(P, r)); // 초반 불운 완화: 강한 카드 최소 보장
  s.terrain = lanes ? rollTerrain(s.seed, 1) : null;
  s.first = s.turn; s.handicap = handicap; s.boss = boss; s.scn = scn;
  if (scn?.off?.length) { const off = Object.fromEntries(scn.off.map(k => [k, 1])); players.forEach(P => { P.off = off; }); if (off.bond) s.bonds = []; if (off.ctr) s.fmatch = false; } // 순차 해금: fm 진형·결속, ctr 진형 상성, bond 인연, wx 날씨(덱에서 제외), corps 위 군단(연습 전투)
  if (scn?.foeOff?.length) players[1].off = { ...players[1].off, ...Object.fromEntries(scn.foeOff.map(k => [k, 1])) }; // 적만 못 쓰는 규칙(첫 전투: 나는 진형을 쓰고 적은 못 씀)
  if (scn?.lock) players.forEach((P, i) => { P.off = { ...P.off, lock: scn.lock[i] }; }); // 천하 모드: 아직 배우지 않은 진형
  if (scn) scnInit(s, r);
  if (firstEdge > 0 && r() < firstEdge) { const P = players[s.first], k = P.deck.reduce((bi, u, i) => (u.card.type !== 'weather' && u.power < P.deck[bi].power ? i : bi), 0); P.hand.push(...P.deck.splice(k, 1)); } // 선공 보정: 확률적으로 가장 약한 카드 1장을 추가 지급(선공이 불리해서)
  s.tempo = TUNE.tempo; addBonus(s, s.first, s.tempo, '선공'); qunAid(s); // 선공 보정: 1라운드 합계 +3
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
  if (c.wx) s.weather[c.wx.p][WEATHER_ROW[c.wx.kind]] = c.wx.kind;
  if (c.aidBonus) c.aidBonus.forEach((b, i) => { addBonus(s, i, b || 0, '지원'); });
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

export const units = P => ROWS.flatMap(r => P.board[r]);
// card.alien: 연승 모드에서 투항한 적장·보스가 고용한 용병(처음부터 포로 취급)
// 포로·용병: 원래 주인이 아닌 쪽 필드에 있는 유닛은 시너지(결속·진영·진형·오라)를 주지도 받지도 못함
const isAlien = (P, x) => !!x.card.alien || x.home != null && P.idx != null && x.home !== P.idx;
const mates = P => units(P).filter(x => !isAlien(P, x));
const draw = (P, n = 1) => { for (let i = 0; i < n && P.deck.length; i++) P.hand.push(P.deck.shift()); };
/** 사용한 더미(원래 내 카드만)를 섞어 덱으로 돌림. 전력은 처음 값으로 */
function reshuffle(P, i, r) {
  const back = P.grave.filter(u => u.owner === i); if (!back.length) return false;
  P.grave = P.grave.filter(u => u.owner !== i); for (const u of back) { renew(u); u.row = null; delete u.col; }
  P.deck.push(...shuffle(back, r)); return true;
}
const SUN = ['손견', '손책', '손권'];
/** 동료 인연에 필요한 인원(전국옥새가 있으면 2명) */
export const bondNeed = (relics, z) => (relics?.includes('oksae') ? Math.min(z.k, RELICS.oksae.need) : z.k);
/** 이 인연에 모인 인원. 필드의 장수에 내 지도자 1명을 더해 센다 */
export const bondHave = (P, z) => { const on = mates(P).filter(u => z.who.includes(u.card.name)), L = P.leader?.name; return on.length + (L && z.who.includes(L) && !on.some(u => u.card.name === L) ? 1 : 0); };
const bondBonus = (s, P, u) => {
  let b = 0;
  for (const z of s.bonds) if (u.card.bond && u.card.bond.includes(z.name) && bondHave(P, z) >= bondNeed(P.relics, z)) b += z.bonus + (P.faction === 'wu' ? TUNE.wu.bond : 0); // 오: 결속 보너스 +1
  if (P.faction === 'wu' && SUN.includes(u.card.name)) b += mates(P).filter(x => x !== u && SUN.includes(x.card.name)).length; // 손씨 혈연: 손견·손책·손권 서로 +1씩
  return b;
};
// 날씨 영향: 일반 유닛은 전력 1, 영웅은 진형 모드에서만 -TUNE.hero.wx(wxDown). 철벽 면역. 오(장강): 후열·책략열은 화공·수공 면역
/** 오나라 장강: 중열과 후열은 화공을 받지 않는다 */
const fireSafe = (P, row) => P.faction === 'wu' && row !== 'front';
/** 모든 날씨(폭우 포함)를 받지 않는 장수: 면역 능력, 내 필드의 태평요술(장각)·팔진도(제갈량, 후열만) */
const wxSafe = (P, u) => u.card.ability?.key === 'ironwall' || P.wxoff && !isAlien(P, u) || !isAlien(P, u) && mates(P).some(x => x.card.sk === 'taiping' || x.card.sk === 'palgin' && u.row === 'tactic');
function weatherHits(s, P, u) {
  const k = s.weather[P.idx][u.row];
  if (!k || u.card.immune && !(P.gridMode && TUNE.hero.wx) || wxSafe(P, u)) return false;
  if (fireSafe(P, u.row) && (k === 'fire' || k === 'flood')) return false;
  return true;
}
const wxDown = (u, v) => (u.card.immune ? Math.max(1, v - TUNE.hero.wx) : 1); // 날씨를 맞은 장수의 전력
/** 창병 카운터: 상대 기병 1기당 +perCav (최대 max). 상대가 기병을 내면 오르므로 화면에 이유를 표시한다 */
export const spearGain = (s, p, u) => u.card.troop === 5 && !s.lanes && !u.card.immune && !isAlien(s.players[p], u) && !weatherHits(s, s.players[p], u) ? Math.min(TUNE.spear.max, TUNE.spear.perCav * units(s.players[1 - p]).filter(x => x.card.troop === 1).length) : 0;
/** 대응: 상대가 한 일(기병 배치·S급 배치·패스) 때문에 오르는 전력. 내 시너지와 구별해 보여주려고 이유(k)를 함께 돌려준다 */
export function reactOf(s, p, u) {
  const P = s.players[p], O = s.players[1 - p]; if (isAlien(P, u) || !u.card.immune && weatherHits(s, P, u)) return null;
  const g = spearGain(s, p, u); if (g) return { k: 'cav', n: g };
  if (u.card.sk === 'hubal' && O.passed && s.passer !== p) return { k: 'pass', n: 4 }; // 사마의 후발제인
  if (u.card.sk === 'dingjun' && units(O).some(x => x.card.tier === 'S')) return { k: 'S', n: 4 }; // 황충 노장
  return null;
}
/** 병종 효과: 내 필드에서 선 자리만 보고 오르는 전력. 영웅·포로·날씨 맞은 장수는 받지 않는다(창병의 기병 대응은 spearGain) */
export function troopGain(s, p, u) {
  const P = s.players[p]; if (u.card.immune || isAlien(P, u) || weatherHits(s, P, u)) return 0;
  const row = P.board[u.row].filter(x => x !== u && !isAlien(P, x)), T = u.card.troop;
  if (T === 3) return Math.min(TUNE.sword.max, TUNE.sword.per * row.filter(isInf).length); // 검병 방어: 같은 줄 아군 보병 1명당 +1 (최대 +2)
  if (!s.grid) return 0;
  if (T === 2) return u.row === 'front' ? TUNE.halberd.front : 0;
  if (T === 4) { const X = relicOf(P, 'jegal'); return (X?.k || 1) * Math.min(TUNE.repeater.max, TUNE.repeater.per * row.filter(x => x.card.troop === 4 || X?.bow && x.card.troop === 6).length); }
  if (T === 6) { const k = ROWS.indexOf(u.row); return k > 0 && P.board[ROWS[k - 1]].some(x => x.col === u.col && !isAlien(P, x)) ? TUNE.bow.cover : 0; }
  return 0;
}
/** 카드의 현재 전력. why를 주면 더해진 이유를 { cheer 응원, rx 대응, trait 병종·진영 특성, sk 능력 }에 누적한다(점수 구성 표시용) */
export function unitPower(s, p, u, why = null) {
  const P = s.players[p];
  if (isAlien(P, u)) return weatherHits(s, P, u) ? wxDown(u, u.power) : Math.max(1, u.power); // 포로·용병: 기본 전력만
  const row = (P.board[u.row] || []).filter(x => !isAlien(P, x));
  const bond = bondBonus(s, P, u);
  const en = s.lanes ? units(s.players[1 - p]).filter(x => x.lane === u.lane) : [], T0 = u.card.troop;
  const cUp = en.some(x => beats(T0, x.card.troop)) ? 2 : 0, cDn = !u.card.immune && en.some(x => beats(x.card.troop, T0)) ? 2 : 0; // 전선 상성
  const rx = reactOf(s, p, u)?.n || 0, combo = comboAura(P, u);
  const gift = relicPow(s, P, u);
  const aura = gift + cUp - cDn + rx + (s.lanes && s.terrain ? terrBonus(s.terrain[u.lane], T0) : 0) + (u.row === 'front' && mates(P).some(x => x.card.sk === 'yi') && mates(P).some(x => x.card.name === '유비' || x.card.name === '장비') ? 1 : 0) // 관우 의리
    + combo // 조합(사건 콤보)
    + (NAMAN.includes(u.card.name) && namanN(P) >= 3 ? 1 : 0) // 남만 연합 3명 이상: 남만 유닛 +1
    + (u.card.sk === 'twin' && mates(P).some(x => x !== u && x.card.sk === 'twin') ? TUNE.sk.twin.pair : u.card.sk === 'twin' ? TUNE.sk.twin.solo : 0) // 안량·문추 쌍웅
    + (u.card.faction === 'wu' && mates(P).some(x => x.card.sk === 'tiger') ? 1 : 0) // 손견 강동의 호랑이
    + (u.card.sk === 'baima' ? Math.min(TUNE.sk.baima.max, TUNE.sk.baima.per * mates(P).filter(x => x.card.troop === 1).length) : 0) // 공손찬 백마의종
    + (u.card.sk === 'xianzhen' ? (mates(P).some(x => x.card.name === '여포') ? TUNE.sk.xianzhen.lubu : TUNE.sk.xianzhen.solo) : 0) // 고순 함진영
    + (u.card.sk === 'ally' ? Math.min(4, mates(P).filter(x => x !== u && x.card.faction === 'qun').length) : 0); // 원소 연합
  if (why) { why.rx += rx; why.sk += aura - rx - combo - gift; why.relic = (why.relic || 0) + gift; }
  if (weatherHits(s, P, u)) return wxDown(u, u.power + bond + aura);
  if (u.card.immune) return Math.max(1, u.power + bond + aura);
  let v = u.power + bond + aura;
  const cheer = row.filter(x => x !== u && x.card.ability?.key === 'morale').length, snow = hasKw(u, 'nundeongi') ? Math.min(4, Math.max(0, (P.plays || 0))) : 0; // 눈덩이: 이번 판에 낸 카드 수 비례
  v += cheer + snow; const v0 = v;
  const O = s.players[1 - p], T = u.card.troop;
  v += troopGain(s, p, u);
  if (P.faction === 'wei' && !P.off?.corps && u.card.faction === 'wei' && row.filter(x => x.card.faction === 'wei').length >= 3) v += TUNE.wei.corps + (relicOf(P, 'guseok')?.n || 0); // 위 군단
  if (P.faction === 'shu' && T === 4 && !s.lanes && row.filter(x => x.card.troop === 4).length >= TUNE.shu.jgMin) v += 1; // 촉 제갈연노(전선 모드 제외)
  if (P.faction === 'wu' && u.row === 'tactic' && row.length >= TUNE.wu.navyMin) v += TUNE.wu.navy + (relicOf(P, 'nuseon')?.n || 0); // 오 수전
  if (P.faction === 'qun' && T === 1) v += TUNE.qun.cav + (relicOf(P, 'anjang')?.n || 0); // 군웅 경기병
  const tally = relicOf(P, 'byeongbu'), rel = tally && u.card.soldier && row.filter(x => x.card.soldier).length >= tally.min ? tally.n : 0; // 병부: 같은 줄 병사 min명 이상
  if (why) { why.cheer += cheer; why.sk += snow; why.trait += v - v0; why.relic = (why.relic || 0) + rel; }
  v += rel;
  return Math.max(1, v);
}
// ── 남만 연합: 맹획·축융·타사대왕·올돌골 중 2명 이상이 내 필드에 모이면 야수(코끼리·호랑이·독사)가 나타남. 일반 칸을 쓰지 않고 합계에만 더해짐.
//    3명 이상이면 남만 유닛 전원 +1, 4명이면 야수 전력 +2. 남만 유닛이 쓰러지면 야수도 함께 사라짐.
export const NAMAN = ['맹획', '축융', '타사대왕', '올돌골'];
export const BEAST_DEF = [{ id: 'beast_elephant', name: '코끼리', power: 5 }, { id: 'beast_tiger', name: '호랑이', power: 4 }, { id: 'beast_snake', name: '독사', power: 3 }];
export const namanN = P => new Set(mates(P).filter(u => NAMAN.includes(u.card.name)).map(u => u.card.name)).size;
export function beastsOf(P) { const n = namanN(P), k = n >= 2 ? Math.min(3, n - 1) : 0; return [...BEAST_DEF.slice(0, k).map(b => ({ ...b, power: b.power + (n >= 4 ? 2 : 0) })), ...(P.summon || [])]; } // summon: 맹획 지도자가 부른 야수(그 라운드만)
// ── 조합: 지정한 장수가 내 필드에 모이면 효과. 내 지도자도 1명으로 센다(field면 필드의 장수만). aura=유지되는 보너스, onComplete=마지막 장수를 낼 때 1번 발동 ──
export const COMBOS = [
  { id: 'yeonhwan', name: '연환계', who: ['여포', '동탁', '초선'], need: 3, onComplete: 'diaochan', desc: '세 명이 모이면 초선의 이간으로 여포가 동탁을 처단해요. 동탁은 사라지고 여포 +12, 초선 +2 (영구)', field: true },
  { id: 'miin', name: '미인계', who: ['여포', '초선'], need: 2, aura: { 여포: 2 }, desc: '초선이 곁에 있으면 여포 +2' },
  { id: 'hebuk', name: '하북 맹장', who: ['원소', '안량', '문추'], need: 3, aura: { '*': 2 }, desc: '원소·안량·문추가 함께 있으면 세 명 모두 +2' },
  { id: 'ganeon', name: '전풍의 간언', who: ['원소', '전풍'], need: 2, onComplete: 'ganeon', desc: '둘이 모이면 전풍의 간언으로 상대 최강 장수 -3 (한 번)' },
  { id: 'mosa', name: '하북 모사', who: ['저수', '전풍', '심배'], need: 2, aura: { '*': 2 }, desc: '저수·전풍·심배 중 2명 이상이면 이 모사들 모두 +2' },
  { id: 'dongdang', name: '서량 도당', who: ['동탁', '이각', '곽사', '화웅', '이유'], need: 3, aura: { '*': 2 }, desc: '동탁·이각·곽사·화웅 중 3명 이상이면 이 장수들 모두 +2' },
  { id: 'seoryang', name: '서량 연합', who: ['마등', '한수'], need: 2, aura: { '*': 2 }, desc: '마등과 한수가 함께 있으면 둘 다 +2' },
  { id: 'hapbi', name: '합비 800 돌격', who: ['장료', '악진', '이전'], need: 3, onComplete: 'ganeon', desc: '장료·악진·이전이 모이면 상대 최강 장수 -3 (한 번)' },
  { id: 'beonseong', name: '번성 사수', who: ['조인', '만총', '서황'], need: 3, aura: { '*': 2 }, desc: '조인·만총·서황이 함께 있으면 셋 모두 +2' },
  { id: 'eupcham', name: '읍참마속', who: ['제갈량', '마속'], need: 2, onComplete: 'eupcham', desc: '제갈량이 마속을 벱니다. 마속은 사라지고 제갈량 +8, 왕평 +3 (영구)', field: true },
  { id: 'chulsa', name: '출사표', who: ['제갈량', '위연', '왕평', '마대', '요화', '강유'], req: '제갈량', need: 3, aura: { '*': 2 }, desc: '제갈량과 북벌 장수 2명 이상이면 이들 모두 +2' },
  { id: 'jeokbyeok', name: '적벽 화공', who: ['주유', '황개', '감택'], need: 3, onComplete: 'jeokbyeok', desc: '주유·황개·감택이 모이면 상대 후열에 화공 (한 번)' },
  { id: 'baegui', name: '백의도강', who: ['여몽', '육손'], need: 2, onComplete: 'baegui', desc: '여몽·육손이 모이면 상대 최강 장수 -4 (한 번)' },
];
export const combosOf = P => { if (P.off?.bond) return []; const names = new Set(mates(P).map(u => u.card.name)); return COMBOS.map(c => { const here = n => names.has(n) || !c.field && P.leader?.name === n, have = c.who.filter(here).length; return { c, have, on: have >= c.need && (!c.req || here(c.req)) }; }); };
const comboAura = (P, u) => { let b = 0; for (const { c, on } of combosOf(P)) if (on && c.aura && c.who.includes(u.card.name)) b += c.aura[u.card.name] ?? c.aura['*'] ?? 0; return b; };
/** 장수가 필드에 놓이거나 부활해 조합을 완성하면 효과를 낸다. 조합마다 한 판에 한 번 */
function comboDone(s, p, u) {
  const P = s.players[p]; if (isAlien(P, u)) return;
  for (const { c, on } of combosOf(P)) if (on && c.onComplete && c.who.includes(u.card.name) && !P.once?.[c.id]) { (P.once ||= {})[c.id] = true; comboFx(s, p, c); }
}
function comboFx(s, p, cb) {
  const P = s.players[p], O = s.players[1 - p]; (s.comboLog ||= []).push({ p, id: cb.id, round: s.round });
  if (cb.onComplete === 'diaochan') { const d = mates(P).find(u => u.card.name === '동탁'), l = mates(P).find(u => u.card.name === '여포'), c = mates(P).find(u => u.card.name === '초선'); if (d) kill(P, d); if (l) l.power += 12; if (c) c.power += 2; }
  if (cb.onComplete === 'ganeon') dmg(O, pickBy(s, hurts(O, 'any'), 'max'), 3);
  if (cb.onComplete === 'baegui') dmg(O, pickBy(s, hurts(O, 'any'), 'max'), 4);
  if (cb.onComplete === 'eupcham') { const m = mates(P).find(u => u.card.name === '마속'); if (m) kill(P, m); for (const u of mates(P)) u.power += { 제갈량: 8, 왕평: 3 }[u.card.name] || 0; }
  if (cb.onComplete === 'jeokbyeok') applyWeather(s, p, 'fire');
}
// ── 연승 모드 보스 규칙: boss={p, rule}. 라운드 시작마다 발동(첫 라운드 포함). 효과는 s.bossLog에 남겨 UI가 알려줌 ──
export const BOSS_RULES = {
  cao: { name: '조조의 지략', text: '매 라운드 시작에 손패에서 약한 카드 2장을 덱으로 돌려보내고 새로 뽑아요', up: '매 라운드 시작에 손패에서 약한 카드 3장을 덱으로 돌려보내고 새로 뽑아요' },
  liu: { name: '유비의 인덕', text: '매 라운드 시작에 카드를 1장 더 뽑아요', up: '매 라운드 시작에 카드를 2장 더 뽑아요' },
  sun: { name: '강동의 화계', text: '매 라운드 시작에 내 한 줄에 날씨(화공·수공·안개)가 내려요', up: '매 라운드 시작에 내 두 줄에 날씨(화공·수공·안개)가 내려요' },
  dong: { name: '동탁의 폭정', text: '매 라운드 시작에 내 손패에서 가장 강한 장수 1장이 버려져요', up: '매 라운드 시작에 내 손패에서 가장 강한 장수 1장이 버려지고, 동탁은 1장을 뽑아요' },
  yuan: { name: '원소의 대군', text: '매 라운드 시작에 적 합계 +3' },
  zhuge: { name: '제갈량의 신산', text: '매 라운드 시작에 적 합계 +2, 내 손패 2장을 엿봐요' },
  sima: { name: '사마의의 지구전', text: '2라운드부터 매 라운드 시작에 적 합계 +5' },
};
/** 보스 규칙 설명. up: 천명으로 강해진 규칙 */
export const bossText = (rule, up) => (up && BOSS_RULES[rule].up) || BOSS_RULES[rule].text;
function bossRound(s) {
  const b = s.boss; if (!b) return; const P = s.players[b.p], O = s.players[1 - b.p]; const log = { round: s.round, rule: b.rule, note: '' };
  if (b.rule === 'liu') draw(P, b.up ? 2 : 1);
  if (b.rule === 'yuan') addBonus(s, b.p, 3, '보스');
  if (b.rule === 'zhuge') { addBonus(s, b.p, 2, '보스'); O.hand.filter(u => !P.revealed.includes(u.uid)).slice(0, 2).forEach(u => P.revealed.push(u.uid)); }
  if (b.rule === 'sima' && s.round >= 2) addBonus(s, b.p, 5, '보스');
  if (b.rule === 'cao') { const un = P.hand.filter(u => u.card.type !== 'weather').sort((x, y) => x.power - y.power).slice(0, b.up ? 3 : 2); for (const t of un) { P.hand.splice(P.hand.indexOf(t), 1); P.deck.push(t); } draw(P, un.length); }
  if (b.rule === 'dong') { const t = O.hand.filter(u => u.card.type !== 'weather').sort((x, y) => y.power - x.power)[0]; if (t) { O.hand.splice(O.hand.indexOf(t), 1); O.grave.push(t); log.note = t.card.name; } if (b.up) draw(P); }
  if (b.rule === 'sun') { const kinds = ['fire', 'flood', 'fog'], k0 = Math.floor(rng(s.seed + s.round * 7)() * 3), got = b.up ? [kinds[k0], kinds[(k0 + 1) % 3]] : [kinds[k0]]; for (const kind of got) s.weather[1 - b.p][WEATHER_ROW[kind]] = kind; log.note = got.join(); }
  (s.bossLog ||= []).push(log);
}
export const rowScore = (s, p, row) => s.players[p].board[row].reduce((a, u) => a + unitPower(s, p, u), 0);
export const score = (s, p) => ROWS.reduce((a, r) => a + rowScore(s, p, r), 0) + s.bonus[p] + beastsOf(s.players[p]).reduce((a, b) => a + b.power, 0) + bondGain(s, p) + relicGain(s, p);

// ── 3x3 진형: 필드 칸 (줄 0=전열·1=중열·2=후열) × (칸 0~2). 완성하면 결속(구성 카드 전력 합 × 배율) ──
// 병종 칸: i=보병(검·극·창) c=기병 a=궁·연노, 대문자=진영 고유 조건
const isInf = u => [2, 3, 5].includes(u.card.troop), isCav = u => u.card.troop === 1, isRng = u => [4, 6].includes(u.card.troop);
const SLOT = {
  i: isInf, c: isCav, a: isRng,
  C: u => isCav(u) && u.card.faction === 'wei', I: u => isInf(u) && u.card.faction === 'wei',
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(k => [k, u => u.card.troop === k])), // 숫자: 그 병종만(병종 특수 진형)
  G: u => u.card.name === '제갈량', S: u => SUN.includes(u.card.name), H: u => u.card.faction === 'qun' && u.card.tier === 'S',
};
export const slotTroop = k => ({ i: 'i', c: 'c', a: 'a', C: 'c', I: 'i', 1: 'c', 2: 'i', 3: 'i', 5: 'i', 4: 'a', 6: 'a' })[k] || 'h';
export const matrixOf = P => ROWS.map(r => [0, 1, 2].map(c => P.board[r].find(u => u.col === c && !isAlien(P, u)) || null));
// ── 진형: 모든 칸의 병종까지 맞아야 완성(좌우 반전 인정). shape는 전열/중열/후열 순 ──
const F_ = (id, name, shape, desc, fac) => {
  const cells = shape.flatMap((row, r) => [...row].map((k, c) => (k === '.' ? null : [r, c, k])).filter(Boolean));
  const mir = cells.map(([r, c, k]) => [r, 2 - c, k]), key = a => a.map(x => x.join('')).sort().join();
  return { id, name, shape, desc, fac, need: cells.length, vars: key(mir) === key(cells) ? [cells] : [cells, mir] };
};
export const FORMATIONS = [
  F_('bangjin', '방진', ['iii', '...', '...'], '전열 3칸에 보병'),
  F_('jangsa', '장사진', ['.i.', '.i.', '.a.'], '가운데 세로줄에 보병·보병·궁노'),
  F_('hakik', '안행진', ['c..', '.i.', '..a'], '사선으로 기병·보병·궁노'),
  F_('chuhaeng', '추행진', ['.c.', 'i.i', '...'], '전열 가운데 기병, 중열 양끝 보병'),
  F_('eorin', '어린진', ['.i.', 'ii.', '.a.'], '장사진에 중열 옆칸 보병을 더한 모양'),
  F_('hagik', '학익진', ['c.c', '.i.', '.a.'], '전열 양끝 기병, 가운데 보병과 궁노'),
  F_('wonjin', '원진', ['.i.', 'cic', '.a.'], '장사진에 중열 양옆 기병을 더한 십자 모양'),
  F_('bongsi', '봉시진', ['.c.', 'i.i', 'a.a'], '추행진에 후열 양끝 궁노를 더한 화살촉 모양'),
  F_('eonwol', '언월진', ['c.c', 'i.i', '.a.'], '전열 양끝 기병, 중열 양끝 보병, 후열 가운데 궁노'),
  F_('palmun', '팔문금쇄진', ['iii', 'c.c', 'aaa'], '전열 보병 3, 중열 양끝 기병, 후열 궁노 3 (중앙은 비워도 돼요)'),
  F_('gundan', '군단진', ['CIC', '...', '...'], '전열에 위 기병·위 보병·위 기병', 'wei'),
  F_('paljin', '팔진도', ['.i.', 'aGa', '...'], '중앙에 제갈량, 양옆 궁노, 앞에 보병', 'shu'),
  F_('gangdong', '강동진', ['SiS', '...', '...'], '전열 양끝에 손견·손책·손권 중 2명, 가운데 보병', 'wu'),
  F_('hamjin', '함진영', ['cHc', '...', '...'], '전열 가운데 군웅 S급, 양옆 기병', 'qun'),
  // 병종 특수 진형: 한 병종 6명. 기병은 아무 칸에나 6명(any)이고, 나머지는 그 병종이 설 수 있는 두 줄을 모두 채운다
  { ...F_('six1', '6기병', ['111', '111', '111'], '아무 칸에나 기병 6명'), need: 6, any: true },
  F_('six5', '6창병', ['555', '555', '...'], '전열과 중열을 모두 창병으로'),
  F_('six3', '6검병', ['333', '333', '...'], '전열과 중열을 모두 검병으로'),
  F_('six2', '6극병', ['222', '222', '...'], '전열과 중열을 모두 극병으로'),
  F_('six6', '6궁병', ['...', '666', '666'], '중열과 후열을 모두 궁병으로'),
  F_('six4', '6연노', ['...', '444', '444'], '중열과 후열을 모두 연노병으로'),
];
/** 결속 배율(10배 정수): 진형 칸 수 → 배율 */
export const bondMult = need => TUNE.bond[need] || 10;
const subset = (a, b) => a.every(([r, c]) => b.some(([y, x]) => y === r && x === c));
/** 진형 현황. inst: 지금 갖춘 진형 하나만 [{cells, v}] (깨진 결속이어도 모양이 남아 있으면 유지), sub: 모양은 갖췄지만 더 큰 진형에 밀림,
 *  broken: 이번 라운드에 결속이 깨짐('counter' 상성 / 'lost' 카드가 쓰러짐), bonded: 결속 중, blocked: 다른 병종이 자리를 막음, have/need: 진행도 */
export const formationsOf = (P, pw = u => u.power) => { // pw: 자리를 가리지 않는 진형에서 강한 순을 정할 전력(결속할 때는 화면에 보이는 전력)
  if (P.off?.fm) return []; // 시나리오 초반: 아직 배우지 않은 규칙
  const m = matrixOf(P), brk = P.broken || {};
  const all = FORMATIONS.filter(f => (!f.fac || f.fac === P.faction) && !P.off?.lock?.includes(f.id)).map(f => {
    let have = 0, open = false, full = null;
    if (f.any) { // 자리를 가리지 않는 진형: 조건에 맞는 장수가 need명 이상이면 전력이 높은 need명으로 이룬다
      const v = f.vars[0], on = v.filter(([r, c, k]) => m[r][c] && SLOT[k](m[r][c])), free = v.filter(([r, c]) => !P.board[ROWS[r]].some(u => u.col === c)).length;
      return { f, have: Math.min(on.length, f.need), need: f.need, blocked: on.length + free < f.need, broken: brk[f.id] || null, bonded: P.bond?.id === f.id, mult: bondMult(f.need),
        full: on.length < f.need ? null : on.sort((a, b) => pw(m[b[0]][b[1]]) - pw(m[a[0]][a[1]])).slice(0, f.need) };
    }
    for (const v of f.vars) {
      let h = 0, bad = false; for (const [r, c, k] of v) { const u = m[r][c]; if (u) { if (SLOT[k](u)) h++; else bad = true; } }
      if (ROWS.some((r, ri) => P.board[r].some(u => isAlien(P, u) && v.some(([y, x]) => y === ri && x === u.col)))) bad = true; // 포로·용병이 자리를 차지
      if (!bad) { open = true; have = Math.max(have, h); if (h === f.need && !full) full = v; }
    }
    return { f, have, need: f.need, blocked: !open, broken: brk[f.id] || null, bonded: P.bond?.id === f.id, mult: bondMult(f.need), full };
  });
  const done = all.filter(x => x.full), sum = x => x.full.reduce((t, [r, c]) => t + m[r][c].power, 0);
  // 깨진 진형의 일부일 뿐인 작은 진형으로는 되살아나지 않는다
  const live = done.filter(x => !x.broken && !done.some(y => y.broken && y !== x && subset(x.full, y.full)));
  const rank = (a, b) => b.need - a.need || b.bonded - a.bonded || sum(b) - sum(a);
  const on = live.sort(rank)[0] || done.sort(rank)[0] || null;
  return all.map(({ full, ...x }) => ({ ...x, inst: x.f === on?.f ? [{ cells: full.map(([r, c]) => [r, c]), v: x.mult }] : [], sub: !!full && x.f !== on?.f }));
};
export const heldOf = (P, pw) => formationsOf(P, pw).find(x => x.inst.length) || null;
// 진형 상성: 5형 순환, 바로 다음 하나만 이긴다. 이기는 형을 상대가 갖추면 결속이 깨진다.
export const FTYPE = { bangjin: 'bang', gundan: 'bang', hakik: 'hak', hagik: 'hak', eonwol: 'hak', gangdong: 'hak', eorin: 'eor', chuhaeng: 'eor', hamjin: 'eor', wonjin: 'won', paljin: 'won', palmun: 'won', jangsa: 'jang', bongsi: 'jang',
  six5: 'bang', six3: 'bang', six2: 'bang', six1: 'jang', six6: 'eor', six4: 'eor' }; // 병종 특수 진형: 보병(방진형) > 기병(장사진형) > 궁노(어린진형)
export const FBEATS = { bang: ['jang'], jang: ['eor'], eor: ['won'], won: ['hak'], hak: ['bang'] };
export const FNAME = { bang: '방진', hak: '안행진', eor: '어린진', won: '원진', jang: '장사진' };
const doneTypes = P => new Set(formationsOf(P).filter(x => x.inst.length).map(x => FTYPE[x.f.id])); // 지금 갖춘 진형의 형(최대 1개)
/** 상성 현황: p 기준 [{mine,theirs}] (mine이 theirs를 이김) */
export function matchupsOf(s, p) {
  if (!s.grid || s.fmatch === false) return [];
  const mine = doneTypes(s.players[p]), foe = doneTypes(s.players[1 - p]), o = [];
  for (const a of mine) for (const b of FBEATS[a]) if (foe.has(b)) o.push({ mine: a, theirs: b });
  return o;
}
/** 결속 갱신: 판이 바뀔 때마다 부른다. P.bond = {id, cells, mult} | null, P.broken = {진형 id: 이유} (라운드마다 초기화) */
export function syncBonds(s) {
  if (!s.grid) return s;
  for (let k = 0; k < 8; k++) {
    let again = false;
    for (const P of s.players) {
      P.broken ||= {}; const L = formationsOf(P);
      if (P.bond) { const x = L.find(y => y.f.id === P.bond.id); if (!x.inst.length && !x.sub) { P.broken[P.bond.id] = 'lost'; P.bond = null; again = true; } }
    }
    if (again) continue;
    const held = s.players.map((P, i) => heldOf(P, u => unitPower(s, i, u)));
    s.players.forEach((P, i) => {
      const h = held[i], foe = held[1 - i]; if (!h || h.broken) { if (h) P.bond = null; return; }
      if (foe && s.fmatch !== false && FBEATS[FTYPE[foe.f.id]].includes(FTYPE[h.f.id])) { P.broken[h.f.id] = 'counter'; P.bond = null; again = true; return; }
      P.bond = { id: h.f.id, cells: h.inst[0].cells, mult: h.mult };
    });
    if (!again) break;
  }
  return s;
}
/** 결속 점수: {id, sum(구성 카드 전력 합), total(배율 적용), gain(늘어난 점수), mult} 또는 null */
export function bondScore(s, p) {
  const P = s.players[p], b = P.bond; if (!s.grid || !b) return null;
  const sum = b.cells.reduce((t, [r, c]) => { const u = P.board[ROWS[r]].find(x => x.col === c && !isAlien(P, x)); return t + (u ? unitPower(s, p, u) : 0); }, 0);
  const total = Math.floor(sum * b.mult / 10); return { id: b.id, sum, total, gain: total - sum, mult: b.mult / 10, cells: b.cells };
}
export const bondGain = (s, p) => bondScore(s, p)?.gain || 0;
const allowedRows = card => { const o = new Set(); for (const r of card.row) { if (r === 'front') { o.add('front'); o.add('ranged'); } else { o.add('ranged'); o.add('tactic'); } } return ROWS.filter(r => o.has(r)); };
const emptyCols = (P, row) => [0, 1, 2].filter(c => !P.board[row].some(x => x.col === c));
function place(P, u, rows) { for (const r of rows) { const e = emptyCols(P, r); if (e.length) { u.row = r; u.col = e[0]; P.board[r].push(u); return true; } } return false; }
const exposed = (Q, u) => Q.gridMode ? !ROWS.slice(0, ROWS.indexOf(u.row)).some(r => Q.board[r].some(x => x.col === u.col)) : !Q.laneMode || u.row === 'front' || !Q.board.front.some(x => x.lane === u.lane);
const normals = (P, row) => (row === 'any' ? units(P) : P.board[row]).filter(u => !u.card.immune);
const foes = (Q, row) => normals(Q, row).filter(u => exposed(Q, u));
const hurts = (Q, row) => (Q.gridMode && TUNE.hero.atk ? (row === 'any' ? units(Q) : Q.board[row]).filter(u => exposed(Q, u)) : foes(Q, row)); // 피해를 줄 수 있는 적(영웅 포함). 파괴·탈취는 foes
// 필드의 장수는 언제나 화면에 보이는 전력으로 비교한다
const sideOf = (s, u) => (s.players[0].board[u.row]?.includes(u) ? 0 : 1);
const seenPow = (s, u) => unitPower(s, sideOf(s, u), u);
const byShown = (s, arr) => arr.map(u => [u, seenPow(s, u)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); // 강한 순
const pickBy = (s, arr, how) => { let o, b; for (const u of arr) { const v = seenPow(s, u); if (!o || (how === 'max' ? v > b : v < b)) { o = u; b = v; } } return o; };
/** 필드를 떠난 카드를 원래 주인의 버린 더미로 보낸다(뺏긴 장수·상대 필드에 놓은 용병 포함) */
const sendHome = (s, P, u) => { const H = u.home == null ? P : s.players[u.home]; u.owner = H.idx; H.grave.push(u); };
const kill = (P, u) => {
  if (!P.board[u.row]?.includes(u)) return; // 이어진 효과로 먼저 쓰러짐
  P.board[u.row] = P.board[u.row].filter(x => x !== u); sendHome(HIT.s, P, u);
  const q = 1 - P.idx; // 보물: 상대의 행동으로 쓰러진 때만
  if (HIT.p === q) { if (!HIT.wx) relicOn(HIT.s, P.idx, 'hurt', u); relicOn(HIT.s, P.idx, 'lost', u); relicOn(HIT.s, q, 'kill', u); }
};
// ── 피해: 화면에 보이는 전력에서 적힌 숫자만큼 정확히 깎는다. 피해가 전력 이상이면 파괴(진형 모드). 영웅(S급)만 파괴되지 않고 1이 남는다 ──
let HIT = null; // 지금 처리 중인 행동 {s, p, rel: 이번 행동에 발동한 보물}. apply가 시작할 때마다 새로 만든다
const dmg = (P, us, n, byFire, hero) => { // us: 한 명 또는 한꺼번에 맞는 여러 명(모두 맞기 전 전력으로 판정). hero: 영웅도 파괴(제갈량 지도자)
  const s = HIT.s, L = [us].flat().filter(u => u && !(byFire && fireSafe(P, u.row)));
  if (L.length && HIT.skill && P.idx !== HIT.p) { HIT.plus = 0; relicOn(s, HIT.p, 'skill'); n += HIT.plus; HIT.skill = false; } // 칠성보도
  let dead = L.filter(u => s.grid && TUNE.smash.on && (!u.card.immune || hero) && n >= seenPow(s, u));
  if (L.length > 1) { // 한꺼번에 때릴 때 날씨를 맞은 장수는 가장 약한 1명만 쓰러진다
    const wet = dead.filter(u => !u.card.immune && weatherHits(s, P, u)).sort((a, b) => rawPower(s, a) - rawPower(s, b)).slice(1);
    if (wet.length) dead = dead.filter(u => !wet.includes(u));
  }
  for (const u of L) if (!dead.includes(u)) wear(s, u, n);
  const doom = HIT.doom; HIT.doom = dead; // 이미 쓰러지는 중인 장수는 이어진 효과가 고르지 않는다
  for (const u of dead) kill(P, u);
  HIT.doom = doom; if (L.length && P.idx !== HIT.p) relicOn(s, P.idx, 'hurt');
};
/** 날씨를 빼고 1 밑으로도 내려가는 실제 전력. 보너스로 버티는 장수는 u.power가 0 이하일 수 있다 */
function rawPower(s, u) { const W = s.weather[sideOf(s, u)], w = W[u.row]; W[u.row] = null; u.power += 99; const v = seenPow(s, u) - 99; u.power -= 99; W[u.row] = w; return v; }
const wear = (s, u, n) => { u.power -= Math.max(0, Math.min(n, rawPower(s, u) - 1)); }; // 파괴 없이 깎기만(최소 1)
/** 보너스가 사라져 1 밑으로 내려간 장수는 1로 맞춘다(다음에 받는 +가 숫자 그대로 오르도록) */
const floorPow = s => { for (const P of s.players) for (const u of units(P)) if (u.power < 1) { const v = rawPower(s, u); if (v < 1) u.power += 1 - v; } return s; };

// ── 보물(연승 모드). 정의는 src/relic.js, 가진 보물은 P.relics(이름표만), 이번 라운드 발동 횟수는 P.rel ──
const relicOf = (P, id) => (P.relics?.includes(id) ? RELICS[id] : null);
const bondOn = (s, P, z) => bondHave(P, z) >= bondNeed(P.relics, z);
const RELIC_SUM = { // 필드를 보고 늘 더해지는 합계
  oksae: (s, P, X) => X.n * (s.bonds.filter(z => bondOn(s, P, z)).length + combosOf(P).filter(x => x.on).length), // 켜진 인연 하나마다
  uicheon: (s, P, X) => X.n * mates(P).filter(u => u.card.troop === 3).length,
  manseok: (s, P, X) => { const a = P.board.tactic.filter(u => !isAlien(P, u) && (u.card.troop === 4 || u.card.troop === 6)); return a.length >= 3 ? X.n : 0; },
  byeongbeop: (s, P, X) => (P.bond && P.bond.cells.length >= X.need ? X.n : 0),
};
const RELIC_POW = { // 장수 한 명의 전력에 늘 더해지는 값(영웅 포함)
  jangpal: (s, P, u, X) => (u.row === 'front' && (u.card.troop === 5 || u.card.troop === 2) ? X.n : 0),
  bangcheon: (s, P, u, X) => (u.card.tier === 'S' && mates(P).filter(x => x.card.tier === 'S').length === 1 ? X.n : 0),
  gojeong: (s, P, u, X) => (s.bonds.some(z => u.card.bond?.includes(z.name) && bondOn(s, P, z)) || combosOf(P).some(x => x.on && x.c.who.includes(u.card.name)) ? X.n : 0),
};
const relicPow = (s, P, u) => { let n = 0; for (const id of P.relics || []) n += RELIC_POW[id]?.(s, P, u, RELICS[id]) || 0; return n; };
/** 늘 적용되는 보물이 지금 더하는 합계. id를 주면 그 보물만 */
export const relicGain = (s, p, id = null) => (s.players[p].relics || []).reduce((n, k) => n + (id && k !== id ? 0 : RELIC_SUM[k]?.(s, s.players[p], RELICS[k]) || 0), 0);
/** 늘 적용되는 보물 id 덕분에 지금 전력이 오른 장수 uid[](화면 표시용): 보물을 뺐을 때와 비교 */
export function relicUnits(s, p, id) {
  const P = s.players[p], R0 = P.relics; if (RELICS[id].when !== 'always' || RELIC_SUM[id] || !R0?.includes(id)) return [];
  const U = mates(P), now = U.map(u => unitPower(s, p, u)); P.relics = R0.filter(k => k !== id); const was = U.map(u => unitPower(s, p, u)); P.relics = R0; return U.filter((u, i) => now[i] > was[i]).map(u => u.uid);
}
/** 이번 라운드(once는 이번 판)에 발동할 수 있는 횟수를 다 쓴 보물인지 */
export const relicSpent = (P, id) => { const X = RELICS[id]; return !!X.once && !!P.once?.[id] || !!X.round && (P.rel?.[id] || 0) >= X.round; };
const corpsOn = P => P.faction === 'wei' && ROWS.some(r => P.board[r].filter(x => !isAlien(P, x) && x.card.faction === 'wei').length >= 3); // 위 군단이 켜진 줄이 있는지
const STEP = { front: 0, ranged: 1, tactic: 2 };
const RELIC_DO = { // 효과. 실제로 바뀐 것이 있으면 기록에 남길 내용을 돌려준다
  bonus(s, p, X) { const P = s.players[p], n = X.hand ? Math.min(X.max, X.n * P.hand.length) : X.n; if (!n) return null; addBonus(s, p, n, '보물'); if (X.also) draw(P, X.also); return { n }; },
  sharp(s, p, X) { HIT.plus = X.n; return { n: X.n }; },
  chain(s, p, X, u) { const O = s.players[1 - p], t = pickBy(s, hurts(O, 'any').filter(x => !HIT.doom?.includes(x) && Math.abs(x.col - u.col) + Math.abs(STEP[x.row] - STEP[u.row]) === 1 && (seenPow(s, x) > 1 || !x.card.immune)), 'max'); if (!t) return null; dmg(O, t, X.n); return { n: -X.n, to: [t.uid] }; }, // 상하좌우 옆칸
  mate(s, p, X, u) { const P = s.players[p], i = P.deck.findIndex(d => d.card.name !== u.card.name && d.card.bond?.some(b => u.card.bond?.includes(b))); if (i < 0) return null; const [d] = P.deck.splice(i, 1); P.hand.push(d); return { n: 1, to: [d.uid] }; },
  again(s, p) { const L = s.players[p].leader; if (!L.extra) return null; L.extra--; L.used = false; return { n: 1 }; },
  strike(s, p, X, u) { const O = s.players[1 - p], t = hurts(O, 'any').find(x => x.col === u.col); if (!t || seenPow(s, t) <= 1 && t.card.immune) return null; dmg(O, t, X.n); return { n: -X.n, to: [t.uid] }; }, // 맞은편(같은 세로줄 맨 앞) 적
  back(s, p, X, u) { const P = s.players[p]; if (u.owner !== p || (u.home ?? p) !== p) return null; P.grave.splice(P.grave.indexOf(u), 1); renew(u); u.row = null; delete u.col; u.used = u.fresh = false; P.hand.push(u); return { to: [u.uid] }; },
  draw(s, p, X) { const P = s.players[p], n = Math.min(X.n, P.deck.length); if (X.max != null && P.hand.length > X.max || !n) return null; draw(P, n); return { n, to: P.hand.slice(-n).map(x => x.uid) }; },
};
/** 보물이 발동하는 유일한 입구. when은 src/relic.js 참고. 한 행동에 보물마다 한 번, 발동하면 s.relicLog에 { round, p, id, n 바뀐 수치, to:[대상 uid] }를 발동한 순서대로 남긴다 */
function relicOn(s, p, when, u = null) {
  const P = s.players[p];
  for (const id of P.relics || []) {
    const X = RELICS[id]; if (X?.when !== when || X.troop && u?.card.troop !== X.troop || X.kw && !hasKw(u, X.kw) || X.corps && !corpsOn(P) || X.behind && s.history.at(-1)?.winner === p || relicSpent(P, id)) continue;
    if (when !== 'round') { if (HIT.rel[p + id]) continue; HIT.rel[p + id] = true; }
    const L = s.relicLog ||= [], at = L.length, r = RELIC_DO[X.do](s, p, X, u); if (!r) { if (when !== 'round') HIT.rel[p + id] = false; continue; } // 할 일이 없었으면 같은 행동에서 다시 기회를 준다
    P.rel[id] = (P.rel[id] || 0) + 1; if (X.once) (P.once ||= {})[id] = true; L.splice(at, 0, { round: s.round, p, id, ...r }); // 이 효과로 이어 발동한 보물보다 앞에 적음
  }
}

function applyWeather(s, p, kind) {
  if (HIT?.s === s && HIT.p === p) relicOn(s, p, 'weather');
  // 날씨는 상대 쪽에만 큰 피해를 준다(낸 사람 유닛은 면역). 한 장으로 판을 뒤집을 수 있음
  if (kind === 'clear') { s.weather = [noWeather(), noWeather()]; normals(s.players[p], 'any').filter(u => !isAlien(s.players[p], u)).forEach(u => { u.power += 1; }); } // 동남풍: 양쪽 날씨 해제 + 내 일반 유닛 +1
  else if (kind === 'rain') { const O = s.players[1 - p]; dmg(O, byShown(s, (O.gridMode && TUNE.hero.atk ? units(O) : normals(O, 'any')).filter(u => !wxSafe(O, u))).slice(0, 2), 4); } // 폭우: 상대 최강 2장 -4(날씨 면역은 빼고 고름)
  else { // 줄 날씨: 전력을 1로 낮추고, 원래 전력(이미 내린 날씨는 빼고 셈)이 TUNE.smash.wx 이하이던 가장 약한 1명은 파괴(영웅·앞 장수가 지키는 뒷줄 제외)
    const r = WEATHER_ROW[kind], O = s.players[1 - p], was = O.board[r].map(u => [u, rawPower(s, u)]).sort((a, b) => a[1] - b[1]); s.weather[1 - p][r] = kind;
    for (const [u, v] of was) if (s.grid && TUNE.smash.on && v <= TUNE.smash.wx && !u.card.immune && weatherHits(s, O, u) && exposed(O, u)) { HIT.wx = true; kill(O, u); HIT.wx = false; break; }
  }
}

/** 아직 보지 못한 상대 손패 / 그중 앞에서 n장을 공개 */
const unseen = (P, O) => O.hand.filter(x => !P.revealed.includes(x.uid)), showHand = (P, O, n) => unseen(P, O).slice(0, n).forEach(x => P.revealed.push(x.uid));
/** 덱에서 데려올 '장수'(병사·날씨 제외). fac을 주면 그 나라만 */
const isGeneral = (d, fac) => d.card.type !== 'weather' && !d.card.soldier && (!fac || d.card.faction === fac);
/** 유비의 인덕으로 되살릴 수 있는 카드: 내 병사나 B급이고 놓을 칸이 있어야 한다 */
const canInden = (s, p, x) => (x.card.tier === 'B' || x.card.soldier) && x.owner === p && (!s.grid || allowedRows(x.card).some(r => emptyCols(s.players[p], r).length));
/** 파기: 공개된 상대 카드 중 가장 강한 1장(없으면 무작위)을 버림 */
function discard(P, O, rr) {
  const known = O.hand.filter(x => P.revealed.includes(x.uid)).sort((a, b) => b.power - a.power || (b.card.tier === 'S') - (a.card.tier === 'S')), t = known[0] || O.hand[Math.floor(rr() * O.hand.length)];
  O.hand.splice(O.hand.indexOf(t), 1); O.grave.push(t); P.revealed = P.revealed.filter(x => x !== t.uid);
}
/** 카드의 능동 효과. t: 고른 대상 uid(없으면 자동), parts: 발동할 부분(생략하면 전부 = 진형 모드가 아닐 때의 등장 효과) */
function runEffects(s, p, u, t0 = null, parts = null) {
  const P = s.players[p], O = s.players[1 - p], c = u.card, row = u.row;
  const orow = row === 'tactic' ? 'front' : row;
  const behind = score(s, p) < score(s, 1 - p);
  const { key, val } = (!parts || parts.ab) && c.ability || {};
  const pick = (pool, how) => (t0 != null ? pool.find(x => x.uid === t0) : pickBy(s, pool, how));
  if (key === 'desperate' && behind) u.power += Math.ceil(val);
  if (key === 'vanguard') dmg(O, pick(hurts(O, orow), 'min'), Math.floor(val));
  if (key === 'firestrike') dmg(O, hurts(O, orow), 1, true);
  if (key === 'breakthrough' && rowScore(s, 1 - p, orow) >= 10) { const t = pick(foes(O, orow), 'max'); if (t) kill(O, t); }
  const T = parts ? 0 : c.troop; // 병종 고유효과
  if (T === 1) dmg(O, pickBy(s, [...foes(O, 'ranged'), ...foes(O, 'tactic')], 'min'), 1); // 기병 돌격: 상대 후방 최약 -1
  if (T === 2) dmg(O, pickBy(s, foes(O, 'front'), 'max'), 2); // 극병 파쇄: 상대 전열 최강 -2
  if (T === 4) dmg(O, pickBy(s, foes(O, 'any'), 'max'), TUNE.crossbow.dmg); // 연노병 저격: 상대 최강 1장 -3
  if (T === 5) dmg(O, pickBy(s, normals(O, 'any').filter(x => x.card.troop === 1), 'max'), TUNE.spear.hit); // 창병: 낼 때 상대 기병 1기 -2
  if (T === 6) dmg(O, s.grid && u.col != null ? normals(O, 'any').filter(t => t.col === u.col) : [...foes(O, 'ranged'), ...foes(O, 'tactic')], TUNE.archer.col, true); // 궁병 일제사격: 상대 같은 세로줄 전체 -1
  switch (!parts || parts.sk ? c.sk : null) { // S급 고유 스킬
    case 'inden': { const r = P.grave.filter(x => canInden(s, p, x)).sort((a, b) => b.card.power - a.card.power)[0]; if (r) { P.grave.splice(P.grave.indexOf(r), 1); r.lane = u.lane; renew(r); if (s.grid) place(P, r, allowedRows(r.card)); else { r.row = r.card.row[0]; P.board[r.row].push(r); } comboDone(s, p, r); } break; }
    case 'roar': if (!O.passed) (s.skip ||= [false, false])[1 - p] = true; u.power += TUNE.sk.roar; break;
    case 'palgin': draw(P); break;
    case 'tianxia': { const i = P.deck.findIndex(d => isGeneral(d, 'wei')); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'sinsan': { const top = P.deck.splice(0, 3).sort((a, b) => b.power - a.power); if (top.length) { P.hand.push(top.shift()); P.deck.push(...top); } break; }
    case 'dokssa': if (O.hand.length) O.grave.push(...O.hand.splice(Math.floor(rng(s.seed + u.uid)() * O.hand.length), 1)); break;
    case 'fireloop': applyWeather(s, p, 'fire'); break;
    case 'goyuk': wear(s, u, TUNE.sk.goyuk); dmg(O, hurts(O, 'any'), 1); break;
    case 'bijang': { // 여포 '무쌍 일기토': 화면에 보이는 전력이 낮은 쪽이 파괴(S급도). 같으면 둘 다 남는다. s.duel은 연출용 결과(win: 1 여포 승, -1 패, 0 비김)
      const t = pick(units(O), 'max'); if (!t) break;
      const a = seenPow(s, u), b = seenPow(s, t); s.duel = { uid: u.uid, foe: t.uid, pow: [a, b], win: Math.sign(a - b) };
      if (a !== b) kill(...(a > b ? [O, t] : [P, u])); break;
    }
    case 'pogjeong': for (const [Q, L] of [[P, normals(P, 'any').filter(x => x !== u)], [O, foes(O, 'any')]]) { const t = pickBy(s, L, 'min'); if (t) kill(Q, t); } break; // 상대는 앞 장수가 지키지 않는 장수만
    case 'igan': { const t = pick(foes(O, 'any'), 'max'); if (t) { if (s.grid) { const e = emptyCols(P, t.row); if (!e.length) break; O.board[t.row] = O.board[t.row].filter(x => x !== t); t.owner = p; t.col = e[0]; P.board[t.row].push(t); } else { O.board[t.row] = O.board[t.row].filter(x => x !== t); t.owner = p; P.board[t.row].push(t); } } break; }
    case 'huaxiong': dmg(O, pick(hurts(O, 'front'), 'max'), TUNE.sk.huaxiong); break;
    case 'chen': draw(P); showHand(P, O, 1); break;
    case 'first': if (units(P).length <= units(O).length) u.power += TUNE.sk.first; break;
    case 'yinping': if (O.board.ranged.length <= TUNE.sk.yinping.n) u.power += TUNE.sk.yinping.up; break;
    case 'arrow': { const t = t0 != null ? foes(O, 'any').find(x => x.uid === t0) : foes(O, 'any').find(x => seenPow(s, x) <= 2); if (t) kill(O, t); break; }
    case 'night': if (behind) dmg(O, hurts(O, 'any'), 1); break;
    case 'hefei': u.power += Math.min(4, units(O).length); break;
    case 'baiyi': showHand(P, O, 3); draw(P); break;
    case 'berserk': u.power += Math.min(3, mates(P).length - 1); break;
    case 'ward': P.board[row].forEach(x => { if (x !== u && !x.card.immune && !isAlien(P, x)) x.power += 1; }); break;
    case 'duel': { const t = pick(foes(O, 'any'), 'max'); if (t) { if (seenPow(s, u) >= seenPow(s, t)) kill(O, t); else wear(s, u, 2); } break; }
    case 'prom': { const i = P.deck.findIndex(d => isGeneral(d, 'wu')); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'fireriver': if (units(O).reduce((a, x) => a + unitPower(s, 1 - p, x), 0) >= 15) dmg(O, pick(hurts(O, 'any'), 'max'), 4); break;
    case 'supply': addBonus(s, p, TUNE.sk.supply, '군량'); break;
    case 'recall': { let bi = -1; P.grave.forEach((x, i) => { if (x.owner === p && x.card.tier !== 'S' && x.card.type !== 'weather' && (bi < 0 || x.card.power > P.grave[bi].card.power)) bi = i; }); if (bi >= 0) { const [x] = P.grave.splice(bi, 1); x.row = null; renew(x); P.hand.push(x); } break; }
    case 'swift': if (!O.passed) (s.skip ||= [false, false])[1 - p] = true; u.power += TUNE.sk.swift; break;
    case 'fengchu': { const i = P.deck.findIndex(d => isGeneral(d) && isRng(d)); if (i >= 0) P.hand.push(...P.deck.splice(i, 1)); break; }
    case 'seal': if (!O.leader || O.leader.used) draw(P); else O.leader.used = O.leader.sealed = true; break;
    case 'ambush': dmg(O, pick([...hurts(O, 'ranged'), ...hurts(O, 'tactic')], 'max'), TUNE.sk.ambush); break;
    case 'taiping': { const rs = ROWS.map(r => [rowScore(s, 1 - p, r), r]).sort((a, b) => b[0] - a[0])[0][1]; applyWeather(s, p, { front: 'flood', ranged: 'fog', tactic: 'fire' }[rs]); break; }
  }
  const kwOn = k => hasKw(u, k) && (!parts || parts.kws.includes(k)), rr = rng(s.seed + u.uid * 31 + s.round);
  if (kwOn('jeongchal')) unseen(P, O).sort(() => rr() - .5).slice(0, 2).forEach(x => P.revealed.push(x.uid)); // 정찰: 상대 손패 2장 공개
  if (kwOn('pagi') && O.hand.length) discard(P, O, rr);
  if (kwOn('gyoche') && O.hand.length) { // 교체: 상대 손패 2장(공개된 카드 우선)을 버리고 덱에서 새로 뽑음 — 운에 따라 더 좋은 카드가 올 수도
    const n = Math.min(2, O.hand.length, O.deck.length), order = [...O.hand].sort((a, b) => (P.revealed.includes(b.uid) - P.revealed.includes(a.uid)) || rr() - .5);
    for (const t of order.slice(0, n)) { O.hand.splice(O.hand.indexOf(t), 1); O.grave.push(t); P.revealed = P.revealed.filter(x => x !== t.uid); }
    draw(O, n);
  }
  if (kwOn('mojak')) { const h = unseen(P, O); if (h.length) P.revealed.push(h[Math.floor(rng(s.seed + u.uid)() * h.length)].uid); }
  if (kwOn('uihyeongje')) {
    const i = P.deck.slice(0, TUNE.shu.broTop).findIndex(d => d.card.bond && d.card.bond.some(b => c.bond.includes(b)) && d.card.name !== c.name);
    if (i >= 0) P.hand.push(...P.deck.splice(i, 1));
  }
}
function onPlay(s, p, u) { // 카드를 낼 때. 진형 모드에서는 능동 효과가 터지지 않고(발동은 다음 내 차례부터 useSkill), 조합 완성만 처리
  const P = s.players[p];
  if (!s.grid) runEffects(s, p, u);
  if (isAlien(P, u)) return; // 투항한 적장·보스 용병은 조합을 완성시키지 못함
  comboDone(s, p, u);
  relicOn(s, p, 'play', u);
}
// ── 장수 발동: 배치한 다음 내 차례부터, 라운드마다 한 번. 발동도 한 차례를 쓴다 ──
const ACT_SK = new Set('inden roar palgin tianxia sinsan dokssa fireloop goyuk bijang pogjeong igan huaxiong chen first yinping arrow night hefei baiyi berserk ward duel prom fireriver supply recall swift fengchu seal ambush taiping'.split(' '));
const ACT_AB = ['vanguard', 'desperate', 'firestrike', 'breakthrough'], ACT_KW = ['jeongchal', 'pagi', 'gyoche', 'mojak', 'uihyeongje'];
/** 카드가 가진 발동 효과 {sk, ab, kws} 또는 null. B급·병사는 없음, S급은 고유 스킬만(일반 능력 제외) */
export function skillParts(c) {
  if (!c || c.type === 'weather' || !['S', 'A'].includes(c.tier)) return null;
  const sk = c.tier === 'S' && ACT_SK.has(c.sk), ab = c.tier === 'A' && ACT_AB.includes(c.ability?.key), kws = (c.kw || []).filter(k => ACT_KW.includes(k));
  return sk || ab || kws.length ? { sk, ab, kws } : null;
}
/** 발동 상태. state: ready(지금 가능) | wait(배치한 차례) | used | cond(조건 미충족, why에 이유). targets: 고를 대상 uid 배열 또는 null */
export function skillState(s, p, u) {
  const parts = s.grid && !isAlien(s.players[p], u) ? skillParts(u.card) : null; if (!parts) return null;
  if (u.used) return { parts, state: 'used', targets: null };
  if (u.fresh) return { parts, state: 'wait', targets: null };
  const P = s.players[p], O = s.players[1 - p], orow = u.row === 'tactic' ? 'front' : u.row, ids = a => a.map(x => x.uid), behind = score(s, p) < score(s, 1 - p);
  const any = foes(O, 'any'), no = why => ({ why }), tg = (a, why) => (a.length ? { t: ids(a) } : no(why)), ok = (c, why) => (c ? {} : no(why));
  // 그 줄에 고를 적이 없는 이유: 비어 있음 / 모두 영웅(파괴·탈취만 막음, 피해 능력 dm은 해당 없음) / 남은 적은 앞 장수가 지킴
  const hid = (row, dm) => {
    const all = row === 'any' ? units(O) : O.board[row], at = row === 'any' ? '상대 필드' : parts.sk ? `상대 ${{ front: '전열', ranged: '중열', tactic: '후열' }[row]}` : '맞은편 줄';
    return !all.length ? `${at}에 적이 없어요` : !dm && all.every(x => x.card.immune) ? `${at}의 적은 영웅이라 이 효과를 받지 않아요` : '노릴 수 있는 적은 앞 장수가 지키고 있어요';
  }, aim = row => tg(foes(O, row), hid(row)), hitAt = row => tg(hurts(O, row), hid(row, true)), pain = hurts(O, 'any').length;
  const main = parts.sk ? ({
    igan: () => (any.length ? tg(any.filter(x => emptyCols(P, x.row).length), '적을 데려올 빈칸이 없어요') : aim('any')), duel: () => aim('any'), huaxiong: () => hitAt('front'),
    arrow: () => (any.length ? tg(any.filter(x => seenPow(s, x) <= 2), '노릴 수 있는 적 중 전력 2 이하가 없어요') : aim('any')), ambush: () => { const a = [...hurts(O, 'ranged'), ...hurts(O, 'tactic')]; return tg(a, O.board.ranged.length + O.board.tactic.length ? '노릴 수 있는 적은 앞 장수가 지키고 있어요' : '상대 중열과 후열에 적이 없어요'); },
    fireriver: () => (units(O).reduce((a, x) => a + unitPower(s, 1 - p, x), 0) >= 15 ? hitAt('any') : no('상대 전력 합이 15 이상이어야 해요')),
    bijang: () => tg(units(O), '상대 필드에 적이 없어요'), night: () => (behind ? ok(pain, hid('any', true)) : no('점수가 뒤질 때 쓸 수 있어요')), goyuk: () => ok(pain, hid('any', true)),
    first: () => ok(units(P).length <= units(O).length, '내 필드 장수가 상대보다 많지 않을 때 쓸 수 있어요'), yinping: () => ok(O.board.ranged.length <= TUNE.sk.yinping.n, '상대 중열이 2장 이하일 때 쓸 수 있어요'),
    dokssa: () => ok(O.hand.length, '상대 손패가 없어요'), seal: () => ok(O.leader && !O.leader.used || P.deck.length, '상대 지도자가 이미 능력을 썼고 덱도 비었어요'),
    pogjeong: () => ok(any.length, hid('any')),
    tianxia: () => ok(P.deck.some(d => isGeneral(d, 'wei')), '덱에 위나라 장수가 없어요'), prom: () => ok(P.deck.some(d => isGeneral(d, 'wu')), '덱에 오나라 장수가 없어요'), fengchu: () => ok(P.deck.some(d => isGeneral(d) && isRng(d)), '덱에 궁병·연노병 장수가 없어요'),
    recall: () => ok(P.grave.some(x => x.owner === p && x.card.tier !== 'S' && x.card.type !== 'weather'), '되살릴 카드가 없어요'),
    inden: () => ok(P.grave.some(x => canInden(s, p, x)), '되살릴 병사·B급 장수나 빈칸이 없어요'),
  }[u.card.sk] || (() => ({})))() : parts.ab ? ({
    vanguard: () => hitAt(orow), firestrike: () => (fireSafe(O, orow) && O.board[orow].length ? no('오나라 중열과 후열은 화공을 받지 않아요') : ok(hurts(O, orow).length, hid(orow, true))),
    breakthrough: () => (rowScore(s, 1 - p, orow) >= 10 ? aim(orow) : no('맞은편 줄 전력이 10 이상이어야 해요')),
    desperate: () => ok(behind, '점수가 뒤질 때 쓸 수 있어요'),
  }[u.card.ability.key])() : null;
  const kws = parts.kws.filter(k => (k === 'uihyeongje' ? P.deck.length : O.hand.length)), run = { sk: parts.sk && !main.why, ab: parts.ab && !main.why, kws };
  if (!run.sk && !run.ab && !kws.length) return { parts, state: 'cond', why: main?.why || (parts.kws.includes('uihyeongje') ? '덱이 비었어요' : '상대 손패가 없어요'), targets: null };
  return { parts, run, state: 'ready', targets: (main && !main.why && main.t) || null };
}
function useSkill(s, p, uid, target) {
  const P = s.players[p], u = mates(P).find(x => x.uid === uid), st = u && skillState(s, p, u);
  if (st?.state !== 'ready') throw new Error(st?.why || '발동할 수 없음');
  if (st.targets && !st.targets.includes(target)) throw new Error('대상을 골라야 함');
  u.used = true; HIT.skill = true; runEffects(s, p, u, st.targets ? target : null, st.run); HIT.skill = false;
}


/** 상대 장수 1명을 직접 골라 치는 지도자. n: 깎는 전력, hero: 영웅(S급)도 파괴. as로 빌려 쓰는 시나리오 지도자는 영웅을 파괴하지 못한다 */
const leaderHit = L => ({ shu_zhuge: { n: 3, hero: !L.as }, qun_dongzhuo: { n: 4, hero: false }, sk_ambush: { n: 4, hero: false, back: true }, sk_arrow: { weak: 2 } })[L.as || L.id] || null; // sk_: 천하 모드에서 재야 장수가 지도자일 때 자기 스킬(back 중열·후열만, weak 전력이 이 이하인 일반 장수를 파괴)
/** 고를 수 있는 상대 장수 uid[](보이는 전력이 높은 순). 앞 장수가 지키는 뒷줄과, 이미 1이라 더 깎이지도 파괴되지도 않는 장수는 뺀다 */
function leaderTargets(s, p, H) {
  const O = s.players[1 - p], pw = u => unitPower(s, 1 - p, u);
  if (H.weak) return foes(O, 'any').filter(u => seenPow(s, u) <= H.weak).sort((a, b) => pw(b) - pw(a)).map(u => u.uid);
  return hurts(O, 'any').filter(u => (!H.back || u.row !== 'front') && (pw(u) > 1 || s.grid && TUNE.smash.on && (!u.card.immune || H.hero))).sort((a, b) => pw(b) - pw(a)).map(u => u.uid);
}
/** 카드 1장을 고르는 지도자가 고를 수 있는 카드(적 AI가 먼저 볼 순서). 조조=버릴 내 손패, 사마의=상대 손패 3장, 곽가=덱 위 3장 */
const cardWorth = u => (u.card.type === 'weather' ? 4 : u.card.power + (u.card.tier === 'S' ? 4 : u.card.tier === 'A' ? 1 : 0));
const leaderCards = (s, p, id) => { const by = (a, k) => [...a].sort((x, y) => k * (cardWorth(y) - cardWorth(x))), O = s.players[1 - p], P = s.players[p]; return id === 'wei_caocao' ? by(P.hand, -1) : id === 'wei_simayi' ? by(O.hand.slice(0, 3), 1) : by(P.deck.slice(0, 3), 1); };
/** 지도자 능력이 그 줄(row)에서 실제로 건드릴 장수들. 앞 장수가 지키는 뒷줄은 다른 능력처럼 닿지 않는다 */
function leaderHits(s, p, row) {
  const P = s.players[p], O = s.players[1 - p], L = P.leader;
  switch (L.as || L.id) {
    case 'wu_zhouyu': return fireSafe(O, row) ? [] : hurts(O, row); // 오나라 후열은 화공 면역(dmg)
    case 'qun_lubu': return [pickBy(s, foes(O, row).filter(x => seenPow(s, x) <= 8), 'max')].filter(Boolean);
    case 'shu_guanyu': return normals(P, row).filter(u => !isAlien(P, u));
    default: return [];
  }
}
export const canRise = (s, p) => { const P = s.players[p]; return P.grave.filter(u => u.owner === p && u.card.type !== 'weather' && (!s.grid || allowedRows(u.card).some(r => emptyCols(P, r).length))); };
/** 지도자 능력을 지금 쓸 수 있는지. {why: 못 쓰는 이유|null, hits: 줄을 고르는 능력이면 {줄: 맞을 장수 uid[]}(맞을 장수가 있는 줄만), targets: 장수를 고르는 능력이면 고를 수 있는 uid[], picks: 카드를 고르는 능력이면 고를 수 있는 uid[]} */
export function leaderState(s, p) {
  const P = s.players[p], L = P.leader; if (!L || L.used) return { why: '이미 능력을 썼어요', hits: null };
  if ((L.as || L.id) === 'shu_liubei') return { why: canRise(s, p).length ? null : P.grave.some(u => u.owner === p && u.card.type !== 'weather') ? '부활한 장수를 놓을 빈칸이 없어요' : '버린 더미에 장수가 없어요', hits: null };
  const NONE = { wei_caocao: '버릴 손패가 없어요', wei_simayi: '상대 손패가 없어요', wei_guojia: '덱에 남은 카드가 없어요' }[L.as || L.id];
  if (NONE) { const picks = leaderCards(s, p, L.as || L.id).map(u => u.uid); return { why: picks.length ? null : NONE, hits: null, picks }; }
  const H = leaderHit(L); if (H) { const targets = leaderTargets(s, p, H); return { why: targets.length ? null : '효과를 받을 상대 장수가 없어요', hits: null, targets }; }
  if (L.arg !== 'oprow' && L.arg !== 'myrow') {
    const O = s.players[1 - p], no = (ok, why) => ({ why: ok ? null : why, hits: null }), far = '효과를 받을 상대 장수가 없어요';
    switch (L.as || L.id) {
      case 'wu_luxun': return units(O).reduce((a, u) => a + unitPower(s, 1 - p, u), 0) < 15 ? no(false, '상대 필드 합이 15 이상이어야 쓸 수 있어요') : no(foes(O, 'any').length, far);
      case 'wu_sunquan': return no(P.lives > 1 || O.lives > 1, '마지막 라운드라서 더 뽑을 기회가 없어요');
      case 'sk_night': return score(s, p) >= score(s, 1 - p) ? no(false, '점수가 뒤질 때 쓸 수 있어요') : no(hurts(O, 'any').length, far);
      case 'sk_goyuk': return no(hurts(O, 'any').length, far);
      case 'sk_hefei': return no(units(O).length, '상대 필드에 장수가 없어요');
      case 'sk_dingjun': return no(units(O).some(x => x.card.tier === 'S'), '상대 필드에 영웅이 없어요');
      case 'sk_cavalry': return no(units(P).some(x => x.card.troop === 1), '내 필드에 기병이 없어요');
      case 'sk_pagi': return no(O.hand.length, '상대 손패가 없어요');
      default: return no(true);
    }
  }
  const hits = {}; for (const r of ROWS) { const h = leaderHits(s, p, r); if (h.length) hits[r] = h.map(u => u.uid); }
  return { why: Object.keys(hits).length ? null : L.arg === 'oprow' ? '효과를 받을 상대 장수가 없어요' : '효과를 받을 내 장수가 없어요', hits };
}

export const LEADER_ARGS = { hand: null, oprow: ROWS, myrow: ROWS, weather: ['fire', 'flood', 'fog'], none: [null], target: [], look: [] };
export function legalMoves(s, p) {
  if (s.phase !== 'play' || s.turn !== p) return [];
  const P = s.players[p], m = [{ type: 'pass' }];
  if (s.grid) {
    for (const u of P.hand) {
      if (u.card.type === 'weather') { m.push({ type: 'play', uid: u.uid, row: u.card.row[0] }); continue; }
      for (const row of allowedRows(u.card)) for (const col of emptyCols(P, row)) m.push({ type: 'play', uid: u.uid, row, col });
      if (hasKw(u, 'yongbyeong')) for (const row of allowedRows(u.card)) for (const col of emptyCols(s.players[1 - p], row)) m.push({ type: 'play', uid: u.uid, row, col, foe: true }); // 용병: 상대 필드에도 놓을 수 있음
    }
  } else for (const u of P.hand) for (const row of u.card.row) {
    if (!s.lanes || u.card.type === 'weather') m.push({ type: 'play', uid: u.uid, row });
    else for (let lane = 0; lane < s.lanes; lane++) if (units(P).filter(x => x.lane === lane).length < LANE_CAP) m.push({ type: 'play', uid: u.uid, row, lane });
  }
  if (s.grid) for (const u of mates(P)) { const st = skillState(s, p, u); if (st?.state === 'ready') for (const t of st.targets || [null]) m.push(t == null ? { type: 'skill', uid: u.uid } : { type: 'skill', uid: u.uid, target: t }); }
  if (P.leader && !P.leader.used) {
    { const st = leaderState(s, p); if (!st.why) (st.targets || st.picks || (st.hits ? Object.keys(st.hits) : LEADER_ARGS[P.leader.arg])).forEach(a => m.push({ type: 'leader', arg: a })); }
  }
  if (s.grid && m.length === 1 && !s.players[1 - p].passed) m.push({ type: 'wait' }); // 할 수 있는 일이 없을 때만: 라운드에서 빠지지 않고 이번 차례만 넘김(상대가 패스했으면 바뀔 일이 없어 패스만)
  return m;
}

function useLeader(s, p, arg) {
  const P = s.players[p], O = s.players[1 - p], L = P.leader;
  if (!L || L.used) throw new Error('지도자 사용 불가');
  const st = leaderState(s, p); if (st.why || st.hits && !st.hits[arg] || st.targets && !st.targets.includes(arg) || st.picks && !st.picks.includes(arg)) throw new Error(st.why || '효과를 받을 장수가 없음'); // 헛되이 써서 사라지지 않게
  L.used = true;
  const H = leaderHit(L); if (H) { const t = units(O).find(u => u.uid === arg); if (H.weak) kill(O, t); else dmg(O, t, H.n, false, H.hero); return; }
  switch (L.as || L.id) { // as: 시나리오 전용 적 지도자는 기존 지도자 효과를 빌려 씀
    case 'wei_caocao': P.grave.push(...P.hand.splice(P.hand.findIndex(u => u.uid === arg), 1)); draw(P, 2); break;
    case 'wei_simayi': O.hand.slice(0, 3).forEach(u => { if (u.uid !== arg && !P.revealed.includes(u.uid)) P.revealed.push(u.uid); }); O.grave.push(...O.hand.splice(O.hand.findIndex(u => u.uid === arg), 1)); P.revealed = P.revealed.filter(x => x !== arg); break; // 3장을 보고 1장을 버리게 함
    case 'wei_guojia': { const top = P.deck.splice(0, 3); P.hand.push(top.find(u => u.uid === arg)); P.deck.push(...top.filter(u => u.uid !== arg)); break; } // 나머지는 덱 맨 아래로
    case 'shu_liubei': { // 버린 더미에서 등급과 상관없이 무작위 1장(놓을 칸이 있는 장수 중에서)
      const all = canRise(s, p), u = all[Math.floor(rng(s.seed + s.round * 6133 + all.length * 17 + p)() * all.length)]; P.grave.splice(P.grave.indexOf(u), 1); renew(u);
      if (s.grid) { u.fresh = true; u.used = false; place(P, u, allowedRows(u.card)); } else { u.row = u.card.row[0]; P.board[u.row].push(u); } comboDone(s, p, u); break;
    }
    case 'shu_guanyu': normals(P, arg).filter(u => !isAlien(P, u)).forEach(u => u.power += 2); break;
    case 'wu_zhouyu': dmg(O, hurts(O, arg), 2, true); break;
    case 'wu_sunquan': P.sunquan = true; break;
    case 'wu_luxun': if (units(O).reduce((a, u) => a + unitPower(s, 1 - p, u), 0) >= 15) { const t = pickBy(s, foes(O, 'any'), 'max'); if (t) kill(O, t); } break;
    case 'qun_yuanshao': addBonus(s, p, 5, '지도자'); break;
    case 'qun_zhangjiao': applyWeather(s, p, arg); break;
    case 'qun_lubu': { const t = pickBy(s, foes(O, arg).filter(x => seenPow(s, x) <= 8), 'max'); if (t) kill(O, t); break; } // 천하무쌍(시나리오 전용)
    case 'qun_menghuo': (P.summon ||= []).push({ id: 'beast_elephant', name: '코끼리', power: 5, summon: true }); break; // 남만왕(시나리오 전용)
    // 천하 모드: 재야 장수가 지도자로 나와 자기 스킬을 씀. 자신이 오르는 스킬은 라운드 합계로
    case 'sk_hefei': addBonus(s, p, Math.min(4, units(O).length), '지도자'); break;
    case 'sk_dingjun': addBonus(s, p, 4, '지도자'); break;
    case 'sk_goyuk': addBonus(s, p, -TUNE.sk.goyuk, '지도자'); dmg(O, hurts(O, 'any'), 1); break;
    case 'sk_cavalry': addBonus(s, p, Math.min(6, 2 * units(P).filter(x => x.card.troop === 1).length), '지도자'); break;
    case 'sk_tiger': (P.summon ||= []).push({ ...BEAST_DEF[1], summon: true }); break;
    case 'sk_night': dmg(O, hurts(O, 'any'), 1); break;
    case 'sk_baiyi': showHand(P, O, 3); draw(P); break;
    case 'sk_pagi': discard(P, O, rng(s.seed + s.round * 31 + p)); break;
    case 'sk_ironwall': P.wxoff = true; break;
    default: throw new Error('알 수 없는 지도자');
  }
}

export function apply(s, p, mv) {
  if (s.phase !== 'play' || s.turn !== p) throw new Error('차례가 아님');
  const P = s.players[p], O = s.players[1 - p];
  HIT = { s, p, rel: {} };
  if (mv.type === 'wait' && !legalMoves(s, p).some(m => m.type === 'wait')) throw new Error('넘길 수 없음');
  s.waits = mv.type === 'wait' ? (s.waits || 0) + 1 : 0;
  if (mv.type === 'pass') { P.passed = true; relicOn(s, p, 'pass'); }
  else if (mv.type === 'wait'); // 차례만 넘김
  else if (mv.type === 'skill') useSkill(s, p, mv.uid, mv.target);
  else if (mv.type === 'leader') { useLeader(s, p, mv.arg); P.leader.times = (P.leader.times || 0) + 1; relicOn(s, p, 'leader'); }
  else {
    const i = P.hand.findIndex(u => u.uid === mv.uid); if (i < 0) throw new Error('손패에 없음');
    const u = P.hand[i];
    if (s.grid && u.card.type !== 'weather') { if (!allowedRows(u.card).includes(mv.row) || mv.col == null || mv.foe && !hasKw(u, 'yongbyeong') || (mv.foe ? O : P).board[mv.row].some(x => x.col === mv.col)) throw new Error('배치 불가 칸'); u.col = mv.col; }
    else if (!u.card.row.includes(mv.row)) throw new Error('배치 불가 열');
    if (s.lanes && u.card.type !== 'weather') { const lane = mv.lane ?? 0; if (units(P).filter(x => x.lane === lane).length >= LANE_CAP) throw new Error('전선이 가득 참'); u.lane = lane; }
    P.hand.splice(i, 1); u.row = mv.row; if (s.grid) { u.fresh = true; u.used = false; }
    if (u.card.type === 'weather') { P.grave.push(u); applyWeather(s, p, u.card.kind); }
    else if (hasKw(u, 'yongbyeong') && (mv.foe || !s.grid)) { u.owner = 1 - p; O.board[mv.row].push(u); draw(P, 2); } // 용병: 상대 필드에 내면 2장 드로우(진형 모드에서는 내 필드에 놓으면 보통 장수처럼 인연·진형에 든다)
    else { P.board[mv.row].push(u); onPlay(s, p, u); }
    if (u.card.type !== 'weather') P.plays = (P.plays || 0) + 1;
  }
  for (const x of mates(P)) if (hasKw(x, 'seongjang') && !(mv.type === 'play' && x.uid === mv.uid) ) growBy(x, 'seongjang', 1); // 성장: 내 차례가 끝날 때마다 +1
  floorPow(s); syncBonds(s);
  if (!P.passed && P.hand.length === 0 && !(P.leader && !P.leader.used) && !(s.grid && mates(P).some(u => ['ready', 'wait', 'cond'].includes(skillState(s, p, u)?.state)))) P.passed = true; // 발동할 장수가 남아 있으면 자동 패스하지 않음
  if (P.passed) s.passer ??= p; // 이번 라운드에 먼저 패스한 쪽
  if (s.players.every(x => x.passed)) return floorPow(endRound(s));
  s.turn = O.passed ? p : 1 - p;
  if (s.skip?.[1 - p] && !O.passed) { s.skip[1 - p] = false; s.turn = p; } // 장비 호통: 상대 차례 건너뜀
  if (s.grid) for (const u of units(s.players[s.turn])) u.fresh = false; // 배치한 다음 내 차례가 오면 발동 가능
  if (s.waits > 1 && legalMoves(s, s.turn).every(m => m.type === 'pass' || m.type === 'wait')) { s.waits = 0; return floorPow(endRound(s)); } // 둘 다 넘겼고 여전히 할 일이 없으면 더 바뀔 것이 없으니 라운드 종료
  return s;
}

export const laneScore = (s, p, l) => units(s.players[p]).filter(u => u.lane === l).reduce((a, u) => a + unitPower(s, p, u), 0);
export const laneWins = (s, p) => { let w = 0; for (let l = 0; l < s.lanes; l++) if (laneScore(s, p, l) > laneScore(s, 1 - p, l)) w++; return w; };
// 진형 진행도(AI 평가용): 미완성 진형이 줄 기대 점수의 최댓값. known이면 손패로 남은 칸을 채울 수 있는 진형만
const FPW = [0, .45, .2, .08];
function fprog(P, foeType, known) {
  let best = 0, now = P.bond ? (P.bond.mult / 10 - 1) * P.bond.cells.length * 6.5 : 0;
  for (const x of formationsOf(P)) {
    const k = x.need - x.have; if (!k || k > 3 || x.blocked || x.broken || !x.have) continue;
    if (known) { const m = matrixOf(P), hand = P.hand.filter(u => u.card.type !== 'weather'), can = v => { const used = new Set(); return v.every(([r, c, t]) => { if (m[r][c]) return SLOT[t](m[r][c]); const h = hand.find(u => !used.has(u) && SLOT[t](u) && allowedRows(u.card).includes(ROWS[r])); if (h) used.add(h); return !!h; }); }; if (x.f.any ? hand.filter(u => x.f.vars[0].some(([r, , t]) => SLOT[t](u) && allowedRows(u.card).includes(ROWS[r]))).length < k : !x.f.vars.some(can)) continue; }
    best = Math.max(best, ((x.mult / 10 - 1) * x.need * 6.5 - now) * FPW[k] * (foeType && FBEATS[foeType].includes(FTYPE[x.f.id]) ? .1 : 1));
  }
  return best;
}
export function margin(s, p) {
  let v = (s.lanes ? 8 * (laneWins(s, p) - laneWins(s, 1 - p)) : 0) + score(s, p) - score(s, 1 - p);
  if (s.grid) { const h = s.players.map(P => { const x = heldOf(P); return x && FTYPE[x.f.id]; }); v += fprog(s.players[p], h[1 - p], true) - fprog(s.players[1 - p], h[p], false); }
  return v;
}
function roundWinner(s) {
  if (s.lanes) { const w0 = laneWins(s, 0), w1 = laneWins(s, 1); if (w0 !== w1) return w0 > w1 ? 0 : 1; }
  const a = score(s, 0), b = score(s, 1);
  if (a !== b) return a > b ? 0 : 1;
  const wei = s.players.map(P => P.faction === 'wei');
  if (wei[0] !== wei[1]) return wei[0] ? 0 : 1; // 동점이면 위나라 승리(양쪽 다 위면 무승부)
  return -1;
}

// 라운드가 끝나는 순간(정산·카드 정리 전)을 UI가 받아 보는 자리. 규칙에는 영향 없음
export const HOOK = { end: null };
function endRound(s) {
  HOOK.end?.(s);
  const a = score(s, 0), b = score(s, 1), w = roundWinner(s);
  s.history.push({ round: s.round, scores: [a, b], winner: w, lanes: s.lanes ? [0, 1].map(p => laneWins(s, p)) : undefined, ...(s.grid ? { bond: s.players.map(P => P.bond?.cells.length || 0), beat: [0, 1].map(p => Object.values(s.players[1 - p].broken || {}).includes('counter')) } : {}) }); // bond: 라운드 끝 결속 칸 수, beat: 상대 결속을 상성으로 깼는지
  if (w !== 0) s.players[0].lives--;
  if (w !== 1) s.players[1].lives--;
  const r = rng(s.seed + s.round * 977);
  const mine = (u, i) => u.owner === i && (u.home ?? i) === i; // 뺏은 장수와 상대가 놓은 용병은 남지 않고 원래 주인에게 돌아간다
  const last = s.players.map((P, i) => byShown(s, units(P).filter(u => mine(u, i)))[0]); // 장판파로 남을 장수: 양쪽 카드를 정리하기 전에 화면에 보이던 전력으로 고른다
  s.players.forEach((P, i) => {
    const stays = new Set(), own = units(P).filter(u => mine(u, i));
    if (P.faction === 'qun') { const pick = own[Math.floor(r() * 99) % Math.max(1, own.length)]; const m = own.find(u => u.card.sk === 'mangwik'); if (m || pick) { stays.add(m || pick); const more = own.filter(u => !stays.has(u)); if (relicOf(P, 'kkitbal') && more.length) stays.add(more[Math.floor(r() * 99) % more.length]); } } // 할거(맹획은 반드시 잔류)
    if (w !== i && mates(P).some(u => u.card.sk === 'changban') && last[i]) stays.add(last[i]); // 조운 장판파
    for (const u of own) if (hasKw(u, 'manseong') && !isAlien(P, u)) { stays.add(u); growBy(u, 'manseong', 2); } // 대기만성: 잔류하며 +2
    for (const row of ROWS) for (const u of P.board[row]) {
      if (stays.has(u)) continue;
      if (hasKw(u, 'baesin') && r() < .15) { u.owner = 1 - i; u.row = null; s.players[1 - i].hand.push(u); } // 배신: 상대 손패로
      else { u.row = null; sendHome(s, P, u); }
    }
    for (const row of ROWS) P.board[row] = P.board[row].filter(u => stays.has(u));
  });
  s.players.forEach((P, i) => { // 양쪽 필드를 모두 치운 뒤
    for (const u of P.grave.filter(x => x.owner === i && hasKw(x, 'bulsa'))) { P.grave.splice(P.grave.indexOf(u), 1); renew(u); u.row = null; P.hand.push(u); } // 불사: 묘지에서 손패로 복귀
    for (const u of [...units(P), ...P.hand, ...P.grave]) { if (u.used) u.used = false; if (u.fresh) u.fresh = false; } // 발동은 라운드마다 한 번
    P.bond = null; P.broken = {}; P.passed = false; P.summon = null; P.wxoff = false; if (P.relics) P.rel = {};
  });
  s.weather = [noWeather(), noWeather()]; s.bonus = [0, 0]; s.bonusWhy = null; s.skip = [false, false]; s.passer = null; syncBonds(s);
  if (s.scn?.hold != null && w === 1 && b - a > s.scn.hold) { s.phase = 'over'; s.winner = 1; s.holdFail = true; return s; } // 방어전: 점수차 한도를 넘기면 즉시 실패
  const dead = s.players.map(P => P.lives <= 0);
  if (dead[0] || dead[1]) { s.phase = 'over'; s.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0; return s; }
  const had = s.players.map(P => new Set(P.hand.map(u => u.uid))), shuf = [false, false];
  if (w >= 0 && s.players[w].faction === 'shu' && s.players[w].hand.length <= (relicOf(s.players[w], 'chulsa')?.deok || TUNE.shu.deokK)) draw(s.players[w]); // 인덕(손패 6장 이하일 때)
  s.players.forEach(P => { if (P.sunquan) draw(P); if (P.faction === 'qun') draw(P); }); // 군웅 징발: 라운드마다 1장 추가 드로우
  if (s.lanes || s.grid) s.players.forEach((P, i) => { // 라운드 지급: 진 쪽이 한 장 더. 덱이 비면 사용한 더미를 섞어 다시 덱으로
    for (let k = w === i ? TUNE.redraw.win : TUNE.redraw.lose; k > 0 && P.hand.length < TUNE.redraw.max; k--) { if (!P.deck.length) shuf[i] = reshuffle(P, i, r) || shuf[i]; draw(P); }
  });
  s.dealt = { got: s.players.map((P, i) => P.hand.filter(u => !had[i].has(u.uid)).map(u => u.uid)), shuf }; // 화면 연출용: 이번 라운드 시작에 받은 카드(특성으로 받은 것 포함)
  s.round++; s.turn = w >= 0 ? w : s.first; qunAid(s); bossRound(s); scnRound(s);
  s.players.forEach((P, i) => { const h = new Set(P.hand); relicOn(s, i, 'round'); s.dealt.got[i].push(...P.hand.filter(u => !h.has(u)).map(u => u.uid)); }); // 보스가 손패를 버리게 한 뒤에 센다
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

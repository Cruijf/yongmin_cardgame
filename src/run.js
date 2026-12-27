// 연승 모드 런: UI·저장소 없는 순수 로직. 수치와 진행 순서는 전부 data/run.json(D.cfg)에 있고, 여기는 규칙만 있다.
//
// 상태 R (JSON 저장 가능)
//   { v, f 국가, leader, seed, k 난수 순번, food 군량, deck:[카드 id], acts:[고른 나라 순서], at 다음에 꺼낼 경로 번호,
//     lost:[이번 막에 놓친 인재], feats:{ act, ids:[전공 3개], done:[], paid }, twice 아직 안 찾아온 전공 보상 장수,
//     up:{카드 id: 단련으로 오른 전력}, relics:[가진 보물 id], asc 천명 단계(0부터), queue:[할 일...], wins, losses, log:[기록...], end: null|'clear'|'over'|'quit' }
// 할 일(step)은 queue[0]부터 처리한다. 새 요소(야영지 시설, 정예전 등)는 RUN_STEPS에 종류를 추가하고 run.json에 끼워 넣으면 된다.
//   make(R, D, def) → 저장할 step,  act(R, D, step, 입력) → { done, pay?, push?: [def], next?: [완성된 step] },  fix(R, D, step) → 고친 step 또는 null
// 상태를 바꾸는 입구는 newRun, runDo, runQuit 셋뿐이다. D = { cards, soldiers, weather, leaders, cfg }
import { autoDeck, soldierFill, weatherOf } from './deck.js';
import { rng, bondNeed } from './engine.js';
import { RELICS, relicPool } from './relic.js';
export const RUN_V = 2, RUN_NATIONS = ['wei', 'shu', 'wu', 'qun'], RUN_HIST = 30;

const runRoll = R => rng((R.seed + ++R.k * 7919) >>> 0); // 순번 k를 저장하므로 새로고침해도 같은 결과
const runMix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const runCard = (D, id) => D.cards.find(c => c.id === id) || D.soldiers.find(c => c.id === id);
const runLeader = (D, id) => D.leaders.find(l => l.id === id);
const runLeaders = (D, f) => D.leaders.filter(l => l.faction === f && !l.scenarioOnly);
/** 전체 경로를 한 줄로: [{...def, act, n}] */
export const runRoute = D => D.cfg.acts.flatMap((a, act) => a.map(d => ({ ...d, act }))).map((d, n) => ({ ...d, n }));
export const runNow = R => R.queue[0] || null;
/** 다음에 싸울 상대(영입 중에도 미리 보임) */
export const runFoe = R => R.queue.find(s => s.t === 'fight') || null;
/** 지도 위의 다음 할 일(전투 또는 상대 고르기) */
export const runNext = R => R.queue.find(s => s?.n != null) || null;
export const runLeft = R => RUN_NATIONS.filter(f => f !== R.f && !R.acts.includes(f));
/** 전투 step의 원래 설정(상대 고르기에서 왔으면 고른 쪽) */
export const runDef = (D, st) => { const d = runRoute(D)[st.n]; return d?.of ? d.of[st.k || 0] : d; };
/** 지도에서 지금 위치 */
export const runPos = R => runNext(R)?.n ?? R.at;
export const runUp = (R, id) => R.up?.[id] || 0;
/** 내 덱의 카드(단련으로 오른 전력 포함) */
export const runDeck = (R, D) => R.deck.map(id => { const c = runCard(D, id), u = runUp(R, id); return u || c.faction !== R.f ? { ...c, power: c.power + u, ...(c.faction !== R.f ? { alien: true } : {}) } : c; }); // 투항한 적장은 포로 규칙(기본 전력만)
export const RUN_RELICS_MAX = 8;
/** 이 카드와 어울리는 내 보물 id들(영입 화면 표시용) */
export const runRelicFit = (R, c) => (R.relics || []).filter(k => RELICS[k].like(c));
/** 천명: 1단계부터 R.asc단계까지의 규칙(run.json의 asc)이 모두 쌓인 값 { cap 적 덱 비용, bossUp 보스 규칙 강화 } */
export const runAsc = (D, n) => (D.cfg.asc || []).slice(0, n || 0).reduce((a, x) => ({ cap: a.cap + (x.cap || 0), bossUp: a.bossUp || !!x.bossUp }), { cap: 0, bossUp: false });
/** 이 나라로 고를 수 있는 가장 높은 천명 단계. store.top = {국가: 완주한 가장 높은 단계} */
export const runAscMax = (store, f, D) => Math.min(D.cfg.asc.length, (store.top?.[f] ?? -1) + 1);
const runWorth = c => c.power + (c.tier === 'S' ? .5 : 0);
/** 적 덱의 카드. 보스는 이번 막에 놓친 인재를 용병으로 쓴다(가장 약한 카드와 교체) */
export function runFoeDeck(R, st, D) {
  const deck = st.deck.map(id => runCard(D, id)); if (!st.boss) return deck;
  const out = [...deck].sort((a, b) => a.power - b.power || a.id.localeCompare(b.id)).slice(0, (R.lost || []).length);
  for (const c of out) deck.splice(deck.indexOf(c), 1);
  return [...deck, ...(R.lost || []).map(id => ({ ...runCard(D, id), alien: true }))];
}
/** 막별 전공: 이긴 전투의 마지막 상태로 판정(플레이어 0번) */
export const RUN_FEATS = {
  sweep: { name: '완승', text: '라운드를 하나도 내주지 않고 승리', ok: s => s.history.every(h => h.winner !== 1) },
  comeback: { name: '역전', text: '첫 라운드를 내주고 승리', ok: s => s.history[0]?.winner === 1 },
  hand: { name: '여유', text: '손패를 3장 이상 남기고 승리', ok: s => s.players[0].hand.length >= 3 },
  bond: { name: '대형 진형', text: '4칸 이상 결속으로 라운드를 이기고 승리', ok: s => s.history.some(h => h.winner === 0 && h.bond?.[0] >= 4) },
  beat: { name: '파진', text: '상성으로 상대 결속을 깨고 승리', ok: s => s.history.some(h => h.beat?.[0]) },
  big: { name: '압도', text: '한 라운드를 15점 이상 차이로 이기고 승리', ok: s => s.history.some(h => h.winner === 0 && h.scores[0] - h.scores[1] >= 15) },
  calm: { name: '침착', text: '지도자 능력을 쓰지 않고 승리', ok: s => !s.players[0].leader?.used && !s.players[0].leader?.times || !!s.players[0].leader.sealed && !s.players[0].leader.times },
};
export const runFeatsOf = s => s.winner === 0 ? Object.keys(RUN_FEATS).filter(k => RUN_FEATS[k].ok(s)) : [];
const runNewFeats = (R, D, act) => ({ act, ids: runMix(Object.keys(RUN_FEATS), runRoll(R)).slice(0, D.cfg.feats.n), done: [], paid: false });
/** 야영지 시설. 언제나 한 곳만 고른다. can: 지금 쓸 수 있는지, cards: 고를 카드 id 목록(없으면 고르지 않음), act: 효과 적용(이어질 할 일을 돌려줄 수 있음). 수치는 run.json의 sites */
export const RUN_SITES = {
  barracks: { // 버리기: 병사든 장수든 한 번에 max장까지 덱에서 뺌(덱 압축). 병사부터 약한 순
    cards: (R, D) => [...new Set(runDeck(R, D).sort((a, b) => !!b.soldier - !!a.soldier || a.power - b.power || a.id.localeCompare(b.id)).map(c => c.id))],
    max: (R, D) => Math.min(D.cfg.sites.barracks.n, R.deck.length - D.cfg.minDeck), // 지금 버릴 수 있는 장수. 이 값이 있는 시설은 카드를 1장부터 max장까지 고른다
    can: (R, D) => R.deck.length > D.cfg.minDeck,
    act(R, D, id) { for (const x of [id].flat()) { R.deck.splice(R.deck.indexOf(x), 1); if (R.up && !R.deck.includes(x)) delete R.up[x]; } }, // 버린 장수의 강화는 사라짐
  },
  drill: { // 연무장: 장수 1명 전력 상승
    cards: (R, D) => runDeck(R, D).filter(c => !c.soldier && runUp(R, c.id) < D.cfg.sites.drill.max).sort((a, b) => b.power - a.power || a.id.localeCompare(b.id)).map(c => c.id),
    can(R, D) { return this.cards(R, D).length > 0; },
    act(R, D, id) { (R.up ||= {})[id] = Math.min(D.cfg.sites.drill.max, runUp(R, id) + D.cfg.sites.drill.power); },
  },
  hire: { can: () => true, act: (R, D) => [{ t: 'recruit', rate: D.cfg.sites.hire.rate, free: true }] }, // 영입: 후보 중 1명(고르지 않은 장수는 적에게 가지 않음)
  // 아래 둘은 옛 저장에만 남아 있을 수 있음
  inn: { can: () => true, act: (R, D) => [{ t: 'recruit', rate: D.cfg.sites.inn.rate, visit: 'inn' }] }, // 객잔: 무작위 장수 1명이 찾아옴
  depot: { can: (R, D) => R.food < D.cfg.food, act(R, D) { R.food = Math.min(D.cfg.food, R.food + D.cfg.sites.depot.food); } }, // 군량고
};

/** 이 후보를 고르면(또는 거르면) 보스에게 갈 장수: 나머지 후보 중 가장 강한 1명 */
export const runMissed = (R, D, st, id) => st.free ? null : st.offers.filter(x => x !== id && !R.lost.includes(x)).sort((a, b) => runWorth(runCard(D, b)) - runWorth(runCard(D, a)) || a.localeCompare(b))[0] || null;

export const RUN_STEPS = {
  // 전투. 입력 { w: 0 승 | 1 패 | -1 무, feats: runFeatsOf(마지막 상태) }. 지거나 비기면 같은 상대와 새 패로 다시
  fight: {
    make(R, D, def) {
      const r = runRoll(R), f = R.acts[def.act], N = D.cfg.nations[f], ls = runLeaders(D, f), L = def.boss ? runLeader(D, N.lord) : ls[Math.floor(r() * ls.length)];
      return { t: 'fight', f, leader: L.id, deck: autoDeck(D.cards, D.soldiers, f, def.cap + (D.cfg.nations[R.f].foe || 0) + runAsc(D, R.asc).cap, { exclude: L.name, jitter: 3, rnd: r }).map(c => c.id), hc: def.hc || 0, ai: def.ai || 0, boss: def.boss ? N.boss : null, elite: !!def.elite, seed: Math.floor(r() * 1e9) };
    },
    act(R, D, st, { w, feats = [] }) {
      if (![0, 1, -1].includes(w)) throw new Error('전투 결과가 이상함');
      R.log.push({ t: 'fight', n: st.n, f: st.f, boss: !!st.boss, elite: !!st.elite, w });
      if (w === 0) { const def = runDef(D, st); R.wins++; if (st.boss) R.lost = [];
        const F = R.feats, got = F.ids.filter(k => feats.includes(k) && !F.done.includes(k)); F.done.push(...got);
        if (!F.paid && F.done.length >= D.cfg.feats.need) { F.paid = true; R.twice++; }
        const push = [...(def?.win || [])]; if (R.twice && push.length) { R.twice--; push.splice(push.findIndex(d => d.t === 'recruit') + 1, 0, { t: 'recruit', rate: D.cfg.feats.rate, visit: 'fame' }); } // 전공 보상: 영입 뒤에 이름난 장수가 찾아옴
        return { done: true, pay: def?.pay, push }; }
      if (w === 1) { R.losses++; if (--R.food <= 0) R.end = 'over'; }
      st.seed = Math.floor(runRoll(R)() * 1e9); return { done: false };
    },
    fix(R, D, st) { return D.cfg.nations[st.f] && runLeader(D, st.leader) && Array.isArray(st.deck) && st.deck.length && st.deck.every(id => runCard(D, id)) ? st : null; },
  },
  // 상대 고르기(일반전/정예전). 입력 { k: 번호 }. 고르면 이길 때까지 바꿀 수 없음
  choose: {
    make: (R, D, def) => ({ t: 'choose', options: def.of.map(d => RUN_STEPS[d.t].make(R, D, { ...d, act: def.act })) }),
    act(R, D, st, { k }) { if (!Number.isInteger(k) || !st.options[k]) throw new Error('고를 수 없는 상대'); R.log.push({ t: 'choose', n: st.n, k }); return { done: true, next: [{ ...st.options[k], n: st.n, k }] }; },
    fix: (R, D, st) => Array.isArray(st.options) && st.options.length && st.options.every(s => RUN_STEPS.fight.fix(R, D, s)) ? st : null,
  },
  // 다음에 정벌할 나라. 입력 { f }
  nation: {
    make: R => ({ t: 'nation', options: runLeft(R) }),
    act(R, D, st, { f }) { if (!runLeft(R).includes(f)) throw new Error('고를 수 없는 나라'); R.acts.push(f); R.log.push({ t: 'nation', f }); return { done: true }; },
    fix: R => RUN_STEPS.nation.make(R),
  },
  // 영입. 입력 { id: 카드 id | null(거르기) }. 영입한 장수는 덱에 더해짐. def.visit(inn 객잔 | fame 전공 보상)이면 고르지 않고 무작위 1명이 찾아옴
  recruit: {
    make(R, D, def) {
      const r = runRoll(R), p = D.cfg.rates[def.rate], ln = runLeader(D, R.leader).name, offers = [], pool = D.cards.filter(c => c.faction === R.f && c.name !== ln && !R.deck.includes(c.id));
      for (let i = 0; i < (def.visit ? 1 : D.cfg.offers); i++) {
        const z = r(), t = z < p.S ? 'S' : z < p.S + p.A ? 'A' : 'B', left = pool.filter(c => !offers.includes(c.id));
        const a = [t, 'A', 'B', 'S'].map(x => left.filter(c => c.tier === x)).find(x => x.length); // 그 등급이 바닥나면 다른 등급에서
        if (a) offers.push(a[Math.floor(r() * a.length)].id);
      }
      const foe = def.defect && def.from ? def.from.deck.map(id => runCard(D, id)).filter(c => !c.soldier && !R.deck.includes(c.id)).sort((a, b) => runWorth(b) - runWorth(a) || a.id.localeCompare(b.id))[0] : null; // 정예전: 가장 강한 적장이 투항 후보
      return offers.length || foe ? { t: 'recruit', offers, ...(foe ? { foe: foe.id } : {}), ...(def.visit ? { visit: def.visit } : {}), ...(def.rate === 'boss' || def.visit || def.free ? { free: true } : {}) } : null; // free: 놓쳐도 적에게 가지 않음
    },
    act(R, D, st, { id }) {
      if (id !== null && (id === undefined || (id !== st.foe && !st.offers.includes(id)))) throw new Error('영입 후보가 아님');
      R.log.push({ t: 'recruit', offers: st.offers, ...(st.foe ? { foe: st.foe } : {}), id });
      if (id) { R.deck.push(id); R.lost = R.lost.filter(x => x !== id); }
      const m = st.free ? null : runMissed(R, D, st, id); if (m) R.lost = [...R.lost, m].sort((a, b) => runWorth(runCard(D, b)) - runWorth(runCard(D, a))).slice(0, D.cfg.lostMax);
      return { done: true };
    },
    fix(R, D, st) { const offers = (st.offers || []).filter(id => runCard(D, id) && !R.deck.includes(id)); const { foe, ...x } = st, f = foe && runCard(D, foe) && !R.deck.includes(foe) ? { foe } : {}; return offers.length || f.foe ? { ...x, offers, ...f } : null; },
  },
  // 보물 고르기. 입력 { id }. 아직 없는 보물 중 3개를 보여 주고 하나를 고름. 나라 보물은 보스를 이긴 뒤에만, 일반 보물보다 먼저
  relic: {
    make(R, D, def) { const roll = runRoll(R), free = nation => runMix(relicPool(R.f, R.leader, nation).filter(k => !(R.relics || []).includes(k)), roll), o = (R.relics || []).length < RUN_RELICS_MAX ? [...(def.boss ? free(true) : []), ...free(false)].slice(0, D.cfg.offers) : []; return o.length ? { t: 'relic', offers: o, ...(def.boss ? { boss: true } : {}), ...(def.first ? { first: true } : {}) } : null; },
    act(R, D, st, { id }) { if (!st.offers.includes(id)) throw new Error('고를 수 없는 보물'); R.relics = [...(R.relics || []), id]; R.log.push({ t: 'relic', offers: st.offers, id }); return { done: true }; },
    fix(R, D, st) { const offers = (st.offers || []).filter(k => RELICS[k] && !(R.relics || []).includes(k)); return offers.length ? { ...st, offers } : null; },
  },
  // 야영지(road, 보스 앞은 camp). 입력 { pick: 시설 | null(지나가기), id?: 고른 카드 }. def.at은 run.json의 forks 이름. keep이면 섞지 않고 늘 모두 보여 줌(지금 못 쓰는 곳도)
  fork: {
    make(R, D, def) {
      const F = D.cfg.forks[def.at], options = F.keep ? F.from.some(k => RUN_SITES[k].can(R, D)) ? [...F.from] : [] : runMix(F.from.filter(k => RUN_SITES[k].can(R, D)), runRoll(R)).slice(0, F.n);
      return options.length ? { t: 'fork', at: def.at, options } : null;
    },
    act(R, D, st, { pick, id }) {
      if (pick === null) { R.log.push({ t: 'fork', at: st.at, options: st.options, pick }); return { done: true }; }
      const T = RUN_SITES[pick]; if (!st.options.includes(pick) || !T.can(R, D)) throw new Error('고를 수 없는 시설');
      if (T.cards) { // id: 카드 하나, 여러 장을 고르는 시설은 id 목록(같은 병사를 여러 장 고르면 그만큼 되풀이)
        const ids = [id].flat(), ok = T.cards(R, D), most = T.max?.(R, D) ?? 1;
        if (!ids.length || ids.length > most || Array.isArray(id) && !T.max || ids.some(x => !ok.includes(x) || ids.filter(y => y === x).length > R.deck.filter(y => y === x).length)) throw new Error('고를 수 없는 카드');
      }
      const push = T.act(R, D, id); R.log.push({ t: 'fork', at: st.at, options: st.options, pick, ...(T.cards ? { id } : {}) });
      return { done: true, push };
    },
    fix(R, D, st) { const F = D.cfg.forks[st.at], ok = k => RUN_SITES[k]?.can(R, D), options = (st.options || []).filter(k => F?.keep && F.from.includes(k) || ok(k)); return F && options.some(ok) ? { t: 'fork', at: st.at, options } : null; },
  },
};

function runFill(R, D) { // 경로의 다음 할 일을 미리 만들어 둔다. 더 없고 할 일도 비면 천하통일
  const route = runRoute(D);
  while (!runNext(R) && R.at < route.length) {
    const def = route[R.at];
    if (!R.acts[def.act]) { // 새 막: 나라를 먼저 고름. 하나만 남았으면 자동
      const left = runLeft(R); if (left.length > 1) { if (!R.queue.some(s => s.t === 'nation')) R.queue.push(RUN_STEPS.nation.make(R)); break; }
      R.acts.push(left[0]);
    }
    if (R.feats?.act !== def.act) R.feats = runNewFeats(R, D, def.act);
    R.at++; const s = RUN_STEPS[def.t].make(R, D, def); if (s) R.queue.push({ ...s, n: def.n });
  }
  if (!R.queue.length) R.end = 'clear';
}
export function newRun(f, leader, D, seed, asc = 0) {
  const N = D.cfg.nations[f]; if (!N || runLeader(D, leader)?.faction !== f) throw new Error('국가나 지도자가 이상함');
  const heroes = N.starter.map(n => D.cards.find(c => c.name === n && c.faction === f).id);
  const R = { v: RUN_V, f, leader, seed, k: 0, food: D.cfg.food, deck: [...heroes, ...soldierFill(D.soldiers, f, D.cfg.soldiers).map(c => c.id)], acts: [], at: 0, lost: [], feats: null, twice: 0, up: {}, relics: [], asc: Math.max(0, Math.min(D.cfg.asc.length, asc | 0)), queue: [], wins: 0, losses: 0, log: [], end: null };
  R.queue.push(RUN_STEPS.relic.make(R, D, { first: true })); runFill(R, D); return R;
}
const runEndPay = (R, D) => R.wins * D.cfg.endMerit;
/** 지금 할 일(queue[0])을 처리하고 받을 보상 { merit, tickets }을 돌려준다. 잘못된 입력은 상태를 바꾸지 않고 오류 */
export function runDo(R, input, D) {
  const st = R.queue[0]; if (R.end || !st) throw new Error('이미 끝난 런');
  if (input.t !== st.t) throw new Error(`지금은 ${st.t} 차례`);
  const res = RUN_STEPS[st.t].act(R, D, st, input), pay = { merit: res.pay?.merit || 0, tickets: res.pay?.tickets || 0 };
  if (res.done) { R.queue.shift(); R.queue.unshift(...(res.push || []).map(d => RUN_STEPS[d.t].make(R, D, { ...d, from: st })).filter(Boolean), ...(res.next || [])); runFill(R, D); }
  if (R.end) pay.merit += runEndPay(R, D);
  return pay;
}
export function runQuit(R, D) { if (R.end) throw new Error('이미 끝난 런'); R.end = 'quit'; return { merit: runEndPay(R, D), tickets: 0 }; }
/** 전투 step → newGame 설정. 같은 step이면 항상 같은 패(seed 저장)라서 나갔다 들어와도 패가 바뀌지 않는다 */
export function runSetup(R, D, bonds) {
  const st = runNow(R); if (st?.t !== 'fight') throw new Error('전투 차례가 아님');
  return { relics: [R.relics || [], []], decks: [[...runDeck(R, D), weatherOf(D.weather, R.f)[0]], [...runFoeDeck(R, st, D), ...weatherOf(D.weather, st.f)]], factions: [R.f, st.f], leaders: [runLeader(D, R.leader), runLeader(D, st.leader)], bonds, seed: st.seed,
    grid: true, handicap: [0, st.hc], boss: st.boss ? { p: 1, rule: st.boss, ...(runAsc(D, R.asc).bossUp ? { up: true } : {}) } : null };
}

// ── 저장: { v, run, fight, wins:{국가:천하통일 횟수}, top:{국가:완주한 가장 높은 천명 단계}, hist:[끝난 런 요약] } ──
export const runBlank = () => ({ v: RUN_V, run: null, fight: null, wins: {}, top: {}, hist: [] });
/** v1(첫 공개판, SV.run) → v2 */
export function runFromV1(o) {
  const q = [];
  if (o.phase === 'recruit' && o.offers) q.push({ t: 'recruit', offers: o.offers });
  if (o.foe) q.push({ t: 'fight', ...o.foe, ai: 0, seed: (o.seed + o.k * 31) >>> 0, n: o.step });
  return { v: RUN_V, f: o.f, leader: o.leader, seed: o.seed, k: o.k, food: o.food, deck: o.deck, acts: o.acts, at: o.step + 1, up: {}, queue: q, wins: o.step, losses: 0, log: [], end: null };
}
/** 저장된 런 점검·복구: 없어진 카드는 병사로, 깨진 할 일은 다시 만든다. 살릴 수 없으면 null */
export function runFix(R, D) {
  try {
    if (!R || R.v !== RUN_V || R.end || !D.cfg.nations[R.f] || !Number.isInteger(R.food) || R.food < 1 || !Number.isInteger(R.at) || R.at < 0 || !Number.isInteger(R.wins) || !Number.isFinite(R.seed) || !Number.isInteger(R.k)) return null;
    if (!Array.isArray(R.deck) || !Array.isArray(R.queue) || !Array.isArray(R.log)) return null;
    const route = runRoute(D), act = route[runPos(R)]?.act ?? D.cfg.acts.length - 1, keep = R.queue.some(s => s?.t === 'nation') ? act : act + 1; // 지금 막까지만 유지(예전 저장은 순서가 미리 정해져 있었음)
    if (!Array.isArray(R.acts) || R.acts.length < keep) return null;
    R.acts = R.acts.slice(0, keep); if (new Set([...R.acts, R.f]).size !== keep + 1 || !R.acts.every(f => RUN_NATIONS.includes(f))) return null;
    if (runLeader(D, R.leader)?.faction !== R.f) R.leader = D.cfg.nations[R.f].lord;
    R.food = Math.min(R.food, D.cfg.food); // 보물·천명이 없던 저장은 보물 없이 천명 0으로 이어 간다
    R.relics = [...new Set(Array.isArray(R.relics) ? R.relics : [])].filter(k => RELICS[k]).slice(0, RUN_RELICS_MAX); R.asc = Number.isInteger(R.asc) ? Math.max(0, Math.min(D.cfg.asc.length, R.asc)) : 0;
    const size = R.deck.length; R.deck = R.deck.filter(id => runCard(D, id)); R.deck.push(...soldierFill(D.soldiers, R.f, size - R.deck.length).map(c => c.id));
    if (!R.deck.length) return null;
    R.up = Object.fromEntries(Object.entries(R.up || {}).filter(([id, n]) => R.deck.includes(id) && Number.isInteger(n) && n > 0).map(([id, n]) => [id, Math.min(n, D.cfg.sites.drill.max)]));
    R.lost = (Array.isArray(R.lost) ? R.lost : []).filter(id => runCard(D, id) && !R.deck.includes(id)).slice(0, D.cfg.lostMax); R.twice = Number.isInteger(R.twice) && R.twice > 0 ? R.twice : 0;
    if (!R.feats || !Array.isArray(R.feats.ids) || !Array.isArray(R.feats.done) || !R.feats.ids.every(k => RUN_FEATS[k])) R.feats = keep > act ? runNewFeats(R, D, act) : null;
    R.queue = R.queue.map(s => { const T = RUN_STEPS[s?.t]; if (!T) return null; const ok = T.fix(R, D, s); if (ok || s.n == null || !route[s.n]) return ok; const m = RUN_STEPS[route[s.n].t].make(R, D, route[s.n]); return m && { ...m, n: s.n }; }).filter(Boolean);
    runFill(R, D); return R.end ? null : R;
  } catch { return null; }
}
/** 장수 c를 영입하면 인연이 몇 명까지 모이는지, 가까운 순. n === need일 때만 완성.
 *  투항한 적장은 인연에서 빠지고, 꼭 필요한 장수(req)가 없으면 완성으로 치지 않음. 이번 런에서 모을 수 없는 인연(다른 나라 장수가 필요)은 뺌.
 *  내 지도자도 1명으로 센다. 필드의 장수만 세는 조합(field)은 지도자가 끼면 완성할 수 없어 뺌 */
export function runBonds(R, D, c, bonds, combos) {
  const own = new Set(runDeck(R, D).filter(x => !x.alien).map(x => x.name)).add(c.name), ln = runLeader(D, R.leader).name;
  const got = (z, n) => own.has(n) || n === ln && !z.field, can = (z, n) => got(z, n) || n !== ln && D.cards.some(x => x.name === n && x.faction === R.f);
  return [...bonds.filter(z => (c.bond || []).includes(z.name)).map(z => ({ name: z.name, who: z.who, need: bondNeed(R.relics, z) })), ...combos.filter(z => z.who.includes(c.name)).map(z => ({ name: z.name, who: z.who, need: z.need, req: z.req, field: z.field }))]
    .filter(z => z.who.filter(n => can(z, n)).length >= z.need && (!z.req || can(z, z.req)))
    .map(z => { const has = z.who.filter(n => got(z, n)); return { ...z, has, n: Math.min(has.length, !z.req || got(z, z.req) ? z.need : z.need - 1) }; })
    .sort((a, b) => b.n / b.need - a.n / a.need || a.need - b.need);
}
/** 저장 글자 → { store, lost }. lost = 진행 중이던 런을 살리지 못함 */
export function runParse(text, D) {
  let o; try { o = JSON.parse(text); } catch { return { store: runBlank(), lost: true }; }
  if (!o) return { store: runBlank(), lost: false };
  const top = {}; for (const f of RUN_NATIONS) { const n = o.top?.[f]; if (Number.isInteger(n) && n >= 0) top[f] = n; else if (o.wins?.[f] > 0) top[f] = 0; } // 천명이 생기기 전에 완주한 나라는 0단계를 완주한 것으로
  const store = { ...runBlank(), wins: o.wins || {}, top, hist: Array.isArray(o.hist) ? o.hist : [] }, had = !!o.run;
  store.run = had ? runFix(o.run, D) : null;
  if (store.run && o.fight?.key === runKey(store.run)) store.fight = o.fight; // 다른 전투의 중간 저장은 버림
  return { store, lost: had && !store.run };
}
/** 전투 중간 저장이 어느 전투의 것인지 */
export const runKey = R => { const s = runNow(R); return s?.t === 'fight' ? `${R.seed}.${s.n}.${s.seed}` : ''; };
/** 끝난 런을 기록으로 옮김 */
export function runArchive(store, R, when) {
  if (R.end === 'clear') { store.wins[R.f] = (store.wins[R.f] || 0) + 1; (store.top ||= {})[R.f] = Math.max(store.top[R.f] ?? 0, R.asc || 0); }
  store.hist.push({ at: when, f: R.f, leader: R.leader, end: R.end, wins: R.wins, losses: R.losses, deck: R.deck, up: R.up, relics: R.relics || [], asc: R.asc || 0, log: R.log });
  store.hist = store.hist.slice(-RUN_HIST); store.run = null; store.fight = null; return store;
}

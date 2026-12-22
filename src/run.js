// 연승 모드 런(덱 모으기): 국가를 골라 약한 덱으로 시작해 12전(3막 × 4전) 동안 덱을 키운다. UI 없는 순수 로직, 상태는 JSON 저장 가능.
// 상태 R = { f, leader, step(이긴 전투 수), food, deck:[카드 id], acts:[정벌할 나라 순서], foe, offers, phase:'fight'|'recruit'|'clear'|'over', seed, k }
import { autoDeck, soldierFill, weatherOf } from './deck.js';
import { rng } from './engine.js';
export const RUN_FOOD = 3, RUN_ACT = 4, RUN_SOLDIERS = 10;
export const RUN_STARTER = {
  wei: ['조인', '만총', '조휴', '조진', '문빙', '곽회'],
  shu: ['손건', '미축', '간옹', '유봉', '오반', '주창'],
  wu: ['제갈근', '제갈각', '감택', '우번', '육항', '보즐'],
  qun: ['국의', '원담', '순우경', '고람', '황조', '포신'],
};
/** 전투별 [적 덱 코스트 상한, 라운드마다 적 추가 점수]. 4번째마다 보스 */
export const RUN_FOES = [[24, -2], [27, -1], [30, 0], [30, 0], [34, 0], [37, 0], [40, 0], [40, 0], [44, 0], [48, 0], [52, 0], [52, 0]];
export const RUN_LEN = RUN_FOES.length;
export const RUN_LORD = { wei: 'wei_caocao', shu: 'shu_liubei', wu: 'wu_sunquan', qun: 'qun_dongzhuo' }; // 보스전 지도자(군주)
export const RUN_BOSS = { wei: 'cao', shu: 'liu', wu: 'sun', qun: 'dong' };
/** 영입 후보 등급 확률 [S, A] (나머지 B) */
export const RUN_RATE = { normal: [.05, .45], boss: [1, 0] };
export const runBoss = step => step % RUN_ACT === RUN_ACT - 1;
export const runAct = step => Math.floor(step / RUN_ACT);
const roll = R => rng((R.seed + ++R.k * 7919) >>> 0); // 저장된 k로 이어 뽑아서 새로고침해도 결과가 바뀌지 않음
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** D = { cards, soldiers, weather, leaders } */
export function newRun(f, leader, D, seed) {
  const heroes = RUN_STARTER[f].map(n => D.cards.find(c => c.name === n && c.faction === f).id);
  const R = { f, leader, step: 0, food: RUN_FOOD, deck: [...heroes, ...soldierFill(D.soldiers, f, RUN_SOLDIERS).map(c => c.id)], acts: [], foe: null, offers: null, phase: 'fight', seed, k: 0 };
  R.acts = mix(['wei', 'shu', 'wu', 'qun'].filter(x => x !== f), roll(R));
  makeFoe(R, D); return R;
}
function makeFoe(R, D) { // 다음 상대를 미리 정해 저장(지고 다시 붙어도 같은 덱)
  const r = roll(R), f = R.acts[runAct(R.step)], ls = D.leaders.filter(l => l.faction === f && !l.scenarioOnly), boss = runBoss(R.step);
  const L = boss ? ls.find(l => l.id === RUN_LORD[f]) : ls[Math.floor(r() * ls.length)], [cap, hc] = RUN_FOES[R.step];
  R.foe = { f, leader: L.id, deck: autoDeck(D.cards, D.soldiers, f, cap, { exclude: L.name, jitter: 3, rnd: r }).map(c => c.id), hc, boss: boss ? RUN_BOSS[f] : null };
}
const cardOf = (D, id) => D.cards.find(c => c.id === id) || D.soldiers.find(c => c.id === id);
export const runDeck = (R, D) => R.deck.map(id => cardOf(D, id));
/** newGame 설정. 런에서는 라운드 사이 영입(reward)을 끈다 */
export function runSetup(R, D, bonds, seed) {
  const L = id => D.leaders.find(l => l.id === id);
  return { decks: [[...runDeck(R, D), weatherOf(D.weather, R.f)[0]], [...R.foe.deck.map(id => cardOf(D, id)), ...weatherOf(D.weather, R.foe.f)]], factions: [R.f, R.foe.f], leaders: [L(R.leader), L(R.foe.leader)], bonds, seed,
    grid: true, firstEdge: .4, handicap: [0, R.foe.hc], boss: R.foe.boss ? { p: 1, rule: R.foe.boss } : null };
}
/** 전투 결과 반영. w: 0 승리, 1 패배, -1 무승부(군량 그대로 재도전) */
export function runResult(R, w, D) {
  if (R.phase !== 'fight') return R;
  if (w === 1) { if (--R.food <= 0) R.phase = 'over'; return R; }
  if (w !== 0) return R;
  const boss = runBoss(R.step); R.step++;
  if (R.step >= RUN_LEN) { R.phase = 'clear'; R.foe = null; return R; }
  R.offers = runOffers(R, D, boss); makeFoe(R, D); R.phase = R.offers.length ? 'recruit' : 'fight'; return R;
}
function runOffers(R, D, boss) {
  const r = roll(R), [pS, pA] = RUN_RATE[boss ? 'boss' : 'normal'], ln = D.leaders.find(l => l.id === R.leader).name, out = [];
  const pool = D.cards.filter(c => c.faction === R.f && c.name !== ln && !R.deck.includes(c.id));
  for (let i = 0; i < 3; i++) {
    const z = r(), t = z < pS ? 'S' : z < pS + pA ? 'A' : 'B', left = pool.filter(c => !out.includes(c.id));
    const a = [t, 'A', 'B', 'S'].map(x => left.filter(c => c.tier === x)).find(x => x.length); // 그 등급이 바닥나면 다른 등급에서
    if (a) out.push(a[Math.floor(r() * a.length)].id);
  }
  return out;
}
/** 영입하면 빠질 병사(가장 약한 병사). 병사가 없으면 null → 덱이 1장 늘어남 */
export const runLeaves = (R, D) => runDeck(R, D).filter(c => c.soldier).sort((a, b) => a.power - b.power || a.id.localeCompare(b.id))[0] || null;
/** 영입(id) 또는 거르기(null) */
export function runRecruit(R, id, D) {
  if (R.phase !== 'recruit' || (id && !R.offers.includes(id))) throw new Error('영입할 수 없음');
  if (id) { const s = runLeaves(R, D); if (s) R.deck.splice(R.deck.indexOf(s.id), 1); R.deck.push(id); }
  R.offers = null; R.phase = 'fight'; return R;
}

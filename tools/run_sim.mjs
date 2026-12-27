// 연승 모드 승률 점검(실제 런 규칙 사용): node tools/run_sim.mjs [국가당 런 수=40]  (env F=wei,shu SB=시드 PICK=smart|rand ASC=천명 단계 RELIC=고정할 보물(쉼표, none=보물 없음) ELITE=smart|always|never(smart=군량이 가득할 때만 정예전))
// 완주율은 군량 규칙대로 끝까지 돌린 비율, 전투별 승률은 그 전투까지 간 런의 첫 도전만 센다. 플레이어도 기본 봇이라 사람과는 다르다.
import fs from 'fs';
import { newGame, apply } from '../src/engine.js';
import { chooseMove, chooseMoveSearch } from '../src/ai.js';
import { SCN_AI } from '../src/scenario.js';
import { newRun, runDo, runNow, runSetup, runRoute, RUN_NATIONS, RUN_SITES, runFeatsOf, runRelicFit } from '../src/run.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), cfg: J('run.json') }, bonds = J('bonds.json');
const weakest = (R, T) => R.deck.filter(id => T.cards(R, D).includes(id)).sort((a, b) => T.cards(R, D).indexOf(a) - T.cards(R, D).indexOf(b)).slice(0, T.max(R, D)); // 버리기: 병사부터 약한 순으로 최대한
const N = +process.argv[2] || 40, SB = +(process.env.SB || 1), ELITE = process.env.ELITE || 'smart', RAND = process.env.PICK === 'rand', FORK = (process.env.FORK || 'hire,barracks,drill,inn,depot').split(','), L = runRoute(D).length, ASC = +(process.env.ASC || 0), FIX = process.env.RELIC, FIT = +(process.env.FIT ?? 2);
const val = (R, id) => { const c = D.cards.find(x => x.id === id), names = R.deck.map(i => D.cards.find(x => x.id === i)?.name); if (c.faction !== R.f) return c.power - 1; return c.power + (c.tier === 'S' ? 2 : 0) + FIT * runRelicFit(R, c).length + 1.5 * bonds.filter(b => b.who.includes(c.name) && b.who.some(n => n !== c.name && names.includes(n))).length; };
for (const f of (process.env.F || RUN_NATIONS.join()).split(',')) {
  const w = Array(L).fill(0), g = Array(L).fill(0); let clear = 0, wins = 0; let elite = 0, defect = 0, paid = 0; const feat = {}; const picks = {};
  for (let i = 0; i < N; i++) {
    const R = newRun(f, D.cfg.nations[f].lord, D, SB * 100003 + i * 7919, ASC); if (FIX) R.relics = FIX === 'none' ? [] : FIX.split(','); let last = -1, paidAct = -1;
    while (!R.end) {
      const st = runNow(R);
      if (st.t === 'recruit') { const o = [...st.offers, ...(st.foe ? [st.foe] : [])]; if (!RAND) o.sort((a, b) => val(R, b) - val(R, a)); if (o[0] === st.foe) defect++; runDo(R, { t: 'recruit', id: o[0] }, D); continue; } // 후보 순서 자체가 무작위
      if (st.t === 'relic') { const id = st.offers[0]; runDo(R, { t: 'relic', id }, D); if (FIX) R.relics = FIX === 'none' ? [] : FIX.split(','); continue; } // 후보 순서가 무작위라 첫 번째가 곧 무작위 선택
      if (st.t === 'nation') { runDo(R, { t: 'nation', f: st.options[(i + R.acts.length) % st.options.length] }, D); continue; }
      if (st.t === 'choose') { const e = ELITE === 'always' || (ELITE === 'smart' && R.food === D.cfg.food); elite += e; runDo(R, { t: 'choose', k: +e }, D); continue; }
      if (st.t === 'fork') { // 군량이 1개면 휴식, 아니면 영입 > 버리기 > 강화 순(FORK=drill,inn,... 으로 순서 변경)
        const pref = R.food <= 1 ? ['depot', ...FORK] : FORK, can = st.options.filter(k => RUN_SITES[k].can(R, D)), pick = RAND ? can[0] : pref.find(k => can.includes(k)) || can[0], T = RUN_SITES[pick];
        runDo(R, { t: 'fork', pick, id: T.max ? weakest(R, T) : T.cards?.(R, D)[0] }, D); picks[pick] = (picks[pick] || 0) + 1; continue;
      }
      if (st.t !== 'fight') throw new Error(`봇이 모르는 할 일: ${st.t}`);
      const s = newGame(runSetup(R, D, bonds)), [r, top] = SCN_AI[st.ai]; let k = 0;
      while (s.phase === 'play' && k++ < 600) { const p = s.turn; apply(s, p, p === 1 && r ? chooseMoveSearch(s, 1, { rollouts: r, top }) : chooseMove(s, p)); }
      if (st.n !== last) { last = st.n; g[st.n]++; if (s.winner === 0) w[st.n]++; }
      runDo(R, { t: 'fight', w: s.winner, feats: runFeatsOf(s) }, D);
      if (R.feats.paid && !R.end && R.feats.act !== paidAct) { paidAct = R.feats.act; paid++; } for (const k of runFeatsOf(s)) feat[k] = (feat[k] || 0) + 1;
    }
    if (R.end === 'clear') clear++; wins += R.wins;
  }
  console.log(f, `완주 ${Math.round(100 * clear / N)}%`, `평균 ${(wins / N).toFixed(1)}승`, '전투별', w.map((x, i) => g[i] ? Math.round(100 * x / g[i]) : '-').join(' '), '도달', g.join(' '), JSON.stringify(picks), `정예전 ${elite} 투항 ${defect} 전공달성 ${paid}`, JSON.stringify(feat));
}

// 진형별 완성률·승률 분석: node tools/formation_stats.mjs [판수/좌석쌍=60]  (env SB 시드, FM=0 진형 상성 끔)
import fs from 'fs';
import { newGame, apply, formationsOf, FORMATIONS, score } from '../src/engine.js';
import { starterDeck } from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
if (process.env.FS) { const FS = JSON.parse(process.env.FS); for (const f of FORMATIONS) if (FS[f.id] !== undefined) { const o = f.find; f.find = m => o(m).map(i => ({ ...i, v: i.v * FS[f.id] })); } } // 진형 보너스 배율 실험
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'], N = +process.argv[2] || 60, SB = +(process.env.SB || 7);
const lead = (f, i) => leaders.filter(l => l.faction === f)[i % 3];
const done = P => formationsOf(P).filter(x => x.inst.length).map(x => x.f.id);
const pts = P => Object.fromEntries(formationsOf(P).filter(x => x.inst.length).map(x => [x.f.id, x.inst.reduce((t, i) => t + i.cells.length * i.v, 0)]));
const st = {}, add = (id, k, v = 1) => { st[id] = st[id] || { rounds: 0, done: 0, win: 0, soleDone: 0, soleWin: 0, pts: 0, won2: 0, flip: 0 }; st[id][k] += v; };
let none = { r: 0, w: 0 }, rounds = 0; const base = {}, byF = {}; const cnt = P => ['front', 'ranged', 'tactic'].reduce((t, r) => t + P.board[r].length, 0);
for (const a of F) for (const b of F) if (a !== b) for (let i = 0; i < N; i++) {
  const s = newGame({ decks: [starterDeck(cards, weather, a), starterDeck(cards, weather, b)], factions: [a, b], leaders: [lead(a, i), lead(b, i + 1)], bonds, seed: i * 31 + SB, grid: true, reward: true, firstEdge: 0.4, pool: [cards.filter(c => c.faction === a), cards.filter(c => c.faction === b)] });
  if (process.env.FM === '0') s.fmatch = false;
  let snap = [[], []], k = 0, cn = [0, 0], sp = [{}, {}], sc = [0, 0];
  while (s.phase === 'play' && k++ < 600) {
    const before = s.history.length; snap = [done(s.players[0]), done(s.players[1])]; cn = [cnt(s.players[0]), cnt(s.players[1])]; sp = [pts(s.players[0]), pts(s.players[1])]; sc = [score(s, 0), score(s, 1)];
    apply(s, s.turn, chooseMove(s, s.turn));
    if (s.history.length > before) { // 라운드 종료: 직전 보드 기준
      const w = s.history[s.history.length - 1].winner; rounds++;
      for (const p of [0, 1]) {
        const mine = snap[p], theirs = snap[1 - p], won = w === p ? 1 : w === -1 ? .5 : 0;
        if (!mine.length) { none.r++; none.w += won; const b = base[cn[p]] = base[cn[p]] || { r: 0, w: 0 }; b.r++; b.w += won; }
        for (const id of mine) { const M = sc[p] - sc[1 - p]; (byF[id] = byF[id] || []).push([cn[p], won]); add(id, 'pts', sp[p][id] || 0); if (w === p && M > 0) { add(id, 'won2'); if (sp[p][id] >= M) add(id, 'flip'); } }
        for (const id of mine) { add(id, 'rounds'); add(id, 'done'); add(id, 'win', won); if (!theirs.length) { add(id, 'soleDone'); add(id, 'soleWin', won); } }
      }
    }
  }
}
const names = Object.fromEntries((await import('../src/engine.js')).FORMATIONS.map(f => [f.id, f.name]));
console.log('라운드', rounds, '| 진형 없는 쪽 라운드 승률', (none.w / none.r * 100).toFixed(1) + '%', `(${none.r})`);
console.log('진형 | 완성률 | 필요인원 | 평균 보너스 | 인원당 보너스 | 승패를 가른 비율(완성 시)');
for (const [id, v] of Object.entries(st).sort((x, y) => FORMATIONS.find(f => f.id === x[0]).need - FORMATIONS.find(f => f.id === y[0]).need)) { const need = FORMATIONS.find(f => f.id === id).need, mp = v.pts / v.done; console.log(names[id], '|', (v.done / (rounds * 2) * 100).toFixed(1) + '%', `(${v.done})`, '|', need, '|', mp.toFixed(1), '|', (mp / need).toFixed(2), '|', (v.flip / v.done * 100).toFixed(1) + '%'); }

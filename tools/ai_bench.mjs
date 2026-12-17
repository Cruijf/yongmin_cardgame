// 탐색 AI vs 기본 AI 강도·속도 확인: node tools/ai_bench.mjs [판수] [rollouts] [top]
import fs from 'fs';
import { newGame, apply } from '../src/engine.js';
import { starterDeck } from '../src/deck.js';
import { chooseMove, chooseMoveSearch } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const N = +process.argv[2] || 20, R = +process.argv[3] || 8, T = +process.argv[4] || 5, F = ['wei', 'shu', 'wu', 'qun'];
let win = 0, lose = 0, draw = 0, t = 0, calls = 0;
for (let i = 0; i < N; i++) {
  const a = F[i % 4], b = F[(i * 3 + 1) % 4], me = i % 2; // 탐색 AI 좌석 번갈아
  const s = newGame({ decks: [starterDeck(cards, weather, a), starterDeck(cards, weather, b)], factions: [a, b], leaders: [leaders.filter(l => l.faction === a)[0], leaders.filter(l => l.faction === b)[0]], bonds, seed: i * 17 + 3, grid: true, reward: true, firstEdge: .4, auto: [true, true] });
  let k = 0;
  while (s.phase === 'play' && k++ < 600) {
    if (s.phase === 'reward') break;
    const q = s.turn; let mv;
    if (q === me) { const t0 = performance.now(); mv = chooseMoveSearch(s, q, { rollouts: R, top: T }); t += performance.now() - t0; calls++; } else mv = chooseMove(s, q);
    apply(s, q, mv);
  }
  if (s.winner === me) win++; else if (s.winner === -1) draw++; else lose++;
}
console.log(JSON.stringify({ games: N, R, T, searchWin: win, lose, draw, rate: +(win / (win + lose || 1)).toFixed(2), msPerMove: +(t / calls).toFixed(0), maxMsApprox: undefined }));

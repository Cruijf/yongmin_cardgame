// 승률 시뮬: node tools/sim.mjs [판수/좌석쌍=100]
import fs from 'fs';
import { newGame, apply } from '../src/engine.js';
import { starterDeck } from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'], N = +process.argv[2] || 100;
const lead = (f, i) => leaders.filter(l => l.faction === f)[i % 3];
const res = {}; let first = [0, 0], rounds = 0, games = 0, draws = 0;
for (const a of F) for (const b of F) if (a < b || a !== b) {
  const key = a + '-' + b; res[key] = { a: 0, b: 0, d: 0 };
  for (let i = 0; i < N; i++) {
    const seed = i * 31 + 7, la = lead(a, i), lb = lead(b, i + 1);
    const s = newGame({ decks: [starterDeck(cards, weather, a), starterDeck(cards, weather, b)], factions: [a, b], leaders: [la, lb], bonds, seed });
    let k = 0; while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn));
    if (s.winner === -1) { res[key].d++; draws++; } else { res[key][s.winner === 0 ? 'a' : 'b']++; if (s.winner === s.first) first[0]++; else first[1]++; }
    rounds += s.round; games++;
  }
}
// 진영 쌍을 합쳐 표로
const out = { pairs: {}, first: first[0] / (first[0] + first[1]), rounds: rounds / games, games, draws };
for (const a of F) for (const b of F) if (a < b) { const x = res[a + '-' + b], y = res[b + '-' + a], w = x.a + y.b, l = x.b + y.a, d = x.d + y.d; out.pairs[a + ' vs ' + b] = { aWin: w, bWin: l, draw: d, aRate: w / (w + l || 1) }; }
const tot = {}; for (const [k, v] of Object.entries(out.pairs)) { const [a, b] = k.split(' vs '); tot[a] = (tot[a] || 0) + v.aRate; tot[b] = (tot[b] || 0) + 1 - v.aRate; }
out.factionAvg = Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, +(v / 3).toFixed(3)]));
console.log(JSON.stringify(out, null, 1));

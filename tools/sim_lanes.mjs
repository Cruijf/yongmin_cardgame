// 삼국 전선(lanes) 모드 승률 시뮬: node tools/sim_lanes.mjs [판수/좌석쌍=40]
import fs from 'fs';
import { newGame, apply, laneWins } from '../src/engine.js';
import { starterDeck } from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'], N = +process.argv[2] || 40, LD = { wei: 'wei_caocao', shu: 'shu_liubei', wu: 'wu_sunquan', qun: 'qun_dongzhuo' };
const win = {}, tot = {}; let rounds = 0, g = 0, first = 0;
for (const a of F) for (const b of F) if (a !== b) for (let i = 0; i < N; i++) {
  const s = newGame({ decks: [starterDeck(cards, weather, a), starterDeck(cards, weather, b)], factions: [a, b], leaders: [leaders.find(l => l.id === LD[a]), leaders.find(l => l.id === LD[b])], bonds, seed: i * 31 + 7, lanes: true });
  let k = 0; while (s.phase === 'play' && k++ < 800) apply(s, s.turn, chooseMove(s, s.turn));
  g++; rounds += s.round; if (s.winner === s.first) first++;
  for (const f of [a, b]) tot[f] = (tot[f] || 0) + 1;
  if (s.winner >= 0) { const w = s.winner === 0 ? a : b; win[w] = (win[w] || 0) + 1; }
}
console.log(Object.fromEntries(F.map(f => [f, +(win[f] / tot[f]).toFixed(2)])), 'rounds', (rounds / g).toFixed(2), 'first', (first / g).toFixed(2), g);

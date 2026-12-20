// S급 보유 개수별 진영 승률: node tools/sbench.mjs <진영,..> [상대당 판수=30]
// 가정: B·A 전부 보유 + S는 전력 높은 순으로 k장(0~4, 덱 한도 4). 'kit'=실제 시작 보관함(B 전부+약한 A 3+약한 S 1).
// same=같은 단계 대결(상대도 같은 k) / ref=시작 보관함 덱 대결(상대는 진영 시작 보관함 덱) 두 가지를 잰다. env: GRID=1 ADJ=위 전력 보정
import fs from 'fs';
import { newGame, apply } from '../src/engine.js';
import { autoDeck, starterKit, weatherOf } from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const WADJ = +(process.env.WEIADJ || 0);
const cards = J('cards.json').map(c => (c.faction === 'wei' ? { ...c, power: c.power + WADJ } : c)), soldiers = J('soldiers.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'], N = +process.argv[3] || 30, MINE = (process.argv[2] || F.join(',')).split(',');
const by = (f, t) => cards.filter(c => c.faction === f && c.tier === t);
const deckAt = (f, k) => { const pool = k === 'kit' ? starterKit(cards, f) : [...by(f, 'A'), ...by(f, 'B'), ...by(f, 'S').sort((a, b) => b.power - a.power).slice(0, k)]; return [...autoDeck(pool, soldiers, f, 60), ...weatherOf(weather, f)]; };
const lead = (f, i) => leaders.filter(l => l.faction === f)[i % 3];
function play(fa, da, fb, db, seed, i) {
  const s = newGame({ decks: [da, db], factions: [fa, fb], leaders: [lead(fa, i), lead(fb, i + 1)], bonds, seed, grid: true, firstEdge: .4, pool: [cards.filter(c => c.faction === fa), cards.filter(c => c.faction === fb)] });
  let k = 0; while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn));
  return s.winner;
}
const rate = (f, df, oppDeck) => { let w = 0, g = 0; for (const o of F.filter(x => x !== f)) for (let i = 0; i < N; i++) { const seed = i * 31 + 5, od = oppDeck(o), r = i % 2 ? play(o, od, f, df, seed, i) : play(f, df, o, od, seed, i); const me = i % 2 ? 1 : 0; if (r === -1) { g++; continue; } g++; if (r === me) w++; } return w / g; };
const out = {};
for (const f of MINE) { out[f] = {}; for (const k of ['kit', 0, 1, 2, 3, 4]) { const d = deckAt(f, k); out[f][k] = { same: +rate(f, d, o => deckAt(o, k)).toFixed(3), ref: +rate(f, d, o => deckAt(o, 'kit')).toFixed(3), power: d.filter(c => c.type !== 'weather').reduce((a, c) => a + c.power, 0) }; console.error(f, k, JSON.stringify(out[f][k])); } }
console.log(JSON.stringify(out));

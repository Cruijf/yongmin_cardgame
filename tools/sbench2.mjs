// 단계별 성장 승률: node tools/sbench2.mjs <진영> [판수=400]
// 단계(보유): 시작 보관함 → A6·S1 → A9·S2 → A12·S3 → A전부·S4 → 전부. B는 항상 전부. A·S는 매 판 무작위 보유(덱 코스트 상한 60·S 최대 4).
// same=상대도 같은 단계(진영 균형) / ref=상대는 시작 보관함 덱(성장 정도). env: WEIADJ 위 전력 보정, SCOST S 코스트
import fs from 'fs';
import { newGame, apply } from '../src/engine.js';
import * as D from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const WADJ = +(process.env.WEIADJ || 0); if (process.env.SCOST) D.COST.S = +process.env.SCOST;
const CAP = +(process.env.CAP || 60);
const cards = J('cards.json').map(c => (c.faction === 'wei' ? { ...c, power: c.power + WADJ } : c)), soldiers = J('soldiers.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'], f0 = process.argv[2], N = +process.argv[3] || 400;
const by = (f, t) => cards.filter(c => c.faction === f && c.tier === t);
const STAGES = [['kit'], [6, 1], [9, 2], [12, 3], ['all', 4], ['all', 'all']];
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (arr, n, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n === 'all' ? a.length : n); };
const deckAt = (f, st, r) => { const pool = st[0] === 'kit' ? D.starterKit(cards, f) : [...by(f, 'B'), ...pick(by(f, 'A'), st[0], r), ...pick(by(f, 'S'), st[1], r)]; return [...D.autoDeck(pool, soldiers, f, CAP), ...D.weatherOf(weather, f)]; };
const lead = (f, i) => leaders.filter(l => l.faction === f)[i % 3];
function play(fa, da, fb, db, seed, i) {
  const s = newGame({ decks: [da, db], factions: [fa, fb], leaders: [lead(fa, i), lead(fb, i + 1)], bonds, seed, grid: true, firstEdge: .4, pool: [cards.filter(c => c.faction === fa), cards.filter(c => c.faction === fb)] });
  let k = 0; while (s.phase === 'play' && k++ < 600) apply(s, s.turn, chooseMove(s, s.turn)); return s.winner;
}
const out = {};
for (const [si, st] of STAGES.entries()) {
  let ws = 0, wr = 0, g = 0, pw = 0; const others = F.filter(x => x !== f0);
  for (let i = 0; i < N; i++) {
    const o = others[i % 3], r = mulberry(i * 7919 + si * 101 + 13), seed = i * 31 + 5 + si, df = deckAt(f0, st, r), same = deckAt(o, st, r), ref = deckAt(o, STAGES[0], r);
    if (i < 20) pw += df.filter(c => c.type !== 'weather').reduce((a, c) => a + c.power, 0);
    const me = i % 2, w1 = me ? play(o, same, f0, df, seed, i) : play(f0, df, o, same, seed, i), w2 = me ? play(o, ref, f0, df, seed, i) : play(f0, df, o, ref, seed, i);
    g++; if (w1 === me) ws++; if (w2 === me) wr++;
  }
  out[st.join('-')] = { same: +(ws / g).toFixed(3), ref: +(wr / g).toFixed(3), power: Math.round(pw / Math.min(20, N)) };
  console.error(f0, st.join('-'), JSON.stringify(out[st.join('-')]));
}
console.log(JSON.stringify(out));

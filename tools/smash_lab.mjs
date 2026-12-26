// 파괴·영웅 피해 규칙 비교(env SMASH·HERO로 TUNE 값을 바꿈): SMASH='{"on":false}' node tools/smash_lab.mjs [쌍당 판수] [쌍 목록]. pairs.mjs와 같은 조건에 진형 완성·깨짐·쓰러진 장수 수를 함께 셈(M)
// 매 판 단계(시작 보관함~전부 보유) 6개를 돌아가며, 두 진영 모두 같은 단계·코스트 상한 60 덱. 좌석(선공 후보) 번갈아.
// env ADJ='{"qun":{"S":1,"A":0,"B":0}}' 진영·등급별 전력 보정 실험, SB 시드
import fs from 'fs';
import { newGame, apply } from '../src/engine.js';
import * as D from '../src/deck.js';
import { chooseMove } from '../src/ai.js';
import { TUNE } from '../src/tune.js';
Object.assign(TUNE.smash, JSON.parse(process.env.SMASH || '{}')); Object.assign(TUNE.hero, JSON.parse(process.env.HERO || '{}')); const M = { r: 0, made: 0, end: 0, lost: 0, down: 0 };
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const ADJ = JSON.parse(process.env.ADJ || '{}'), SB = +(process.env.SB || 0), CAP = +(process.env.CAP || 60);
const STRIP = (process.env.STRIP || '').split(',').filter(Boolean);
const cards = J('cards.json').map(c => ({ ...c, kw: (c.kw || []).filter(k => !STRIP.includes(k)), ability: c.ability && STRIP.includes(c.ability.key) ? null : c.ability, power: Math.max(2, c.power + ((ADJ[c.faction] || {})[c.tier] || 0)) }));
const soldiers = J('soldiers.json'), bonds = J('bonds.json'), leaders = J('leaders.json'), weather = J('weather.json');
const F = ['wei', 'shu', 'wu', 'qun'], N = +process.argv[2] || 600;
const PAIRS = process.argv[3] ? process.argv[3].split(',') : F.flatMap((a, i) => F.slice(i + 1).map(b => a + '-' + b));
const by = (f, t) => cards.filter(c => c.faction === f && c.tier === t);
const STAGES = [['kit'], [6, 1], [9, 2], [12, 3], ['all', 4], ['all', 'all']];
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (arr, n, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n === 'all' ? a.length : n); };
const deckAt = (f, st, r) => { const pool = st[0] === 'kit' ? D.starterKit(cards, f) : [...by(f, 'B'), ...pick(by(f, 'A'), st[0], r), ...pick(by(f, 'S'), st[1], r)]; return [...D.autoDeck(pool, soldiers, f, CAP), ...D.weatherOf(weather, f)]; };
const lead = (f, i) => leaders.filter(l => l.faction === f && !l.scenarioOnly)[i % 3];
const out = {};
for (const pr of PAIRS) {
  const [a, b] = pr.split('-'); let w = 0, g = 0; const ws = Array(6).fill(0), gs = Array(6).fill(0);
  for (let i = 0; i < N; i++) {
    const st = STAGES[i % 6], r = mulberry(i * 7919 + SB * 104729 + 17), da = deckAt(a, st, r), db = deckAt(b, st, r), sw = (i >> 0) % 2;
    const s = newGame({ decks: sw ? [db, da] : [da, db], factions: sw ? [b, a] : [a, b], leaders: sw ? [lead(b, i), lead(a, i + 1)] : [lead(a, i), lead(b, i + 1)], bonds, seed: i * 31 + 5 + SB * 1000, grid: true, firstEdge: .4, pool: sw ? [cards.filter(c => c.faction === b), cards.filter(c => c.faction === a)] : [cards.filter(c => c.faction === a), cards.filter(c => c.faction === b)] });
    if (process.env.FM === '0') s.fmatch = false; let k = 0; while (s.phase === 'play' && k++ < 600) {
      const p = s.turn, b = s.players.map(P => P.bond?.id), rr = s.round, foe = Object.values(s.players[1 - p].board).flat(); apply(s, p, chooseMove(s, p)); if (s.round !== rr || s.phase !== 'play') continue;
      const all = new Set(s.players.flatMap(P => Object.values(P.board).flat())); M.down += foe.filter(u => !all.has(u)).length; // 상대 행동으로 필드에서 사라진 장수(기존 파괴 능력 포함)
      s.players.forEach((P, q) => { if (P.bond && P.bond.id !== b[q]) M.made++; if (b[q] && !P.bond) M.lost++; });
    }
    M.r += s.history.length; for (const h of s.history) M.end += h.bond.filter(Boolean).length;
    const x = s.winner === -1 ? .5 : s.winner === (sw ? 1 : 0) ? 1 : 0; w += x; g++; ws[i % 6] += x; gs[i % 6]++; (globalThis.LW ||= {})[i % 3] = ((globalThis.LW[i % 3]) || 0) + x;
  }
  out[pr] = +(w / g).toFixed(3); if (process.env.STAGE) console.error(JSON.stringify(globalThis.LW), lead(a,0).name+'/'+lead(b,1).name, lead(a,1).name+'/'+lead(b,2).name, lead(a,2).name+'/'+lead(b,0).name); if (process.env.STAGE) console.error(pr, ws.map((v, j) => Math.round(100 * v / gs[j])).join(' '));
}
console.log(JSON.stringify({ out, M }));

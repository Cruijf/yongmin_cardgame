// 천하 모드 승률 어림: node tools/world_sim.mjs [판수=40]. 내 장수 수 x 적 장수 수, 공격과 방어(점수차 한도별). 봇끼리라 참고만
import fs from 'fs';
import { newGame, apply, score } from '../src/engine.js';
import { chooseMove } from '../src/ai.js';
import { worldSetup, worldWon } from '../src/world.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url))), D = { cards: J('cards.json'), soldiers: J('soldiers.json'), weather: J('weather.json'), leaders: J('leaders.json'), bonds: J('bonds.json') };
const N = +process.argv[2] || 40, FORM = ['eorin', 'hagik'], my = process.env.ME || '유비', nat = { 유비: 'shu', 조조: 'wei', 손권: 'wu', 원소: 'qun' }[my];
const pick = (f, n, k, no) => { const L = D.cards.filter(c => c.faction === f && c.name !== no), q = { S: 1, A: 2, B: 3 }, by = t => L.filter(c => c.tier === t), out = []; for (let i = 0; i < n; i++) { const t = 'SAABAABB'[i % 8], P = by(t).filter(c => !out.includes(c)); out.push(P[(k * 7 + i * 3) % P.length]); } return out.map(c => c.id); };
const holdMove = s => { const lead = score(s, 0) - score(s, 1), m = chooseMove(s, 0); if (s.players[1].passed && lead >= -s.scn.hold) return { type: 'pass' }; if (m.type !== 'pass' || !s.players[1].passed && lead + s.scn.hold >= 4 * s.players[1].hand.length) return m; const c = structuredClone(s); c.players[0].lives = 1; return chooseMove(c, 0); };
const run = (kind, a, b, ra, rb, hold) => { let w = 0; for (let i = 0; i < N; i++) { const foe = ['동탁', '손권', '조조', '원소'].filter(x => x !== my)[i % 3], fn = { 동탁: 'qun', 손권: 'wu', 조조: 'wei', 원소: 'qun' }[foe], R = n => Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, n]));
  const spec = { kind, me: { lord: my, nat, ids: pick(nat, a, i, my), rank: R(ra), form: FORM }, foe: { lord: b ? foe : '', nat: b ? fn : 'qun', ids: pick(fn, b, i + 3, foe), rank: R(rb), form: FORM } }, o = worldSetup(spec, D, i * 97 + 13); if (hold) o.scn.hold = hold; const s = newGame(o); s.auto = [true, true];
  let g = 0; while (s.phase !== 'over' && g++ < 600) { const p = s.turn; apply(s, p, p === 0 && s.scn.hold != null ? holdMove(s) : chooseMove(s, p)); } if (worldWon(spec, s)) w++; } return Math.round(w / N * 100) + '%'; };
if (process.argv[3] !== 'def') for (const a of [3, 5, 8]) console.log('공격', a, '적 0/2/4/8:', [0, 2, 4, 8].map(b => run('atk', a, b, 0, 0)).join(' '), '| 적 병사 +1, 4/8:', [4, 8].map(b => run('atk', a, b, 0, 1)).join(' '));
if (process.argv[3] !== 'atk') for (const a of [0, 3, 6]) console.log('방어', a, '적 8, 한도 8/10/14/18:', [8, 10, 14, 18].map(h => run('def', a, 8, 0, 0, h)).join(' '));

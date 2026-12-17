// 한 매치업의 두 사건 수치를 격자 탐색: node tools/scan.mjs <진영a> <진영b> <사건a> <사건b> [판수]
import { spawn } from 'child_process';
const [a, b, ea, eb, N = '400'] = process.argv.slice(2);
const key = [a, b].sort().join('-');
const run = ev => new Promise(res => { let o = ''; const p = spawn('node', ['tools/sim.mjs', N], { env: { ...process.env, PAIRS: key, CFG: JSON.stringify({ gain: ev }), SB: '2001' } }); p.stdout.on('data', d => o += d); p.on('close', () => { try { const j = JSON.parse(o), v = Object.entries(j.pairs)[0]; const [x] = v[0].split(' vs '); res(x === a ? v[1].aRate : 1 - v[1].aRate); } catch (e) { res(NaN); } }); });
for (let da = 0; da <= 3; da++) for (let db = 0; db <= 3; db++) { const r = await run({ [ea]: da, [eb]: db }); console.log(a, 'vs', b, ea, da, eb, db, (r * 100).toFixed(1)); }

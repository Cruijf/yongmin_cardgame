// 여러 CFG를 병렬 평가: node tools/par.mjs <판수> '<cfg json>' '<cfg json>' ...  (GRID/LANES/SB env 유지)
import { spawn } from 'child_process';
const N = process.argv[2], cfgs = process.argv.slice(3);
const run = cfg => new Promise(res => { let o = ''; const p = spawn('node', ['tools/sim.mjs', N], { env: { ...process.env, CFG: cfg } }); p.stdout.on('data', d => o += d); p.on('close', () => res(JSON.parse(o))); });
const rs = await Promise.all(cfgs.map(run));
if (process.env.AVG) { const m = (f) => rs.reduce((a, o) => a + f(o), 0) / rs.length, k0 = Object.keys(rs[0].pairs); console.log('평균', cfgs.length, '회 | 선공', (m(o => o.first) * 100).toFixed(1), '| 진영', Object.keys(rs[0].factionAvg).map(f => f + ' ' + (m(o => o.factionAvg[f]) * 100).toFixed(1)).join(' '), '|', k0.map(k => k.replace(' vs ', '>') + ' ' + (m(o => o.pairs[k].aRate) * 100).toFixed(1)).join(' ')); } else rs.forEach((o, i) => console.log(cfgs[i], '| 선공', (o.first * 100).toFixed(0), '| 평균', Object.entries(o.factionAvg).map(([k, v]) => k + (v * 100).toFixed(0)).join(' '), '|', Object.entries(o.pairs).map(([k, v]) => k.replace(' vs ', '>') + ' ' + (v.aRate * 100).toFixed(0)).join(' ')));

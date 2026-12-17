// 좌표 하강 밸런스 튜너: node tools/tune.mjs [판수=200] [스윕=3]  (4코어 병렬)
import { spawn } from 'child_process';
import fs from 'fs';
const N = +process.argv[2] || 200, SWEEPS = +process.argv[3] || 3, SB = process.env.SB || '7';
const F = ['wei', 'shu', 'wu', 'qun'], K = ['S', 'A', 'B', 'front', 'ranged', 'tactic'];
let cur = fs.existsSync('/tmp/tune_best.json') ? JSON.parse(fs.readFileSync('/tmp/tune_best.json')) : { adj: {} };
const run = cfg => new Promise(res => { let out = ''; const p = spawn('node', ['tools/sim.mjs', String(N)], { env: { ...process.env, CFG: JSON.stringify(cfg), SB } }); p.stdout.on('data', d => out += d); p.on('close', () => res(JSON.parse(out))); });
const loss = o => Object.values(o.pairs).reduce((a, v) => a + (v.aRate * 100 - 50) ** 2, 0) + 2 * ((o.first * 100 - 50) ** 2) + 3 * Object.values(o.factionAvg).reduce((a, v) => a + (v * 100 - 50) ** 2, 0);
const EV = ['gaejeong','jeonggunsan','hapi','chibi','gwando','baekma','yeongneung','dandobuhoe','dokcheon','gangdong','nakyang'];
const mut = (cfg, f, k, d) => { const c = JSON.parse(JSON.stringify(cfg)); if (f === 'ev') { c.ev = c.ev || {}; c.ev[k] = (c.ev[k] || 0) + d; return Math.abs(c.ev[k]) > 2 ? null : c; } c.adj[f] = c.adj[f] || {}; c.adj[f][k] = (c.adj[f][k] || 0) + d; if (Math.abs(c.adj[f][k]) > 3) return null; return c; };
let best = await run(cur), bl = loss(best);
console.log('start', bl.toFixed(1));
for (let sw = 0; sw < SWEEPS; sw++) {
  const cands = []; for (const [f, k] of [...F.flatMap(f => K.map(k => [f, k])), ...EV.map(e => ['ev', e])]) for (const d of [1, -1]) { const c = mut(cur, f, k, d); if (c) cands.push({ c, tag: `${f}.${k}${d > 0 ? '+' : '-'}` }); }
  const wins = [];
  for (let i = 0; i < cands.length; i += 4) {
    const batch = cands.slice(i, i + 4), rs = await Promise.all(batch.map(b => run(b.c)));
    rs.forEach((r, j) => { const l = loss(r); if (l < bl - 3) wins.push({ ...batch[j], l, r }); });
  }
  wins.sort((x, y) => x.l - y.l);
  let improved = 0;
  for (const w of wins) { // 개선 후보를 하나씩 누적해 보고 실제로 좋아질 때만 채택
    const [f, rest] = w.tag.split('.'), k = rest.slice(0, -1), d = rest.endsWith('+') ? 1 : -1;
    const c = mut(cur, f, k, d); if (!c) continue;
    const r = await run(c), l = loss(r);
    if (l < bl - 1) { bl = l; best = r; cur = c; improved++; console.log('채택', w.tag, l.toFixed(1)); fs.writeFileSync('/tmp/tune_best.json', JSON.stringify(cur)); }
  }
  console.log('sweep', sw, 'loss', bl.toFixed(1), JSON.stringify(cur.adj));
  if (!improved) break;
}
console.log(JSON.stringify(cur));

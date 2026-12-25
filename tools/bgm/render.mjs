// 배경음 만들기: node tools/bgm/render.mjs [곡,곡…]  (playwright 크로미움과 ffmpeg 필요, PLAYWRIGHT=모듈 경로)
// mp3는 앞뒤에 빈칸이 생기므로 곡 앞뒤에 PAD초씩 이어지는 소리를 더 넣고, 게임에서 [PAD, PAD+길이]만 반복한다. 길이는 assets/bgm/list.json
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { spawnSync } from 'child_process';
const dir = path.dirname(new URL(import.meta.url).pathname), out = path.join(dir, '../../assets/bgm'), { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const code = ['score.js', 'synth.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') + '\nwindow.TRACKS = TRACKS; window.SYNTH = SYNTH;', PAD = .25;
const br = await chromium.launch(), all = await (async () => { const p = await br.newPage(); await p.addScriptTag({ content: code }); const k = await p.evaluate(() => Object.keys(TRACKS)); await p.close(); return k; })();
const ids = process.argv[2] ? process.argv[2].split(',') : [...all], lf = path.join(out, 'list.json'), list = fs.existsSync(lf) ? JSON.parse(fs.readFileSync(lf)) : {}; fs.mkdirSync(out, { recursive: true });
const one = async id => {
  const p = await br.newPage(); await p.addScriptTag({ content: code });
  const r = await p.evaluate(async ([id, PAD]) => {
    const [L, R] = await SYNTH.render(id), N = L.length, a = Math.round(PAD * SYNTH.SR), o = new Int16Array((N + 2 * a) * 2); for (let i = 0; i < N + 2 * a; i++) { const j = (i - a + N) % N; o[2 * i] = L[j] * 32767; o[2 * i + 1] = R[j] * 32767; }
    let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { b: btoa(s), n: N, sr: SYNTH.SR };
  }, [id, PAD]); await p.close();
  const f = path.join(out, id + '.mp3'), e = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', r.sr, '-ac', 2, '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', f], { input: Buffer.from(r.b, 'base64') }); if (e.status) throw new Error(e.stderr);
  list[id] = +(r.n / r.sr).toFixed(5); console.log(id, list[id] + '초', (fs.statSync(f).size / 1024 | 0) + 'KB');
};
await Promise.all([0, 1, 2].map(async () => { while (ids.length) await one(ids.shift()); })); await br.close();
fs.writeFileSync(lf, JSON.stringify(Object.fromEntries(all.filter(k => list[k]).map(k => [k, list[k]]))) + '\n');

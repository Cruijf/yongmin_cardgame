// 지도자 칸 배경: 나라별 도트 풍경(tools/nation_scene.js)을 그려 저장. 세로용 pnl_(96x300), 가로용 pnw_(96x140). 사용: node tools/render_scene.mjs
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../assets/bg');
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs')); }
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', e => console.error('page:', e.message));
await p.addScriptTag({ path: path.join(here, 'nation_scene.js') });
for (const f of ['wei', 'shu', 'wu', 'qun']) for (const [k, h] of [['pnl', 300], ['pnw', 140]]) {
  const url = await p.evaluate(([f, h]) => nationScene(f, h), [f, h]);
  execFileSync('python3', ['-I', '-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").save(sys.argv[1],"WEBP",lossless=True)', path.join(out, `${k}_${f}.webp`)], { input: Buffer.from(url.split(',')[1], 'base64') });
}
await b.close();

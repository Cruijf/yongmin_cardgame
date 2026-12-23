// 지도자 칸 배경: 장수 카드 그림(tools/card_art.js)의 배경 층을 그대로 뽑아 진영별 풍경으로 저장. 사용: node tools/render_scene.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../assets/bg');
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs')); }
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', e => console.error('page:', e.message));
await p.evaluate(() => { // 인물·글자는 필요 없으므로 짭국지 함수를 빈 것으로 대신함
  const c = document.createElement('canvas'); c.width = c.height = 2; c.getContext('2d').fillRect(0, 0, 2, 2);
  window.PIX = { drawText() {} }; window.HSKIN = () => null; window.heroSprite = () => ({ a: { idle: [[0, 0, 2, 2, 1]] }, v: { h: c } });
});
await p.addScriptTag({ path: path.join(here, 'card_art.js') });
const LAYERS = { '1 하늘': [1], '2 원경': [.45], '3 중경': [.8], '4 바닥': [1], '5 광원': [.7, 'screen'], '8 전경': [1], '9 조명': [1] }; // card_art.js의 층별 농도와 같음
for (const f of ['wei', 'shu', 'wu', 'qun']) {
  const url = await p.evaluate(([f, LAYERS]) => {
    window.__noHero = 1; window.__layerDump = [];
    renderCard({ id: 'scene', name: 'scene', faction: f, tier: 'A', troop: 3, row: ['front'], power: 1 }, 1);
    const c = document.createElement('canvas'); c.width = 96; c.height = 101; const g = c.getContext('2d'); // 카드 그림 칸: (7,7)부터 정보 띠 위까지
    for (const [n, l] of window.__layerDump) if (LAYERS[n]) { g.globalAlpha = LAYERS[n][0]; g.globalCompositeOperation = LAYERS[n][1] || 'source-over'; g.drawImage(l, -7, -7); }
    return c.toDataURL('image/png');
  }, [f, LAYERS]);
  execFileSync('python3', ['-I', '-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").save(sys.argv[1],"WEBP",lossless=True)', path.join(out, `scn_${f}.webp`)], { input: Buffer.from(url.split(',')[1], 'base64') });
}
await b.close();

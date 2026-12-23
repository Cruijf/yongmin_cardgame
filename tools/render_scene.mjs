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
  save(url, `scn_${f}`);
  // 지도자 칸 전체를 채우는 세로 그림: 카드 배경의 문양·구름·원경·능선·입자를 해 질 녘 색으로. 아래에 맞춰 자름
  save(await p.evaluate(f => {
    const { FAC, PART, px, mix, pattern, scenery } = window.CARD_BG, F = FAC[f], W = 96, H = 300, by = 262, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = px(g); let s = 7 + f.length * 31 + f.charCodeAt(0);
    const R = () => { s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }, at = (a, fn) => { g.globalAlpha = a; fn(); g.globalAlpha = 1; };
    const top = mix(F.c[0], '#0c0a14', .35), low = mix(F.c[1], F.c[0], .3);
    for (let y = 0; y < H; y++) { const k = Math.min(1, y / by), q = Math.floor(k * 14 + ((y % 2) ? .5 : 0)) / 14; r(0, y, W, 1, mix(top, low, q)); }
    at(.2, () => pattern(r, f, 0, 0, W, by, F.c[2]));
    const cloud = (x, y, w, a) => at(a, () => { r(x, y, w, 2, F.c[3]); r(x + 5, y - 2, w * .5, 2, F.c[3]); r(x - 4, y + 3, w * .7, 1, F.c[3]); });
    for (const [x, y, w] of [[6, 34, 30], [60, 62, 26], [-6, 108, 28], [56, 150, 34], [8, 186, 24]]) cloud(x, y, w, .26);
    scenery(r, f, { ...F, c: [F.c[0], F.c[1], mix(F.c[2], low, .5), mix(F.c[2], low, .55)] }, 0, 0, W, by - 14); // 먼 성곽·산·배·천막
    const ridge = (y0, amp, ph, edge, fill) => { for (let x = 0; x < W; x++) { const t = Math.round(y0 - Math.sin(x / 11 + ph) * amp - Math.sin(x / 4 + ph * 2) * 1.5); r(x, t, 1, H - t, fill); r(x, t, 1, 1, edge); if ((x + Math.round(ph * 7)) % 13 === 0) { r(x, t - 7, 1, 7, fill); r(x - 1, t - 3, 3, 3, fill); } } };
    ridge(by - 8, 4, 1, F.c[2], mix(F.c[1], F.c[0], .55)); ridge(by + 8, 3, 3.4, F.c[1], mix(F.c[0], '#0c0a14', .25));
    for (let i = 0; i < 26; i++) { const x = R() * W, y = 10 + R() * (by - 20), b = R() < .3 ? 2 : 1; at(.35 + R() * .5, () => r(x, y, b, b, PART[f][i % 2])); }
    return c.toDataURL('image/png');
  }, f), `pnl_${f}`);
}
await b.close();
function save(url, name) {
  execFileSync('python3', ['-I', '-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").save(sys.argv[1],"WEBP",lossless=True)', path.join(out, `${name}.webp`)], { input: Buffer.from(url.split(',')[1], 'base64') });
}

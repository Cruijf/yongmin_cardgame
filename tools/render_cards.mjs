// 카드 이미지 일괄 생성. 짭국지(dice-formation-war) dist/game.html 의 장수 스프라이트·도트 폰트를 사용.
// 사용: node tools/render_cards.mjs <dice-formation-war 경로> [출력폴더=assets/cards] [배율=3]
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cardLabel } from './card_label.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const dfw = path.resolve(process.argv[2] || '../dice-formation-war');
const out = path.resolve(process.argv[3] || path.join(here, '../assets/cards'));
const scale = +(process.argv[4] || 3);
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs')); }
const cards = JSON.parse(fs.readFileSync(path.join(here, '../data/cards.json'), 'utf8'))
  .concat(JSON.parse(fs.readFileSync(path.join(here, '../data/soldiers.json'), 'utf8')))
  .filter(c => !process.env.ONLY || process.env.ONLY.split(',').some(k => c.id.includes(k)))
  .map(c => ({ ...c, label: cardLabel(c) }));
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--allow-file-access-from-files'] });
const p = await b.newPage();
p.on('pageerror', e => console.error('page:', e.message));
await p.goto('file://' + path.join(dfw, 'dist/game.html'));
await p.waitForFunction(() => typeof heroSprite === 'function' && typeof PIX === 'object');
await p.addScriptTag({ path: path.join(here, 'card_art.js') });
// 외부 AI 초상화(assets/portraits/<id>.png)가 있으면 스프라이트 대신 사용
const pdir = path.join(here, '../assets/portraits');
const ports = fs.existsSync(pdir) ? Object.fromEntries(fs.readdirSync(pdir).filter(f => f.endsWith('.png')).map(f => [f.slice(0, -4), 'data:image/png;base64,' + fs.readFileSync(path.join(pdir, f)).toString('base64')])) : {};
await p.evaluate(async ports => {
  window.PORTRAITS = {};
  await Promise.all(Object.entries(ports).map(([id, u]) => new Promise(r => { const im = new Image(); im.onload = () => { PORTRAITS[id] = im; r(); }; im.src = u; })));
}, ports);
const imgs = await p.evaluate(({ cards, scale }) => cards.map(c => [c.id, renderCard(c, scale).toDataURL('image/png')]), { cards, scale });
for (const [id, url] of imgs) fs.writeFileSync(path.join(out, id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
// 그림에 새긴 전력·능력 이름 기록: 데이터만 바꾸고 그림을 다시 만들지 않으면 테스트가 잡아냄(test/card_art.test.mjs)
for (const [file, of] of [['_powers.json', c => c.power], ['_labels.json', c => c.label.text]]) {
  const f = path.join(out, file), o = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  for (const c of cards) o[c.id] = of(c);
  fs.writeFileSync(f, JSON.stringify(o, Object.keys(o).sort(), 0) + '\n');
}
// 진영·등급 순 한 장짜리 미리보기
const order = { wei: 0, shu: 1, wu: 2, qun: 3 }, tord = { S: 0, A: 1, B: 2, T: 3 };
const sorted = [...cards].sort((a, c) => order[a.faction] - order[c.faction] || tord[a.tier] - tord[c.tier] || c.power - a.power);
const sheet = await p.evaluate(({ ids, scale }) => {
  const cols = 12, w = 110 * scale / 2, h = 154 * scale / 2, gap = 6, rows = Math.ceil(ids.length / cols);
  const c = document.createElement('canvas'); c.width = cols * (w + gap) + gap; c.height = rows * (h + gap) + gap;
  const g = c.getContext('2d'); g.fillStyle = '#14100c'; g.fillRect(0, 0, c.width, c.height);
  const byId = Object.fromEntries(window.__cards.map(x => [x.id, x]));
  ids.forEach((id, i) => g.drawImage(renderCard(byId[id], scale), gap + (i % cols) * (w + gap), gap + Math.floor(i / cols) * (h + gap), w, h));
  return c.toDataURL('image/png');
}, await p.evaluate(cs => { window.__cards = cs; return null; }, cards) ?? { ids: sorted.map(c => c.id), scale });
fs.writeFileSync(path.join(out, '_sheet.png'), Buffer.from(sheet.split(',')[1], 'base64'));
await b.close();
console.log(`${imgs.length}장 → ${out}`);

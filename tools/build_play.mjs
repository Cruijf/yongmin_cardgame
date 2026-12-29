// 플레이 샘플 단일 HTML 빌드: 엔진·AI·데이터·카드 이미지(webp)를 ui/play.src.html 에 인라인 → dist/play.html
// 사용: node tools/build_play.mjs   (먼저 render_cards.mjs 로 assets/cards 생성)
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const R = f => fs.readFileSync(path.join(root, f), 'utf8');
const engine = ['tune', 'relic', 'engine', 'deck', 'combine', 'ai', 'scenario', 'run', 'dex', 'tutorial', 'tips', 'world'].map(m => R(`src/${m}.js`).replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
const J = f => R('data/' + f).trim();
// 카드 PNG → webp (python PIL)
const py = `import sys,glob,io,base64,json,os
from PIL import Image
o={}
for f in sorted(glob.glob(os.path.join(sys.argv[1],'*_[0-9][0-9][0-9].png'))):
  b=io.BytesIO();Image.open(f).convert('RGB').save(b,'WEBP',quality=82);o[os.path.basename(f)[:-4]]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
print(json.dumps(o))`;
let img = execFileSync('python3', ['-I', '-c', py, path.join(root, 'assets/cards')], { maxBuffer: 1 << 28 }).toString().trim();
{ // 야수 그림(선택): assets/beasts/beast_*.png 가 있으면 사용, 없으면 임시 SVG
  const bd = path.join(root, 'assets/beasts'), o = JSON.parse(img);
  if (fs.existsSync(bd)) for (const f of fs.readdirSync(bd)) if (/^beast_.*\.png$/.test(f)) o[f.slice(0, -4)] = 'data:image/png;base64,' + fs.readFileSync(path.join(bd, f)).toString('base64');
  // 야수 앞에 설 남만 장수의 배경 없는 초상화(ui/fx/beast.js): cut_<카드 id>
  const nm = JSON.parse(J('cards.json')).filter(c => /NAMAN = (\[.*?\])/.exec(engine)[1].includes(`'${c.name}'`)).map(c => c.id);
  Object.assign(o, JSON.parse(execFileSync('python3', ['-I', '-c', `import sys,io,base64,json,os
from PIL import Image
o={}
for i in sys.argv[2:]: b=io.BytesIO();Image.open(os.path.join(sys.argv[1],i+'.png')).convert('RGBA').save(b,'WEBP',lossless=True);o['cut_'+i]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
print(json.dumps(o))`, path.join(root, 'assets/portraits'), ...nm]).toString()));
  img = JSON.stringify(o);
}
const bgd = path.join(root, 'assets/bg'), bgo = {};
if (fs.existsSync(bgd)) for (const f of fs.readdirSync(bgd)) if (/\.webp$/.test(f)) bgo[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync(path.join(bgd, f)).toString('base64');
const bgj = JSON.stringify(bgo);
// 연승 보물 그림: { 보물 id: png dataURL } (tools/relic_icons.py가 그림)
const rld = path.join(root, 'assets/relics'), rlj = JSON.stringify(Object.fromEntries(fs.readdirSync(rld).filter(f => f.endsWith('.png')).map(f => [f.slice(0, -4), 'data:image/png;base64,' + fs.readFileSync(path.join(rld, f)).toString('base64')])));
// 지도자 도트 초상화(투명 배경): PC 화면에서 크게 씀. { 장수 카드 id: webp dataURL, id_l: 왼쪽을 보는 반전 그림, id_o: 로비 전용 처음 그림(assets/portraits_lobby) }
const { LOCALS } = await import('../src/world.js'), WFACE = [...LOCALS.map(l => l.face), ...JSON.parse(J('cards.json')).filter(c => ['유봉', '위연', '감녕', '여몽', '황충', '황개'].includes(c.name)).map(c => c.id)]; // 천하 모드의 빈 땅 지도자(지역 세력 우두머리와 재야 장수)
const lids = [...new Set(JSON.parse(J('leaders.json')).map(l => JSON.parse(J('cards.json')).find(c => c.name === l.name && c.faction === l.faction)?.id).filter(Boolean)), ...WFACE];
const faces = execFileSync('python3', ['-I', '-c', `import sys,io,base64,json,os
from PIL import Image,ImageOps
o={}
for i in sys.argv[2:]:
  f=os.path.join(sys.argv[1],i+'.png')
  if os.path.exists(f):
    p=Image.open(f).convert('RGBA')
    for k,q in ((i,p),(i+'_l',ImageOps.mirror(p))): b=io.BytesIO();q.save(b,'WEBP',lossless=True);o[k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
d=sys.argv[1]+'_lobby'
for f in sorted(os.listdir(d)): b=io.BytesIO();Image.open(os.path.join(d,f)).convert('RGBA').save(b,'WEBP',lossless=True);o[f[:-4]+'_o']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
print(json.dumps(o))`, path.join(root, 'assets/portraits'), ...lids], { maxBuffer: 1 << 28 }).toString().trim();
// 스킨: ui/skin/common.css(공용 재질)를 PC 가로(pc.css)와 세로(m.css) 미디어쿼리에 각각 넣음. url(skin:이름) → ui/skin/이름.svg
const skinCss = () => `${R('ui/skin/base.css')}\n${R('ui/fx/leader.css')}
${R('ui/fx/feel.css')}
${R('ui/fx/duel.css')}
${R('ui/fx/pack.css')}
${R('ui/fx/hero.css')}
${R('ui/fx/beast.css')}
${R('ui/tut/tut.css')}
${R('ui/pwa/offline.css')}
${R('ui/world/world.css')}
@media(min-width:821px){\n${R('ui/skin/common.css')}\n${R('ui/skin/pc.css')}\n}
@media(max-width:820px) and (orientation:portrait){\n${R('ui/skin/common.css')}\n${R('ui/skin/m.css')}\n}`.replace(/url\(skin:(\w+)\)/g, (_, n) => `url("data:image/svg+xml,${encodeURIComponent(R(`ui/skin/${n}.svg`))}")`).replace(/url\(font:([\w-]+)\)/g, (_, n) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, `assets/font/${n}.woff2`)).toString('base64')})`);
// 도감의 만난 적 없는 장수(ui/dex/dex.js): 초상화 모양만 132x126 칸에 모은 흑백 그림 한 장
const dexsil = execFileSync('python3', ['-I', '-c', `import sys,io,base64,json,os
from PIL import Image
ids=sys.argv[2:];n=12;r=-(-len(ids)//n);W,H=132,126;im=Image.new('L',(W*n,H*r),0)
for k,i in enumerate(ids):
  a=Image.open(os.path.join(sys.argv[1],i+'.png')).convert('RGBA').getchannel('A').point(lambda v:255 if v>127 else 0)
  im.paste(a,(k%n*W+(W-a.width)//2,k//n*H+H-a.height))
p=im.point(lambda v:1 if v else 0).convert('P');p.putpalette([0,0,0,14,9,6]);b=io.BytesIO();p.save(b,'PNG',bits=1,transparency=0,optimize=True)
print(json.dumps({'u':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(),'n':n,'r':r,'i':{i:k for k,i in enumerate(ids)}}))`, path.join(root, 'assets/portraits'), ...JSON.parse(J('cards.json')).map(c => c.id)]).toString().trim();
const port = JSON.stringify(fs.readdirSync(path.join(root, 'assets/portraits')).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)));
// 나라를 넘는 인연(천하 모드에서만): castle/data.js의 x: 1
const xbonds = `const XBONDS = ${JSON.stringify(new Function(R('castle/data.js') + ';return BONDS')().filter(z => z.x).map(z => ({ name: z.n, who: z.who, k: 2, bonus: 1, flavor: '' })))};\n`;
const tpl = R('ui/play.src.html').replace('/*PCSKIN_CSS*/', skinCss).replace('/*SOUND_JS*/', () => R('ui/sound/sfx.js') + R('ui/sound/bgm.js').replace('/*BGMLEN*/{}', () => J('../assets/bgm/list.json'))).replace('/*PCSKIN_JS*/', () => R('ui/skin/pc.js') + R('ui/skin/pixel.js').replace('/*PXI*/{}', () => R('ui/skin/icons.json').trim()) + R('ui/skin/cardmark.js') + R('ui/fx/leader.js') + R('ui/fx/feel.js') + R('ui/fx/duel.js') + R('ui/fx/lduel.js') + R('ui/skin/reset.js') + R('ui/pwa/offline.js') + R('ui/fx/deal.js') + R('ui/fx/weather.js') + R('ui/fx/beast.js') + R('ui/fx/troops.js') + R('ui/fx/skills.js') + R('ui/fx/hero.js') + R('ui/fx/pack.js')).replace('/*WORLD_JS*/', () => R('castle/tint.js') + xbonds + R('ui/world/world.js')).replace('/*TUT_JS*/', () => R('ui/tut/tut.js').replace('/*TUTD*/{}', () => J('tutorial.json'))).replace('/*TIP_JS*/', () => R('ui/tut/tip.js')).replace('/*TIPD*/[]', () => J('tips.json')).replace('/*FACES*/{}', () => faces).replace('/*ENGINE*/', () => engine).replace('/*CARDS*/[]', () => J('cards.json')).replace('/*WEATHER*/[]', () => J('weather.json')).replace('/*SOLDIERS*/[]', () => J('soldiers.json')).replace('/*SCENARIOS*/[]', () => J('scenarios.json')).replace('/*RUNUI_JS*/', () => (R('ui/run/run.js') + R('ui/run/wide.js') + R('ui/run/open.js') + R('ui/run/relic.js').replace('/*RELIMG*/{}', () => rlj) + R('ui/dex/dex.js').replace('/*DEXSIL*/{}', () => dexsil)).replace('/*RUNCFG*/{}', () => J('run.json'))).replace('/*LAB_JS*/', () => R('ui/lab/lab.js')).replace('/*RUNUI_CSS*/', () => R('ui/lab/lab.css') + R('ui/run/run.css') + R('ui/run/wide.css') + R('ui/run/tall.css') + R('ui/run/relic.css') + R('ui/run/open.css') + R('ui/dex/dex.css'))
  .replace('/*LEADERS*/[]', () => J('leaders.json')).replace('/*BONDS*/[]', () => J('bonds.json')).replace('/*IMG*/{}', () => img).replace('/*BG*/{}', () => bgj).replace('/*PORT*/[]', () => port);
const pre = "window.DECKLAB=true;(function(){const m=new Map();Storage.prototype.getItem=function(k){return m.has(k)?m.get(k):null};Storage.prototype.setItem=function(k,v){m.set(k,String(v))};Storage.prototype.removeItem=function(k){m.delete(k)};})();";
// 보관함 화면: ui/deck/live.* = 게임에 반영된 것, draft.* = 확인 페이지(dist/deck_lab.html)에서 보는 초안. 반영은 `npm run deck:apply`
const fill = (t, js, css, lab) => t.replace('/*DECKUI_JS*/', () => R('ui/deck/' + js)).replace('/*DECKUI_CSS*/', () => R('ui/deck/' + css)).replace('/*DECKLAB_JS*/', () => lab ? R('ui/deck/lab.js') : '').replace('/*PRE*/', () => lab ? pre : '');
const sha = b => createHash('sha1').update(b).digest('hex').slice(0, 10);
const raw = fill(tpl, 'live.js', 'live.css', false), ver = sha(raw), html = raw.replace('__VER__', ver), lab = fill(tpl, 'draft.js', 'draft.css', true);
// 천하 모드 파일(castle/)별 해시: 오프라인 저장용
const castleFiles = () => Object.fromEntries(fs.readdirSync(path.join(root, 'castle'), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.relative(root, path.join(f.parentPath, f.name)).split(path.sep).join('/')).sort().map(f => [f, sha(fs.readFileSync(path.join(root, f)))]));
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/play.html'), html);
// 새 버전 확인용(sw.js): 본체 버전과 곡별 해시
fs.writeFileSync(path.join(root, 'dist/version.json'), JSON.stringify({ v: ver, bgm: Object.fromEntries(Object.keys(JSON.parse(J('../assets/bgm/list.json'))).map(k => [k, sha(fs.readFileSync(path.join(root, `assets/bgm/${k}.mp3`)))])), castle: castleFiles() }) + '\n');
console.log('dist/play.html', (html.length / 1048576).toFixed(1) + 'MB');
fs.writeFileSync(path.join(root, 'dist/deck_lab.html'), lab);
console.log('dist/deck_lab.html', (lab.length / 1048576).toFixed(1) + 'MB');

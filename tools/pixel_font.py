"""도트 글꼴 만들기: Galmuri11(SIL OFL 1.1, npm galmuri)에서 게임에 필요한 글자만 남기고, 이모지 자리에 도트 아이콘을 컬러 글자(COLR)로 넣는다.
사용: python3 tools/pixel_font.py <galmuri/dist 폴더>   → assets/font/px.woff2, px-bold.woff2
글자 범위: KS X 1001 한글 2350자 + 화면 글에 쓰인 글자 + ASCII·기호. 아이콘은 tools/px_icons.mjs → ui/skin/icons.json"""
import sys, os, json, glob
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.colorLib.builder import buildCOLR, buildCPAL
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = sys.argv[1]
ks = set()
for a in range(0xb0, 0xc9):
    for b in range(0xa1, 0xff): ks.add(bytes([a, b]).decode('euc-kr'))
text = ''.join(open(f, encoding='utf8').read() for p in ('ui/**/*.*', 'data/*.json', 'src/*.js') for f in glob.glob(os.path.join(root, p), recursive=True) if f.endswith(('.js', '.json', '.html', '.css')))
keep = ks | {c for c in text if ord(c) >= 32} | {chr(c) for c in range(32, 127)} | set('·…—–‘’“”←→↑↓▲▼▶◀★☆♥♡◆◇○●■□×÷±∞ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ')
J = json.load(open(os.path.join(root, 'ui/skin/icons.json'), encoding='utf8'))
colors = [k for k, v in J['pal'].items() if v]
def build(name, out):
    f = TTFont(os.path.join(src, name))
    o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 13, 14]
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in keep]); s.subset(f)
    upm = f['head'].unitsPerEm; u = upm // 12; base = -u  # 12도트 = 1em, 아래로 1도트
    order = f.getGlyphOrder()[:]; glyf = f['glyf']; layers = {}; cps = {}
    def draw(rows, sel):
        pen = TTGlyphPen(None)
        for y, r in enumerate(rows):
            x = 0
            while x < 12:
                if sel(r[x]):
                    x1 = x
                    while x1 < 12 and sel(r[x1]): x1 += 1
                    a, b, t, d = x * u, x1 * u, base + (12 - y) * u, base + (11 - y) * u
                    pen.moveTo((a, d)); pen.lineTo((a, t)); pen.lineTo((b, t)); pen.lineTo((b, d)); pen.closePath(); x = x1
                else: x += 1
        return pen.glyph()
    def add(n, g):
        order.append(n); glyf.glyphs[n] = g; g.recalcBounds(glyf); f['hmtx'].metrics[n] = (13 * u, getattr(g, 'xMin', 0) if g.numberOfContours else 0)
    for k, ic in J['icons'].items():
        n = 'px_' + k; add(n, draw(ic['rows'], lambda c: c != '.'))
        used = [c for c in colors if any(c in r for r in ic['rows'])]
        if used:
            layers[n] = []
            for c in used: add(n + '_' + c, draw(ic['rows'], lambda q, c=c: q == c)); layers[n].append((n + '_' + c, colors.index(c)))
        for ch in ic['ch']: cps[ord(ch)] = n
    f.setGlyphOrder(order); glyf.setGlyphOrder(order) if hasattr(glyf, 'setGlyphOrder') else None
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap.update({c: n for c, n in cps.items() if t.format == 12 or c < 0x10000}); t.cmap.pop(0xfe0f, None)
    if not any(t.format == 12 for t in f['cmap'].tables):
        from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
        t = CmapSubtable.newSubtable(12); t.platformID, t.platEncID, t.language = 3, 10, 0; t.format = 12; t.reserved = 0; t.length = 0; t.nGroups = 0
        t.cmap = {**f.getBestCmap(), **cps}; f['cmap'].tables.append(t)
    f['COLR'] = buildCOLR(layers, version=0, glyphMap=f.getReverseGlyphMap())
    f['CPAL'] = buildCPAL([[tuple(int(J['pal'][c][i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1.0,) for c in colors]])
    f['maxp'].numGlyphs = len(order); f.flavor = 'woff2'; p = os.path.join(root, 'assets/font', out); f.save(p); print(out, os.path.getsize(p) // 1024, 'KB', len(order), 'upm', upm)
build('Galmuri11.ttf', 'px.woff2'); build('Galmuri11-Bold.ttf', 'px-bold.woff2')

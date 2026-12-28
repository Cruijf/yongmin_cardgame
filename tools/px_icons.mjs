// 도트 아이콘 원본(12x12). 글자 하나 = 도트 하나, 색은 PAL. node tools/px_icons.mjs → ui/skin/icons.json
// icons.json은 두 곳에서 쓴다: tools/pixel_font.py(이모지 자리에 넣을 컬러 글자), 빌드(아래 탭·연승 지도 아이콘 PXI)
import fs from 'fs';
export const PAL = { k: '#2a1608', g: '#e8b040', G: '#ffe9a0', d: '#9a6418', r: '#d8402a', R: '#ff9a5a', m: '#7a1a12', w: '#fff6e0', s: '#c4cad8', S: '#707a90', b: '#4a86d8', B: '#b0d6ff', n: '#1f3f78', e: '#8a5a2c', E: '#cf9a58', v: '#4aa84a', V: '#b4ec8a', x: null };
// ch: 바꿀 문자, one: 단색(글자색을 따름)
const I = {
  sound: ['🔊', `.....k......
....kk...g..
...kGk....g.
kkkGgk.g..g.
kGGGgk..g..g
kGgggk..g..g
kGgggk..g..g
kgggdk..g..g
kkkgdk.g..g.
...kdk....g.
....kk...g..
.....k......`],
  mute: ['🔇', `.....k......
....kk......
...ksk......
kkkssk.r...r
kssssk.rr.rr
ksSSSk..rrr.
ksSSSk..rrr.
kSSSSk.rr.rr
kkkSSk.r...r
...kSk......
....kk......
.....k......`],
  crown: ['👑', `............
.....kk.....
....kGGk....
kk..kGgk..kk
kGk.kggk.kGk
kGgkGggdkGgk
kGggGrrdggdk
kGggrRrrggdk
kgggGrrdgddk
.kGggggggdk.
.kddddddddk.
..kkkkkkkk..`],
  medal: ['🎖', `.kkkkkkkkkk.
.krRwwwwRrk.
..krRwwRrk..
...krwwrk...
....kkkk....
...kGGGgk...
..kGgwggdk..
..kGwwwgdk..
..kggwggdk..
..kgwgwddk..
...kgdddk...
....kkkk....`],
  ticket: ['🎫', `............
............
kkkkkkkkkkkk
kGGGGkgGGGgk
kGrrGggGmmgk
.kRrGkgGGGk.
.kRrGggGmmk.
kGrrGkgGGGgk
kgggggkggddk
kkkkkkkkkkkk
............
............`],
  lock: ['🔒', `....kkkk....
...kssssk...
..kskkkkSk..
..ksk..kSk..
..ksk..kSk..
.kkkkkkkkkk.
.kGGGGGGGgk.
.kGggkkggdk.
.kgggkkggdk.
.kggggkggdk.
.kgddddddkk.
.kkkkkkkkk..`],
  card: ['🃏', `...kkkkkkkk.
...kEeeeeek.
.kkkkkkkkek.
.kwwwwwwkek.
.kwrwwwwkek.
.kwwrrwwkek.
.kwrRrrwkek.
.kwrrrrwkek.
.kwwrrwwkkk.
.kwwwwrwk...
.kwwwwwwk...
.kkkkkkkk...`],
  link: ['🔗', `......kkkk..
.....kGGGgk.
....kGkkkgdk
....kGk..kgk
..kkkgkkkgdk
.kGGGkkGgdk.
kGkkkgkkkk..
kgk..kgk....
kgdkkkdk....
.kgdddk.....
..kkkk......
............`],
  hand: ['✋', `.....kk.....
..kkkwwkkk..
.kwwkwwkwEk.
.kwwkwwkwEkk
.kwwkwwkwEkw
.kwwwwwwwEkw
.kwwwwwwwwEk
.kwwwwwwwwEk
.kEwwwwwwEEk
..kEwwwwEEk.
...krrrrrk..
...kkkkkkk..`],
  shield: ['🛡', `.kkkkkkkkkk.
.kGGGGggggk.
.kGBBBbbbdk.
.kGBBwwbbdk.
.kGBwwwwbdk.
.kGbbwwbndk.
.kGbbwwbndk.
.kggbbbnddk.
..kgbbnndk..
...kgbndk...
....kgdk....
.....kk.....`],
  book: ['📘', `..kkkkkkkkk.
.kBbbbbbbnk.
.kBbGGGGbnk.
.kBbGggdbnk.
.kBbbbbbbnk.
.kBbbbbbbnk.
.kBbGGGGbnk.
.kBbbbbbbnk.
.kknnnnnnnk.
.kwwwwwwwsk.
.kkBbbbbbnk.
..kkkkkkkkk.`],
  scroll: ['📜', `.kkkkkkkkkk.
kErGGGGGGrek
.kkkkkkkkkk.
..kwwwwwwk..
..kweeeewk..
..kwwwwwwk..
..kweeeewk..
..kwwwwwwk..
..kweewwEk..
.kkkkkkkkkk.
kErGGGGGGrek
.kkkkkkkkkk.`],
  warn: ['⚠', `.....kk.....
....kGGk....
....kGgk....
...kGggdk...
...kGkkdk...
..kGgkkgdk..
..kGgkkgdk..
.kGggkkggdk.
.kGggggggdk.
kGgggkkgggdk
kgddddddddkk
kkkkkkkkkkk.`],
  rice: ['🍚', `............
....kkkk....
..kkwwwwkk..
.kwwwwwwwsk.
.kwwwwwwssk.
kkkkkkkkkkkk
kRrrrrrrrrmk
kRrGrGrGrrmk
.krrrrrrrmk.
..krrrrmmk..
...kGgddk...
...kkkkkk...`],
  fire: ['🔥', `.....k......
....krk.....
....krRk....
.k.krRRk.k..
krkrRRrkkrk.
krrrRRrrrRk.
krRrRGRrRRk.
krRRGGGRRrk.
krRGGwGGRrk.
.krGwwwGrk..
..krGwGrk...
...kkkkk....`],
  tent: ['⛺', `.....kk.....
....kGrrk...
.....krk....
....kEwk....
...kEwwek...
..kEwkkwek..
..kEwkkwek..
.kEwkmmkwek.
.kEwkmmkwek.
kEwkmmmmkwek
kEwkmmmmkwek
kkkkkkkkkkkk`],
  swords: ['⚔', `kkk......kkk
ksSk....kswk
kSwsk..kswSk
.kSwskkswSk.
..kSwswwSk..
...kSwwSk...
...kswSwk...
kk.kwSkSwkkk
kgkwSkkSwkgk
.kggk..kggk.
kegkgkkgkgek
kkk.k..k.kkk`],
  lantern: ['🏮', `.....kk.....
...kkggkk...
...kGgggk...
..krrrrrrk..
.kRRrRrrrmk.
.kRGrRrGrmk.
.kRGrRrGrmk.
.kRRrRrrrmk.
..krrrrrmk..
...kGgggk...
....kggk....
.....kd.....`],
  check: ['✓✔', `............
..........xx
.........xxx
........xxx.
.......xxx..
xx....xxx...
xxx..xxx....
.xxxxxx.....
..xxxx......
...xx.......
............
............`],
  cross: ['✕✖', `............
xxx......xxx
.xxx....xxx.
..xxx..xxx..
...xxxxxx...
....xxxx....
....xxxx....
...xxxxxx...
..xxx..xxx..
.xxx....xxx.
xxx......xxx
............`],
  dots: ['⋯', `............
............
............
............
............
xx...xx...xx
xx...xx...xx
............
............
............
............
............`],
  home: ['', `.....kk.....
...kkrrkk...
.kkrrRRrrkk.
krrRRRRRRrrk
kkkkkkkkkkkk
.kGk.GG.kGk.
..kEEEEEEk..
..kEkkkkEk..
..kEkmmkek..
..kEkmmkek..
.kkkkmmkkkk.
.kkkkkkkkkk.`],
  play: ['', `kkk......kkk
kwwkkkkkkwwk
kwvvwEEwwEwk
kwvvvwEwrwwk
kwVvvwErrrwk
kwwvwwEwrwwk
kwewwEEwwewk
kwwewEwweewk
kwwweewewwwk
kEwwwEEwwEEk
kkkEkkkkEkkk
..kkk..kkk..`],
  deck: ['', `..kkkkkkkk..
..kBbbbbnk..
.kkkkkkkkk..
.kRrrrrmkk..
kkkkkkkkkk..
kwwwwwwwsk..
kwGgggggsk..
kwggrrggsk..
kwggrrggsk..
kwggggddsk..
kwsssssssk..
kkkkkkkkkk..`],
  pack: ['', `.kskskskskk.
.kGGGGGGGgk.
.kkkkkkkkkk.
.kRrrrrrrmk.
.kRrrGGrrmk.
.kRrGwGgrmk.
.kRrGGggrmk.
.kRrrggrrmk.
.kRrrrrrrmk.
.kkkkkkkkkk.
.kGgggggddk.
.kskskskskk.`],
  dogam: ['', `............
.kkkkkkkkkk.
kwwwwkkwwwsk
kwrrwskwwwsk
kwrrwskeeesk
kwwwwskwwwsk
kweeeskeeesk
kwwwwskwwwsk
kweewskeewsk
kwwwwskwwwsk
kGGGgkkgggdk
kkkkkkkkkkkk`],
  gate: ['', `....kkkk....
..kkrrrrkk..
kkrrRRRRrrkk
.kkkkkkkkkk.
..kEkEEkEk..
kkkkkkkkkkkk
kGkGkGkGkGkk
kEEEEEEEEeek
kEEekkkkEeek
kEekmmmmkeek
kEekmmmmkeek
kkkkmmmmkkkk`],
  flag: ['', `.kk.........
.kGkkkk.....
.kekrrRkkkk.
.kekrRRrrrk.
.kekrRrrrk..
.kekrrGrk...
.kekrGGrrk..
.kekrrrrrrk.
.kekkkkrrrkk
.kek...kkkk.
.kek........
.kkk........`],
  sack: ['', `...kkkkkk...
...kEwwEk...
....krrk....
...kEEEek...
..kEwEEEek..
.kEwEEEEEek.
kEwEEEEEEeek
kEEEEwwEEeek
kEEEwEEwEeek
kEEEEwwEeeek
.keEEEEeeek.
..kkkkkkkk..`],
  water: ['', `.....kk.....
.....kk.....
....kBbk....
....kBbk....
...kBbbbk...
..kBbbbbbk..
..kBbbbbbk..
.kBwbbbbbnk.
.kBwbbbbbnk.
.kbbbbbbnnk.
..kbbbbnnk..
...kkkkkk...`],
  fog: ['', `............
...kkkkk....
..kwwwwwkkk.
.kwwwwwwwssk
.ksssssssssk
..kkkkkkkkk.
.kwwwwwwwwk.
kssssssssssk
.kkkkkkkkkk.
...kwwwwwwwk
..ksssssssk.
...kkkkkkk..`],
  rain: ['', `....kkkk....
..kkssssk...
.kssssssskk.
kssSSSsssssk
kSSSSSSSSSSk
.kkkkkkkkkk.
..B..B..B...
..b..b..b...
.b..b..b....
...B..B..B..
...b..b..b..
..b..b..b...`],
  wind: ['', `......kkk...
.....kVVVk..
......kkkVk.
kkkkkkkkkVk.
kVVVVVVVVvk.
kkkkkkkkkkkk
kVVVVVVVVVVk
kkkkkkkkkkVk
kVVVVVVk.kVk
kkkkkkVvkVvk
....kVvk.kk.
.....kk.....`],
  sort: ['', `............
...k....k...
..kGk..kGk..
.kGGGk.kGk..
kGGGGGkkGk..
.kkGkk.kGk..
..kGk..kGk..
..kGk.kkGkk.
..kGkkGGGGGk
..kGk.kGGGk.
..kGk..kGk..
...k....k...`],
};
const out = {}; let pua = 0xe100;
for (const [n, [ch, r]] of Object.entries(I)) { const rows = r.split('\n').map(s => s.slice(0, 12).padEnd(12, '.')); if (rows.length !== 12) throw n; out[n] = { ch: ch || String.fromCodePoint(pua++), rows }; }
fs.writeFileSync(new URL('../ui/skin/icons.json', import.meta.url), JSON.stringify({ pal: PAL, icons: out }));

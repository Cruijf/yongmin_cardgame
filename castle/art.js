// 건물 그림: 72x60 도트를 코드로 찍고, 마지막에 어두운 외곽선 1도트를 두름
const ART = (() => {
  const INK = '#1c0f08';
  function sprite(draw, W = 72, H = 60) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const P = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); };
    // 기와지붕: 아래로 갈수록 휘며 넓어지고 처마 끝이 들림. k=[어두움, 중간, 밝음, 용마루]
    const roof = (cx, y, top, bot, h, k) => {
      for (let i = 0; i < h; i++) { const w = Math.round((top + (bot - top) * (i / (h - 1)) ** 1.5) / 2);
        for (let a = -w; a < w; a++) { const s = Math.abs(a + .5), m = Math.round(s * (bot / 2) / w) % 4; P(cx + a, y + i, 1, 1, m === 0 ? k[0] : m === 1 ? k[2] : k[1]); } }
      const b = bot / 2; P(cx - b, y + h, bot, 1, k[0]); P(cx - b, y + h + 1, bot, 1, INK);
      for (const d of [-1, 1]) { const e = d < 0 ? cx - b : cx + b - 1; P(e + d, y + h - 2, 1, 3, k[1]); P(e + 2 * d, y + h - 4, 1, 3, k[3]); }
      P(cx - top / 2 - 1, y - 2, top + 2, 2, k[3]); P(cx - top / 2 - 2, y - 3, 2, 2, k[3]); P(cx + top / 2, y - 3, 2, 2, k[3]); };
    const pillar = (a, y, h) => { P(a, y, 3, h, '#a8281c'); P(a, y, 1, h, '#d8503a'); P(a + 2, y, 1, h, '#6e1610'); };
    const steps = (a, y, w, n) => { for (let i = 0; i < n; i++) { P(a - i * 2, y + i * 2, w + i * 4, 1, '#cfc6b0'); P(a - i * 2, y + i * 2 + 1, w + i * 4, 1, '#8d8674'); } };
    const sack = (a, y) => { P(a + 1, y, 5, 1, '#e8d09a'); P(a, y + 1, 7, 5, '#c9a566'); P(a, y + 1, 2, 4, '#ecd6a2'); P(a + 5, y + 2, 2, 4, '#93703a'); P(a + 2, y, 3, 1, '#a8281c'); };
    draw({ P, roof, pillar, steps, sack });
    const d = x.getImageData(0, 0, W, H).data, on = (a, b) => a >= 0 && b >= 0 && a < W && b < H && d[(b * W + a) * 4 + 3] > 0, o = [];
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (!on(a, b) && (on(a - 1, b) || on(a + 1, b) || on(a, b - 1) || on(a, b + 1))) o.push([a, b]);
    o.forEach(([a, b]) => P(a, b, 1, 1, INK)); return c;
  }
  const ROOF = { wei: ['#1d2f4e', '#335480', '#5a82b4', '#e8b040'], shu: ['#17381f', '#2c6b3c', '#57a066', '#e8b040'], wu: ['#571810', '#9a3022', '#cf5f45', '#e8b040'], qun: ['#4a3608', '#94711c', '#cda23a', '#ffe9a0'] }, RED = ['#571810', '#8e2e1e', '#c0523a', '#e8b040'], WALL = '#e6d3a8', WALL2 = '#c4aa78', WOOD = '#6e4522', WOODD = '#4a2c14', WOODL = '#9a6a36';
  const hall = f => { const BLUE = ROOF[f]; return sprite(({ P, roof, pillar, steps }) => {
    P(24, 17, 24, 9, WALL); P(24, 24, 24, 2, WALL2); for (const a of [23, 31, 38, 46]) pillar(a, 17, 9); P(27, 18, 3, 5, WOODD); P(42, 18, 3, 5, WOODD); P(35, 18, 2, 6, '#ffd870');
    roof(36, 6, 18, 38, 10, BLUE); P(35, 1, 2, 3, '#ffe9a0');
    P(12, 38, 48, 14, WALL); P(12, 49, 48, 3, WALL2); for (const a of [18, 49]) { P(a, 41, 6, 7, WOODD); P(a + 1, 42, 4, 5, '#ffd870'); P(a + 3, 41, 1, 7, WOODD); P(a, 44, 6, 1, WOODD); }
    P(30, 40, 12, 12, WOODD); P(31, 41, 5, 11, '#8a2418'); P(36, 41, 5, 11, '#a8301f'); P(34, 46, 1, 2, '#ffd84a'); P(37, 46, 1, 2, '#ffd84a');
    for (const a of [11, 26, 43, 58]) pillar(a, 38, 14);
    roof(36, 26, 34, 62, 11, BLUE); P(28, 37, 16, 4, '#2a1608'); P(29, 38, 14, 2, '#e8b040');
    P(8, 52, 56, 2, '#b9b09a'); P(8, 54, 56, 1, '#8d8674'); steps(29, 53, 14, 3); }).toDataURL(); };
  const market = () => sprite(({ P, roof, pillar, sack }) => {
    P(17, 19, 38, 26, WALL); P(17, 41, 38, 4, WALL2); P(21, 24, 30, 18, '#3a2210'); for (const a of [16, 53]) pillar(a, 18, 32);
    P(24, 26, 24, 1, WOODL); [['#d8402a', 25], ['#4a86d8', 31], ['#e8b040', 37], ['#4aa84a', 43]].forEach(([k, a]) => { P(a, 27, 4, 7, k); P(a, 27, 1, 7, '#fff6e055'); });
    roof(36, 7, 26, 52, 10, RED);
    for (let a = 0; a < 48; a++) { const k = (a >> 2) % 2 ? '#f4e6c4' : '#c8402c', h = 5 + (a % 4 === 1 || a % 4 === 2 ? 1 : 0); P(12 + a, 34, 1, h, k); } P(12, 33, 48, 1, '#6e1610');
    P(14, 45, 44, 9, WOOD); P(14, 45, 44, 2, WOODL); P(14, 52, 44, 2, WOODD); for (let a = 20; a < 58; a += 8) P(a, 47, 1, 6, WOODD);
    [[18, 42], [22, 42], [20, 40]].forEach(([a, b]) => { P(a, b, 4, 3, '#e08a2a'); P(a, b, 2, 1, '#ffc46a'); }); [[29, 41], [34, 41], [39, 41]].forEach(([a, b]) => { P(a, b, 4, 4, '#ffd84a'); P(a + 1, b + 1, 2, 2, '#9a6418'); });
    P(47, 39, 6, 6, '#4a86d8'); P(48, 38, 4, 1, '#b0d6ff'); P(47, 39, 1, 6, '#b0d6ff');
    for (const a of [9, 60]) { P(a + 1, 22, 1, 3, WOODD); P(a - 1, 25, 5, 6, '#d8402a'); P(a, 25, 2, 6, '#ff9a5a'); P(a, 31, 3, 1, '#e8b040'); } sack(61, 48); });
  const farm = () => sprite(({ P, sack }) => {
    for (let i = 0; i < 15; i++) { const w = 7 + Math.round((i / 14) ** 1.2 * 17); for (let a = -w; a < w; a++) P(26 + a, 8 + i, 1, 1, ['#d8a848', '#b98630', '#efc970', '#c8963a'][(a * 3 + i * 5 & 15) % 4]); }
    P(17, 6, 18, 3, '#8a5a22'); P(17, 6, 18, 1, '#efc970'); for (let a = 2; a < 50; a += 3) P(a, 23, 2, 1 + a % 2, '#a87628');
    P(7, 23, 38, 14, WALL); P(7, 34, 38, 3, WALL2); for (const a of [6, 18, 32, 43]) { P(a, 23, 2, 14, WOOD); P(a, 23, 1, 14, WOODL); } P(21, 26, 10, 11, WOODD); P(22, 27, 8, 10, WOOD); P(25, 27, 1, 10, WOODD); P(10, 26, 6, 5, WOODD); P(11, 27, 4, 3, '#ffd870'); P(36, 26, 5, 5, WOODD);
    P(56, 17, 2, 22, WOOD); P(50, 23, 14, 2, WOOD); P(53, 16, 8, 6, '#e8c878'); P(50, 14, 14, 2, '#b98630'); P(54, 12, 6, 2, '#efc970'); P(55, 18, 1, 1, INK); P(58, 18, 1, 1, INK); P(52, 25, 10, 9, '#4a6a9a'); P(56, 25, 2, 9, '#2c4468');
    P(2, 39, 68, 19, '#5c3a1c'); for (let r = 0; r < 3; r++) { P(2, 44 + r * 6, 68, 1, '#3e2510'); for (let a = 3 + r % 2 * 2; a < 68; a += 4) { const y = 37 + r * 6; P(a, y + 2, 1, 6, '#7a9a34'); P(a + 1, y + 3, 1, 5, '#4f6e22'); P(a, y - 1, 2, 4, '#f0c040'); P(a, y - 1, 1, 2, '#ffe9a0'); P(a + 1, y + 2, 1, 1, '#b07a1c'); } } });
  const store = () => sprite(({ P, sack }) => {
    const K = ['#33261c', '#594636', '#7d6650'];
    for (let i = 0; i < 16; i++) { const w = 10 + Math.round(i / 15 * 21); for (let a = -w; a < w; a++) P(36 + a, 7 + i, 1, 1, i % 4 === 3 ? K[0] : (a + (i >> 2) * 3 & 7) === 0 ? K[0] : i % 4 === 0 ? K[2] : K[1]); }
    P(24, 5, 24, 3, '#e8b040'); P(24, 7, 24, 1, '#9a6418'); P(5, 23, 62, 2, WOODD);
    P(9, 25, 54, 26, WOOD); for (let y = 25; y < 51; y += 4) { P(9, y, 54, 1, WOODL); P(9, y + 3, 54, 1, WOODD); } for (const a of [8, 24, 45, 61]) { P(a, 24, 3, 28, '#54331a'); P(a, 24, 1, 28, WOODL); }
    P(27, 29, 18, 22, '#24140a'); P(28, 30, 8, 21, '#7e5228'); P(37, 30, 8, 21, '#7e5228'); for (const y of [33, 45]) P(28, y, 17, 2, '#707a90'); P(34, 38, 5, 5, '#e8b040'); P(36, 40, 1, 2, INK);
    for (const a of [12, 50]) { P(a, 30, 9, 6, INK); for (let i = 1; i < 9; i += 2) P(a + i, 30, 1, 6, WOODL); }
    P(6, 51, 60, 3, '#a59c88'); P(6, 54, 60, 1, '#6e6756'); sack(3, 50); sack(9, 52); sack(5, 45); P(56, 46, 10, 10, WOODL); P(57, 47, 8, 8, WOOD); for (let i = 0; i < 8; i++) P(57 + i, 47 + i, 1, 1, WOODL); });
  const icon = rows => { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((k, a) => { if (k !== '.') { x.fillStyle = PAL[k] || '#ffe2a0'; x.fillRect(a, y, 1, 1); } })); return c.toDataURL(); };
  const gold = ['...kkkkkk...', '..kGGGGggk..', '.kGGggggggk.', 'kGGgkkkkggdk', 'kGggkGGkggdk', 'kGggkGGkggdk', 'kGggkGGkggdk', 'kGggkGGkggdk', 'kgggkkkkgddk', '.kgggggggdk.', '..kgggdddk..', '...kkkkkk...'];
  const hammer = ['..kkkkkk....', '.kSssssSkk..', '.kSssssSSSk.', '.kSSSSSSkk..', '..kkkkkk....', '....kEek....', '....kEek....', '....kEek....', '....kEek....', '....kEek....', '....kEek....', '....kkkk....'];
  const ic = { gold: icon(gold), hammer: icon(hammer) }; for (const k in ICONS) ic[k] = icon(ICONS[k]);
  const h = Object.fromEntries(Object.keys(ROOF).map(f => [f, hall(f)]));
  return { sprite, ROOF, INK, hall: h, b: { hall: h.wei, market: market().toDataURL(), farm: farm().toDataURL(), store: store().toDataURL() }, i: ic };
})();

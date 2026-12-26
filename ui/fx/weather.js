// ── 날씨 표시 ── 날씨가 걸린 줄의 칸과 카드에 도트 그림을 한 장 덧씌움(움직이지 않음, 발열 없음). 날씨를 안 받는 카드는 방패만
const WXV = (() => {
  const W = 31, H = 43, cache = new Map(), born = new Map(); let last = [], key = '', gone = null;
  const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /** 도트 그림. kind: fire 그을음·불씨 / flood 물에 잠김 / fog 안개. ground: 빈칸 바닥용 */
  function art(kind, v, ground) {
    const k = kind + v + (ground ? 'g' : ''); if (cache.has(k)) return cache.get(k);
    const c = document.createElement('canvas'), x = c.getContext('2d'), r = rand(kind.length * 977 + v * 131 + 7), dot = (a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a, b, w, h); }; c.width = W; c.height = H;
    const wave = (n, amp) => { const p = [r() * 6, r() * 6]; return Array.from({ length: n }, (_, i) => Math.sin(i * .55 + p[0]) * amp + Math.sin(i * 1.35 + p[1]) * amp * .6); };
    if (kind === 'fire') {
      dot(0, 0, ground ? '#1a080688' : '#ff50181f', W, H); const bot = wave(W, 2.4), le = wave(H, 1.5), ri = wave(H, 1.5), top = wave(W, 1);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const e = Math.min(H - 1 - j - (ground ? 7 : 11) - bot[i], i - 2.6 - le[j], W - 1 - i - 2.6 - ri[j], j - .8 - top[i]); if (e < -1) dot(i, j, r() < .05 ? '#ff7a2a' : r() < .3 ? '#2b140cf0' : '#170a07f0'); else if (e < 0) dot(i, j, r() < .4 ? '#ffd45e' : '#ff8a2a'); else if (e < 1) dot(i, j, '#d8401ad0'); else if (e < 2.4 && r() < .6) dot(i, j, '#6a240f90'); }
      const flame = (a, b, s) => ['..o..', '..oo.', '.oyo.', 'ooyoo', 'oywyo', 'oywyo', '.owo.'].slice(s ? 0 : 2).forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && dot(a + i, b + j, { o: '#ff7a1e', y: '#ffc23c', w: '#fff3b0' }[ch])));
      [[2 + v, 32, 1], [13 - v, 36, 0], [23 - v, 31 + v, 1]].forEach(([a, b, s]) => flame(a, b, s)); for (let i = 0; i < 5; i++) dot(3 + (r() * 25 | 0), 14 + (r() * 14 | 0), r() < .5 ? '#ffb040' : '#ff7a2a');
    } else if (kind === 'flood') {
      const y0 = ground ? 3 : 20, w = wave(W, 1.1); if (!ground) dot(0, 0, '#2a78d824', W, H);
      for (let i = 0; i < W; i++) { const t = Math.round(y0 + w[i]); for (let j = t; j < H; j++) { const d = j - t; dot(i, j, d === 0 ? '#f2fcff' : d === 1 ? '#9fdcff' : d < 5 ? '#3f97e4a0' : d < 12 ? '#2a72c890' : '#1d54a488'); } }
      for (let n = 0; n < (ground ? 9 : 4); n++) { const a = r() * (W - 8) | 0, b = y0 + 6 + (r() * (H - y0 - 9) | 0); dot(a, b, '#8fd2ffb0', 3 + (r() * 4 | 0)); dot(a + 2, b + 1, '#5fb2f0a0', 3); } for (let n = 0; n < 4; n++) { const a = 2 + (r() * 26 | 0), b = y0 + 5 + (r() * (H - y0 - 8) | 0); dot(a, b, '#d8f4ffd0', 2, 2); dot(a, b, '#ffffff'); }
      if (!ground) for (let n = 0; n < 6; n++) { const a = 2 + (r() * 27 | 0), b = 12 + (r() * 6 | 0); dot(a, b, '#a8e0ffd0', 1, 2); }
    } else {
      dot(0, 0, ground ? '#c8d2dc30' : '#c4ced848', W, H); const L = new Uint8Array(W * H), puff = (cx, cy, rad) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const d = Math.hypot((i - cx) / 1.7, j - cy); if (d < rad) L[j * W + i] = Math.max(L[j * W + i], d < rad - 2.2 ? 3 : d < rad - 1 ? 2 : 1); } };
      for (const [y, n, q] of ground ? [[13, 2, 4], [34, 3, 6]] : [[16, 2, 2.6], [26, 3, 3.6], [37, 4, 5.6]]) for (let i = 0; i < n; i++) puff((i + .2 + r() * .6) * W / n, y + r() * 3 - 1, q * (.8 + r() * .4));
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const l = L[j * W + i]; if (l) dot(i, j, ['', '#aab6c290', '#cdd6deb8', '#eef2f5cc'][l]); }
    }
    cache.set(k, c); return c;
  }
  const SH = ['.########.', '#wwwwbbbb#', '#wwwwbbbb#', '#wwwwbbbb#', '#wwwwbbbb#', '#wwwwbbbb#', '.#wwwbbb#.', '..#wwbb#..', '...#wb#...', '....##....']; let sh = null;
  const shield = () => { if (!sh) { sh = document.createElement('canvas'); sh.width = sh.height = 10; const x = sh.getContext('2d'); SH.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = { '#': '#10202e', w: '#e8f6ff', b: '#6fb4e8' }[ch]; x.fillRect(i, j, 1, 1); } })); } return sh; };
  const pic = (src, cls) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); c.className = cls; return c; };
  /** 상대가 건 날씨면 그 종류 */
  const kindAt = (p, r) => { const w = S.weather[r], src = S.wsrc?.[r]; return w && WXKO[w] && src !== p ? w : null; };
  /** 새로 그리기 시작(renderGrid 맨 앞). 같은 라운드에 날씨가 걷혔으면 방금까지의 표시를 잠깐 남겨 사라지게 함 */
  function begin() {
    const k = gen + '|' + S.round, now = performance.now(); if (k !== key) { key = k; born.clear(); last = []; gone = null; }
    if (last.length && ROWS.every(r => !S.weather[r])) gone = { at: now, L: last }; if (gone && now - gone.at > 900) gone = null; last = [];
    for (const p of [0, 1]) for (const r of ROWS) { const id = p + r, w = kindAt(p, r); if (w && !born.has(id + w)) born.set(id + w, now); }
  }
  /** 칸 하나에 덧씌움. d: 칸, k: 카드(없으면 빈칸) */
  function deco(d, k, p, r, c, u) {
    const w = kindAt(p, r), v = c % 3; if (!w) { const o = gone?.L.find(x => x.p === p && x.r === r && x.c === c); if (o) { const e = pic(art(o.w, v, !o.uid), 'wxo old' + (o.uid ? '' : ' wxg')); e.style.animationDelay = `${250 - (performance.now() - gone.at)}ms`; (k && o.uid === u.uid ? k : d).appendChild(e); } return; }
    const age = performance.now() - born.get(p + r + w), wait = FEEL.on ? 1250 : 150, put = (h, e) => { if (age < wait + 500) { e.classList.add('wxn'); e.style.animationDelay = `${wait - age}ms`; } h.insertBefore(e, h.firstChild); };
    const hit = u && weatherHits(S, S.players[p], u); last.push({ p, r, c, w, uid: hit ? u.uid : null }); if (!hit) put(d, pic(art(w, v, true), 'wxo wxg'));
    if (hit) { const e = pic(art(w, v), 'wxo'); e.dataset.k = w + v; put(k, e); k.classList.add('wxh'); } else if (k) { const e = pic(shield(), 'wxs'); e.title = `${WXKO[w]}의 영향을 받지 않아요`; put(k, e); }
  }
  /** 동남풍 연출용: 걷히는 표시를 화면 고정 그림으로 옮겨 돌려줌 */
  function lift(box, rect) {
    const L = (gone?.L || []).map(o => { const b = rect(o); if (!b) return null; const e = pic(art(o.w, o.c % 3, !o.uid), 'wxl'); Object.assign(e.style, { left: b.x - b.w / 2 + 'px', top: b.y - b.h / 2 + 'px', width: b.w + 'px', height: b.h + 'px' }); box.appendChild(e); return { ...o, b, e }; }).filter(Boolean); gone = null; document.querySelectorAll('.wxo.old').forEach(e => e.remove()); return L;
  }
  return { begin, deco, lift, held: () => gone?.L || [] };
})();

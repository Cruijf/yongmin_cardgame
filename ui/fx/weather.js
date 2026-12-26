// ── 날씨 표시 ── 날씨가 걸린 줄의 칸과 카드에 도트 그림을 한 장 덧씌움(움직이지 않음, 발열 없음). 날씨를 안 받는 카드는 방패만
const WXV = (() => {
  const W = 31, H = 43, cache = new Map(), born = new Map(); let last = [], key = '', gone = null;
  const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /** 도트 그림. kind: fire 그을음·불씨 / flood 물에 잠김 / fog 안개. ground: 빈칸 바닥용 */
  function art(kind, v, ground) {
    const k = kind + v + (ground ? 'g' : ''); if (cache.has(k)) return cache.get(k);
    const c = document.createElement('canvas'), x = c.getContext('2d'), r = rand(kind.length * 977 + v * 131 + 7), dot = (a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a, b, w, h); }; c.width = W; c.height = H;
    const wave = (n, amp) => { const p = [r() * 6, r() * 6]; return Array.from({ length: n }, (_, i) => Math.sin(i * .55 + p[0]) * amp + Math.sin(i * 1.35 + p[1]) * amp * .6); };
    if (kind === 'fire') { // 카드 테두리와 그림은 온전히 두고, 아래에서 불꽃이 타오르며 붉은 열기가 비침
      for (let j = 0; j < H; j++) { const q = (j - (ground ? 16 : 9)) / (H - (ground ? 16 : 9)); if (q > 0) { dot(0, j, `rgba(255,${70 + q * 50 | 0},20,${(Math.ceil(q * 5) / 5 * (ground ? .42 : .5)).toFixed(2)})`, W); } }
      const top = new Float32Array(W), tall = ground ? .62 : 1; // 불꽃 혀: 높이와 기울기가 다른 봉우리를 겹침
      for (const [c0, h0, w0] of [[3, 13, 4], [9, 20, 4.6], [15, 12, 4], [21, 17, 4.6], [28, 14, 4.2]]) { const c = c0 + (r() - .5) * 3, h = h0 * (.82 + r() * .4) * tall, lean = (r() - .5) * 3; for (let k = 0; k < h; k++) { const q = k / h, m = c + lean * q + Math.sin(k * .55 + v) * .9 * q, hw = w0 * (1 - q) ** .75; for (let a = Math.round(m - hw); a <= Math.round(m + hw); a++) if (a >= 0 && a < W) top[a] = Math.max(top[a], k + 1); } }
      const lay = (k, col, lo) => { for (let a = 0; a < W; a++) { const nb = Math.min(top[a], (top[a - 1] ?? top[a]) + 3, (top[a + 1] ?? top[a]) + 3), n = Math.round(nb * k - lo); if (n > 0) dot(a, H - n, col, 1, n); } };
      lay(1, '#e2391ae0', 0); lay(.8, '#ff7a1ee8', 1); lay(.56, '#ffb732ee', 2); lay(.3, '#fff0a0f0', 2);
      for (let n = 0; n < 7; n++) { const a = 2 + (r() * 27 | 0), b = (ground ? 18 : 10) + (r() * 13 | 0); dot(a, b, r() < .5 ? '#ffd45e' : '#ff8a2a', 1, r() < .4 ? 2 : 1); }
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
    if (!ground && kind !== 'fog') { x.globalCompositeOperation = 'destination-out'; for (let j = 28; j < H; j++) dot(0, j, `rgba(0,0,0,${Math.min(kind === 'fire' ? .26 : .36, (j - 27) * .045)})`, W); } // 카드 아래의 병종·이름이 비쳐 보이게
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
    const L = (gone?.L || []).map(o => { const b = rect(o); if (!b) return null; const e = pic(art(o.w, o.c % 3, !o.uid), 'wxgo'); Object.assign(e.style, { left: b.x - b.w / 2 + 'px', top: b.y - b.h / 2 + 'px', width: b.w + 'px', height: b.h + 'px' }); box.appendChild(e); return { ...o, b, e }; }).filter(Boolean); gone = null; document.querySelectorAll('.wxo.old').forEach(e => e.remove()); return L;
  }
  return { begin, deco, lift, held: () => gone?.L || [] };
})();

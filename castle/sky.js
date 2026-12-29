// 마을의 날씨: 비·눈·꽃잎·낙엽·반딧불이·흙먼지. 작은 캔버스에 무늬를 한 번만 그려 두고 자리(transform)만 옮김. 주민과 같은 박자(1초 10번)로 움직임
// SKY.start(마을 창, {season, weather, drought, hour, calm}) 상태가 바뀔 때마다 / stop(). 창이 열리면 주민이 멈출 때 함께 멈춤
const SKY = (() => {
  let box = null, on = [], sig = '', t = 0; const rnd = (a, b) => a + Math.random() * (b - a), PX = 2;
  /** n칸짜리 무늬를 f로 찍어 창 크기로 이어 붙인 캔버스. 끝이 이어지게 나머지로 돌림 */
  const sheet = (n, f, w, h) => { const s = document.createElement('canvas'), c = document.createElement('canvas'); s.width = s.height = n; const g = s.getContext('2d'), dot = (x, y, col, a = 1, W = 1, H = 1) => { g.fillStyle = col; g.globalAlpha = a; for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) g.fillRect(((x + i | 0) % n + n) % n, ((y + j | 0) % n + n) % n, 1, 1); }; f(dot, n); c.width = Math.ceil(w / PX) + n; c.height = Math.ceil(h / PX) + n; const q = c.getContext('2d'); q.fillStyle = q.createPattern(s, 'repeat'); q.fillRect(0, 0, c.width, c.height); c.style.width = c.width * PX + 'px'; c.style.height = c.height * PX + 'px'; return c; };
  const many = (k, f) => { for (let i = 0; i < k; i++) f(rnd(0, 999) | 0, rnd(0, 999) | 0, i); };
  // 팔랑이는 것: 같은 자리에 모양만 다른 두 장을 번갈아 보여 줌
  const flip = (n, k, A, B, cols) => { const P = Array.from({ length: k }, () => [rnd(0, n), rnd(0, n), cols[Math.random() * cols.length | 0], Math.random() < .5]); return [0, 1].map(v => d => P.forEach(([x, y, c, u]) => (u === !!v ? A : B)(d, x, y, c))); };
  const KIND = {
    rain: () => ({ tint: 'rgba(22,36,70,.24)', L: [{ n: 128, f: d => many(24, (x, y) => { for (let i = 0; i < 9; i++) d(x - i / 4, y + i, '#cfe2ff', .25 + i * .05); }), v: [-85, 340] }, { n: 96, f: d => many(18, (x, y) => { for (let i = 0; i < 5; i++) d(x - i / 4, y + i, '#a9c4ec', .4); }), v: [-60, 240] }, { n: 112, f: d => many(9, (x, y) => { d(x, y, '#e4f0ff', .7, 3, 1); d(x - 1, y - 1, '#e4f0ff', .5); d(x + 3, y - 1, '#e4f0ff', .5); }), jump: 2 }] }),
    snow: () => ({ tint: 'rgba(196,214,246,.13)', L: [{ n: 144, f: d => many(30, (x, y, i) => d(x, y, '#fff', .95, i % 3 ? 2 : 1, i % 3 ? 2 : 1)), v: [-6, 30], sway: 7 }, { n: 112, f: d => many(32, (x, y) => d(x, y, '#e8f0ff', .75)), v: [-3, 17], sway: 4 }] }),
    petal: () => { const [a, b] = flip(200, 15, (d, x, y, c) => { d(x, y, c, 1, 2, 1); d(x + 1, y + 1, c, .9, 2, 1); }, (d, x, y, c) => { d(x + 1, y, c, .95, 1, 2); }, ['#ffc4d6', '#ffdbe6', '#ff9fbd']); return { L: [{ n: 200, f: a, v: [-15, 15], sway: 8, blink: 0 }, { n: 200, f: b, v: [-15, 15], sway: 8, blink: 1 }] }; },
    leaf: () => { const [a, b] = flip(200, 13, (d, x, y, c) => { d(x, y, c, 1, 3, 2); d(x + 3, y + 1, '#6a3a18'); }, (d, x, y, c) => { d(x + 1, y - 1, c, 1, 1, 3); d(x + 2, y, c, .9); }, ['#e8742a', '#d8402a', '#f0b43a', '#a8642a']); return { L: [{ n: 200, f: a, v: [-20, 19], sway: 11, blink: 0 }, { n: 200, f: b, v: [-20, 19], sway: 11, blink: 1 }] }; },
    fly: () => ({ L: [0, 1, 2].map(k => ({ n: 190, f: d => many(4, (x, y) => { d(x - 1, y - 1, '#d8ff7a', .22, 3, 3); d(x, y, '#f4ffb0'); }), v: [3 - k * 3, k * 2 - 2], sway: 6, glow: k * 2.1 })) }),
    dust: k => ({ tint: `rgba(206,142,58,${(.2 * k).toFixed(3)})`, L: [{ n: 220, a: k, f: d => many(6, (x, y) => { const w = rnd(34, 78) | 0; for (let i = 0; i < w; i++) { const e = Math.sin(Math.PI * i / w), h = e * 7; for (let j = 0; j < h; j++) if ((i + j) % 2 && Math.random() < .3 + e * .5) d(x + i, y - j + Math.sin(i / 9) * 2, '#f4d8a0', .24 + .4 * e); } }), v: [46, -2], sway: 3 }, { n: 150, a: k, f: d => many(16, (x, y, i) => d(x, y, i % 3 ? '#e8c890' : '#a87a40', .7, i % 4 ? 1 : 2)), v: [78, 5], sway: 5 }] }) };
  const kind = s => s.drought > 0 ? 'dust' : s.weather === 'rain' || s.weather === 'snow' ? s.weather : s.season === 'spring' ? 'petal' : s.season === 'autumn' ? 'leaf' : s.season === 'summer' && (s.hour >= 19 || s.hour < 5) ? 'fly' : '';
  const mod = (a, n) => ((a % n) + n) % n;
  function move(dt) { if (!on.length || !box?.offsetParent) return; t += dt; const k = Math.round(t * 10); on.forEach((l, i) => { if (l.jump) { if (k % l.jump) return; l.x = Math.random() * l.n; l.y = Math.random() * l.n; } else { l.x += l.v[0] * dt; l.y += l.v[1] * dt; }
      const x = mod(l.x + (l.sway ? Math.sin(t * .9 + l.y / 60) * l.sway : 0), l.n) - l.n, y = mod(l.y, l.n) - l.n; l.e.style.transform = `translate3d(${Math.round(x) * PX}px,${Math.round(y) * PX}px,0)`; if (l.blink !== undefined) l.e.style.opacity = (k >> 2 & 1) === l.blink ? 1 : 0; if (l.glow !== undefined) l.e.style.opacity = Math.max(0, Math.sin(t * 1.3 + l.glow)).toFixed(2); }); }
  FOLK.tick(move);
  let last = null, rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => last && box && SKY.start(...last), 200); });
  const clear = () => { box?.remove(); box = null; on = []; sig = ''; };
  return {
    start(view, s) { last = [view, s]; const k = kind(s), w = view.clientWidth, h = view.clientHeight, g = [k, s.drought, w, h, s.calm].join(); if (g === sig && box?.isConnected) return; clear(); sig = g; if (!k || !w) return; const o = KIND[k](s.drought); box = document.createElement('div'); box.className = 'sky'; box.setAttribute('aria-hidden', 'true'); if (o.tint) box.style.background = o.tint;
      if (!s.calm) on = o.L.map(l => { const e = sheet(l.n, l.f, w, h); if (l.a) e.style.opacity = l.a; box.append(e); return { ...l, e, x: rnd(0, l.n), y: rnd(0, l.n) }; }); view.querySelector('.lbs').before(box); move(0); },
    stop: clear, kind };
})();

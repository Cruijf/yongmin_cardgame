// ── 지도자 일기토 ── 라운드가 끝나면 두 지도자가 최종 점수를 들고 나와 한 번 크게 부딪치고, 진 쪽이 밀려나거나 깨지면서 결과가 뜸(모양은 duel.css)
// LDUEL.run({ round, scores, winner, hurt, final, smash, sub }) scores·hurt=[선수 0, 선수 1], hurt=이미 진 라운드 수(금), final=승부가 끝나는 라운드,
//   smash: 'last'(마지막 라운드에만 산산조각, 그 전에는 금이 가며 제자리로 튕겨 나감) | 'every'(매 라운드 산산조각). 연출을 못 하면 false를 돌려주니 결과판(roundPanel)을 대신 띄울 것
// 누르면: 부딪치기 전에는 부딪치는 순간으로 건너뛰고, 결과가 뜬 뒤에는 닫힘
const LDUEL = (() => {
  const T = FEEL.kit, { rnd, add } = T, C = [[1, .95, .75], [1, .62, .2], [.85, .12, .08]], W1 = [1, 1, 1], S1 = (...a) => SFX.play(...a);
  const CR = [...CRACK.matchAll(/ d="([^"]+)"/g)].map(m => m[1]), SCAR = ['M100 40L82 34L70 14L74 0', 'M82 34L86 54L100 62', 'M70 14L56 6'], load = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  /** 지도자 카드: 장수 전력을 지우고 아래 띠에 라운드 점수를 크게. n=금(0 없음, 1 지난 라운드의 흉터, 2 방금 금이 감, 3 산산조각 직전) */
  async function face(p, score, n) {
    const id = lcardOf(S.players[p].leader), im = id && IMG[id] && await load(IMG[id]); if (!im) return null;
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 330; c.height = 462; x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, 330, 462);
    const b = document.createElement('canvas'); b.width = 330; b.height = 462; b.getContext('2d').drawImage(c, 0, 0);
    for (let i = 0; i < 3; i++) { x.save(); x.translate(56 - i * 28 + (i % 2 ? 0 : 28), 0); if (i % 2 === 0) x.scale(-1, 1); x.drawImage(b, 84, 0, 28, 88, 0, 0, 28, 88); x.restore(); } x.drawImage(b, 0, 100, 18, 76, 0, 16, 18, 76); // 전력 별 자리를 옆 배경과 테두리로 메움
    const me = p === ME, [bg, hi, lo] = me ? ['#2563b8', '#6ab4ff', '#12305c'] : ['#b3301f', '#ff8a6a', '#541208'];
    x.fillStyle = '#0c0705'; x.fillRect(12, 322, 306, 128); x.fillStyle = hi; x.fillRect(16, 326, 298, 120); x.fillStyle = bg; x.fillRect(22, 332, 286, 108); x.fillStyle = lo; x.fillRect(22, 428, 286, 12);
    await document.fonts.load('400 100px PXT', '0'); x.font = '400 112px PXT,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(score), y = 382 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 - 4; x.fillStyle = '#0009'; x.fillText(score, 165, y + 7); x.fillStyle = '#fff'; x.fillText(score, 165, y);
    if (n) { x.save(); x.scale(3.3, 3.3); x.lineJoin = 'miter'; for (const [w, s] of [[4.4, '#1a0d08'], [1.7, '#fff']]) { x.lineWidth = w; x.strokeStyle = s; (n > 2 ? CR : n > 1 ? CR.slice(0, 4) : SCAR).forEach(d => x.stroke(new Path2D(d))); } x.restore(); }
    const e = document.createElement('div'); e.className = 'tS'; e.style.backgroundImage = `url(${c.toDataURL()})`; return e;
  }
  async function run({ round, scores, winner, hurt = [0, 0], final = false, smash = 'last', sub = '' }) {
    if (!FEEL.on) return false; const g = gen, el = await Promise.all([0, 1].map(p => face(p, scores[p], Math.min(1, hurt[p])))), bad = await Promise.all([0, 1].map(p => winner === p ? null : face(p, scores[p], final || smash === 'every' ? 3 : 2))); if (g !== gen || !el[0] || !el[1]) return false;
    const pos = p => { const r = [`#p${p} .ld`, p === ME && '#bLeader'].map(q => q && document.querySelector(q)?.getBoundingClientRect()).find(r => r?.width); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(r.width, 80) } : { x: innerWidth / 2, y: p === ME ? innerHeight : 0, w: 60 }; };
    const s = await T.stage([], [0, 1].map(p => ({ uid: 'ld' + p, el: el[p], b: pos(p) }))); if (!s) return false; const X = [0, 1].map(p => s.get('ld' + p)); bad.forEach((e, p) => { if (e) X[p].bad = T.tex(e); });
    // 화면에서 왼쪽에 있는 지도자가 왼쪽에 섬. 세로 화면처럼 위아래로 있으면 내가 왼쪽
    const far = Math.abs(X[0].home.x - X[1].home.x) > 80, li = far ? (X[0].home.x < X[1].home.x ? 0 : 1) : ME, L = X[li], R = X[1 - li], lose = [0, 1].filter(p => winner !== p).map(p => X[p]), win = winner >= 0 ? X[winner] : null, sd = x => x === L ? -1 : 1;
    const k = T.K(), W = innerWidth, H = innerHeight, w = Math.min(W * .37, H * .34, 270), h = w * 1.4, cx = W / 2, cy = H * (POR.matches ? .47 : .5), burst = final || smash === 'every';
    const veil = document.createElement('i'), hit = document.createElement('div'); veil.className = 'skdk duk'; hit.className = 'ldhit'; document.body.append(veil, hit);
    let skip = false, tap = null; const t0 = performance.now(), ok = () => s.ok(), wait = async ms => { if (!skip) await Promise.race([sleep(ms), new Promise(r => { tap = r; })]); return ok(); }, out = () => { veil.remove(); hit.remove(); s.end(); return true; };
    hit.onclick = () => { if (performance.now() - t0 < 300) return; skip = true; tap?.(); };
    const at = (x, d, o = {}) => { x.m.to = { x: cx + d, y: cy + (o.y || 0), w, s: o.s || 1, lift: o.lift ?? .9, gold: o.gold ?? .3 }; }, both = f => { f(L, -1); f(R, 1); };
    // 1. 각자 자리에서 나와 마주 섬 → 물러났다가
    both((x, d) => { x.m.gc = x === X[ME] ? [.45, .72, 1] : [1, .42, .3]; x.m.st = 170; x.m.da = 20; x.m.tr = d * .05; at(x, d * w * .72); }); S1('whoosh'); S1('gong'); if (!await wait(480)) return out();
    both((x, d) => { x.m.st = 240; x.m.da = 22; x.m.tr = d * .2; at(x, d * Math.min(w * 1.2, W / 2 - w * .5), { s: 1.1, lift: 1.2, gold: .5 }); }); S1('rise', .3); if (!await wait(240)) return out();
    both((x, d) => { x.m.st = 2900; x.m.da = 66; x.m.tr = d * -.07; at(x, d * w * .47, { s: 1.08, gold: .4 }); }); S1('charge'); if (!await wait(95)) return out();
    // 2. 한 번 크게 부딪침
    if (skip) both((x, d) => { Object.assign(x.m, { x: cx + d * w * .47, y: cy, w, s: 1.08, r: 0 }); }); skip = false;
    T.quake(26, .13); T.buzz([40, 30, 60]); S1('a_slam', 1.5); S1('smack'); T.glow(cx, cy, h * 2.6, W1, .1, .8); T.glow(cx, cy, h * 3.2, C[1], .3, .45); T.ring(cx, cy, h * 2.8, W1, .28); T.ring(cx, cy, h * 1.9, C[1], .42);
    const a0 = 1.57 + rnd(-.4, .4); for (const [r, l] of [[a0, 3.6], [a0 + .8, 2.4], [a0 - .9, 2.7]]) add({ x: cx, y: cy, r, z: 24, len: h * l / 24, c: W1, l: .17, k: 1 }); for (const r of [0, 3.14]) T.shards(cx, cy, r, 24, 950, C); L.m.fl = R.m.fl = .22;
    for (const x of lose) if (x.bad) x.m.t = x.bad; S1('crack'); if (!await wait(210)) return out();
    // 3. 진 쪽: 산산조각 또는 제자리로 튕겨 나감
    for (const x of lose) {
      const d = sd(x), lx = cx + d * w * .47;
      if (burst) { const i = x === X[0] ? 0 : 1, e = document.createElement('div'); e.style.cssText = `position:fixed;left:${lx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background-size:cover;background-image:${bad[i].style.backgroundImage}`; s.box.appendChild(e); T.drop(x.m); shatter(e, final ? 16 : 11, [d, -.1]); e.remove(); T.glow(lx, cy, h * 2.6, C[1], .35, .7); T.ring(lx, cy, h * 2.6, C[0], .42); T.shards(lx, cy, d > 0 ? 0 : 3.14, 34, 980, C); }
      else { x.m.st = 95; x.m.da = 15; x.m.vr += d * 13 * k; x.m.tr = d * .32; x.m.to = { x: x.home.x, y: x.home.y, w: x.home.w, s: 1, lift: .3, gold: 0 }; T.shards(lx, cy, d > 0 ? 0 : 3.14, 14, 700, C); }
    }
    if (burst) { S1('kill'); S1('shatter'); T.quake(final ? 30 : 20, .1); T.buzz([30, 20, 70]); } else { S1('brk'); T.quake(12); }
    // 4. 이긴 지도자가 앞으로, 결과 글자
    if (win) { T.top(win.m); win.m.st = 260; win.m.da = 17; win.m.vs += 4 * k; win.m.tr = 0; win.m.to = { x: cx, y: cy, w, s: 1.16, lift: 1.2, gold: .55 }; } if (!await wait(150)) return out();
    const won = winner === ME, ui = document.createElement('div'); ui.className = 'duel ldr ' + (winner < 0 ? 't' : won ? 'w' : 'l');
    ui.innerHTML = `<h2 style="top:${win ? cy - h * .58 - Math.min(100, H * .13) : cy - 40}px">${round}라운드 ${winner < 0 ? '무승부' : won ? '승리' : '패배'}</h2>${sub ? `<p style="top:${win ? cy + h * .58 + 16 : cy + 24}px">${sub}</p>` : ''}`; s.box.appendChild(ui);
    ui.firstChild.animate([{ transform: 'translateX(-50%) scale(3.2) rotate(-7deg)', opacity: 0 }, { transform: 'translateX(-50%) scale(.92) rotate(1deg)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%)' }], { duration: 280, easing: 'ease-in' });
    S1(winner < 0 ? 'guard' : won ? 'win' : 'lose'); if (!await wait(final ? 1500 : 1100)) return out();
    // 5. 남은 카드는 지도자 칸으로
    for (const e of [ui, veil]) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); if (win) { win.m.st = 300; win.m.da = 27; win.m.to = { x: win.home.x, y: win.home.y, w: win.home.w }; S1('whoosh'); } skip = false; await wait(230); return out();
  }
  return { run };
})();

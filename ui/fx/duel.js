// ── 일기토 ── 두 장수가 화면 가운데로 나와 세 번 맞부딪치고, 전력이 낮은 쪽이 금 가며 깨짐. 같으면 둘 다 튕겨 나와 제자리로
// 규칙은 모르고 보여 주기만 함: DUEL.run({ a, t, av, tv, broke }) a=건 쪽 uid, t=받은 쪽 uid, av·tv=겨루는 전력, broke(uid)=깨진 순간(무대를 정리하기 전에 판에서 뺄 때)
const DUEL = (() => {
  const T = FEEL.kit, { rnd, add } = T, C = [[1, .95, .75], [1, .62, .2], [.85, .12, .08]], W1 = [1, 1, 1];
  const uOf = uid => [0, 1].flatMap(p => units(S.players[p])).find(u => u.uid === uid), S1 = (...a) => SFX.play(...a);
  async function run({ a, t, av, tv, broke }) {
    if (!FEEL.on) return false; const s = await T.stage([a, t]); if (!s) return false; const A = s.get(a), B = s.get(t); if (!A || !B) { s.end(); return false; }
    const k = T.K(), mineA = units(S.players[ME]).some(u => u.uid === a), [L, R] = mineA ? [A, B] : [B, A], [lv, rv] = mineA ? [av, tv] : [tv, av], lose = av === tv ? null : av > tv ? B : A, win = lose && (lose === A ? B : A), W = innerWidth, H = innerHeight;
    const w = Math.min(W * .36, H * .34, 250), h = w * 1.4, cx = W / 2, cy = H * (POR.matches ? .44 : .5), ok = () => s.ok(), wait = ms => sleep(ms).then(ok), out = () => { veil.remove(); s.end(); return true; };
    const veil = document.createElement('i'); veil.className = 'skdk duk'; document.body.appendChild(veil);
    const ui = document.createElement('div'); ui.className = 'duel'; ui.innerHTML = `<h2 style="top:${cy - h * .5 - Math.min(92, H * .13)}px">일기토</h2>`; s.box.appendChild(ui); ui.firstChild.animate([{ transform: 'translateX(-50%) scale(3.4) rotate(-9deg)', opacity: 0 }, { transform: 'translateX(-50%) scale(.9) rotate(2deg)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%)' }], { duration: 300, easing: 'ease-in' });
    // 1. 가운데로 나와 마주 섬
    const at = (x, d, o = {}) => { x.m.to = { x: cx + d, y: cy + (o.y || 0), w, s: o.s || 1, lift: o.lift ?? .9, gold: o.gold ?? .3 }; }; for (const x of [L, R]) { x.m.gc = x === L ? [.45, .72, 1] : [1, .42, .3]; x.m.st = 150; x.m.da = 19; } S1('whoosh'); S1('gong'); at(L, -w * .78); at(R, w * .78); L.m.tr = -.05; R.m.tr = .05; if (!await wait(430)) return out();
    const plate = (v, x, cl) => { const e = document.createElement('b'); e.className = 'dup ' + cl; e.textContent = v; e.style.cssText = `left:${x}px;top:${cy + h * .5 + 14}px`; ui.appendChild(e); e.animate([{ transform: 'translateX(-50%) scale(2.6)', opacity: 0 }, { transform: 'translateX(-50%) scale(.9)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%)' }], { duration: 200, easing: 'ease-in' }); return e; }, pl = [plate(lv, cx - w * .62, 'me'), plate(rv, cx + w * .62, 'foe')]; S1('thud'); if (!await wait(330)) return out();
    // 2. 세 번 맞부딪침: 갈수록 멀리 물러났다가 더 세게
    for (let i = 0; i < 3; i++) {
      const p = [.6, .85, 1.5][i], last = i === 2, bk = Math.min(w * [.98, 1.05, 1.25][i], W / 2 - w * .5), y = [-.07, .07, 0][i] * h; for (const [x, d] of [[L, -1], [R, 1]]) { x.m.st = 260; x.m.da = 21; x.m.tr = d * [.13, -.13, .2][i]; at(x, d * bk, { y: d * y, s: last ? 1.12 : 1.04, lift: 1.2, gold: last ? .5 : .3 }); } if (last) S1('rise', .32); if (!await wait([190, 170, 340][i])) return out();
      for (const [x, d] of [[L, -1], [R, 1]]) { x.m.st = 2900; x.m.da = 66; x.m.tr = d * -.07; at(x, d * w * .46, { y: d * y * .4, s: 1.08, gold: .4 }); } S1('charge'); if (!await wait(95)) return out();
      const a0 = rnd(-.5, .5) + 1.57; T.quake(16 * p, .08 * p); T.buzz(last ? [40, 30, 60] : 22); S1('a_slam', p); S1(last ? 'smack' : 'slash'); if (last) S1('multi', 1); T.glow(cx, cy, h * 1.7 * p, W1, .1, .75); T.glow(cx, cy, h * 2.2 * p, C[1], .28, .4); T.ring(cx, cy, h * 1.9 * p, W1, .26); T.ring(cx, cy, h * 1.3 * p, C[1], .4);
      for (const [r, l] of [[a0, 2.6], [a0 + .8, 1.7], [a0 - .9, 1.9]]) add({ x: cx, y: cy, r, z: 16 * p, len: h * l * p / (16 * p), c: W1, l: .16, k: 1 }); T.shards(cx, cy, 0, 16 * p, 900, C); T.shards(cx, cy, 3.14, 16 * p, 900, C); T.burst(cx, cy, 26 * p, 620, 120, 0, C);
      L.m.fl = R.m.fl = .22; pl.forEach((e, j) => e.animate([{ translate: '0 0' }, { translate: `${j ? 12 : -12}px -8px`, rotate: `${j ? 7 : -7}deg`, offset: .3 }, { translate: '0 0' }], { duration: 220 })); if (last) break;
      for (const [x, d] of [[L, -1], [R, 1]]) { x.m.vx += d * 900 * k; x.m.vr += d * 5 * k; x.m.vty += d * 6 * k; } if (!await wait(90)) return out();
    }
    // 3. 약한 쪽에 금이 가고, 한 박자 뒤에 깨짐
    if (!lose) { S1('guard'); for (const [x, d] of [[L, -1], [R, 1]]) { x.m.st = 90; x.m.da = 13; x.m.vx += d * 1500 * k; x.m.vr += d * 9 * k; at(x, d * w * .95); x.m.tr = 0; } if (!await wait(620)) return out(); }
    else {
      const d = lose === L ? -1 : 1, lx = cx + d * w * .5, cr = document.createElement('div'); lose.m.st = win.m.st = 700; lose.m.da = win.m.da = 44; at(lose, d * w * .5, { gold: 0, lift: .5 }); at(win, -d * w * .5, { s: 1.1, gold: .45 }); lose.m.tr = d * .06; win.m.tr = 0; if (!await wait(70)) return out();
      cr.className = 'duc'; cr.innerHTML = CRACK; cr.style.cssText = `left:${lx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;rotate:${d * .06}rad`; ui.appendChild(cr); S1('crack'); if (!await wait(330)) return out();
      const u = uOf(lose.uid), e = document.createElement('div'); e.style.cssText = `position:fixed;left:${lx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background-size:cover;background-image:${imgOf(u.card)}`; s.box.appendChild(e); cr.remove(); T.drop(lose.m); S1('kill'); S1('shatter'); shatter(e, 12, [d, -.1]); e.remove();
      T.quake(26, .11); T.buzz([30, 20, 70]); T.glow(lx, cy, h * 2.6, C[1], .35, .7); T.ring(lx, cy, h * 2.6, C[0], .42); T.shards(lx, cy, d > 0 ? 0 : 3.14, 34, 980, C); const q = pl[lose === L ? 0 : 1]; q.animate([{ transform: 'translateX(-50%)' }, { transform: `translate(calc(-50% + ${d * 50}px),${H * .3}px) rotate(${d * 50}deg)`, opacity: 0 }], { duration: 620, easing: 'ease-in', fill: 'forwards' }); pl[lose === L ? 1 : 0].classList.add('won');
      win.m.st = 260; win.m.da = 17; win.m.vs += 4 * k; win.m.to = { x: cx - d * w * .16, y: cy, w, s: 1.3, lift: 1.2, gold: .5 }; if (!await wait(720)) return out(); broke?.(lose.uid);
    }
    // 4. 남은 장수는 제자리로
    ui.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); for (const x of lose ? [win] : [L, R]) { x.m.st = 300; x.m.da = 27; x.m.tr = 0; x.m.to = { x: x.home.x, y: x.home.y, w: x.home.w }; } S1('whoosh'); await wait(330); S1('land'); return out();
  }
  return { run };
})();

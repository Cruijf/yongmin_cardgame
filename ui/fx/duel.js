// ── 일기토 ── 두 장수가 화면 가운데로 나와 세 번 맞부딪치고, 전력이 낮은 쪽이 금 가며 깨짐. 같으면 둘 다 튕겨 나와 제자리로
// 규칙은 모르고 보여 주기만 함: DUEL.run({ a, t, av, tv, broke, kept }) a=건 쪽 uid, t=받은 쪽 uid, av·tv=겨루는 전력, broke(uid)=깨진 순간(무대를 정리하기 전에 판에서 뺄 때), kept=수를 두기 전 카드들
// 게임에서는 수를 둔 뒤 판을 다시 그리고 나서 연출이 도니, applyMain이 keep(mv)으로 두기 전 카드 모습(그때의 전력 숫자)을 챙겨 두고 CASTFX가 cast(uid)로 보여 줌
// 한 번 누르면 마지막 충돌로 건너뜀
const DUEL = (() => {
  const T = FEEL.kit, { rnd, add } = T, C = [[1, .95, .75], [1, .62, .2], [.85, .12, .08]], W1 = [1, 1, 1];
  const uOf = uid => [0, 1].flatMap(p => units(S.players[p])).find(u => u.uid === uid), S1 = (...a) => SFX.play(...a);
  let held = null;
  function keep(mv) {
    held = null; const u = mv.type === 'skill' && uOf(mv.uid); if (!u || u.card.sk !== 'bijang') return;
    held = new Map(); document.querySelectorAll('#board .card[data-uid]').forEach(el => { const r = el.getBoundingClientRect(), v = uOf(+el.dataset.uid); if (v && r.width) held.set(v.uid, { el, card: v.card, mine: units(S.players[ME]).includes(v), b: { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth, h: r.height } }); });
  }
  /** 방금 끝난 일기토를 보여 주고, 이미 보여 준 카드 uid 모음을 돌려줌. 못 하면 null */
  async function cast(uid) { const D = S.duel, k = held; held = null; if (!D || D.uid !== uid || !k?.has(uid) || !k.has(D.foe)) return null; const ok = await run({ a: uid, t: D.foe, av: D.pow[0], tv: D.pow[1], kept: k }); return ok ? new Set([uid, D.foe]) : null; }
  async function run({ a, t, av, tv, broke, kept }) {
    if (!FEEL.on) return false; const gone = kept ? [a, t].filter(u => !uOf(u)) : [], old = kept && new Map([a, t].map(u => [u, T.tex(kept.get(u).el)])); const s = await T.stage([a, t], gone.length ? gone.map(u => ({ uid: u, el: kept.get(u).el, b: kept.get(u).b })) : null); if (!s) return false; if (old) for (const [u, x] of old) if (s.get(u)) s.get(u).m.t = x; const A = s.get(a), B = s.get(t); if (!A || !B) { s.end(); return false; }
    const k = T.K(), mineA = (kept?.get(a).mine) ?? units(S.players[ME]).some(u => u.uid === a), aL = POR.matches ? mineA : A.home.x < B.home.x, [L, R] = aL ? [A, B] : [B, A], /* 화면에서 있던 쪽에 섬. 세로 화면은 내가 왼쪽 */ lose = av === tv ? null : av > tv ? B : A, win = lose && (lose === A ? B : A), W = innerWidth, H = innerHeight;
    const w = Math.min(W * .36, H * .34, 250), h = w * 1.4, cx = W / 2, cy = H * (POR.matches ? .44 : .5), ok = () => s.ok(), t0 = performance.now(), out = () => { veil.remove(); hit.remove(); s.end(); return true; };
    let skip = false, tap = null; const hit = document.createElement('div'), wait = async ms => { if (!skip) await Promise.race([sleep(ms), new Promise(r => { tap = r; })]); return ok(); }; hit.className = 'duh'; hit.onclick = () => { if (performance.now() - t0 > 500) { skip = true; tap?.(); } }; document.body.appendChild(hit);
    const veil = document.createElement('i'); veil.className = 'skdk duk'; document.body.appendChild(veil);
    const ui = document.createElement('div'); ui.className = 'duel'; ui.innerHTML = `<h2 style="top:${cy - h * .5 - Math.min(92, H * .13)}px">일기토</h2>`; s.box.appendChild(ui); ui.firstChild.animate([{ transform: 'translateX(-50%) scale(3.4) rotate(-9deg)', opacity: 0 }, { transform: 'translateX(-50%) scale(.9) rotate(2deg)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%)' }], { duration: 300, easing: 'ease-in' });
    // 1. 가운데로 나와 마주 섬
    const at = (x, d, o = {}) => { x.m.to = { x: cx + d, y: cy + (o.y || 0), w, s: o.s || 1, lift: o.lift ?? .9, gold: o.gold ?? .3 }; }; for (const x of [L, R]) { x.m.gc = x === L ? [.45, .72, 1] : [1, .42, .3]; x.m.st = 150; x.m.da = 19; } S1('whoosh'); S1('gong'); at(L, -w * .78); at(R, w * .78); L.m.tr = -.05; R.m.tr = .05; if (!await wait(430)) return out();
    S1('thud'); if (!await wait(330)) return out();
    // 2. 세 번 맞부딪침: 갈수록 멀리 물러났다가 더 세게
    for (let i = 0; i < 3; i++) { if (skip) i = 2;
      const p = [.6, .85, 1.5][i], last = i === 2, bk = Math.min(w * [.98, 1.05, 1.25][i], W / 2 - w * .5), y = [-.07, .07, 0][i] * h; for (const [x, d] of [[L, -1], [R, 1]]) { x.m.st = 260; x.m.da = 21; x.m.tr = d * [.13, -.13, .2][i]; at(x, d * bk, { y: d * y, s: last ? 1.12 : 1.04, lift: 1.2, gold: last ? .5 : .3 }); } if (last) S1('rise', .32); if (!await wait([190, 170, 340][i])) return out();
      for (const [x, d] of [[L, -1], [R, 1]]) { x.m.st = 2900; x.m.da = 66; x.m.tr = d * -.07; at(x, d * w * .46, { y: d * y * .4, s: 1.08, gold: .4 }); } S1('charge'); if (!await wait(95)) return out();
      if (last) { if (skip) for (const [x, d] of [[L, -1], [R, 1]]) Object.assign(x.m, { x: cx + d * w * .46, y: cy, w, s: 1.08, r: 0 }); skip = false; hit.remove(); } const a0 = rnd(-.5, .5) + 1.57; T.quake(16 * p, .08 * p); T.buzz(last ? [40, 30, 60] : 22); S1('a_slam', p); S1(last ? 'smack' : 'slash'); if (last) S1('multi', 1); T.glow(cx, cy, h * 1.7 * p, W1, .1, .75); T.glow(cx, cy, h * 2.2 * p, C[1], .28, .4); T.ring(cx, cy, h * 1.9 * p, W1, .26); T.ring(cx, cy, h * 1.3 * p, C[1], .4);
      for (const [r, l] of [[a0, 2.6], [a0 + .8, 1.7], [a0 - .9, 1.9]]) add({ x: cx, y: cy, r, z: 16 * p, len: h * l * p / (16 * p), c: W1, l: .16, k: 1 }); T.shards(cx, cy, 0, 16 * p, 900, C); T.shards(cx, cy, 3.14, 16 * p, 900, C); T.burst(cx, cy, 26 * p, 620, 120, 0, C);
      L.m.fl = R.m.fl = .22; if (last) break;
      for (const [x, d] of [[L, -1], [R, 1]]) { x.m.vx += d * 900 * k; x.m.vr += d * 5 * k; x.m.vty += d * 6 * k; } if (!await wait(90)) return out();
    }
    // 3. 약한 쪽에 금이 가고, 한 박자 뒤에 깨짐
    if (!lose) { S1('guard'); for (const [x, d] of [[L, -1], [R, 1]]) { x.m.st = 90; x.m.da = 13; x.m.vx += d * 1500 * k; x.m.vr += d * 9 * k; at(x, d * w * .95); x.m.tr = 0; } if (!await wait(620)) return out(); }
    else {
      const d = lose === L ? -1 : 1, lx = cx + d * w * .5, cr = document.createElement('div'); lose.m.st = win.m.st = 700; lose.m.da = win.m.da = 44; at(lose, d * w * .5, { gold: 0, lift: .5 }); at(win, -d * w * .5, { s: 1.1, gold: .45 }); lose.m.tr = d * .06; win.m.tr = 0; if (!await wait(70)) return out();
      cr.className = 'duc'; cr.innerHTML = CRACK; cr.style.cssText = `left:${lx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;rotate:${d * .06}rad`; ui.appendChild(cr); S1('crack'); if (!await wait(330)) return out();
      const c = kept ? kept.get(lose.uid).card : uOf(lose.uid).card, e = document.createElement('div'); e.style.cssText = `position:fixed;left:${lx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background-size:cover;background-image:${imgOf(c)}`; s.box.appendChild(e); cr.remove(); T.drop(lose.m); S1('kill'); S1('shatter'); shatter(e, 12, [d, -.1]); e.remove();
      T.quake(26, .11); T.buzz([30, 20, 70]); T.glow(lx, cy, h * 2.6, C[1], .35, .7); T.ring(lx, cy, h * 2.6, C[0], .42); T.shards(lx, cy, d > 0 ? 0 : 3.14, 34, 980, C);
      win.m.st = 260; win.m.da = 17; win.m.vs += 4 * k; win.m.to = { x: cx - d * w * .16, y: cy, w, s: 1.3, lift: 1.2, gold: .5 }; if (!await wait(720)) return out(); broke?.(lose.uid);
    }
    // 4. 남은 장수는 제자리로
    ui.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); for (const x of lose ? [win] : [L, R]) { x.m.st = 300; x.m.da = 27; x.m.tr = 0; x.m.to = { x: x.home.x, y: x.home.y, w: x.home.w }; } S1('whoosh'); await wait(330); S1('land'); return out();
  }
  return { run, keep, cast };
})();

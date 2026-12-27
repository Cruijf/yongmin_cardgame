// ── 연쇄 정산 ── 라운드가 끝나면 장수마다 점수가 차례로 터지고, 인연·진형이 붙어 상대 점수를 넘는 순간 화면이 갈라짐
// 점수 규칙은 그대로: 이미 정해진 점수를 순서대로 보여 줄 뿐. 누르면 끝으로 넘어감. '손맛 끔'과 동작 줄이기에서는 결과만 보여 줌
const TALLY = (() => {
  /** 터지는 순서: 장수 카드 → 인연 → 야수·사기·보물 → 진형 배율. 합은 늘 score(S, p)와 같음 */
  function steps(p) {
    const P = S.players[p], cards = [], love = []; let sum = 0;
    for (const u of ROWS.flatMap(r => [...P.board[r]].sort((a, b) => a.col - b.col))) {
      const v = unitPower(S, p, u), b = isAlien(P, u) ? 0 : Math.max(0, Math.min(v, bondBonus(S, P, u) + comboAura(P, u)));
      cards.push({ k: 'card', uid: u.uid, n: v - b }); if (b) love.push([u.uid, b]); sum += v;
    }
    const L = [...cards], o = bkOf(p), sc = bondScore(S, p); if (love.length) L.push({ k: 'love', uids: love.map(x => x[0]), n: love.reduce((t, x) => t + x[1], 0), t: '♥ 인연' });
    const ex = [['야수', o.beast], ['보물', relicGain(S, p)], ...Object.entries(o.why)].filter(x => x[1]); ex.forEach(([t, n]) => L.push({ k: 'ex', n, t }));
    if (sc?.gain) L.push({ k: 'form', n: sc.gain, t: F_OF(sc.id).name, mult: sc.mult, need: F_OF(sc.id).need, uids: sc.cells.map(([r, c]) => P.board[ROWS[r]].find(x => x.col === c)?.uid).filter(x => x != null) });
    const d = score(S, p) - L.reduce((t, x) => t + x.n, 0); if (d) L.push({ k: 'ex', n: d, t: '그 외' }); return L;
  }
  const box = () => { const L = [...document.querySelectorAll('#grid .cell.ai')].map(e => e.getBoundingClientRect()), x = Math.min(...L.map(r => r.left)), y = Math.min(...L.map(r => r.top)), R = Math.max(...L.map(r => r.right)), B = Math.max(...L.map(r => r.bottom)); return POR.matches ? { x: 8, y, w: innerWidth - 16, h: B - y } : (w => ({ x: R + 6 - w, y, w, h: B - y }))(Math.max(R - x + 12, Math.min(480, R - $('board').getBoundingClientRect().left - 6))); }; // 가로: 상대 칸보다 왼쪽으로 넓게
  const JAG = [[0, 0], [8, -2.5], [13, 2], [23, -1], [29, 5], [37, 1], [44, -4], [50, 1.5], [57, -2], [63, 4.5], [72, 0], [78, 3], [88, -3], [94, 1], [100, 0]], jag = (a, b) => JAG.map(([t, o]) => [t, a + (b - a) * t / 100 + o]); // 금: 불규칙하게 꺾인 사선
  const bump = (e, s, r = 0) => e.animate([{ transform: `scale(${s}) rotate(${r}deg)` }, { transform: 'scale(.93)', offset: .6 }, { transform: 'none' }], { duration: 210, easing: 'ease-out' });
  async function run(h, sub) {
    const g = gen, my = h.scores[ME], foe = h.scores[AI], win = h.winner === ME, lose = h.winner === AI, L = steps(ME), T = FEEL.kit, k = T.K() || .5, calm = !FEEL.on || CALM.matches;
    const top = Math.max(foe * 1.18, my * 1.04, 8), pc = v => Math.max(0, Math.min(100, v / top * 100)), b = box(), d = document.createElement('div'); d.className = 'tly'; d.style.cssText = `--x:${b.x}px;--y:${b.y}px;--w:${b.w}px;--h:${b.h}px`;
    d.innerHTML = `<div class="tlb"><div class="tlt"></div><div class="tls"><section class="me"><small>나</small><b>0</b></section><section class="fo"><small>상대</small><b>${foe}</b></section></div><div class="tlg"><i></i><u style="left:${pc(foe)}%"></u></div><div class="tlx"></div></div>`; document.body.appendChild(d); document.body.classList.add('tlyon');
    const B = d.firstChild, q = s => B.querySelector(s), me = q('.me b'), fo = q('.fo'), bar = q('.tlg i'), tt = q('.tlt'); let now = 0, over = false, skip = calm, go = null, s = null; d.onclick = () => { skip = true; go?.(); };
    const ok = () => g === gen, wait = ms => skip ? Promise.resolve() : Promise.race([sleep(ms), new Promise(r => { go = r; })]), put = v => { now = v; me.textContent = v; bar.style.width = pc(v) + '%'; }, mid = e => T.mid(e.getBoundingClientRect());
    const done = () => { s?.end(); d.remove(); document.body.classList.remove('tlyon'); };
    if (!calm) { SFX.play('whoosh'); s = await FEEL.kit.stage(L.filter(x => x.k === 'card').map(x => x.uid)); if (!ok()) { done(); return; } bump(fo, 1.5, 4); SFX.play('thud'); await wait(260); if (!ok()) { done(); return; } }
    /** 숫자가 카드에서 점수판으로 날아감 */
    const fly = (from, n, cl = '') => { if (skip) return; const e = document.createElement('b'), t = mid(me); e.className = 'tlf ' + cl; e.textContent = (n > 0 ? '+' : '') + n; e.style.cssText = `left:${from.x}px;top:${from.y}px`; d.appendChild(e); const X = t.x - from.x, Y = t.y - from.y; e.animate([{ transform: 'translate(-50%,-50%) scale(.3)' }, { transform: 'translate(-50%,-90%) scale(1.5)', offset: .3 }, { transform: 'translate(-50%,-80%) scale(1.15)', offset: .5 }, { transform: `translate(calc(-50% + ${X}px),calc(-50% + ${Y}px)) scale(.55)`, easing: 'ease-in' }], { duration: 330, fill: 'forwards' }).onfinish = () => e.remove(); };
    const pop = (uid, i, c, p = 1) => { const x = s?.get(uid); if (!x || skip) return; const m = x.m; m.vy -= 520 * k * p; m.vs += 6 * k * p; m.vr += T.rnd(-5, 5) * k; m.vtx += 6 * k; m.fl = .55; m.gc = c; m.to.gold = .7; T.glow(x.home.x, x.home.y, x.h * 1.7, c.map(v => v * .7), .24); T.burst(x.home.x, x.home.y - x.h * .25, 6 + i, 260 + i * 20, 130); };
    const COL = { card: [.45, .72, 1], love: [1, .5, .7], ex: [1, .85, .5], form: [1, .72, .25] };
    // 상대 점수를 넘는 순간: 아주 잠깐 멈췄다가, 상대 점수판이 두 동강 나고 화면을 가로질러 금이 감
    async function cross() {
      over = true; d.classList.add('over'); if (skip) return fo.classList.add('ko');
      await wait(110); if (!ok() || skip) return fo.classList.add('ko'); const c = mid(fo), cy = c.y / innerHeight * 100, W = innerWidth, H = innerHeight, a = jag(cy + 22, cy - 8), th = (t, w) => w * (1 - Math.abs(t - 62) / 75), pg = L => `polygon(${L.map(([x, y]) => `${x}% ${y}%`).join()})`, band = w => pg([...a.map(([x, y]) => [x, y - th(x, w)]), ...[...a].reverse().map(([x, y]) => [x, y + th(x, w)])]), cr = document.createElement('div');
      // 화면 위아래 두 조각이 어긋나며 벌어지고 그 틈으로 빛이 새어 나옴
      cr.className = 'tlc'; cr.innerHTML = '<s></s><s></s><i></i><i></i>'; const [A, Z, i1, i2] = cr.children; A.style.clipPath = pg([[-5, -10], [105, -10], ...[...a].reverse()]); Z.style.clipPath = pg([...a, [105, 110], [-5, 110]]); i1.style.clipPath = band(3.6); i2.style.clipPath = band(1.7); d.appendChild(cr);
      for (const [e, y] of [[A, -1], [Z, 1]]) e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${y * 10}px,${y * 14}px)`, opacity: 1, offset: .2 }, { transform: `translate(${y * 14}px,${y * 18}px)`, opacity: .9, offset: .55 }, { transform: `translate(${y * 14}px,${y * 18}px)`, opacity: 0 }], { duration: 640, fill: 'forwards' });
      for (const e of [i1, i2]) e.animate([{ transform: 'scaleY(.2)', opacity: 1 }, { transform: 'scaleY(1.25)', offset: .15 }, { transform: 'none', opacity: 1, offset: .5 }, { transform: 'scaleY(.3)', opacity: 0 }], { duration: 640, fill: 'forwards' }).onfinish = () => cr.remove(); i1.style.transformOrigin = i2.style.transformOrigin = `62% ${a[9][1]}%`;
      for (const [cl, x, r] of [['a', -46, -13], ['b', 46, 15]]) { const e = fo.cloneNode(true); e.className = 'fo hf ' + cl; const o = fo.getBoundingClientRect(); e.style.cssText = `left:${o.left}px;top:${o.top}px;width:${o.width}px;height:${o.height}px`; d.appendChild(e); e.animate([{ transform: 'none' }, { transform: `translate(${x * .5}px,-26px) rotate(${r * .6}deg)`, offset: .3, easing: 'ease-in' }, { transform: `translate(${x * 1.7}px,${H * .3}px) rotate(${r * 3}deg)`, opacity: 0 }], { duration: 760, fill: 'forwards' }).onfinish = () => e.remove(); }
      fo.classList.add('ko'); T.boot(); T.quake(30, .12); T.buzz([40, 30, 70]); T.burst(c.x, c.y, 90, 820, 160, 20, [[1, .45, .3], [1, .8, .4], [.75, .18, .12], [1, 1, .9]]); T.ring(c.x, c.y, Math.min(W, H) * .9, [1, .9, .6], .45); T.glow(c.x, c.y, Math.min(W, H), [1, .8, .45], .35, .6); SFX.play('smack'); SFX.play('multi', 2);
      await wait(420);
    }
    const cards = L.filter(x => x.k === 'card'); let i = 0;
    for (const x of L) {
      const c = COL[x.k]; if (!ok()) return done(); const next = now + x.n;
      if (skip) { put(next); if (!over && next > foe) await cross(); continue; }
      if (x.k === 'card') { const o = s?.get(x.uid)?.home || T.mid(elOf(x.uid)?.getBoundingClientRect() || me.getBoundingClientRect()); pop(x.uid, i, c); fly({ x: o.x, y: o.y - (o.w || 60) * .5 }, x.n); SFX.play('point', Math.min(8, i)); T.quake(1.2 + i * .5); await wait(Math.max(85, 165 - i * 12)); setTimeout(() => ok() && d.isConnected && bump(me, 1.2 + i * .03), 60); }
      else { // 묶음: 이름표가 도장처럼 찍히고 관련된 카드가 함께 튐
        const e = document.createElement('b'), f = x.k === 'form'; e.className = 'tlk ' + x.k; e.innerHTML = f ? `${x.t} <em>×${x.mult}</em>` : `${x.t} <em>${x.n > 0 ? '+' : ''}${x.n}</em>`; tt.replaceChildren(e);
        if (f) { SFX.play('rise', .26); x.uids.forEach(u => { const y = s?.get(u); if (y) y.m.to.s = 1.12; }); await wait(270); if (!ok()) return done(); }
        e.animate([{ transform: `scale(${f ? 3.6 : 2.4}) rotate(-9deg)`, opacity: 0 }, { transform: 'scale(.88) rotate(2deg)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: f ? 260 : 200, easing: 'ease-in' }); await wait(f ? 150 : 110); if (!ok()) return done();
        (x.uids || []).forEach((u, j) => { pop(u, 5 + j, c, f ? 1.5 : 1); const y = s?.get(u); if (y) { y.m.to.s = 1; if (x.k === 'love') T.icons(y.home.x, y.home.y - y.h * .2, 5, 280, T.GL.heart, [[1, .5, .7], [1, .78, .86]]); } }); T.quake(f ? 9 + x.need * 2 : 6, f ? .06 : 0); SFX.play(f ? 'multi' : x.k === 'love' ? 'combo' : 'point', f ? (x.need >= 5 ? 1 : 0) : 9); { const H = (x.uids || []).map(u => s?.get(u)?.home).filter(Boolean), z = mid(e); fly(H.length ? { x: H.reduce((t, h) => t + h.x, 0) / H.length, y: H.reduce((t, h) => t + h.y, 0) / H.length } : { x: z.x, y: z.y + 30 }, x.n, x.k); } await wait(230);
      }
      if (!ok()) return done(); if (skip) { put(next); if (!over && next > foe) await cross(); continue; }
      put(next); bump(me, x.k === 'card' ? 1.22 : 1.5, x.k === 'card' ? 0 : -5); if (!over && next > foe) await cross(); i++;
    }
    if (!ok()) return done(); put(my); if (win && !over) { over = true; d.classList.add('over'); fo.classList.add('ko'); }
    // 끝: 승패 도장과 점수 차이
    await wait(lose ? 160 : 60); if (!ok()) return done(); const D = Math.abs(my - foe), r = document.createElement('b'); r.className = 'tlr ' + (win ? 'w' : lose ? 'l' : ''); r.innerHTML = `${h.round}라운드 ${win ? '승리' : lose ? '패배' : '무승부'}`; tt.replaceChildren(r); d.classList.add(win ? 'win' : lose ? 'los' : 'tie', 'end');
    q('.tlx').innerHTML = (D ? `<b>${win ? '+' + D : D + '점 부족'}</b>` : win || lose ? '<b>동점은 위나라 승리</b>' : '') + (sub ? `<small>${sub}</small>` : '');
    if (lose && D) { const gp = document.createElement('em'); gp.style.cssText = `left:${pc(my)}%;width:${pc(foe) - pc(my)}%`; q('.tlg').appendChild(gp); }
    if (!calm) { r.animate([{ transform: 'scale(3) rotate(-8deg)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 240, easing: 'ease-in' }); if (lose) { T.quake(9); bump(fo, 1.35, -4); q('.me').animate([{ transform: 'none' }, { transform: 'translateY(7px) rotate(-3deg)' }], { duration: 160, fill: 'forwards' }); } }
    SFX.play(win ? 'win' : lose ? 'lose' : 'gong'); skip = false; await wait(1700); done();
  }
  return { run, steps };
})();

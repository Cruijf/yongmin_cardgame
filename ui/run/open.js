// ── 영입 팩 ── 작은 팩이 떨어져 저절로 터지고 뒷면 카드가 제자리에 놓임 → 누를 때마다 한 장씩 뒤집힘. S급은 뒷면에서 빛이 새어 나온 뒤 열림
// 매번 보는 화면이라 팩은 0.6초쯤, 아무 데나 누르면 바로 넘어감. 같은 후보에서는 한 번만 보여 주고, 손맛 끔·움직임 줄이기에서는 처음부터 앞면
let openSeen = '';
/** el: 영입 화면, ws: [{ w 카드 칸(.rwc), c 장수 }], go: 아래 버튼. 다 열리면 done() */
function runOpen(el, f, key, ws, go, done) {
  if (openSeen === key || CALM.matches || FEEL.level === 0) { openSeen = key; return done(); } openSeen = key;
  const box = el.querySelector('.rw'), rno = el.querySelector('.rpk .rno'), FX = FEEL.on && FEEL.kit.boot(), T = FEEL.kit, K = FX ? T.K() : 0, live = () => el.isConnected, GC = [[1, .82, .29], [1, .95, .7], [1, .55, .16]], TC = { B: [[.88, .69, .47], [1, .9, .7]], A: [[.85, .92, 1], [.55, .72, 1]], S: GC };
  const fx = g => { if (FX) g(); }, mid = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  const cs = ws.map(({ w, c }, i) => { const k = w.querySelector('.rwk'); w.classList.add('down'); w.setAttribute('aria-label', '뒷면 카드'); k.insertAdjacentHTML('beforeend', '<i class="rkb"></i>'); return { w, k, c, i, up: false, tap: w.onclick }; });
  let fast = false, ready = false, left = cs.length, line = Promise.resolve(); const wait = ms => fast ? null : sleep(ms);
  box.classList.add('packed'); go.disabled = false; go.textContent = '모두 열기'; rno.style.display = 'none';
  const shake = n => { n *= K; if (n > 1) box.animate([0, 1, 2, 3, 4].map(i => { const q = n * (1 - i / 4); return { transform: `translate(${T.rnd(-q, q)}px,${T.rnd(-q, q)}px)` }; }), 260); };
  const open = async o => { // 한 장 뒤집기
    if (o.up || !live()) return; o.up = true; const S1 = o.c.tier === 'S', A = o.c.tier === 'A', C = TC[o.c.tier] || TC.B, { k, w } = o, back = k.querySelector('.rkb'), p = mid(k);
    if (S1) { // 뒷면 틈으로 빛이 샘: 심장 소리 두 번, 숨을 멈춤
      w.classList.add('leak'); w.insertAdjacentHTML('afterbegin', `<i class="rlk" style="left:${k.offsetLeft + k.offsetWidth / 2}px;top:${k.offsetTop + k.offsetHeight / 2}px;width:${k.offsetWidth * 2.8}px"></i>`); SFX.play('riser', .7);
      for (const [i, g] of [280, 220].entries()) { SFX.play('beat'); T.buzz(14); k.animate([{ transform: 'scale(1)' }, { transform: `scale(${1.06 + i * .03}) rotate(${i ? 2 : -2}deg)` }, { transform: 'scale(1)' }], 200); fx(() => T.glow(p.x, p.y, p.w * (2 + i), [.9, .68, .25], .28, .5)); await sleep(fast ? g * .6 : g); if (!live()) return; }
      await sleep(110); if (!live()) return;
    } else SFX.play('flick');
    const t0 = S1 ? 'scale(1.16)' : 'translateY(-8%) scale(1.08)';
    await k.animate([{ transform: 'perspective(800px) rotateY(0)' }, { transform: `perspective(800px) ${t0} rotateY(90deg)` }], { duration: 90, easing: 'ease-in' }).finished.catch(() => { }); if (!live()) return;
    back.remove(); w.classList.remove('down'); w.removeAttribute('aria-label');
    await k.animate([{ transform: `perspective(800px) ${t0} rotateY(-90deg)` }, { transform: `perspective(800px) ${t0} rotateY(0)`, offset: .6 }, { transform: 'none' }], { duration: 170, easing: 'ease-in' }).finished.catch(() => { }); if (!live()) return;
    w.classList.add('open'); w.classList.remove('leak'); SFX.play('smack'); if (A) SFX.play('slash'); if (S1) { SFX.play('boom'); SFX.play('heroS'); } T.buzz(S1 ? [40, 30, 60] : A ? 24 : 12); shake(S1 ? 14 : A ? 7 : 3);
    k.animate([{ filter: `brightness(${S1 ? 3.2 : 2})` }, { filter: 'none' }], S1 ? 380 : 220);
    fx(() => { T.ring(p.x, p.y, p.w * (S1 ? 5 : A ? 3 : 2), C[0], .4); T.burst(p.x, p.y, S1 ? 80 : A ? 28 : 10, S1 ? 760 : A ? 480 : 300, 90, p.w * .4, C); if (S1) T.shards(p.x, p.y, -1.57, 40, 900, GC); if (A || S1) { T.slash(p.x, p.y, -.7, p.w * 3, C[1]); T.slash(p.x, p.y, .7, p.w * 3, C[1]); } });
    if (S1) await sleep(fast ? 160 : 320); if (!--left && live()) end();
  };
  const end = () => { box.classList.remove('packed'); el.removeEventListener('click', any, true); rno.style.display = ''; go.textContent = '영입하기'; go.disabled = true; done(); };
  const next = o => { o = o && !o.up && !o.q ? o : cs.find(x => !x.up && !x.q); if (!o) return; o.q = 1; line = line.then(() => open(o)); }; // 빨리 눌러도 한 장씩 차례로
  const any = e => { if (e.target.closest('header,.btab,#ov')) return; e.stopPropagation(); e.preventDefault(); if (!ready) { skip(); return; } if (e.target.closest('.rgo')) { fast = true; go.disabled = true; cs.forEach(next); } else next(cs.find(o => o.w.contains(e.target))); };
  el.addEventListener('click', any, true);
  // 팩: 떨어져 꽂히고, 부풀고, 터지며 카드가 제자리로 날아감
  const m = mid(box), pw = Math.min(150, innerHeight * .3 / 1.79), cx = m.x, cy = cs.reduce((a, o) => a + mid(o.k).y, 0) / cs.length + (innerWidth < 821 ? 22 : 0), pk = document.createElement('div'); let gone = false;
  pk.className = 'ropk'; pk.style.cssText = `width:${pw}px;height:${pw * 1.79}px;margin:${-pw * .895}px 0 0 ${-pw / 2}px;background-image:url(${BG['pack_' + f] || ''})`; pk.innerHTML = packLabel(f); document.body.append(pk); cs.forEach(o => { o.k.style.visibility = 'hidden'; });
  const at = (y, s = '1', r = 0) => ({ transform: `translate(${cx}px,${y}px) rotate(${r}deg) scale(${s})` }), go2 = (kf, ms, ease = 'linear') => gone ? null : pk.animate(kf, { duration: ms, easing: ease, fill: 'forwards' }).finished.catch(() => { });
  const skip = () => { if (gone) return; gone = true; pk.getAnimations().forEach(a => a.finish()); };
  (async () => {
    SFX.play('whoosh'); await go2([at(-pw), at(cy, '1', -4)], 220, 'cubic-bezier(.6,0,.9,.5)'); if (!live()) return pk.remove(); SFX.play('thud'); T.buzz(16);
    await go2([at(cy, '1.12 .88'), at(cy, '.96 1.05'), at(cy, '1')], 150); await go2([at(cy, '1', -2), at(cy, '1.04', 3), at(cy, '1.08', -3), at(cy, '1.12', 2)], 200); pk.remove(); if (!live()) return;
    SFX.play('boom'); SFX.play('riffle', 4); T.buzz([20, 20, 30]); fx(() => { T.ring(cx, cy, pw * 3, GC[1], .35); T.burst(cx, cy, 44, 640, 120, 40, GC); T.shards(cx, cy, -1.57, 30, 860, GC); });
    cs.forEach(o => { const p = mid(o.k); o.k.style.visibility = ''; o.k.animate([{ transform: `translate(${cx - p.x}px,${cy - p.y}px) scale(.5) rotate(${(o.i - 1) * 12}deg)` }, { transform: 'translate(0,-12px) scale(1.06)', offset: .8 }, { transform: 'none' }], { duration: gone ? 1 : 260 + o.i * 60, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.then(() => { if (live()) SFX.play('flick'); }, () => { }); });
    await sleep(gone ? 0 : 300); ready = true;
  })();
}

// ── 카드 지급 ── 뒷면으로 흩어진 카드를 쓸어 모아 → 두 번 섞고 → 상대와 나에게 번갈아 한 장씩. 매 판 나오고, 끝나면 아무것도 남지 않음
// 넘기기: 한 번 누르면 안내만 뜨고, 이어서 한 번 더 눌러야 넘어감(실수로 사라지지 않게)
/** 손패를 나눠 줌. 나누는 동안 내 손패 카드는 dealSet 값 -1(자리만 차지하고 안 보임) */
async function dealShow(g, quick) { // quick: 섞는 장면 없이 나눠 주기만(튜토리얼)
  const N = 26, z = POR.matches ? 74 : 92, h = z * 1.4, W = innerWidth, H = innerHeight, cx = W / 2, cy = H * (POR.matches ? .4 : .42), rnd = (a, b) => a + Math.random() * (b - a);
  const mine = handList(), foeN = S.players[AI].hand.length, box = document.createElement('div'); box.className = 'dlx'; box.innerHTML = '<i class="dlv"></i>'; let skip = false, wake = null, armed = 0;
  mine.forEach(u => dealSet.set(u.uid, -1)); render(); $('ophand').classList.add('dlh'); document.body.appendChild(box);
  const live = () => !skip && g === gen, nap = ms => live() ? new Promise(r => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; }) : Promise.resolve();
  const tap = e => { // 버튼(나가기·설정)은 그대로 눌림
    if (g !== gen || e.target.closest('button,#sndp')) return; e.stopPropagation(); e.preventDefault(); if (performance.now() < armed) { skip = true; wake?.(); return; }
    armed = performance.now() + 1600; box.querySelector('.dls')?.remove(); const s = document.createElement('b'); s.className = 'dls'; s.textContent = '한 번 더 누르면 넘어가요'; box.appendChild(s); s.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 1600, fill: 'forwards' });
  }; addEventListener('click', tap, true);
  const css = o => `translate(${o.x - z / 2}px,${o.y - h / 2}px) rotate(${o.r || 0}deg) scale(${o.s ?? 1})`;
  /** 카드 하나를 o로 옮김. via: 가는 길에 들르는 곳 */
  const go = (c, o, ms, delay = 0, easing = 'cubic-bezier(.3,.7,.3,1)', via) => { const a = c.e.animate([{ transform: css(c) }, ...(via ? [{ transform: css(via), offset: .5 }] : []), { transform: css(o) }], { duration: ms, delay, easing, fill: 'both' }); Object.assign(c, { r: 0, s: 1 }, o); return a; };
  const pile = i => ({ x: cx - i * .3, y: cy - i * .55, r: 0 });
  const cs = Array.from({ length: N }, (_, i) => { const e = document.createElement('i'); e.className = 'dlc'; e.style.width = z + 'px'; box.appendChild(e); const a = i / N * 6.283 * 2.62 + rnd(-.3, .3), d = Math.sqrt((i + .6) / N); return { e, x: cx + Math.cos(a) * d * W * .43, y: cy + Math.sin(a) * d * H * .33, r: rnd(-170, 170) }; });
  try {
    if (quick) { cs.forEach((c, i) => { Object.assign(c, pile(i)); go(c, pile(i), 1); }); await nap(150); } else {
    // 1. 흩뿌려진 카드
    cs.forEach((c, i) => { const o = { x: c.x, y: c.y, r: c.r }; Object.assign(c, { x: cx + (c.x - cx) * .2, y: -h, r: c.r - 220, s: 1.3 }); go(c, o, 460, i * 17, 'cubic-bezier(.15,.8,.3,1)'); }); SFX.play('whoosh'); for (let i = 0; i < 6 && live(); i++) { await nap(95); if (live()) SFX.play('land'); } await nap(480); if (!live()) return;
    // 2. 쓸어 모으기: 빙 돌며 가운데로
    SFX.play('sweep'); cs.forEach((c, i) => { const a = Math.atan2(c.y - cy, c.x - cx) + .9, d = Math.hypot(c.x - cx, c.y - cy) * .6; go(c, pile(i), 470, i * 9, 'cubic-bezier(.5,0,.3,1)', { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: c.r * .4 }); }); await nap(700); if (!live()) return; thump(1);
    await nap(170);
    // 3. 섞기: 반으로 갈라 한 장씩 맞물림. 두 번째는 더 빠르게
    for (let k = 0; k < 2 && live(); k++) {
      const q = k ? .74 : 1, ord = cs.map((c, i) => ({ c, i })); ord.forEach(({ c, i }) => { const R = i >= N / 2, j = R ? i - N / 2 : i; go(c, { x: cx + (R ? 1 : -1) * z * .74, y: cy + 8 - j * 1.1, r: (R ? 1 : -1) * 11 }, 210 * q, 0, 'ease-out'); }); SFX.play('swap'); await nap(270 * q); if (!live()) return;
      const nx = []; for (let j = 0; j < N / 2; j++) nx.push(cs[j], cs[j + N / 2]);
      nx.forEach((c, i) => { const d = i % 2 ? 1 : -1; setTimeout(() => { c.e.style.zIndex = i; }, (i * 21 + 60) * q); go(c, pile(i), 190 * q, i * 21 * q, 'ease-in', { x: cx + d * z * .5, y: cy - h * .3 - i * .55, r: d * 7 }); });
      for (let i = 0; i < N / 2 && live(); i++) { SFX.play('riffle', i); await nap(42 * q); } cs.splice(0, N, ...nx); await nap(170 * q); if (!live()) return; thump(k ? 1.5 : .8); await nap(k ? 260 : 110);
    }
    }
    // 4. 나누기: 상대 → 나 → 상대 …
    box.classList.add('go'); const fo = POR.matches ? null : [...$('ophand').children], ft = i => rcOf(fo?.[i] || opHandEl()); let top = N - 1; const take = () => { let c = cs[top--]; if (c) return c; const e = document.createElement('i'); e.className = 'dlc'; e.style.width = z + 'px'; box.appendChild(e); return { e, ...pile(0) }; };
    for (let i = 0; i < Math.max(mine.length, foeN) && live(); i++) {
      if (i < foeN) { const c = take(), t = ft(i); c.e.style.zIndex = 60 + i; SFX.play('flick'); go(c, { x: t.left + t.width / 2, y: t.top + t.height / 2, r: rnd(-30, 30) - 360, s: Math.max(.24, Math.min(.5, t.width / z)) }, 270, 0, 'cubic-bezier(.2,.6,.4,1)').onfinish = () => { c.e.remove(); if (fo?.[i]) fo[i].classList.add('on'); }; await nap(95); if (!live()) return; }
      const u = mine[i], k = u && document.querySelector(`#hand .card[data-uid="${u.uid}"]`); if (!k) continue;
      const c = take(), b = rcOf(k), sz = k.offsetWidth / z, big = u.card.tier === 'S', to = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: 0, s: sz }; c.e.style.zIndex = 90 + i; SFX.play('flick');
      if (big) { const S2 = POR.matches ? 2 : 1.7, dx = Math.max(k.offsetWidth * S2 / 2 + 8 - to.x, Math.min(0, W - k.offsetWidth * S2 / 2 - 8 - to.x)), up = k.offsetHeight * (POR.matches ? 1.15 : .75); go(c, { x: to.x + dx, y: to.y - up, r: 360, s: sz * S2 }, 330, 0, 'ease-out'); await nap(320); if (!live()) return;
        c.e.animate([{ transform: css(c) }, { transform: css(c) + ' scaleX(0)' }], { duration: 110, fill: 'forwards' }).onfinish = () => c.e.remove(); await nap(110); if (!live()) return; dealSet.delete(u.uid); k.style.visibility = ''; k.style.zIndex = 30; SFX.play('pick');
        k.animate([{ transform: `translate(${dx}px,${-up}px) scale(0,${S2})` }, { transform: `translate(${dx}px,${-up}px) scale(${S2})`, offset: .17 }, { transform: `translate(${dx}px,${-up - 8}px) scale(${S2 * 1.04})`, offset: .72, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: 'none' }], { duration: 640 }).onfinish = () => { k.style.zIndex = ''; }; await nap(630); if (g !== gen) return; if (k.isConnected) sLand(k, u.card); await nap(300);
      } else { go(c, to, 250, 0, 'cubic-bezier(.25,.6,.5,1)', { x: cx + (to.x - cx) * .55, y: cy + (to.y - cy) * .5 - 24, r: rnd(150, 210), s: 1 }).onfinish = () => { if (g !== gen) return; c.e.remove(); if (!k.isConnected) return; dealSet.delete(u.uid); k.style.visibility = ''; k.animate([{ transform: 'scaleX(0) translateY(-6px)' }, { transform: 'scaleX(1.06) translateY(-3px)', offset: .7 }, { transform: 'none' }], { duration: 150, easing: 'ease-out' }); landFx(k); if (u.card.tier === 'A') aName(k, u.card); }; await nap(u.card.tier === 'A' ? 190 : 115); }
    }
    await nap(330); if (!live()) return;
    // 5. 남은 더미는 양쪽 덱으로
    SFX.play('sweep'); for (let i = 0; i <= top; i++) { const t = rcOf(deckEl(i % 2 ? ME : AI)); go(cs[i], { x: t.left + t.width / 2, y: t.top + t.height / 2, r: i % 2 ? 40 : -40, s: .3 }, 300, i * 10, 'ease-in'); cs[i].e.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 300, delay: i * 10, fill: 'forwards' }); } await nap(420);
  } finally { removeEventListener('click', tap, true); box.remove(); $('ophand').classList.remove('dlh'); }
  function thump(p) { SFX.play('smack'); FEEL.tap(cx, cy, p); const e = document.createElement('i'); e.className = 'landfx'; e.style.left = cx + 'px'; e.style.top = cy + h * .45 + 'px'; box.appendChild(e); cs.forEach((c, i) => c.e.animate([{ translate: '0 0' }, { translate: `0 ${5 * p}px`, offset: .3 }, { translate: '0 0' }], 130)); try { navigator.vibrate?.(12); } catch (_) { } }
}

// 군웅 야수: 진형 칸 밖, 필드 바로 옆에 서 있음(폰=칸 오른쪽, PC=각자 후열 뒤). 규칙은 엔진의 beastsOf 그대로이고 여기서는 보여 주기만 함.
// 그림은 판을 다시 그려도 지우지 않고 이어 쓰므로, 바뀐 야수만 뛰어 들어오거나 달아남
const BST = (() => {
  const SIZE = { beast_elephant: 1, beast_tiger: .84, beast_snake: .8 }, RAT = { beast_elephant: 96 / 104, beast_tiger: 58 / 62, beast_snake: 93 / 88 }, live = [new Map(), new Map()]; let key = null, still = false, last = 0; // still: 수를 두는 연출 중이라 야수는 그대로 서 있음, last: 마지막 등장·퇴장이 끝나는 시각
  const calm = () => !FEEL.on || matchMedia('(prefers-reduced-motion:reduce)').matches, K = v => (calm() ? 0 : v), away = p => (POR.matches || p === ME ? 1 : -1); // 바깥쪽 방향
  const box = p => { let b = $('bst' + p); if (!b) { b = document.createElement('div'); b.id = 'bst' + p; b.className = 'bst'; $('board').appendChild(b); } return b; };
  const kin = p => mates(S.players[p]).filter(u => NAMAN.includes(u.card.name));
  /** 야수가 설 자리: 줄 이름 바깥쪽 ~ 판 끝 */
  function place(p) {
    const cs = [...document.querySelectorAll(`#grid .cell.${p === ME ? 'me' : 'ai'}`)]; if (!cs.length) return null;
    const b = $('board').getBoundingClientRect(), r = cs.map(c => c.getBoundingClientRect()), top = Math.min(...r.map(x => x.top)), bot = Math.max(...r.map(x => x.bottom)), out = away(p) > 0;
    const gh = POR.matches ? document.querySelector(`#grid .gh.${p === ME ? 'me' : 'ai'}`) : null, e = out ? Math.max(...r.map(x => x.right), gh ? gh.getBoundingClientRect().right - 2 : 0) : Math.min(...r.map(x => x.left)), room = out ? b.right - e : e - b.left;
    const w = POR.matches ? Math.min(room - 3, r[0].width) : Math.min(room - 30, r[0].width * 1.1, 136), x = out ? e + (POR.matches ? (room - w) / 2 : 16) : e - 16 - w; return { x: x - b.left, y: top - b.top, w, h: bot - top, off: room + 8 };
  }
  function want(p) {
    const P = S.players[p], bs = beastsOf(P), id = L => { let s = 0; return L.map(b => [b.summon ? 's' + s++ : b.id, b]); }, now = id(bs), nx = pvInfo?.beast ? id(pvInfo.beast[p]) : null, L = now.map(([k, b]) => { const n = nx && nx.find(x => x[0] === k); return { k, id: b.id, name: b.name, v: nx ? (n ? n[1].power : -b.power) : b.power, st: nx && !n ? 'go' : '' }; });
    if (nx) for (const [k, b] of nx) if (!now.some(x => x[0] === k)) L.push({ k, id: b.id, name: b.name, v: b.power, st: 'co' });
    const n = namanN(P); if (n === 1 && !L.some(x => !x.k.startsWith('s'))) L.push({ k: 'half', id: 'beast_elephant', name: '야수', v: 0, st: 'sh' }); return L;
  }
  const pic = id => (IMG[id] ? `<i style="background-image:url(${IMG[id]})"></i>` : `<i><svg viewBox="0 0 100 90">${BART[id] || ''}</svg></i>`);
  /** render()가 끝날 때마다 부름 */
  function sync() {
    if (!S || !S.grid) return; const k = gen + ''; if (k !== key) { key = k; for (const m of live) { m.forEach(o => o.e.remove()); m.clear(); } still = false; }
    if (still && busy) return; still = false;
    for (const p of [0, 1]) {
      const a = place(p), m = live[p]; if (!a) continue; const b = box(p), W = want(p); b.classList.toggle('fl', away(p) > 0); const gone = [...m].filter(([k, o]) => !o.out && !W.some(w => w.k === k));
      for (const [k, o] of gone) if (!W.some(w => w.k === k)) { if (o.st) { o.e.remove(); m.delete(k); } else { flee(p, k, o, a); last = performance.now() + K(900); } }
      const hs = W.map(w => a.w * SIZE[w.id] * RAT[w.id] + (POR.matches ? 17 : 26)), sum = hs.reduce((x, y) => x + y, 0), gap = W.length > 1 ? Math.min(POR.matches ? 8 : 12, (a.h - sum) / (W.length - 1)) : 0; let y = a.y + Math.max(0, (a.h - sum - gap * (W.length - 1)) / 2), late = 0; // 자리가 모자라면 겹쳐 섬
      W.forEach((w, i) => {
        let o = m.get(w.k); const was = o?.st; if (!o) { const e = document.createElement('div'); e.innerHTML = `${pic(w.id)}<b></b>`; o = { e }; m.set(w.k, o); b.appendChild(e); }
        const e = o.e, pw = a.w * SIZE[w.id]; o.d = w; e.className = 'bt ' + w.st + (e.classList.contains('lk') ? ' lk' : ''); Object.assign(e.style, { left: a.x + (a.w - pw) / 2 + 'px', top: y + 'px', width: pw + 'px' }); e.style.setProperty('--r', RAT[w.id]); y += hs[i] + gap;
        const t = w.st === 'sh' ? '1/2' : sgn(w.v), n = e.lastChild; if (n.textContent !== t) { if (n.textContent && !w.st && !was && !calm()) n.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 320, easing: 'steps(6)' }); n.textContent = t; }
        e.dataset.tt = w.st === 'sh' ? '야수' : `${w.name} · 전력 ${Math.abs(w.v)}`; e.dataset.ds = w.st === 'sh' ? '남만 장수(맹획·축융·타사대왕·올돌골)가 2명 모이면 야수가 나타나요.' : w.k[0] === 's' ? '맹획이 부른 야수예요. 이번 라운드 동안 합계에 더해져요.' : '남만 장수들이 부른 야수예요. 칸을 쓰지 않고 합계에 더해지며, 남만 장수가 쓰러지면 달아나요.';
        if (!w.st && was !== '') { const t0 = K(80) + late++ * K(420); enter(p, o, w, a, t0); last = Math.max(last, performance.now() + K(t0 + 1100)); }
        if (w.st === 'sh' && was !== 'sh' && !calm()) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: Math.max(0, last - performance.now()), fill: 'backwards' }); o.st = w.st;
      });
    }
  }
  const dust = (e, n, d) => { const h = e.offsetWidth; for (let i = 0; i < n; i++) { const q = document.createElement('u'), s = 3 + (i % 3); Object.assign(q.style, { width: s + 'px', height: s + 'px', left: h * (.2 + .6 * i / n) + 'px', top: h * +e.style.getPropertyValue('--r') - 4 + 'px' }); e.appendChild(q); q.animate([{ opacity: .9, transform: 'none' }, { opacity: 0, transform: `translate(${(i / (n - 1) - .5) * h * 1.1}px,${-6 - (i * 7) % 13}px)` }], { duration: d, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => q.remove(); } };
  /** 뛰어 들어오기: 코끼리는 쿵쿵 걷고, 호랑이는 크게 한 번 뛰고, 독사는 구불구불 기어 옴 */
  function enter(p, o, w, a, wait) {
    const e = o.e, i = e.firstChild, big = w.id === 'beast_elephant', T = big ? 760 : w.id === 'beast_tiger' ? 480 : 700, D = a.off * away(p), f = away(p) > 0 ? -1 : 1, sx = `scaleX(${f}) `, g = gen;
    if (calm()) { SFX.play('roar'); return e.animate([{ opacity: 0 }, { opacity: 1 }], 200); }
    e.animate([{ transform: `translateX(${D}px)` }, { transform: 'none' }], { duration: T, delay: wait, fill: 'backwards', easing: big ? 'linear' : 'cubic-bezier(.2,.6,.5,1)' });
    const hop = w.id === 'beast_tiger' ? [0, -.5, -.62, -.4, 0] : big ? [0, -.13, 0, -.13, 0, -.13, 0] : [0, -.08, .04, -.08, .04, -.05, 0], H = e.offsetWidth;
    i.animate(hop.map((h, n) => ({ transform: `translateY(${h * H}px) ${sx}rotate(${h ? (n % 2 ? -6 : 5) : 0}deg)` })), { duration: T, delay: wait, fill: 'backwards' });
    const n = e.lastChild; n.animate([{ opacity: 0, transform: 'scale(2)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: wait + T + 60, fill: 'backwards', easing: 'steps(5)' });
    setTimeout(() => { if (g !== gen || !e.isConnected || o.out) return; SFX.play('roar'); i.animate([{ transform: `${sx}scale(1.22,.74)` }, { transform: `${sx}scale(.92,1.12)` }, { transform: sx }], { duration: 260 }); dust(e, big ? 9 : 6, 420); if (big) $('grid').animate([0, 4, -3, 2, 0].map(y => ({ transform: `translateY(${y}px)` })), 220); if (w.k[0] !== 's') link(p); }, wait + T);
  }
  /** 달아나기: 깜짝 놀라 뒤돌아 화면 밖으로 */
  function flee(p, k, o, a) {
    const e = o.e, i = e.firstChild, f = away(p) > 0 ? -1 : 1; o.out = true; live[p].delete(k); e.classList.remove('lk'); e.lastChild.remove(); if (calm()) return e.animate([{ opacity: 1 }, { opacity: 0 }], 200).onfinish = () => e.remove();
    const H = e.offsetWidth; SFX.play('whoosh'); dust(e, 6, 380); i.animate([{ transform: `scaleX(${f})` }, { transform: `translateY(${-.2 * H}px) scaleX(${f})`, offset: .16 }, { transform: `scaleX(${f})`, offset: .3 }, { transform: `scaleX(${-f})`, offset: .31 }, ...[.42, .53, .65, .76, .88, 1].map((t, n) => ({ transform: `translateY(${n % 2 ? 0 : -.14 * H}px) scaleX(${-f}) rotate(${n % 2 ? 4 : -5}deg)`, offset: t }))], { duration: 900, fill: 'forwards' });
    e.animate([{ transform: 'none' }, { transform: 'none', offset: .31 }, { transform: `translateX(${(a.off + 10) * away(p)}px)` }], { duration: 900, fill: 'forwards', easing: 'ease-in' }).onfinish = () => e.remove(); setTimeout(() => e.remove(), 1100);
  }
  /** 남만 장수와 야수를 점선 빛으로 잇기(한 번 켜졌다 꺼짐) */
  function link(p) {
    const B = $('board'), b = B.getBoundingClientRect(), mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2 - b.left, r.top + r.height * .45 - b.top]; }, from = kin(p).map(u => document.querySelector(`#grid .card[data-uid="${u.uid}"]`)).filter(Boolean), to = [...live[p]].filter(([k, o]) => k[0] !== 's' && o.st !== 'co').map(([, o]) => o.e); if (!from.length || !to.length) return;
    B.querySelectorAll('.blk').forEach(x => x.remove()); const L = document.createElement('div'); L.className = 'blk'; const st = POR.matches ? 11 : 16;
    from.sort((p, q) => mid(p)[1] - mid(q)[1]); // 줄이 엉키지 않게 위에서부터 짝을 지음
    for (const [ci, c] of from.entries()) { const [x0, y0] = mid(c); for (const t of from.length < to.length ? to.filter((_, j) => j % from.length === ci) : [to[Math.min(to.length - 1, ci * to.length / from.length | 0)]]) { const [x1, y1] = mid(t), n = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / st | 0); for (let j = 1; j < n; j++) { const q = document.createElement('u'); q.style.cssText = `left:${x0 + (x1 - x0) * j / n | 0}px;top:${y0 + (y1 - y0) * j / n | 0}px;animation-delay:${j * 260 / n | 0}ms`; L.appendChild(q); } } const r = c.getBoundingClientRect(), f = document.createElement('s'); f.style.cssText = `left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px`; L.appendChild(f); }
    B.appendChild(L); to.forEach(e => { e.classList.remove('lk'); void e.offsetWidth; e.classList.add('lk'); }); setTimeout(() => { L.remove(); to.forEach(e => e.classList.remove('lk')); }, 1300);
  }
  document.addEventListener('pointerdown', e => { if (!S?.grid) return; const t = e.target.closest?.('.bt'), c = t ? null : e.target.closest?.('#grid .card[data-uid]'); if (t) return link(+t.parentNode.id.slice(3)); if (c) for (const p of [0, 1]) if (kin(p).some(u => u.uid === +c.dataset.uid)) link(p); }, true);
  addEventListener('resize', () => setTimeout(sync, 60));
  /** 수를 두는 연출(어두운 화면)이 끝날 때까지 등장·퇴장을 미룸 */
  const hold = () => { still = true; };
  /** 연출이 끝나 화면이 밝아졌음: 그동안의 변화를 보여 주고 끝날 때까지 기다림 */
  async function free() { if (!still) return; still = false; last = 0; sync(); const t = last - performance.now(); if (t > 0) await sleep(t); }
  return { sync, link, hold, free };
})();

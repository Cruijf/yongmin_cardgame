// 군웅 야수: 자기를 부른 남만 장수 카드에 비스듬히 겹쳐 있음(hug=품에 안김, guard=옆에서 지킴). 카드의 숫자·병종·이름은 가리지 않음. 규칙은 엔진의 beastsOf 그대로이고 여기서는 보여 주기만 함.
// 그림은 판을 다시 그려도 지우지 않고 이어 쓰므로, 바뀐 야수만 뛰어 들어오거나 달아남
const BST = (() => {
  const SIZE = { beast_elephant: 1, beast_tiger: .84, beast_snake: .8 }, RAT = { beast_elephant: 96 / 104, beast_tiger: 58 / 62, beast_snake: 93 / 88 }, live = [new Map(), new Map()], LIKE = { beast_elephant: ['맹획', '올돌골'], beast_tiger: ['축융'], beast_snake: ['타사대왕'] }; let mode = 'guard', key = null, still = false, last = 0; // still: 수를 두는 연출 중이라 야수는 그대로 서 있음, last: 마지막 등장·퇴장이 끝나는 시각
  const calm = () => !FEEL.on || matchMedia('(prefers-reduced-motion:reduce)').matches, K = v => (calm() ? 0 : v);
  const box = p => { let b = $('bst' + p); if (!b) { b = document.createElement('div'); b.id = 'bst' + p; b.className = 'bst'; $('board').appendChild(b); } return b; };
  const kin = p => mates(S.players[p]).filter(u => NAMAN.includes(u.card.name));
  /** 야수마다 함께 있을 장수를 정함: 있던 장수 → 어울리는 남만 장수 → 남은 남만 장수 → 아무 장수 */
  function hosts(p, W) {
    const K = kin(p), all = [...K, ...units(S.players[p]).filter(u => !K.includes(u)).sort((a, b) => b.power - a.power)], used = new Map(), n = u => used.get(u.uid) || 0, take = (w, u) => { w.at = u.uid; w.nth = n(u); used.set(u.uid, w.nth + 1); };
    for (const w of W) { const o = live[p].get(w.k), u = o && all.find(x => x.uid === o.at); if (u && !n(u)) take(w, u); }
    for (const w of W) if (w.at == null) { const u = K.find(x => !n(x) && LIKE[w.id].includes(x.card.name)); if (u) take(w, u); }
    for (const w of W) if (w.at == null && all.length) take(w, all.find(x => !n(x)) || all.reduce((a, x) => (n(x) < n(a) ? x : a)));
  }
  /** 카드 위의 자리. 옆 칸이 빈 쪽으로 몸을 내밀고, 발은 그림 칸 아래끝(대응 꼬리표가 있으면 그 위)에 맞춤 */
  function place(p, w) {
    const c = [...document.querySelectorAll(`#grid .cell.${p === ME ? 'me' : 'ai'}`)].find(x => x.querySelector(`.card[data-uid="${w.at}"]`)); if (!c) return null;
    const b = $('board').getBoundingClientRect(), q = c.getBoundingClientRect(), k = +c.dataset.k, row = k / 3 | 0, col = k % 3, P = S.players[p], full = (r, i) => ROWS[r] && i >= 0 && i < 3 && P.board[ROWS[r]].some(u => u.col === i);
    const f = p === ME ? 1 : -1, near = POR.matches ? { 1: full(row, col + 1), [-1]: full(row, col - 1) } : { 1: full(row + f, col), [-1]: full(row - f, col) }, pref = POR.matches ? 1 : p === ME ? -1 : 1; // PC에서는 적을 보는 쪽이 먼저
    let sd = near[pref] && !near[-pref] ? -pref : pref; if (w.nth % 2) sd = -sd;
    const hug = mode === 'hug' || w.st === 'sh', rx = units(P).some(u => u.uid === w.at && reactOf(S, p, u)), pw = q.width * (hug ? (rx ? .56 : .64) : .98) * SIZE[w.id], ph = pw * RAT[w.id], cx = hug ? .71 : near[sd] || (POR.matches && col + sd < 0) ? .78 : .9, foot = rx ? .61 : .715, x = q.left + q.width * (sd > 0 ? cx : 1 - cx) - pw / 2 - b.left;
    return { x, y: q.top + q.height * foot - ph - b.top - (w.nth >> 1) * ph * .5, w: pw, h: ph, sd, off: p === ME || POR.matches ? b.right - q.left + 10 : -(q.right - b.left + 10), card: c.firstElementChild };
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
      const m = live[p], b = box(p), W = want(p); hosts(p, W); let late = 0;
      for (const [k, o] of [...m]) if (!W.some(w => w.k === k)) { if (o.st) { o.e.remove(); m.delete(k); } else { flee(p, k, o); last = performance.now() + K(900); } }
      for (const w of W) {
        const a = w.at == null ? null : place(p, w); let o = m.get(w.k); if (!a) { if (o) { o.e.remove(); m.delete(w.k); } continue; }
        const was = o?.st, old = o?.a, moved = old && (o.at !== w.at || old.sd !== a.sd); if (!o) { const e = document.createElement('div'); e.innerHTML = `${pic(w.id)}<b></b>`; o = { e }; m.set(w.k, o); b.appendChild(e); }
        const e = o.e; Object.assign(o, { d: w, a, at: w.at }); e.className = `bt ${mode} ${w.st}` + (e.classList.contains('lk') ? ' lk' : ''); Object.assign(e.style, { left: a.x + 'px', top: a.y + 'px', width: a.w + 'px' }); e.style.setProperty('--r', RAT[w.id]); e.style.setProperty('--f', face(a)); e.style.setProperty('--t', tilt(a) + 'deg');
        const t = w.st === 'sh' ? '1/2' : sgn(w.v), n = e.lastChild; if (n.textContent !== t) { if (n.textContent && !w.st && !was && !calm()) n.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 320, easing: 'steps(6)' }); n.textContent = t; }
        if (!w.st && was !== '') { const t0 = K(80) + late++ * K(420); enter(p, o, w, a, t0); last = Math.max(last, performance.now() + K(t0 + 1250)); }
        else if (moved && !w.st && !calm()) { const x = old.x - a.x, y = old.y - a.y; e.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${y / 2 - a.h * .6}px)` }, { transform: 'none' }], 420); last = Math.max(last, performance.now() + 420); } // 곁에 있던 장수가 쓰러지면 다른 남만 장수에게 뜀
        if (w.st === 'sh' && was !== 'sh' && !calm()) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: Math.max(0, last - performance.now()), fill: 'backwards' }); o.st = w.st;
      }
    }
  }
  /** 안기면 장수를 보고, 지키면 바깥을 봄 */
  const face = a => (mode === 'hug' ? -a.sd : a.sd), tilt = a => (mode === 'hug' ? -8 : 9) * a.sd;
  const dust = (e, n, d) => { const h = e.offsetWidth; for (let i = 0; i < n; i++) { const q = document.createElement('u'), s = 3 + (i % 3); Object.assign(q.style, { width: s + 'px', height: s + 'px', left: h * (.2 + .6 * i / n) + 'px', top: h * +e.style.getPropertyValue('--r') - 4 + 'px' }); e.appendChild(q); q.animate([{ opacity: .9, transform: 'none' }, { opacity: 0, transform: `translate(${(i / (n - 1) - .5) * h * 1.1}px,${-6 - (i * 7) % 13}px)` }], { duration: d, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => q.remove(); } };
  /** 뛰어 들어오기: 코끼리는 쿵쿵, 호랑이는 성큼, 독사는 구불구불 카드 앞까지 와서 안기거나(hug) 막아섬(guard) */
  function enter(p, o, w, a, wait) {
    const e = o.e, i = e.firstChild, big = w.id === 'beast_elephant', T = big ? 720 : w.id === 'beast_tiger' ? 520 : 660, J = 300, D = a.off, run = D > 0 ? -1 : 1, H = a.w, g = gen, rest = `scaleX(${face(a)}) rotate(${tilt(a) * face(a)}deg)`, hug = mode === 'hug', dn = a.h * .42; // 달리는 동안은 카드 발치에 있음
    if (calm()) { SFX.play('roar'); return e.animate([{ opacity: 0 }, { opacity: 1 }], 200); }
    const near = hug ? H * .75 * Math.sign(D) : 0;
    e.animate([{ transform: `translate(${D}px,${dn}px)`, easing: big ? 'linear' : 'cubic-bezier(.3,.5,.6,1)' }, { transform: `translate(${near}px,${dn}px)`, offset: T / (T + J), easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: `translate(${near * .4}px,${-a.h * (hug ? .5 : .22)}px)`, offset: (T + J * .55) / (T + J), easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'none' }], { duration: T + J, delay: wait, fill: 'backwards' });
    const N = big ? 6 : 5, st = []; for (let n = 0; n <= N; n++) st.push({ transform: `translateY(${n % 2 ? -.14 * H : 0}px) scaleX(${run}) rotate(${n % 2 ? -6 : 5}deg)`, offset: n / N * T / (T + J) });
    i.animate([...st, { transform: `scaleX(${run}) rotate(-14deg) scale(1.08,.96)`, offset: (T + J * .5) / (T + J) }, { transform: `scaleX(${face(a)}) rotate(-10deg)`, offset: (T + J * .5) / (T + J) }, { transform: rest }], { duration: T + J, delay: wait, fill: 'backwards' });
    const n = e.lastChild; n.animate([{ opacity: 0, transform: 'scale(2)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: wait + T + J + 80, fill: 'backwards', easing: 'steps(5)' });
    setTimeout(() => { if (g !== gen || !e.isConnected || o.out) return; SFX.play('roar'); const c = elOf(o.at);
      i.animate([{ transform: `${rest} scale(1.2,.76)` }, { transform: `${rest} scale(.93,1.1)` }, { transform: rest }], { duration: 280 });
      if (hug) { c?.animate([{ transform: 'none' }, { transform: `translateX(${-a.sd * H * .07}px) rotate(${-a.sd * 4}deg)` }, { transform: `rotate(${a.sd * 2}deg)` }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); hearts(e, a); }
      else { dust(e, big ? 9 : 6, 420); c?.animate([{ transform: 'none' }, { transform: 'translateY(4px) scale(.96)' }, { transform: 'none' }], 240); ring(a); }
    }, wait + T + J);
  }
  /** 안긴 순간 떠오르는 도트 하트 셋 */
  const hearts = (e, a) => { for (let i = 0; i < 3; i++) { const q = document.createElement('em'), z = Math.max(2, Math.round(a.w / 26)); q.style.cssText = `left:${a.w * (.2 + .28 * i)}px;top:${a.h * (.1 + (i % 2) * .12)}px;--z:${z}px`; e.appendChild(q); q.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'translateY(-6px) scale(1.15)', offset: .25 }, { opacity: 1, transform: `translateY(${-a.h * .35}px)`, offset: .75 }, { opacity: 0, transform: `translateY(${-a.h * .5}px)` }], { duration: 850, delay: i * 110, fill: 'backwards', easing: 'steps(14)' }).onfinish = () => q.remove(); } };
  /** 막아선 순간 카드 둘레에 한 번 번쩍이는 금빛 테 */
  const ring = a => { const r = a.card.getBoundingClientRect(), b = $('board').getBoundingClientRect(), f = document.createElement('s'); f.className = 'bring'; f.style.cssText = `left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px`; $('board').appendChild(f); f.animate([{ opacity: 1, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1.05)', offset: .4 }, { opacity: 0, transform: 'scale(1.12)' }], { duration: 520, easing: 'steps(9)' }).onfinish = () => f.remove(); };
  /** 달아나기: 깜짝 놀라 카드에서 뛰어내려 뒤돌아 화면 밖으로 */
  function flee(p, k, o) {
    const e = o.e, i = e.firstChild, a = o.a, f = face(a), run = a.off > 0 ? 1 : -1, H = a.w; o.out = true; live[p].delete(k); e.classList.remove('lk'); e.lastChild.remove(); if (calm()) return e.animate([{ opacity: 1 }, { opacity: 0 }], 200).onfinish = () => e.remove();
    SFX.play('whoosh'); dust(e, 6, 380); i.animate([{ transform: `scaleX(${f})` }, { transform: `translateY(${-.2 * H}px) scaleX(${f})`, offset: .16 }, { transform: `scaleX(${f})`, offset: .3 }, { transform: `scaleX(${run})`, offset: .31 }, ...[.42, .53, .65, .76, .88, 1].map((t, n) => ({ transform: `translateY(${n % 2 ? 0 : -.14 * H}px) scaleX(${run}) rotate(${n % 2 ? 4 : -5}deg)`, offset: t }))], { duration: 900, fill: 'forwards' });
    e.animate([{ transform: 'none' }, { transform: `translateY(${a.h * .3}px)`, offset: .31 }, { transform: `translate(${a.off * 1.2}px,${a.h * .3}px)` }], { duration: 900, fill: 'forwards', easing: 'ease-in' }).onfinish = () => e.remove(); setTimeout(() => e.remove(), 1100);
  }
  /** 라운드가 끝나 카드를 치우기 전에 모두 돌아감 */
  function leave() { for (const p of [0, 1]) for (const [k, o] of [...live[p]]) { if (o.st) { o.e.remove(); live[p].delete(k); } else flee(p, k, o); } still = true; }
  /** 남만 장수를 누르면 함께 야수를 부른 장수들과 야수가 한 번 반짝임 */
  function link(p) {
    const B = $('board'), b = B.getBoundingClientRect(), to = [...live[p]].filter(([k, o]) => k[0] !== 's' && o.st !== 'co').map(([, o]) => o.e), from = kin(p).map(u => elOf(u.uid)).filter(Boolean); if (!from.length || !to.length) return;
    B.querySelectorAll('.blk').forEach(x => x.remove()); const L = document.createElement('div'); L.className = 'blk';
    for (const c of from) { const r = c.getBoundingClientRect(), f = document.createElement('s'); f.style.cssText = `left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px`; L.appendChild(f); }
    B.appendChild(L); to.forEach(e => { e.classList.remove('lk'); void e.offsetWidth; e.classList.add('lk'); }); setTimeout(() => { L.remove(); to.forEach(e => e.classList.remove('lk')); }, 1300);
  }
  document.addEventListener('pointerdown', e => { if (!S?.grid) return; const c = e.target.closest?.('#grid .card[data-uid]'); if (c) for (const p of [0, 1]) if (kin(p).some(u => u.uid === +c.dataset.uid)) link(p); }, true);
  addEventListener('resize', () => setTimeout(sync, 60));
  /** 수를 두는 연출(어두운 화면)이 끝날 때까지 등장·퇴장을 미룸 */
  const hold = () => { still = true; };
  /** 연출이 끝나 화면이 밝아졌음: 그동안의 변화를 보여 주고 끝날 때까지 기다림 */
  async function free() { if (!still) return; still = false; last = 0; sync(); const t = last - performance.now(); if (t > 0) await sleep(t); }
  return { sync, link, hold, free, leave, set mode(v) { mode = v; key = null; } };
})();

// 군웅 야수: 자기를 부른 남만 장수의 카드 그림 속, 장수 등 뒤에 같은 도트로 그려 넣음(몸 일부가 카드 밖으로 나옴). 카드 그림 파일은 그대로. 규칙은 엔진의 beastsOf이고 여기서는 보여 주기만 함.
// 카드는 판을 다시 그릴 때마다 새로 생기므로 야수 그림(.bsl)을 새 카드로 옮겨 붙임. 바뀐 야수만 뛰어 들어오거나 달아남
const BST = (() => {
  // z: 도트 한 칸(카드 그림 330x462 기준), in: 카드 안으로 들어오는 폭(옆 칸이 비었을 때 / 찼을 때)
  const DEF = { beast_elephant: { z: 2, in: [116, 160], like: ['맹획', '올돌골'] }, beast_tiger: { z: 3, in: [118, 146], like: ['축융'] }, beast_snake: { z: 2, in: [112, 140], like: ['타사대왕'] } };
  const CW = 330, CH = 462, FOOT = 324, live = [new Map(), new Map()], pics = {}; let key = null, still = false, last = 0; // still: 수를 두는 연출 중, last: 마지막 등장·퇴장이 끝나는 시각
  const calm = () => !FEEL.on || matchMedia('(prefers-reduced-motion:reduce)').matches, K = v => (calm() ? 0 : v);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const kin = p => mates(S.players[p]).filter(u => NAMAN.includes(u.card.name));

  // ── 그림 ──
  const load = id => pics[id] ||= new Promise(r => { if (!IMG[id]) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = IMG[id]; });
  /** 야수 그림: 1도트 외곽선, 카드 그림과 같은 따뜻한 색조. 원래 오른쪽을 보므로 왼쪽에 설 때 뒤집음 */
  const beastPic = (im, z, sd) => {
    const w = im.width + 2, h = im.height + 2, [c, g] = cv(w, h); g.drawImage(im, 1, 1); const d = g.getImageData(0, 0, w, h), o = d.data, on = Uint8Array.from({ length: w * h }, (_, i) => o[i * 4 + 3] > 127);
    for (let i = 0; i < w * h; i++) { const x = i % w, k = i * 4; if (on[i]) { o[k] *= .93; o[k + 1] *= .87; o[k + 2] *= .79; o[k + 3] = 255; } else if ((x && on[i - 1]) || (x < w - 1 && on[i + 1]) || on[i - w] || on[i + w]) { o[k] = 34; o[k + 1] = 20; o[k + 2] = 12; o[k + 3] = 255; } else o[k + 3] = 0; }
    g.putImageData(d, 0, 0); const [q, f] = cv(w * z, h * z); if (sd < 0) { f.translate(w * z, 0); f.scale(-1, 1); } f.drawImage(c, 0, 0, w * z, h * z); return q;
  };
  /** 카드 id·야수·방향·폭마다 한 번만 만듦: 야수, 야수 위에 지는 장수 그림자, 맨 앞의 장수, 셋을 합친 그림(공격 연출의 카드용) */
  const sets = new Map(), setOf = (cid, id, sd, inn) => { const k = [cid, id, sd, inn].join(); if (!sets.has(k)) sets.set(k, make(cid, id, sd, inn)); return sets.get(k); };
  async function make(cid, id, sd, inn) {
    const [bi, po] = await Promise.all([load(id), load('cut_' + cid)]); if (!bi) return null; const b = beastPic(bi, DEF[id].z, sd), bx = sd > 0 ? CW - inn : inn - b.width, by = FOOT - b.height, r = { b: b.toDataURL(), bx, by, bw: b.width, bh: b.height }, [fl, f] = cv(CW, CH); f.drawImage(b, bx, by);
    if (po) { // 카드에 그려진 자리 그대로(tools/card_art.js와 같은 계산)
      const z = Math.max(1, Math.floor(Math.min(288 / po.width, 303 / po.height))), w = po.width * z, h = po.height * z, px = Math.round(CW / 2 - w / 2), py = FOOT - h, [s, q] = cv(b.width, b.height);
      q.drawImage(po, px - bx + sd * 8, py - by + 4, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(30,14,6,.5)'; q.fillRect(0, 0, b.width, b.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(b, 0, 0);
      f.drawImage(s, bx, by); f.drawImage(po, px, py, w, h); Object.assign(r, { s: s.toDataURL(), p: IMG['cut_' + cid], px, py, pw: w, ph: h });
    }
    r.flat = fl.toDataURL(); return r;
  }
  /** 전력 표시: 카드의 숫자와 같은 3x5 글꼴로 새긴 작은 패 */
  const plate = (t, st) => cmImg('bst|' + t + st, t.length * 8 + 5, 16, (r, box) => {
    const col = st === 'go' ? '#ff8a68' : st === 'sh' ? '#e6d5ae' : '#efffb8', w = t.length * 8 + 5; box(0, 0, w, 16, cmInk, 1); box(1, 1, w - 2, 14, '#b08a22', 1); box(2, 2, w - 4, 12, '#3a2408', 1);
    [...t].forEach((ch, i) => { const x = 3 + i * 8, G = ch === '+' ? '000010111010000' : ch === '-' ? '000000111000000' : ch === '/' ? '001001010100100' : CMDIGI[+ch]; [...G].forEach((b, j) => b === '1' && r(x + (j % 3) * 2, 3 + (j / 3 | 0) * 2, 2, 2, col)); });
  });

  // ── 자리 ──
  function want(p) {
    const P = S.players[p], bs = beastsOf(P), id = L => { let s = 0; return L.map(b => [b.summon ? 's' + s++ : b.id, b]); }, now = id(bs), nx = pvInfo?.beast ? id(pvInfo.beast[p]) : null, L = now.map(([k, b]) => { const n = nx && nx.find(x => x[0] === k); return { k, id: b.id, v: nx ? (n ? n[1].power : -b.power) : b.power, st: nx && !n ? 'go' : '' }; });
    if (nx) for (const [k, b] of nx) if (!now.some(x => x[0] === k)) L.push({ k, id: b.id, v: b.power, st: 'co' });
    if (namanN(P) === 1 && !L.some(x => !x.k.startsWith('s'))) L.push({ k: 'half', id: 'beast_elephant', v: 0, st: 'sh' }); return L;
  }
  /** 야수마다 함께 있을 장수를 정함: 있던 장수 → 어울리는 남만 장수 → 남은 남만 장수 → 아무 장수 */
  function hosts(p, W) {
    const kn = kin(p), all = [...kn, ...units(S.players[p]).filter(u => !kn.includes(u)).sort((a, b) => b.power - a.power)], used = new Map(), n = u => used.get(u.uid) || 0, take = (w, u) => { w.at = u.uid; w.cid = u.card.id; w.nth = n(u); used.set(u.uid, w.nth + 1); };
    for (const w of W) { const o = live[p].get(w.k), u = o && all.find(x => x.uid === o.at); if (u && !n(u)) take(w, u); }
    for (const w of W) if (w.at == null) { const u = kn.find(x => !n(x) && DEF[w.id].like.includes(x.card.name)); if (u) take(w, u); }
    for (const w of W) if (w.at == null && all.length) take(w, all.find(x => !n(x)) || all.reduce((a, x) => (n(x) < n(a) ? x : a)));
  }
  /** 옆 칸이 빈 쪽으로 몸을 내밀고, 두 쪽이 다 찼으면 장수 뒤로 더 숨음 */
  function place(p, w) {
    const c = elOf(w.at)?.parentNode; if (!c?.dataset.k) return null; const k = +c.dataset.k, row = k / 3 | 0, col = k % 3, P = S.players[p], full = (r, i) => ROWS[r] && P.board[ROWS[r]].some(u => u.col === i), f = p === ME ? 1 : -1;
    const near = POR.matches ? { 1: full(row, col + 1), [-1]: full(row, col - 1) } : { 1: full(row + f, col), [-1]: full(row - f, col) }, pref = POR.matches ? 1 : -f; let sd = near[pref] && !near[-pref] ? -pref : pref; if (w.nth % 2) sd = -sd; // PC에서는 적을 보는 쪽이 먼저
    return { sd, inn: DEF[w.id].in[near[sd] || (POR.matches && col + sd < 0) ? 1 : 0] };
  }
  const pc = v => v / CW * 100 + '%', py = v => v / CH * 100 + '%';
  /** 야수 그림을 카드에 끼움(숫자·병종·이름 띠보다 아래) */
  function dress(o, w, a, g) {
    const e = o.e, q = a.sd > 0 ? 1 : 0; e.className = 'bsl ' + w.st; e._flat = w.st === 'sh' || w.st === 'co' ? null : g.flat; const k = [w.cid, w.id, a.sd, a.inn].join();
    if (o.pk !== k) { o.pk = k; o.g = g; e.innerHTML = `<i style="left:${pc(g.bx)};top:${py(g.by)};width:${pc(g.bw)};height:${py(g.bh)}"><img src="${g.b}" alt=""></i>${g.p ? `<img class="s" src="${g.s}" alt="" style="left:${pc(g.bx)};top:${py(g.by)};width:${pc(g.bw)}"><img class="p" src="${g.p}" alt="" style="left:${pc(g.px)};top:${py(g.py)};width:${pc(g.pw)}">` : ''}<b></b>`; o.t = null; }
    const t = w.st === 'sh' ? '1/2' : sgn(w.v), b = e.lastChild, tg = units(S.players[o.p]).some(u => u.uid === w.at && reactOf(S, o.p, u)); if (o.t !== t + w.st) { const im = plate(t, w.st); b.replaceChildren(im); b.style.width = (t.length * 8 + 5) / (POR.matches ? 98 : 110) * 100 + '%'; if (o.t && !w.st && !calm()) im.animate([{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 300, easing: 'steps(6)' }); o.t = t + w.st; b.dataset.v = t; }
    b.style.left = q ? '100%' : '0'; b.style.top = py(tg ? 250 : 280);
  }
  const rectOf = o => { const r = o.e.firstChild?.getBoundingClientRect(); return r?.width ? r : o.r; };

  /** render()가 끝날 때마다 부름 */
  async function sync() {
    if (!S || !S.grid) return; const k = gen + ''; if (k !== key) { key = k; for (const m of live) { m.forEach(o => { o.e.remove(); o.gh?.remove(); }); m.clear(); } still = false; }
    const frozen = still && busy; if (!frozen) still = false; let late = 0;
    for (const p of [0, 1]) {
      const m = live[p];
      if (frozen) { for (const o of m.values()) { const c = elOf(o.at); if (c) put(c, o); else if (!o.gh && !o.st) o.gh = ghost(o); else if (o.st) o.e.remove(); } continue; } // 연출 중: 카드만 새로 생겼으면 옮겨 붙이고, 장수가 쓰러졌으면 그 자리에 서 있음
      const W = want(p); hosts(p, W);
      for (const [k, o] of [...m]) if (!W.some(w => w.k === k)) { m.delete(k); if (o.st) { o.e.remove(); o.gh?.remove(); } else { flee(o); last = performance.now() + K(900); } }
      for (const w of W) {
        const a = w.at == null ? null : place(p, w); let o = m.get(w.k); if (!a) { if (o) { o.e.remove(); o.gh?.remove(); m.delete(w.k); } continue; }
        const was = o?.st, from = o && (o.at !== w.at || o.sd !== a.sd) && !w.st && !was ? o.gh?.getBoundingClientRect() || rectOf(o) : null; if (!o) { o = { e: document.createElement('div'), p }; m.set(w.k, o); } Object.assign(o, { at: w.at, st: w.st, sd: a.sd, id: w.id });
        const arrive = !w.st && was !== '', t0 = arrive ? K(80) + late++ * K(420) : 0; if (arrive) last = Math.max(last, performance.now() + K(t0 + 1300)); else if (from) last = Math.max(last, performance.now() + K(480));
        const g = o.set = setOf(w.cid, w.id, a.sd, a.inn), run = v => { if (o.set !== g || !v || m.get(w.k) !== o) return; const c = elOf(w.at); if (!c) return; dress(o, w, a, v); put(c, o); o.gh?.remove(); o.gh = null; if (arrive) enter(o, w, a, t0); else if (from && !calm()) hopFrom(o, from); else if (w.st === 'sh' && was !== 'sh' && !calm()) o.e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: Math.max(0, last - performance.now()), fill: 'backwards' }); o.r = o.e.firstChild.getBoundingClientRect(); };
        if (g.v) run(g.v); else g.then(v => { g.v = v; run(v); });
      }
    }
  }
  const put = (c, o) => { if (o.e.parentNode !== c) { const cov = c.querySelector('.cov'); cov ? c.insertBefore(o.e, cov) : c.appendChild(o.e); } c.parentNode.classList.add('hasb'); };

  // ── 움직임 ──
  const box = () => { let b = $('bstfx'); if (!b) { b = document.createElement('div'); b.id = 'bstfx'; $('board').appendChild(b); } return b; };
  /** 카드 밖에 따로 서 있는 야수(장수가 쓰러졌거나 떠날 때) */
  const ghost = o => { const r = rectOf(o), b = $('board').getBoundingClientRect(), e = document.createElement('i'); if (!r || !o.g) return null; e.style.cssText = `left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px`; e.innerHTML = `<img src="${o.g.b}" alt="">`; box().appendChild(e); o.e.remove(); return e; };
  const dust = (r, n, d) => { const b = $('board').getBoundingClientRect(), h = r.width; for (let i = 0; i < n; i++) { const q = document.createElement('u'), s = 3 + (i % 3); q.style.cssText = `width:${s}px;height:${s}px;left:${r.left - b.left + h * (.2 + .6 * i / n)}px;top:${r.bottom - b.top - 4}px`; box().appendChild(q); q.animate([{ opacity: .9, transform: 'none' }, { opacity: 0, transform: `translate(${(i / (n - 1) - .5) * h * 1.1}px,${-6 - (i * 7) % 13}px)` }], { duration: d, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => q.remove(); } };
  const side = p => (p === ME || POR.matches ? 1 : -1); // 드나드는 쪽
  /** 뛰어 들어오기: 바깥에서 달려와 훌쩍 뛰어 장수 등 뒤로 들어가 섬 */
  function enter(o, w, a, wait) {
    const i = o.e.firstChild, im = i.firstChild, sh = o.e.querySelector('.s'), n = o.e.lastChild, c = o.e.parentNode, g = gen, big = w.id === 'beast_elephant', T = big ? 720 : w.id === 'beast_tiger' ? 520 : 660, J = 330, all = T + J;
    if (calm()) { SFX.play('roar'); return o.e.animate([{ opacity: 0 }, { opacity: 1 }], 200); }
    const r = i.getBoundingClientRect(), b = $('board').getBoundingClientRect(), D = side(o.p) > 0 ? b.right - r.left + 10 : -(r.right - b.left + 10), H = r.width, run = D > 0 ? -1 : 1, turn = run === a.sd ? 1 : -1, dn = r.height * .34, near = Math.sign(D) * H * .8;
    i.animate([{ transform: `translate(${D}px,${dn}px)`, easing: big ? 'linear' : 'cubic-bezier(.3,.5,.6,1)' }, { transform: `translate(${near}px,${dn}px)`, offset: T / all, easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: `translate(${near * .35}px,${-r.height * .42}px)`, offset: (T + J * .55) / all, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'none' }], { duration: all, delay: wait, fill: 'backwards' });
    const N = big ? 6 : 5, st = []; for (let k = 0; k <= N; k++) st.push({ transform: `translateY(${k % 2 ? -.12 * H : 0}px) scaleX(${turn}) rotate(${k % 2 ? -6 : 5}deg)`, offset: k / N * T / all });
    const mid = (T + J * .55) / all; im.animate([...st, { transform: `scaleX(${turn}) rotate(-12deg)`, offset: mid }, { transform: `rotate(${-8 * a.sd}deg)`, offset: mid }, { transform: 'none' }], { duration: all, delay: wait, fill: 'backwards' });
    sh?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: wait + all, fill: 'backwards' }); n.animate([{ opacity: 0, scale: 2 }, { opacity: 1, scale: 1 }], { duration: 220, delay: wait + all + 90, fill: 'backwards', easing: 'steps(5)' });
    setTimeout(() => { if (g !== gen || !o.e.isConnected) return; SFX.play('roar'); im.animate([{ transform: 'scale(1.12,.84)' }, { transform: 'scale(.96,1.06)' }, { transform: 'none' }], 280); dust(r, big ? 9 : 6, 420); (o.e.parentNode || c).animate([{ transform: 'none' }, { transform: `translate(${-a.sd * 3}px,3px) rotate(${-a.sd * 2.5}deg)` }, { transform: `rotate(${a.sd}deg)` }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); }, wait + all);
  }
  /** 곁에 있던 장수가 쓰러지면 다른 남만 장수에게 뜀 */
  const hopFrom = (o, f) => { const i = o.e.firstChild, r = i.getBoundingClientRect(), x = f.left - r.left, y = f.top - r.top; i.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${y / 2 - r.height * .6}px)` }, { transform: 'none' }], 440); };
  /** 달아나기: 깜짝 놀라 카드에서 뛰어나와 화면 밖으로 */
  function flee(o) {
    const e = o.gh || ghost(o); if (!e) return o.e.remove(); if (calm()) { e.animate([{ opacity: 1 }, { opacity: 0 }], 200).onfinish = () => e.remove(); return; }
    const r = e.getBoundingClientRect(), b = $('board').getBoundingClientRect(), D = side(o.p) > 0 ? b.right - r.left + 20 : -(r.right - b.left + 20), H = r.width, f = Math.sign(D) === o.sd ? 1 : -1; SFX.play('whoosh'); dust(r, 6, 380);
    e.firstChild.animate([{ transform: 'none' }, { transform: `translateY(${-.2 * H}px)`, offset: .16 }, { transform: 'none', offset: .3 }, { transform: `scaleX(${f})`, offset: .31 }, ...[.42, .53, .65, .76, .88, 1].map((t, n) => ({ transform: `translateY(${n % 2 ? 0 : -.12 * H}px) scaleX(${f}) rotate(${n % 2 ? 4 : -5}deg)`, offset: t }))], { duration: 900, fill: 'forwards' });
    e.animate([{ transform: 'none' }, { transform: `translateY(${r.height * .3}px)`, offset: .31 }, { transform: `translate(${D}px,${r.height * .3}px)` }], { duration: 900, fill: 'forwards', easing: 'ease-in' }); setTimeout(() => e.remove(), 950);
  }
  /** 남만 장수를 누르면 함께 야수를 부른 장수들이 한 번 반짝임 */
  function link(p) { if (![...live[p]].some(([k, o]) => k[0] !== 's' && o.st !== 'co')) return; for (const u of kin(p)) { const e = elOf(u.uid); if (!e) continue; e.classList.remove('blk'); void e.offsetWidth; e.classList.add('blk'); setTimeout(() => e.classList.remove('blk'), 1100); } }
  document.addEventListener('pointerdown', e => { if (!S?.grid) return; const c = e.target.closest?.('#grid .card[data-uid]'); if (c) for (const p of [0, 1]) if (kin(p).some(u => u.uid === +c.dataset.uid)) link(p); }, true);
  addEventListener('resize', () => setTimeout(sync, 60));
  /** 수를 두는 연출(어두운 화면)이 끝날 때까지 등장·퇴장을 미룸 */
  const hold = () => { still = true; for (const m of live) for (const o of m.values()) if (o.e.isConnected) o.r = rectOf(o); };
  /** 연출이 끝나 화면이 밝아졌음: 그동안의 변화를 보여 주고 끝날 때까지 기다림 */
  async function free() { if (!still) return; still = false; last = 0; sync(); const t = last - performance.now(); if (t > 0) await sleep(t); }
  /** 라운드가 끝나 카드를 치우기 전에 모두 돌아감 */
  function leave() { for (const m of live) { for (const o of m.values()) { if (o.st) { o.e.remove(); o.gh?.remove(); } else flee(o); } m.clear(); } still = true; }
  return { sync, link, hold, free, leave };
})();

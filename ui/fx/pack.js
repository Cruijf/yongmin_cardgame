// ── 장수팩 오픈 ── 팩 윗단을 옆으로 밀어 뜯음 → 카드 묶음이 솟아오름 → 크게 한 장씩 뒤집어 내리꽂고 아래 칸으로 보냄
// 마지막(금빛) 카드는 화면이 어두워지고 심장 소리 뒤에 열림. 등급은 뒤집기 전에 드러나지 않음. S급은 등장 연출(hero.js)
// 선택팩(mode 'pick')은 금빛 카드 없이 3장을 모두 본 뒤 1장을 고르고, 프리미엄('prem')은 금빛 카드 1장뿐
/** f: 진영, R: {god, mode, cards, res(새 장수인지), kit}, onPick(i): 선택팩에서 고른 카드. 모두 열면 화면 요소를 돌려줌(도중에 나가면 undefined) */
async function packShow(f, R, onPick) {
  const real = FEEL.kit, no = () => { }, T0 = FEEL.on && real.boot() ? real : { K: () => 0, ring: no, glow: no, burst: no, shards: no, slash: no, add: no, buzz: real.buzz }, rnd = real.rnd, PICK = R.mode === 'pick', PREM = R.mode === 'prem', GOLD = R.god || PREM, N = R.cards.length, SN = PICK ? N : N - 1, // SN: 아래 칸으로 가는 카드 수
    W = innerWidth, H = innerHeight, tall = H > W, K = () => CALM.matches ? 0 : T.K();
  // 자리는 처음 화면 크기(W×H) 기준으로 잡고, 도중에 화면이 바뀌면(폰 돌리기) 무대를 통째로 줄이거나 키워 가운데에 맞춤. 화면 위 조각(T)도 같은 자리로 옮겨 그림
  const V = { k: 1, x: 0, y: 0 }, X = x => V.x + x * V.k, Y = y => V.y + y * V.k;
  const T = { K: T0.K, buzz: T0.buzz, ring: (x, y, z, ...a) => T0.ring(X(x), Y(y), z * V.k, ...a), glow: (x, y, z, ...a) => T0.glow(X(x), Y(y), z * V.k, ...a), burst: (x, y, n, v, up = 0, r = 0, c) => T0.burst(X(x), Y(y), n, v * V.k, up * V.k, r * V.k, c), shards: (x, y, a, n, v, c) => T0.shards(X(x), Y(y), a, n, v * V.k, c), slash: (x, y, r, z, c) => T0.slash(X(x), Y(y), r, z * V.k, c), add: q => T0.add({ ...q, x: X(q.x), y: Y(q.y), vx: q.vx * V.k, vy: q.vy * V.k }) };
  const E = 'cubic-bezier(.2,.8,.3,1)', IN = 'cubic-bezier(.6,0,.9,.5)', BK = 'cubic-bezier(.3,1.6,.5,1)';
  const TC = { B: [[.88, .69, .47], [.6, .42, .25], [1, .9, .7]], A: [[.85, .92, 1], [1, 1, 1], [.55, .72, 1]], S: [[1, .82, .29], [1, .95, .7], [1, .55, .16]] };
  const box = document.createElement('div'); box.className = 'pko' + (GOLD ? ' god' : ''); box.innerHTML = '<div class="bg"></div><div class="dk"></div><div class="st"><div class="w"></div></div><i class="fl"></i>'; document.body.append(box); document.body.classList.add('pkon');
  const $w = box.querySelector('.w'), dk = box.querySelector('.dk'), fl = box.querySelector('.fl'), mk = (c, p = $w) => { const e = document.createElement('div'); e.className = c; p.append(e); return e; };
  const st = box.querySelector('.st'), fit = () => { if (!box.isConnected) return removeEventListener('resize', fit); V.k = Math.min(1.5, innerWidth / W, innerHeight / H); V.x = (innerWidth - W * V.k) / 2; V.y = (innerHeight - H * V.k) / 2; st.style.transform = V.k === 1 && !V.x && !V.y ? '' : `translate(${V.x}px,${V.y}px) scale(${V.k})`; };
  st.style.width = W + 'px'; st.style.height = H + 'px'; addEventListener('resize', fit);
  const live = () => box.isConnected, nap = ms => sleep(ms), dim = v => { dk.style.opacity = v; };
  const shake = n => { n *= K(); if (n < 1) return; const k = []; for (let i = 0; i < 7; i++) { const q = n * (1 - i / 7); k.push({ transform: `translate(${rnd(-q, q)}px,${rnd(-q, q)}px) rotate(${rnd(-q, q) * .03}deg)` }); } k.push({ transform: 'none' }); box.querySelector('.bg').animate(k, 380); $w.animate(k, 380); };
  const flash = (a, ms = 260) => fl.animate([{ opacity: a }, { opacity: 0 }], ms);

  // 움직이는 물체: 가운데 좌표와 크기를 기억하고, 새 자리로 옮김
  const obj = (el, w, h) => { el.style.width = w + 'px'; el.style.height = h + 'px'; const o = { el, w, h, x: W / 2, y: H / 2, s: 1, r: 0 }, css = () => `translate(${o.x - w / 2}px,${o.y - h / 2}px) rotate(${o.r}deg) scale(${o.s})`;
    o.set = to => { Object.assign(o, to); el.style.transform = css(); }; o.go = (to, ms, ease = E) => { const a = getComputedStyle(el).transform; o.an?.cancel(); o.set(to); o.an = el.animate([{ transform: a }, { transform: css() }], { duration: ms, easing: ease }); return o.an.finished.catch(() => { }); }; return o; };

  // ── 팩 ──
  const pw = Math.min(W * .6, 270, H * .5 / 1.79), ph = pw * 1.79, CUT = 7.4, img = `url(${BG['pack_' + (GOLD ? 'god' : f)]})`, P = obj(mk('pk'), pw, ph);
  const zz = [...Array(25)].map((_, i) => `${i / 24 * 100}% ${CUT + (i % 2 ? .75 : -.75)}%`), S0 = 15;
  P.el.style.setProperty('--zz', `polygon(${zz.join(',')},100% 101%,0 101%)`);
  P.el.innerHTML = `<div class="col"></div><div class="gap"></div><div class="bd" style="background-image:${img}">${packLabel(f, R.god, R.mode)}</div><div class="top" style="position:absolute;inset:0">${[...Array(S0)].map((_, i) => `<div class="sl" style="background-image:${img};transform-origin:${(i + .5) / S0 * 100}% ${CUT}%;clip-path:polygon(${i / S0 * 100}% 0,${(i + 1) / S0 * 100 + .4}% 0,${(i + 1) / S0 * 100 + .4}% ${CUT}%,${(i + .5) / S0 * 100}% ${CUT + .8}%,${i / S0 * 100}% ${CUT}%)"></div>`).join('')}</div>`;
  const pin = { x: W / 2, y: H * (tall ? .5 : .52) }; P.set({ ...pin, y: -ph, r: -8 }); const hint = mk('hint'), arr = mk('arr'); hint.innerHTML = '옆으로 밀어서 뜯기' + (R.kit ? `<small>${FAC[f]} 진영 첫 팩! 기본 장수 ${R.kit.length}명도 함께 들어왔어요</small>` : ''); hint.style.top = Math.min(H - 40, pin.y + ph / 2 + 18) + 'px'; arr.innerHTML = '<i></i><i></i><i></i>'; arr.style.transform = `translate(${W / 2 - 30}px,${pin.y - ph / 2 - 44}px)`; hint.style.opacity = arr.style.opacity = 0;
  await P.go({ ...pin, r: 0 }, 300, IN); if (!live()) return; SFX.play('thud'); T.buzz(18); shake(9); T.burst(pin.x, pin.y + ph / 2, 16, 260, 60, pw * .3, TC.B); P.go({ s: 1 }, 1); P.el.animate([{ scale: '1.1 .88' }, { scale: '.96 1.05' }, { scale: '1 1' }], { duration: 300, easing: 'ease-out' }); hint.style.opacity = arr.style.opacity = 1;

  // ── 뜯기 ── 손가락이 지나간 만큼 윗단이 벌어지고 빛이 샘. 절반 넘게 밀면 끝까지, 그냥 누르면 저절로 뜯김
  const sl = [...P.el.querySelectorAll('.sl')], gap = P.el.querySelector('.gap'), col = P.el.querySelector('.col'); let dir = 1, prog = 0, tick0 = 0;
  const tear = p => { prog = p; const n = p * S0; gap.style.transformOrigin = dir > 0 ? '0 50%' : '100% 50%'; gap.style.transform = `scaleX(${p})`; col.style.opacity = p * .75;
    sl.forEach((e, i) => { const k = dir > 0 ? i : S0 - 1 - i, t = Math.max(0, n - k); e.style.transform = t ? `translateY(${-Math.min(26, t * 3.4 + t * t * .35)}px) rotate(${-dir * Math.min(26, t * 3)}deg)` : ''; });
    const q = Math.floor(n); if (q > tick0) { tick0 = q; SFX.play('riffle', q); T.buzz(7); const x = P.x + dir * (p - .5) * pw, y = P.y - ph / 2 + ph * CUT / 100; T.shards(x, y, -1.57, 5, 420, [[1, .95, .7], [1, .8, .35]]); P.el.animate([{ rotate: `${dir * .9}deg` }, { rotate: '0deg' }], 90); } };
  await new Promise(res => { let id = null, x0 = 0, busy = false; const end = async ok => { if (busy) return; busy = true; const a = prog, t0 = performance.now(), d = ok ? 90 + 260 * (1 - a) : 160; for (let k = 0; k < 1;) { await new Promise(requestAnimationFrame); if (!live()) return; k = Math.min(1, (performance.now() - t0) / d); tear(ok ? a + (1 - a) * k : a * (1 - k)); } busy = false; tick0 = 0; if (ok) { box.onpointerdown = box.onpointermove = box.onpointerup = box.onpointercancel = null; res(); } };
    box.onpointerdown = e => { if (busy || id !== null) return; id = e.pointerId; x0 = e.clientX; try { box.setPointerCapture(id); } catch (_) { } SFX.play('pick'); };
    box.onpointermove = e => { if (busy || e.pointerId !== id) return; const d = (e.clientX - x0) / V.k; if (Math.abs(d) < 5) return; if (prog < .06) { dir = Math.sign(d); tick0 = Math.min(tick0, 1); } const p = Math.max(0, Math.min(1, d * dir / (pw * .85))); tear(p); hint.style.opacity = arr.style.opacity = 0; if (p >= 1) { id = null; end(true); } };
    box.onpointerup = box.onpointercancel = e => { if (e.pointerId !== id) return; id = null; const tapped = Math.abs(e.clientX - x0) < 8 && e.type === 'pointerup'; hint.style.opacity = arr.style.opacity = prog > .5 || tapped ? 0 : 1; end(prog > .5 || tapped); }; });
  if (!live()) return; hint.remove(); arr.remove();
  const mouth = () => ({ x: P.x, y: P.y - ph / 2 * P.s + ph * P.s * CUT / 100 });
  { const t = P.el.querySelector('.top'), m = mouth(); t.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dir * W * .7}px,${-H * .3}px) rotate(${dir * 260}deg)`, opacity: .9 }], { duration: 520, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'forwards' }); setTimeout(() => t.remove(), 540);
    SFX.play('boom'); SFX.play('shatter'); T.buzz([30, 20, 40]); shake(20); flash(.85, 340); T.ring(m.x, m.y, pw * 3, TC.S[1], .4); T.burst(m.x, m.y, 60, 780, 220, pw * .3, TC.S); T.shards(m.x, m.y, -1.57, 40, 1000, TC.S); col.style.opacity = 1; P.el.animate([{ scale: '1.16 .84' }, { scale: '.94 1.08' }, { scale: '1 1' }], { duration: 360, easing: 'ease-out' }); }
  if (R.god) { const g = mk('gt'); g.textContent = '갓팩!'; await nap(160); SFX.play('victory'); g.animate([{ transform: 'scale(4)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'ease-in' }); await nap(280); shake(18); T.burst(W / 2, H * .4, 70, 800, 120, 60, TC.S); await nap(1050); if (!live()) return; g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); setTimeout(() => g.remove(), 200); } else await nap(420);
  if (!live()) return;

  // ── 카드 ──
  const FY = SN ? (tall ? .35 : .37) : .43, base = Math.min(W * .58, 270, H * .45 / 1.4), ch = base * 1.4;
  const cards = R.cards.map((c, i) => { const el = mk('pc'), o = obj(el, base, ch); el.innerHTML = `${i === SN ? '<i class="halo"></i><i class="ray"></i>' : ''}<div><i class="bk"></i><div class="fr"></div><i class="wh"></i></div>`; const f = cardEl({ card: c, power: c.power }, ''); f.style.setProperty('--cw', base + 'px'); f.onmouseenter = f.onmouseleave = f.onclick = null; el.querySelector('.fr').append(f); el.style.visibility = 'hidden'; return Object.assign(o, { c, i, in: el.children[el.children.length - 1], wh: el.querySelector('.wh'), up: false }); });
  const hid = cards[SN], halo = hid?.el.querySelector('.halo'), ray = hid?.el.querySelector('.ray'), z = (o, v) => { o.el.style.zIndex = v; }; let nth = 0;
  const label = (o, below = true) => { o.nm?.remove(); if (!R.res[o.i]) return; const e = mk('nm'); e.innerHTML = '<b>새 장수!</b>'; e.style.zIndex = 30; e.style.fontSize = (o.w * o.s < 110 ? 14 : 18) + 'px'; o.nm = e; const y = o.y + ch * o.s / 2 + 6; e.style.transform = `translate(${o.x}px,${y}px) translate(-50%,0)`; e.animate([{ opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1 }], { duration: 160, easing: 'ease-in' }); };
  const jolt = (o, n) => cards.forEach(q => { if (q === o || !q.home) return; const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1, a = n * K() * Math.min(1.4, 180 / l); q.el.animate([{ translate: '0 0' }, { translate: `${dx / l * a}px ${dy / l * a}px`, offset: .2 }, { translate: `${-dx / l * a * .3}px ${-dy / l * a * .3}px`, offset: .55 }, { translate: '0 0' }], { duration: 340, easing: 'ease-out' }); });
  // S급 등장(hero.js)이 화면을 덮은 동안 앞면으로 바꾸고, 끝나면 그 카드가 있던 자리에서 이어 받아 내리꽂음. 한 팩에서 두 번째부터 나온 이미 있는 S급만 짧은 판
  let heroes = 0; const cut = o => heroShow(o.c, { skip: heroes > 0, short: heroes++ > 0 && !R.res[o.i], tag: R.res[o.i] ? '새 장수!' : '잔여 카드 +1', land: q => { if (!live()) return; o.from = { x: o.x, y: o.y, r: o.r }; o.el.classList.add('up'); z(o, 26); o.an?.cancel(); o.set({ x: (q.x - V.x) / V.k, y: (q.y - V.y) / V.k, s: q.w / V.k / base, r: 0 }); } });
  /** 뒤집어 내리꽂기. s0: 제자리 크기 */
  const flip = async (o, s0, heavy = 1) => {
    const t = o.c.tier, cs = TC[t], w = base * s0, k = nth++, gold = t === 'S', { x: x0, y: y0, r: r0 } = o.from || o; o.up = true; z(o, 20);
    if (gold) { o.el.classList.add('up'); SFX.play('whoosh'); await o.go({ s: Math.max(o.s, s0) * 1.12, r: 5 }, 110); } // S급은 등장 연출에서 이미 얼굴을 봤으니 그 자리에서 한 번 치켜들었다가 내리꽂음
    else { SFX.play('pick'); await o.go({ y: y0 - ch * s0 * .2, s: s0 * 1.24, r: r0 + rnd(-7, 7) }, 130); if (!live()) return; SFX.play('flick');
    await o.in.animate([{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(90deg)' }], { duration: 95, easing: 'ease-in' }).finished; o.el.classList.add('up'); o.in.animate([{ transform: 'perspective(900px) rotateY(-90deg)' }, { transform: 'perspective(900px) rotateY(0)' }], { duration: 95, easing: 'ease-out' }); await nap(85); } if (!live()) return;
    await o.go({ x: x0, y: y0, s: s0 * .92, r: r0 }, gold ? 150 : 75, IN); if (!live()) return;
    // 꽂히는 순간
    SFX.play('smack'); SFX.play('point', Math.min(10, k * 2)); if (t !== 'B') SFX.play('slash'); if (gold) { SFX.play('boom'); SFX.play('heroS'); } T.buzz(gold ? [40, 30, 60] : t === 'A' ? 28 : 16);
    shake((gold ? 26 : t === 'A' ? 14 : 8) * heavy); jolt(o, gold ? 26 : t === 'A' ? 16 : 10); if (t !== 'B' || heavy > 1) flash(gold ? .8 : .3 * heavy); o.wh.animate([{ opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0 }], 330);
    T.ring(o.x, y0, w * (gold ? 5 : t === 'A' ? 3.4 : 2.4), cs[0], .4); T.glow(o.x, y0, w * (gold ? 5 : 3), cs[0].map(v => v * .7), .3, .5); T.burst(o.x, y0, gold ? 120 : t === 'A' ? 44 : 20, gold ? 900 : t === 'A' ? 620 : 380, 90, w * .4, cs); if (t !== 'B') { T.slash(o.x, y0, -.7, w * 4.2, cs[1]); T.slash(o.x, y0, .7, w * 4.2, cs[1]); T.shards(o.x, y0, -1.57, gold ? 60 : 26, 900, cs); }
    await nap(gold ? 130 : 65); o.go({ s: s0 }, 220, BK); label(o);
  };
  /** 마지막 카드: 가운데로 나와 어두워지고, 심장 소리 세 번, 숨을 멈췄다가 열림 */
  const finale = async o => {
    z(o, 24); dim(.86); cards.forEach(q => { if (q !== o) { q.el.style.transition = 'opacity .3s'; q.el.style.opacity = .16; if (q.nm) q.nm.style.opacity = 0; } }); SFX.play('riser', 1.5); await o.go({ x: W / 2, y: H * FY, s: 1, r: 0 }, 320); if (!live()) return; halo.classList.add('on');
    for (const [i, g] of [430, 340, 240, 170].entries()) { SFX.play('beat'); T.buzz(12); o.el.animate([{ scale: 1 }, { scale: 1.05 + i * .025 }, { scale: 1 }], 200); o.in.animate([{ transform: `translate(${-2 - i * 1.6}px,1px) rotate(${-.7 - i * .5}deg)` }, { transform: `translate(${2 + i * 1.6}px,-1px) rotate(${.7 + i * .5}deg)` }], { duration: 60, iterations: Math.ceil(g / 60), direction: 'alternate' });
      for (let j = 0; j < 14 * K(); j++) { const a = rnd(0, 6.28), d = rnd(1.1, 1.9) * base, l = .42; T.add({ x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d, vx: -Math.cos(a) * d / l * .8, vy: -Math.sin(a) * d / l * .8, l, z: 6 + 3 * (j % 2), c: TC.S[j % 3] }); } await nap(g); if (!live()) return; }
    halo.classList.remove('on'); halo.style.opacity = .25; await nap(380); if (!live()) return; // 숨을 멈춤
    if (o.c.tier === 'S') { await cut(o); if (!live()) return; } halo.style.opacity = 1; await flip(o, 1, 1.5); if (!live()) return;
    ray.animate([{ opacity: 0, transform: 'rotate(0) scale(.4)' }, { opacity: 1, transform: 'rotate(14deg) scale(1)', offset: .15 }, { opacity: .9, transform: 'rotate(50deg)', offset: .8 }, { opacity: 0, transform: 'rotate(64deg)' }], { duration: 2200, easing: 'linear' }); if (o.c.tier === 'S') { for (let i = 0; i < 3; i++) setTimeout(() => live() && T.burst(rnd(.2, .8) * W, rnd(.2, .5) * H, 34, 560, 120, 10, TC.S), 260 + i * 240); }
    await nap(1500); if (!live()) return; dim(.35); halo.style.opacity = .45; cards.forEach(q => { q.el.style.opacity = 1; if (q.nm) q.nm.style.opacity = 1; });
  };
  const all = document.createElement('button'); all.className = 'all'; all.textContent = '모두 열기'; let auto = false;

  const cy = H * FY, low = H - (tall ? 138 : 98) - (parseFloat(getComputedStyle(box).paddingBottom) || 0), /* 아래 칸의 밑선: '새 장수!'가 버튼(폰은 두 줄)과 폰 아래 여백에 가리지 않게 */ sw = Math.min((W - 60) / 4, 104, H * .17 / 1.4, Math.max(40, (low - cy - ch / 2 - 36) / 1.4)), ss = sw / base, sy = low - sw * .7, sx = i => W / 2 + (i - (SN - 1) / 2) * Math.max(sw + 10, 76);
  await P.go({ x: W / 2, y: H * .86, s: .92 }, 240); z(P, 12); if (!live()) return; const m = mouth(); SFX.play('rise', .8); P.el.animate([{ translate: '-3px 0' }, { translate: '3px 0' }], { duration: 55, iterations: 14, direction: 'alternate' });
  cards.forEach(o => { o.set({ x: W / 2, y: m.y + ch * .36, s: .78, r: 0 }); o.el.style.visibility = ''; z(o, 9 - o.i); }); await Promise.all(cards.map(o => o.go({ y: m.y - ch * .12 }, 760, 'cubic-bezier(.3,0,.7,1)'))); if (!live()) return; // 묶음이 천천히 솟음
  SFX.play('whoosh'); T.shards(m.x, m.y, -1.57, 40, 1000, TC.S); T.buzz(20); P.go({ y: H + ph }, 340, IN).then(() => P.el.remove()); const at = i => ({ x: W / 2 + i * 3, y: cy + i * 5, r: 0 }); await Promise.all(cards.map(o => o.go({ ...at(o.i), y: cy - 60, s: 1.12 }, 220))); if (!live()) return; await Promise.all(cards.map(o => o.go({ ...at(o.i), s: 1 }, 90, IN))); if (!live()) return;
  SFX.play('smack'); SFX.play('thud'); T.buzz(28); shake(16); T.ring(W / 2, cy, base * 3.2, TC.S[1], .35); T.burst(W / 2, cy + ch * .4, 40, 520, 60, base * .4, TC.B); for (let i = 0; i < SN; i++) { const e = mk('slot'); e.style.cssText = `left:${sx(i) - sw / 2}px;top:${sy - sw * .7}px;width:${sw}px;height:${sw * 1.4}px`; }
  const tip = mk('hint'); tip.textContent = '눌러서 뒤집기'; tip.style.top = cy + ch / 2 + 34 + 'px'; if (N > 1) box.append(all); let tap = null; const wait = ms => auto ? nap(Math.min(ms || 0, 260)) : new Promise(r => { const t = ms ? setTimeout(() => { tap = null; r(); }, ms) : 0; tap = () => { clearTimeout(t); tap = null; r(); }; });
  box.onpointerdown = () => tap?.(); all.onpointerdown = e => e.stopPropagation(); all.onclick = () => { auto = true; all.remove(); tap?.(); };
  for (const o of cards.slice(0, SN)) { await wait(); if (!live()) return; tip.style.opacity = 0; if (o.c.tier === 'S') await cut(o); await flip(o, 1); if (!live()) return; await nap(auto ? 120 : 260); await wait(900); if (!live()) return; o.nm?.remove(); SFX.play('flick'); await o.go({ x: sx(o.i), y: sy, s: ss * 1.1, r: rnd(-8, 8) }, 170, 'cubic-bezier(.5,0,.8,.7)'); if (!live()) return; o.go({ s: ss, r: 0 }, 130, BK); z(o, 14); o.home = 1; SFX.play('thud'); T.buzz(10); shake(4); T.burst(o.x, o.y, 8, 240, 30, sw * .4, TC[o.c.tier]); label(o); cards.slice(o.i + 1).forEach(q => q.go({ ...at(q.i - o.i - 1) }, 160, BK)); }
  all.remove(); $w.querySelectorAll('.slot').forEach(e => e.remove());
  if (PICK) { // 3장을 가운데로 모아 1장을 고름
    const z3 = Math.min((W - 56) / 3, 190) / base, py = H * .42; await Promise.all(cards.map((o, i) => { o.nm?.remove(); return o.go({ x: W / 2 + (i - (N - 1) / 2) * (base * z3 + 14), y: py, s: z3, r: 0 }, 260); })); if (!live()) return; cards.forEach(o => label(o)); tip.textContent = '1장을 골라요'; tip.style.top = py + ch * z3 / 2 + 44 + 'px'; tip.style.opacity = 1; SFX.play('buff');
    const o = await new Promise(res => cards.forEach(q => { q.el.style.cursor = 'pointer'; q.el.onclick = () => res(q); })); cards.forEach(q => { q.el.onclick = null; q.el.style.cursor = ''; q.nm?.remove(); }); tip.remove(); onPick(o.i); z(o, 24); dim(.7); cards.forEach(q => { if (q !== o) { q.el.style.transition = 'opacity .3s'; q.el.style.opacity = .2; } }); SFX.play('pick');
    const zf = Math.max(1, Math.min(z3 * 1.1, H * .66 / ch)); await o.go({ x: W / 2, y: H * .4, s: zf * 1.25 }, 240); if (!live()) return; await o.go({ s: zf * .95 }, 80, IN); if (!live()) return; SFX.play('smack'); SFX.play('victory'); T.buzz([30, 20, 40]); shake(18); flash(.5); o.wh.animate([{ opacity: 1 }, { opacity: 0 }], 300); T.ring(o.x, o.y, base * 4, TC.S[0], .4); T.burst(o.x, o.y, 80, 800, 100, base * .4, TC.S); o.go({ s: zf }, 220, BK); label(o); await nap(600); return live() ? box : undefined;
  }
  SFX.play('rise', .6); dim(.6); halo.classList.add('on'); hid.el.animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], 500); tip.textContent = N > 1 ? '마지막 한 장' : '눌러서 열기'; tip.style.opacity = 1; await wait(); if (!live()) return; tip.remove(); await finale(hid); if (!live()) return;
  await nap(400); box.onpointerdown = null; return box;
}
const packClose = () => { document.querySelectorAll('.pko,.hro').forEach(e => e.remove()); document.body.classList.remove('pkon', 'hron'); };

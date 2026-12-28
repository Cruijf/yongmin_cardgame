// ── 연승 보물 화면 ── 전투 중 보물 줄과 발동 연출, 보물 고르는 화면, 천명 도장. 규칙은 src/relic.js·engine.js(발동은 S.relicLog에 적힌 순서대로 보여 줌)
const RELIMG = new Proxy(/*RELIMG*/{}, { get: (o, k) => o[k] || o.chest }); // 그림이 아직 없는 보물은 상자로
const runRelicIc = k => `<i class="rlic" data-relic="${k}" style="background-image:url(${RELIMG[k]})"></i>`;
/** 가진 보물: 그림만 늘어놓고, 누르면(PC는 올리면) 이름과 효과 */
const runRelicBox = R => (R.relics || []).length ? `<span class="rrel">${R.relics.map(k => `<button data-rel="${k}" aria-label="${RELICS[k].name}: ${RELICS[k].text}">${runRelicIc(k)}</button>`).join('')}</span>` : '';

const RELFX = (() => {
  const shown = new WeakSet(); let g0 = -1, cur = 0, rects = null, was = null; // cur: 이미 보여 준 발동 기록 수
  const mine = () => S?.phase !== 'over' && S?.players?.[ME]?.relics || [], calm = () => CALM.matches, mid = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  const slot = k => document.querySelector(`#relb [data-rel="${k}"]`);
  // 늘 적용되는 보물의 지금 상태. 새로 켜지거나 커질 때만 알림
  const state = () => Object.fromEntries(mine().filter(k => RELICS[k].when === 'always').map(k => [k, relicGain(S, ME, k) || relicUnits(S, ME, k)])), size = v => (Array.isArray(v) ? v.length : v || 0); // 합계는 숫자, 전력은 오른 장수 uid[]
  /** 보물 줄: 내 지도자 옆. PC는 전장 오른쪽 위(3칸씩), 세로는 지도자 칸 왼쪽(세로 한 줄), 눕힌 폰은 능력과 패스 사이 */
  function bar() {
    const ks = mine(); let b = $('relb'); if (!ks.length) { b?.remove(); g0 = gen; cur = (S.relicLog || []).length; was = null; return; }
    if (g0 !== gen) { g0 = gen; cur = (S.relicLog || []).length; was = null; }
    if (!b) { b = document.createElement('div'); b.id = 'relb'; $('app').append(b); }
    const key = ks.join(); if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = ks.map(k => `<button data-rel="${k}" aria-label="${RELICS[k].name}: ${RELICS[k].text}">${runRelicIc(k)}</button>`).join(''); }
    was ||= state(); const P = S.players[ME], now = state();
    for (const k of ks) { const e = slot(k); e.classList.toggle('lit', size(now[k]) > 0); e.classList.toggle('spent', relicSpent(P, k)); }
    place(b, ks.length);
  }
  function place(b, n) {
    const rc = $('rcol'), bd = $('stk')?.getBoundingClientRect(), css = o => { b.style.cssText = ''; for (const k in o) b.style.setProperty(k, o[k]); };
    if (rc && innerHeight <= 500) { // 가로로 눕힌 폰: 전장에 자리가 없어 오른쪽 칸의 능력과 패스 사이에(여섯 개까지 한 줄, 넘으면 두 줄)
      const a = $('bLeader').getBoundingClientRect(), p = $('bPass').getBoundingClientRect(), col = n > 6 ? Math.ceil(n / 2) : n, z = n > 6 ? 16 : 20;
      css({ '--z': z + 'px', 'grid-template-columns': `repeat(${col},auto)`, left: (a.left + a.right) / 2 + 'px', top: (a.bottom + p.top) / 2 + 'px', transform: 'translate(-50%,-50%)' });
    } else if (rc) { let r = 0; document.querySelectorAll('#grid .cell').forEach(e => { r = Math.max(r, e.getBoundingClientRect().right); }); const L = rc.getBoundingClientRect().left, w = L - r - 28, z = w >= 226 ? 64 : 32, col = Math.max(1, Math.min(3, Math.floor(w / (z + 12)))); css({ '--z': z + 'px', 'grid-template-columns': `repeat(${col},auto)`, right: innerWidth - L + 14 + 'px', top: (bd && bd.left < L - 14 ? bd.bottom + 6 : 12) + 'px' }); } // bd: 천명·군량 표시가 길면 그 아래로
    else if (POR.matches) { const q = ($('p' + ME).closest('.gside') || $('p' + ME)).getBoundingClientRect(), h = 42, top = Math.max(48, Math.min(q.top + 2, q.bottom - n * h)); css({ '--z': '30px', left: Math.max(2, (q.left - 38) / 2) + 'px', top: top + 'px' }); }
    else css({ '--z': '18px', 'grid-template-columns': `repeat(${n},auto)`, left: '8px', top: $('hand').getBoundingClientRect().top - 27 + 'px' });
  }
  addEventListener('resize', () => requestAnimationFrame(() => { if ($('relb') && S) place($('relb'), mine().length); }));

  // ── 설명 ── 누르면 뜨고 다른 곳을 누르면 닫힘
  let tip = null; const hide = () => { tip?.remove(); tip = null; };
  function show(e) {
    const k = e.dataset.rel; if (tip?.dataset.k === k) return; hide(); tip = document.createElement('div'); tip.id = 'reltip'; tip.dataset.k = k; tip.innerHTML = `<b>${RELICS[k].name}</b><p>${RELICS[k].text}</p>`; document.body.append(tip);
    const r = e.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, x = POR.matches && e.closest('#relb') ? r.right + 8 : r.left + r.width / 2 - w / 2, y = POR.matches && e.closest('#relb') ? r.top : r.bottom + 8 + h > innerHeight ? r.top - h - 8 : r.bottom + 8;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
  }
  addEventListener('click', e => { const b = e.target.closest?.('[data-rel]'); if (!b) return hide(); e.stopPropagation(); if (tip?.dataset.k === b.dataset.rel && !matchMedia('(hover:hover)').matches) hide(); else show(b); }, true);
  addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('[data-rel]'); if (b) show(b); else if (tip) hide(); });

  // ── 발동 ── 화면을 어둡게 하지 않음: 그림이 튀어 오르고, 도트 빛이 대상으로 날아가 숫자가 찍힘
  const hop = (k, tagged = true) => { const e = slot(k); if (!e) return null; const i = e.firstElementChild;
    e.classList.add('fire'); setTimeout(() => e.classList.remove('fire'), 700); if (!calm()) i.animate([{ transform: 'none' }, { transform: 'scale(.8)', offset: .15 }, { transform: 'translateY(-22%) scale(1.45)', offset: .45 }, { transform: 'scale(.94)', offset: .8 }, { transform: 'none' }], 420);
    if (tagged) { const m = mid(e), t = document.createElement('b'); t.className = 'reln'; t.textContent = RELICS[k].name; document.body.append(t); const w = t.offsetWidth; t.style.left = (POR.matches ? m.x + m.w / 2 + 6 : Math.max(6, Math.min(innerWidth - w - 6, m.x - w / 2))) + 'px'; t.style.top = (POR.matches ? m.y - 13 : m.y + m.h / 2 + 3) + 'px'; setTimeout(() => t.remove(), 1000); }
    return mid(e); };
  const fly = (a, b) => new Promise(done => { // 도트 빛 꼬리
    if (!a || !b || calm()) return done(); const N = 7, dx = b.x - a.x, dy = b.y - a.y, bend = Math.min(90, Math.hypot(dx, dy) * .22, Math.min(a.y, b.y) * .5);
    for (let i = 0; i < N; i++) { const d = document.createElement('i'); d.className = 'reld'; d.style.width = d.style.height = 14 - i * 1.5 + 'px'; document.body.append(d);
      const K = [0, .25, .5, .75, 1].map(u => ({ transform: `translate(${a.x + dx * u}px,${a.y + dy * u - Math.sin(u * Math.PI) * bend}px) translate(-50%,-50%)` })); const an = d.animate(K, { duration: 300, delay: i * 22, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'both' }); an.onfinish = () => { d.remove(); if (!i) done(); }; } });
  const kit = f => { if (FEEL.on && FEEL.kit.boot()) f(FEEL.kit); }, GOLD = [[1, .82, .29], [1, .95, .7], [1, .55, .16]], RED = [[1, .42, .26], [1, .78, .4], [.85, .16, .1]];
  const stamp = (x, y, t, c) => { const d = document.createElement('b'); d.className = 'relv ' + c; d.textContent = t; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.append(d); if (!calm()) d.animate([{ transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.9)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-50%)' }], 190); setTimeout(() => d.remove(), 950); };
  let nth = 0;
  const toTotal = async (k, n) => { const a = hop(k), e = FEEL.kit.totEl(ME); SFX.play('point', Math.min(10, 2 + nth * 2)); nth++; await tick(140); if (!e) return; const b = mid(e); await fly(a, b); SFX.play('coin'); stamp(b.x + b.w * .2, b.y - b.h * .8, '+' + n, 'up'); if (!calm()) e.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], 260); kit(T => { T.ring(b.x, b.y, 150, GOLD[0], .35); T.burst(b.x, b.y, 18, 340, 60, 14, GOLD); T.buzz(16); }); await tick(430); };
  const spotOf = uid => { const e = elOf(uid) || document.querySelector(`#hand .card[data-uid="${uid}"]`); return e ? mid(e) : rects?.get(uid) || null; };
  return {
    bar, hide,
    /** 행동 직전: 이 행동으로 사라질 카드의 자리도 기억 */
    pre() { nth = 0; rects = null; if (mine().length) { rects = new Map(); document.querySelectorAll('#board .card[data-uid]').forEach(e => rects.set(+e.dataset.uid, mid(e))); } },
    /** 새로 적힌 발동을 차례로 보여 줌. hit: 전력을 깎는 발동만(카드 자신의 연출보다 먼저) → 이미 보여 준 카드 uid 모음 */
    async run(b4, hit = false) {
      if (!mine().length || !S) return null; const g = gen, L = (S.relicLog || []).slice(cur).filter(x => x.p === ME && x.round === S.round), done = new Set(); let more = false;
      if (hit) { if (!L.some(x => x.n < 0)) return null; for (const x of L.filter(x => x.n < 0)) { shown.add(x); await tick(260); if (g !== gen) return done;
        const a = hop(x.id); SFX.play('point', 3); await tick(140); for (const uid of x.to || []) { const b = spotOf(uid); if (!b) continue; await fly(a, b); if (g !== gen) return done; const now = snap().get(uid), was = b4?.get(uid), d = now && was ? now.v - was.v : x.n;
          SFX.play('hit'); SFX.play('smack'); stamp(b.x, b.y - b.h * .1, String(Math.min(d, x.n)), 'dn'); const e = elOf(uid); if (!calm()) e?.animate([{ translate: '0 0' }, { translate: '9px 0' }, { translate: '-7px 0' }, { translate: '3px 0' }, { translate: '0 0' }], 260); kit(T => { T.ring(b.x, b.y, b.h * 1.6, RED[0], .3); T.shards(b.x, b.y, -1.57, 20, 620, RED); T.quake(7); T.buzz(22); }); if (now) done.add(uid); } await tick(420); if (g !== gen) return done; } return done; }
      fxSkip = false; cur = (S.relicLog || []).length;
      for (const x of L) { if (shown.has(x)) continue; more = true; const DO = RELICS[x.id].do; if (DO === 'bonus') await toTotal(x.id, x.n); else if (!x.to) { hop(x.id); SFX.play('buff'); await tick(420); }
        else { const a = hop(x.id); SFX.play('buff'); await tick(140); const H = $('hand').getBoundingClientRect(), ps = (x.to || []).map(u => { const e = document.querySelector(`#hand .card[data-uid="${u}"]`); return e ? mid(e) : { x: H.left + H.width / 2, y: H.top + H.height / 2, w: 60, h: 84 }; }); await Promise.all(ps.map(p => fly(a, p))); if (g !== gen) return done; SFX.play('pick'); (x.to || []).forEach(showHeld); ps.forEach(p => { stamp(p.x, p.y - p.h * .3, DO === 'back' ? '귀환' : '+1장', 'up'); kit(T => T.burst(p.x, p.y, 16, 320, 80, 20, GOLD)); }); await tick(520); }
        if (g !== gen) return done; }
      const o = was || state(), n = was = state(); // 늘 적용되는 보물이 새로 켜짐
      for (const k in n) if (!Array.isArray(n[k]) && n[k] > size(o[k])) { more = true; await toTotal(k, n[k] - size(o[k])); if (g !== gen) return done; }
      for (const k in n) if (Array.isArray(n[k]) && n[k].length > size(o[k])) { more = true; const a = hop(k); SFX.play('point', Math.min(10, 2 + nth++ * 2)); await tick(140); await Promise.all(n[k].map(u => { const b = spotOf(u); return b && fly(a, b).then(() => { const e = elOf(u); if (!calm()) e?.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], 240); kit(T => T.burst(b.x, b.y + b.h * .3, 9, 260, 60, 20, GOLD)); }); })); SFX.play('buff'); await tick(420); if (g !== gen) return done; }
      if (more) bar(); return done;
    }
  };
})();

// ── 보물 고르기 ── 상자가 열리고 세 개가 튀어나와 자리에 놓임. 고르면 내 부대로 날아감. 누르면 바로 넘어감
let relSeen = ''; // 상자 장면은 같은 후보에서 한 번만
function runRelic() {
  const R = RUN.db.run, st = runNow(R), el = runScr(R.acts.length ? runLand(R) : 'lobby', 'relic'); let cur = null, busy = false;
  el.innerHTML = `<div class="rtop"><span>${st.first ? '함께 떠날 보물을 고르세요' : st.boss ? '보스가 남긴 보물을 고르세요' : '정예전 전리품을 고르세요'}</span>${runFood(R.food)}</div>
  <div class="rrels">${st.offers.map(k => `<button data-k="${k}">${runRelicIc(k)}<b>${RELICS[k].name}</b><small>${RELICS[k].text}</small></button>`).join('')}</div>
  <div class="rbt"><button class="rgo" disabled>가지기</button></div><div class="meta">이번 정벌이 끝날 때까지 함께해요</div>${runInfo(R, false)}`;
  const go = el.querySelector('.rgo'), bs = [...el.querySelectorAll('.rrels button')], mid = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
  const ghost = (k, w) => { const i = document.createElement('i'); i.className = 'relg'; i.style.cssText = `width:${w}px;height:${w}px;margin:${-w / 2}px;background-image:url(${RELIMG[k]})`; document.body.append(i); return i; };
  bs.forEach(b => b.onclick = () => { if (busy) return; SFX.play('pick'); el.querySelector('.rrels .on')?.classList.remove('on'); b.classList.add('on'); if (!CALM.matches) b.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.18)' }, { transform: 'none' }], 260); cur = b.dataset.k; go.disabled = false; });
  go.onclick = async () => { if (!cur || busy) return; busy = true; go.disabled = true; const b = el.querySelector('.rrels .on'), ic = b.firstElementChild, to = el.querySelector('.rhud h4, .rsec h4'), a = mid(ic); runDo(R, { t: 'relic', id: cur }, RUND); runSave(); SFX.play('whoosh');
    if (to && !CALM.matches) { el.querySelector('.rrels').classList.add('gone'); const t = mid(to), y = Math.min(t.y, innerHeight - 40), i = ghost(cur, a.w); ic.style.visibility = 'hidden'; await i.animate([{ transform: `translate(${a.x}px,${a.y}px)` }, { transform: `translate(${a.x}px,${a.y - 40}px) scale(1.25)`, offset: .45, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translate(${t.x}px,${y}px) scale(.35)` }], { duration: 560, fill: 'forwards' }).finished.catch(() => { }); i.remove(); if (!el.isConnected) return; if (FEEL.on && FEEL.kit.boot()) { FEEL.kit.ring(t.x, y, 180, [1, .82, .29], .35); FEEL.kit.burst(t.x, y, 24, 420, 80, 16, [[1, .82, .29], [1, .95, .7]]); } }
    SFX.play('smack'); SFX.play('coin'); if (!el.isConnected) return; toast(`${RELICS[cur].name} 획득`); await sleep(CALM.matches ? 0 : 260); if (el.isConnected) runHome(); };
  if (bs.length === 1) { cur = st.offers[0]; bs[0].classList.add('on'); go.disabled = false; } // 하나뿐이면 바로 가질 수 있음
  const key = R.seed + ':' + (R.relics || []).length + st.offers; if (relSeen === key || CALM.matches || FEEL.level === 0) { relSeen = key; return; } relSeen = key;
  (async () => { // 상자
    const wrap = el.querySelector('.rrels'); wrap.classList.add('wait'); busy = true; const c = mid(wrap), w = innerWidth < 821 ? 128 : innerHeight < 800 ? 128 : 192, cx = c.x, cy = c.y + (innerWidth < 821 ? 0 : 20), box = ghost('chest', w), gs = []; let fast = false; const skip = () => { fast = true; [box, ...gs].forEach(e => e.getAnimations().forEach(a => a.finish())); }, w8 = ms => fast ? null : sleep(ms), end = () => { removeEventListener('pointerdown', skip, true); box.remove(); gs.forEach(e => e.remove()); wrap.classList.remove('wait'); busy = false; }; addEventListener('pointerdown', skip, true);
    const at = (y, s = 1, r = 0) => `translate(${cx}px,${y}px) rotate(${r}deg) scale(${s})`, an = (k, d, e = 'linear') => box.animate(k.map(t => ({ transform: t })), { duration: fast ? 1 : d, easing: e, fill: 'forwards' }).finished.catch(() => { });
    await an([at(-w), at(cy)], 260, 'cubic-bezier(.6,0,.9,.6)'); if (!el.isConnected) return end(); SFX.play('thud'); await an([at(cy, 1), at(cy + 6, .94), at(cy, 1)], 130); await w8(120); SFX.play('riffle', 3); await an([at(cy), at(cy, 1.03, -4), at(cy, 1.05, 4), at(cy, 1.07, -5), at(cy, 1.09, 5), at(cy, 1.1)], 380); if (!el.isConnected) return end();
    box.style.backgroundImage = `url(${RELIMG.chest_open})`; SFX.play('boom'); SFX.play('heroS'); if (FEEL.on && FEEL.kit.boot()) { const T = FEEL.kit, C = [[1, .82, .29], [1, .95, .7], [1, .55, .16]]; T.ring(cx, cy, w * 3, C[1], .4); T.glow(cx, cy, w * 2.6, [.9, .7, .3], .35, .5); T.burst(cx, cy - w * .2, 60, 620, 180, 30, C); T.buzz([20, 20, 40]); }
    an([at(cy, 1.1), at(cy, 1.24), at(cy, 1.12)], 180); await w8(160);
    await Promise.all(st.offers.map((k, i) => { const t = mid(bs[i].firstElementChild), g = ghost(k, t.w); gs.push(g); return (async () => { g.style.opacity = 0; await w8(i * 130); g.style.opacity = 1; if (!el.isConnected) return; SFX.play('point', 2 + i * 2); await g.animate([{ transform: `translate(${cx}px,${cy - w * .2}px) scale(.3)` }, { transform: `translate(${(cx + t.x) / 2}px,${Math.min(cy, t.y) - 90}px) scale(1.2)`, offset: .5 }, { transform: `translate(${t.x}px,${t.y}px)` }], { duration: fast ? 1 : 380, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => { }); SFX.play('smack'); })(); }));
    end(); })();
}

// ── 천명 ── 붉은 도장과 좌우 화살표. 도장을 누르면 쌓인 규칙 전부. 첫 완주 전에는 숨김
let ascWas = null; // 방금 바꾼 단계면 도장이 찍히는 움직임
function runAscBox(f, n) {
  const max = runAscMax(RUN.db, f, RUND); if (!max) return ''; const hit = ascWas !== null && ascWas !== n; ascWas = n;
  return `<div class="rasc"><button data-d="-1"${n ? '' : ' disabled'} aria-label="천명 낮추기">◀</button><button class="rast${n ? '' : ' no'}${hit ? ' hit' : ''}" aria-label="천명 ${n}단계 규칙 보기"><small>천명</small><b>${n || '없음'}</b></button><button data-d="1"${n < max ? '' : ' disabled'} aria-label="천명 높이기">▶</button><p>${n ? RUND.cfg.asc[n - 1].text : '기본 난이도'}</p></div>`;
}
function runAscTap(el) {
  el.querySelectorAll('.rasc [data-d]').forEach(b => b.onclick = () => { const n = runPickState().asc; SFX.play(+b.dataset.d > 0 ? 'smack' : 'click'); ascWas = n; RUN.asc[RUN.f] = n + +b.dataset.d; runNew(); });
  const s = el.querySelector('.rast'); if (s) s.onclick = () => { const n = runPickState().asc, max = runAscMax(RUN.db, RUN.f, RUND); SFX.play('click'); overlay(`<h2>천명</h2><ol class="rasl">${RUND.cfg.asc.map((x, i) => `<li class="${i < n ? 'on' : i < max ? '' : 'lk'}"><b>${i + 1}</b>${i < max ? x.text : '앞 단계를 완주하면 열려요'}</li>`).join('')}</ol><div class="sbb"><button onclick="closeOv()">닫기</button></div>`); };
}

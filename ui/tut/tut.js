// ── 연습 전투(튜토리얼) ── 정해진 한 판을 직접 두며 배움. 내용은 data/tutorial.json(문구의 *별표*는 금색 강조), 규칙은 src/tutorial.js
// 할 일이 있는 카드·칸·버튼만 밝히고 손가락이 가리킴. 안내와 다른 수는 짧게 막음
const TUTD = /*TUTD*/{};
const TIPD = /*TIPD*/[]; // 처음 만난 순간의 한 줄 안내(data/tips.json). 조건은 src/tips.js의 nextTip
const TUT = (() => {
  let on = false, i = 0, foe = 0, prev = null, el = null, tick = 0, last = '', said = 0, skipSay = null, seenSk = false, bk = 0; // bk: 진형 둘러보기 단계(0 목록 열기, 1 방진 고르기, 2 설명 보는 중)
  const step = () => TUTD.steps[i], tx = t => t.replace(/\*(.+?)\*/g, '<b>$1</b>'), face = () => `<i class="pface ${faceCls('wei_037')}"></i>`;
  const cd = (n, c = '') => { const x = [...CARDS, ...SOLDIERS.filter(s => s.faction === 'wei'), ...WEATHER].find(q => q.name === n); return `<i class="tc ${c}" style="background-image:${x && imgOf(x) || 'none'}"></i>`; };
  const row = k => ['문빙', '검병', '창병'].map((n, q) => q < k ? cd(n) : cd(n, q === k ? 'gh nx' : 'gh')).join('');
  const mini = id => `<span class="mg">${fmGrid(FORMATIONS.find(f => f.id === id), !POR.matches)}</span>`;
  /** 단계마다 붙는 작은 그림. d: 두고 난 뒤 */
  const PIC = {
    intro: () => '<em class="me">7</em><u>&gt;</u><em>3</em><u>▶</u><i class="tw"></i><i class="tw"></i>',
    place: d => (d ? '<em class="me">7</em><u>&gt;</u><em>0</em>' : `${cd('장료')}<u>▶</u><em class="me">7</em>`), turn: d => `<em class="me${d ? '' : ' hot'}">나</em><u>◀▶</u><em class="${d ? 'hot' : ''}">적</em>`,
    skill: d => `${cd('장료')}<u>▶</u><em class="up">${d ? '+2' : '발동'}</em>`, pass: d => (d ? '<i class="tw"></i><i class="tw no"></i>' : `<i class="tc bk"></i><i class="tc bk"></i><i class="tc bk"></i><u>▶</u><em class="rd">2</em>`),
    book: () => ['jangsa', 'hagik', 'bangjin'].map(mini).join('') + '<u>▶</u><em class="up">강해짐</em>', look: () => `${mini(step().form)}<u>▶</u><em class="x">×1.2</em>`, form1: () => row(0), form2: () => row(1), form3: d => row(d ? 3 : 2) + `<em class="x">×1.2</em>`,
    smash: d => (d ? `<i class="tc br"></i><u class="xx">✕</u><i class="tc br"></i>` : `<i class="tc wv"></i><u>▶</u><i class="tc en"></i><i class="tc en"></i><i class="tc en"></i>`), free: () => '<i class="tw"></i><i class="tw nx"></i>'
  };
  const make = () => { el = document.createElement('div'); el.id = 'tut'; el.innerHTML = '<div class="tdim"></div><div class="tgh"></div><div class="tring"></div><i class="tfin"></i><div class="tbox"></div><div class="trot">폰을 세로로 돌려 주세요</div>'; document.body.appendChild(el); document.body.classList.add('tuton'); };
  const box = (s, text, d, more = '') => { const b = el.querySelector('.tbox'); b.innerHTML = `${face()}<div class="tt"><small>${s.learn}</small><p>${tx(text)}</p></div><div class="tp">${PIC[s.id](d)}</div><div class="tf"><span>${TUTD.steps.map((_, k) => `<i class="${k < i || d && k === i ? 'ok' : k === i ? 'on' : ''}"></i>`).join('')}</span>${more || '<button onclick="TUT.skip()">건너뛰기</button>'}</div>`; return b; };
  const rect = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
  const cellOf = d => document.querySelector(`#grid .cell.me[data-k="${ROWS.indexOf(d.row) * 3 + d.col}"]`);
  const dragging = () => document.body.classList.contains('fldrag'), foeRow = r => { const L = [...document.querySelectorAll('#grid .cell.ai')].filter(e => (+e.dataset.k / 3 | 0) === ROWS.indexOf(r)).map(rect).filter(Boolean); if (!L.length) return null; const x = Math.min(...L.map(q => q.x)), y = Math.min(...L.map(q => q.y)); return { x, y, w: Math.max(...L.map(q => q.x + q.w)) - x, h: Math.max(...L.map(q => q.y + q.h)) - y }; };
  const skEl = () => { const u = units(S.players[ME]).find(x => x.card.name === step().do.name); return u && elOf(u.uid); }, needLook = () => !!step().look && !seenSk;
  /** 스킬 단계: 카드를 누르면 무슨 스킬인지 먼저 보여 줌. 닫으면 발동 차례 */
  async function look() {
    if (said) return; const s = step(), n = units(S.players[AI]).length; said = 1; SFX.play('pick'); el.classList.add('done', 'look'); el.classList.remove('hide', 'free'); const b = el.querySelector('.tbox');
    b.innerHTML = `${cd(s.do.name, 'lkc')}<div class="lkt"><h3>${s.look.name}</h3><p>${tx(s.look.say)}</p><div class="tp">${units(S.players[AI]).slice(0, 4).map(u => `<i class="tc" style="background-image:${imgOf(u.card)}"></i>`).join('')}<u>▶</u><em class="up">+${Math.min(4, n)}</em></div></div><div class="tf"><em>카드를 ${matchMedia('(hover:hover)').matches ? '가리키면' : '길게 누르면'} 언제든 볼 수 있어요</em><button>알겠어요</button></div>`;
    light([]); const w = Math.min(innerWidth - 24, 440); b.style.width = w + 'px'; b.style.left = (innerWidth - w) / 2 + 'px'; b.style.top = Math.max(50, (innerHeight - b.offsetHeight) * .4) + 'px'; b.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1.03)' }, { transform: 'none' }], 200);
    // 길게 눌러 연 손을 뗄 때는 닫히지 않게, 새로 누를 때만 닫음
    const t0 = performance.now(); await new Promise(r => { let arm = false; skipSay = r; el.onpointerdown = () => { arm = true; }; el.onclick = e => { if ((arm || !e.detail) && performance.now() - t0 > 350) r(); }; }); skipSay = null; if (el) el.onpointerdown = null; said = 0; last = ''; if (!el) return; seenSk = true; el.onclick = null; el.classList.remove('done', 'look'); SFX.play('click'); draw();
  }
  document.addEventListener('click', e => { if (on && !said && !busy && mode === 'play' && S.turn === ME && step().look && !seenSk && skEl()?.parentElement.contains(e.target)) { e.stopPropagation(); e.preventDefault(); look(); } }, true);
  // ── 진형 둘러보기 ── 진형 정보를 열고 → 방진을 골라 → 설명을 본 뒤 직접 만들기로. 실제 진형 창을 그대로 씀
  const popOn = () => $('fmpop').classList.contains('show'), sheetOn = () => document.body.classList.contains('fmopen');
  const bkEl = () => (sheetOn() ? document.querySelector(`#fmp .fmr [data-f="${step().form}"]`) : document.querySelector(POR.matches ? '#fmp .fmb' : '#fmp .fmall'));
  const bookEnd = () => { fmClose(); fmSheet(false); bk = 0; if (i < TUTD.steps.length - 1) i++; last = ''; draw(); };
  document.addEventListener('click', e => {
    if (!on || !el || !step().ui) return; const t = e.target;
    if (!said && t.closest('#fmp') && !bkEl()?.contains(t)) { e.stopPropagation(); e.preventDefault(); if (performance.now() - noAt > 1300) { noAt = performance.now(); deny('밝은 곳을 눌러 보세요'); } return; }
    setTimeout(draw, 0); setTimeout(draw, 230); // 창이 열리는 움직임이 끝난 자리에 다시 맞춤
  }, true);
  /** 지금 밝힐 곳들. 마지막 것이 눌러야 할 곳 */
  const spots = () => {
    if (step().ui) return popOn() ? [rect($('fmpop'))] : [sheetOn() ? rect(document.querySelector('#fmp .fmr')) : null, rect(bkEl())];
    const d = step().do; if (!d) return [rect($('bPass'))]; const P = S.players[ME];
    if (d.type === 'pass') return [rect($('bPass'))];
    const ok = rect($('pvbar').querySelector('.pvb button'));
    if (d.type === 'skill') { const c = skEl(); return pvInfo ? [rect(c), rect(c?.parentElement.querySelector('.actb')), ok].filter(Boolean) : needLook() ? [rect(c)] : [rect(c), rect(c?.parentElement.querySelector('.actb'))].filter(Boolean); }
    const u = P.hand.find(x => x.card.name === d.name), h = u && rect(document.querySelector(`#hand .card[data-uid="${u.uid}"]`)), c = d.col != null ? rect(cellOf(d)) : null;
    if (pvInfo && !dragging()) return [c || h, ok]; // 눌러서 놓는 중: 임시로 놓인 칸과 확정
    const to = c || foeRow(d.row); if (dragging()) return [to]; if (sel?.uid === u?.uid && c) return [h, c];
    return FEEL.on ? [h, to] : c ? [c, h] : [h]; // 끌어 놓기: 카드에서 놓을 곳까지 손가락이 따라감
  };
  function draw() {
    if (!on || !el) return; document.body.classList.toggle('tutbk', !!step().ui); const me = !busy && S.turn === ME && S.phase === 'play' && mode === 'play' && !document.querySelector('#ov,.sc');
    const show = said || me, low = innerWidth > innerHeight && innerHeight < 480; el.classList.toggle('low', low); el.classList.toggle('hide', !show && !low); if (!show) { last = ''; return; } if (said) return;
    if (step().ui) { if (popOn()) bk = 2; else if (bk === 2) return bookEnd(); else { if (sheetOn() && !bk) bkEl()?.scrollIntoView({ block: 'nearest' }); bk = +sheetOn(); } }
    const s = step(), free = !s.do && !s.ui, sp = spots().filter(Boolean), dg = dragging(), byTap = !dg && (!FEEL.on || !!sel || !!pvInfo), mv = !byTap && !dg && s.do?.type === 'play', key = JSON.stringify([i, bk, seenSk, !!pvInfo, dg, byTap, innerWidth, innerHeight, sp.map(r => [r.x | 0, r.y | 0, r.w | 0])]); if (key === last) return; last = key;
    if (s.ui) { box(bk === 2 ? { ...s, id: 'look' } : s, bk === 2 ? s.look : bk ? s.pick : POR.matches ? s.say : s.pc, false, bk === 2 ? `<button class="tgo" onclick="TUT.book()">${s.go}</button>` : ''); el.classList.remove('free'); light(sp, false, false, bk === 2); ghost(); return place(sp, true); }
    box(s, dg ? (pvInfo ? '손을 떼면 놓여요' : s.say) : pvInfo && s.do ? '*확정*을 눌러요' : s.look && seenSk ? s.then : byTap && s.tap || s.say, false); el.classList.toggle('free', free); light(sp, mv, dg); ghost(); if (free) el.querySelector('.tfin').style.display = 'none'; place(sp);
  }
  /** 만들 진형의 남은 칸을 판 위에 흐린 병사로 미리 보여 줌 */
  function ghost() {
    const F = TUTD.steps.filter(s => /^form/.test(s.id)), at = F.indexOf(step());
    el.querySelector('.tgh').innerHTML = at < 0 ? '' : F.slice(at + 1).map(s => { const r = rect(cellOf(s.do)); return r ? `<i style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">보병</i>` : ''; }).join('');
  }
  function light(sp, mv, dg, see) { // see: 보기만 하는 곳이라 손가락을 띄우지 않음 // 두 점수는 늘 밝게. 테두리는 지금 누를 곳 하나에만(끌기는 집을 카드)
    // 누를 곳은 빛 효과까지 넉넉히(PAD), 나머지는 3px. 밝은 칸끼리 겹쳐도 다시 어두워지지 않게, 어느 칸에도 안 드는 조각만 어둡게 칠한다
    const m = 3, W = innerWidth, H = innerHeight, on1 = mv ? 0 : sp.length - 1, PAD = 16;
    const holes = [...sp.map((r, k) => [r, k === on1 ? PAD : 8]), ...[...document.querySelectorAll('.pm .tot')].map(rect).filter(Boolean).map(r => [r, m])].map(([r, q]) => [Math.floor(r.x - q), Math.floor(r.y - q), Math.ceil(r.x + r.w + q), Math.ceil(r.y + r.h + q)]);
    const cut = (a, z) => [...new Set([0, z, ...holes.flatMap(h => [h[a], h[a + 2]]).map(v => Math.max(0, Math.min(z, v)))])].sort((p, q) => p - q), xs = cut(0, W), ys = cut(1, H); let path = '';
    for (let y = 0; y < ys.length - 1; y++) for (let x = 0, x0 = -1; x < xs.length; x++) { const dark = x < xs.length - 1 && !holes.some(h => xs[x] >= h[0] && xs[x] < h[2] && ys[y] >= h[1] && ys[y] < h[3]); if (dark && x0 < 0) x0 = xs[x]; if (!dark && x0 >= 0) { path += `M${x0} ${ys[y]}H${xs[x]}V${ys[y + 1]}H${x0}Z`; x0 = -1; } }
    el.querySelector('.tdim').style.clipPath = `path("${path || 'M0 0Z'}")`;
    const e = el.querySelector('.tring'), a = sp[on1], q = a?.h < 44 ? 7 : m; e.style.cssText = a ? `left:${a.x - q}px;top:${a.y - q}px;width:${a.w + 2 * q}px;height:${a.h + 2 * q}px` : 'display:none'; e.classList.toggle('go', !!a);
    // 작은 버튼은 글자를 가리지 않게 손가락이 아래에서 가리킴
    const f = el.querySelector('.tfin'), t = sp[sp.length - 1], r = dg || see ? null : mv ? sp[0] : t; f.classList.toggle('mv', !!mv); if (mv) { f.style.setProperty('--dx', t.x + t.w / 2 - r.x - r.w / 2 + 'px'); f.style.setProperty('--dy', t.y + t.h / 2 - r.y - r.h / 2 + 'px'); } f.style.display = r ? '' : 'none'; if (r) { f.style.left = Math.min(W - 44, r.h < 44 ? r.x + r.w / 2 - 12 : r.x + r.w * .66) + 'px'; f.style.top = Math.min(H - 46, r.h < 44 ? r.y + r.h + 17 : r.y + r.h * .62) + 'px'; }
  }
  /** 말풍선: 세로는 밝힌 곳과 겹치지 않는 첫 자리, 가로는 적 앞줄 왼쪽(내 칸과 적 앞줄이 모두 보임) */
  function place(sp, over) { // over: 열린 창을 피해 놓음
    const P = over && innerWidth > innerHeight && !popOn() && sheetOn() && rect(document.querySelector('#fmp .fmr')); if (P) { const b = el.querySelector('.tbox'), l = $('board').getBoundingClientRect().left + 8, w = Math.max(280, Math.min(440, P.x - l - 14)); b.style.width = w + 'px'; b.style.left = Math.max(8, P.x - 14 - w) + 'px'; b.style.top = Math.max(56, P.y + P.h / 2 - b.offsetHeight / 2) + 'px'; return; }
    const wide = !over && innerWidth > innerHeight, ef = wide && rect(document.querySelector('#grid .cell:not(.me)[data-k="0"]')); if (ef) { const b = el.querySelector('.tbox'), l = Math.max(8, $('board').getBoundingClientRect().left + 8), w = Math.max(300, Math.min(440, ef.x - l - 12)); b.style.width = w + 'px'; b.style.left = Math.max(8, ef.x - 12 - w) + 'px'; b.style.top = Math.max(56, $('grid').getBoundingClientRect().top + $('grid').offsetHeight / 2 - b.offsetHeight / 2) + 'px'; return; }
    const c0 = rect(document.querySelector('#grid .cell.ai')); if (!over && innerWidth < 600 && c0) { const b = el.querySelector('.tbox'), x = c0.x - 6; b.style.width = innerWidth - x - 8 + 'px'; b.style.left = x + 'px'; b.style.top = Math.max(50, c0.y) + 'px'; return; } // 폰: 적 뒤쪽 두 줄 자리. 적 점수와 앞줄이 보임
    const b = el.querySelector('.tbox'), g = $('grid').getBoundingClientRect(), w = Math.min(innerWidth - 16, 440); b.style.width = w + 'px'; const h = b.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, g.left + g.width / 2 - w / 2)), hit = y => sp.some(r => y < r.y + r.h + 10 && y + h > r.y - 10);
    const ys = [56, g.top + 6, innerHeight * .3, innerHeight * .5, innerHeight - h - 12], y = ys.find(y => !hit(y)) ?? 56; b.style.left = x + 'px'; b.style.top = y + 'px';
  }
  /** 두고 난 뒤의 한마디. 누르거나 잠시 지나면 넘어감 */
  const say = async (s, k) => { if (!s?.done || !on) return; const g = gen; said = 1; const at = i; i = k; el.classList.remove('hide'); el.classList.add('done'); el.classList.remove('free'); const b = box(s, s.done, true, '<em>눌러서 계속</em>'); i = at; light([]); ghost(); place([], s.id === 'book'); b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], 180); SFX.play('point', 4);
    await new Promise(r => { const t = setTimeout(r, 5200); skipSay = () => { clearTimeout(t); r(); }; const t0 = performance.now(); el.onclick = () => { if (performance.now() - t0 > 350) skipSay(); }; }); skipSay = null; said = 0; last = ''; if (g !== gen || !el) return; el.onclick = null; el.classList.remove('done'); el.classList.add('hide'); };
  let noAt = 0, fin = false;
  const stop = () => { on = false; said = 0; clearInterval(tick); skipSay?.(); if (el) { fmClose(); fmSheet(false); } el?.remove(); el = null; document.body.classList.remove('tuton', 'tutbk'); };
  const KEY = 'jjg_tut', finish = () => { try { localStorage.setItem(KEY, '1'); localStorage.setItem(INTROKEY, '1'); } catch (e) {} fin = true; }; // 초기팩보다 먼저 하므로 저장(SV)과 따로 기억
  return {
    get on() { return on; }, get done() { try { return fin || !!localStorage.getItem(KEY); } catch (e) { return fin; } }, sync: draw, stop,
    /** 둘 수 있는 수인지. 아니면 짧게 막음 */
    ok(mv, quiet) { if (tutOk(S, step(), mv)) return true; if (!quiet && performance.now() - noAt > 1300) { noAt = performance.now(); deny(document.body.classList.contains('fldrag') ? '밝은 칸에 놓아요' : '밝은 곳을 눌러 보세요'); } return false; },
    peek(c) { if (!on || !el || said || S.turn !== ME || !step().look || c.name !== step().do.name) return false; look(); return true; }, // 길게 눌러도 같은 설명
    hand: u => { const d = step().do; if (!d && !step().ui || d?.type === 'play' && u.card.name === d.name) return true; TUT.ok({ type: 'none' }); return false; },
    miss() { if (on && step().do) { noAt = performance.now(); deny('밝은 칸에 놓아요'); } }, // 다른 칸에 끌어 놓았을 때
    took() { prev = { s: step(), k: i }; if (i < TUTD.steps.length - 1) i++; last = ''; draw(); },
    async after() { if (prev && prev.s.id !== 'pass' && prev.s.do) { const p = prev; prev = null; await say(p.s, p.k); } }, // 적이 두기 전
    async late() { if (prev?.s.id !== 'pass') return; const p = prev, g = gen; prev = null; await say(p.s, p.k); if (g === gen && on && step().hello) await say({ ...step(), done: step().hello }, p.k); }, // 패스는 라운드가 끝난 뒤. 이어서 진형 소개
    book: bookEnd,
    foe() { return tutFoe(TUTD, S, foe++) || { type: 'pass' }; },
    async start() {
      stop(); runLeave(); SCO = null; document.querySelectorAll('.sc,#lobby').forEach(e => e.remove()); $('scb')?.remove(); SFX.play('click');
      const g = ++gen; battleReset(tutGame(TUTD, { cards: CARDS, soldiers: SOLDIERS, weather: WEATHER, leaders: LEADERS })); S.auto = [false, true]; mode = 'mull'; on = true; i = foe = 0; prev = null; seenSk = false; bk = 0; render(); await vsIntro(); if (g !== gen) return;
      fxSkip = false; if (!CALM.matches) await dealShow(g, true); if (g !== gen) return; dealSet.clear(); mode = 'play'; busy = false; make(); render(); await say({ id: 'intro', learn: TUTD.intro.learn, done: TUTD.intro.say }, -1); if (g !== gen) return; render(); tick = setInterval(draw, 350); // 카드가 움직이거나 화면이 바뀌면 밝힌 자리도 따라감
    },
    skip() { overlay('<h2>튜토리얼을 그만둘까요?</h2><div class="meta">게임 방법에서 언제든 다시 할 수 있어요.</div><div style="margin-top:10px"><button id="tq">그만두기</button> <button onclick="closeOv();TUT.sync()">계속하기</button></div>'); $('ov').classList.add('ovx'); $('tq').onclick = () => { finish(); lobby(); }; draw(); },
    end() { // 이겼을 때: 배운 것 세 가지와 다음 할 일(처음이면 초기팩)
      stop(); finish(); const first = !svLoad(); BGM.scene('win', 2); SFX.play('victory'); const P = ['place', 'form3', 'smash'], T = ['전력 합으로 승부', '진형을 맞추면 배율', '파괴로 진형 깨기'];
      overlay(`<div class="tend"><h1>튜토리얼 완료!</h1><div class="tl">${P.map((k, q) => `<section><div class="tp">${PIC[k](k !== 'place')}</div><b>${T[q]}</b></section>`).join('')}</div><button class="cta" id="tgo">${first ? '초기팩 받기' : '출전하기'}</button>${first ? '' : '<button id="tlb">로비로</button>'}</div>`); $('ov').classList.add('ovx');
      if (!first) $('tlb').onclick = () => lobby(); $('tgo').onclick = () => { lobby(); first ? starterPick() : lobbyGo('go'); };
    }
  };
})();

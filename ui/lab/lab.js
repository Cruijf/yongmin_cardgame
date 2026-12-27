// ── 난이도 시험판: 주소 끝에 ?lab을 붙이면 로비 대신 열림. 저장은 따로(PRE에서 이름을 바꿔 둠)라 본 게임 기록과 섞이지 않는다 ──
// 한 판: 전투·내 덱 완성도·적 수치를 정해 바로 싸움(할 일이 전투 하나뿐인 런을 만들어 연승 화면을 그대로 씀)
// 기록은 깃허브 이슈로 올림: 토큰 없이, 내용이 채워진 새 이슈 화면을 열고 사용자가 등록을 누름. 줄 형식은 tools/lab_read.mjs가 읽음
// 연승: 보정값을 RUND.cfg에 더한 뒤 평소처럼 진행
const LAB = LABON ? (() => {
  const KEY = 'jjg_lab', CFG0 = JSON.parse(JSON.stringify(RUND.cfg)), copy = o => JSON.parse(JSON.stringify(o));
  const AIN = ['쉬움', '지금 AI', '어려움'], LV = ['약함', '보통', '좋음', '최상'], QN = ['아무나', '강한 장수', '인연까지 맞춤'], BOSSN = ['없음', '보통', '강화'];
  const B0 = { runSetup, runBadge, runEnd, runSave, lobby };
  let L, single = false, R1 = null;
  const save = () => localStorage.setItem(KEY, JSON.stringify(L));
  const pick = (a, r) => a[Math.floor(r() * a.length)], lead = id => LEADERS.find(l => l.id === id), route = runRoute({ cfg: CFG0 });
  const leadersOf = f => LEADERS.filter(l => l.faction === f && !l.scenarioOnly);
  // 그 전투까지 왔을 때의 덱: b 이긴 보스, e 지나온 정예전 기회, c 야영지 횟수
  const deckOf = (n, lv) => { const b = Math.floor(n / 4), e = Math.floor((n + 1) / 4), c = n - b, h = Math.ceil(c / 2), cut = Math.floor((c - h) / 2), up = c - h - cut;
    return [{ hero: c, s: b, cut: 0, up: 0, relic: 1 + b, q: 0 }, { hero: h, s: b, cut, up, relic: 1 + b, q: 1 }, { hero: h + e, s: b, cut, up, relic: 1 + b + e, q: 2 }, { hero: h + b, s: b + e, cut, up, relic: 1 + b + e, q: 2 }][lv]; };
  const foeOf = (f, n, el) => { const d = route[n], x = d.of ? d.of[el ? 1 : 0] : d; return { cap: x.cap + CFG0.nations[f].foe, pow: 0, hc: x.hc || 0, boss: x.boss ? 1 : 0 }; };
  function preset(o) { // 전투를 고르면 그 전투의 지금 수치로
    if (!route[o.n].of) o.el = 0; Object.assign(o, deckOf(o.n, o.lv), foeOf(o.f, o.n, o.el)); if (o.ef === o.f) o.ef = RUN_NATIONS.find(x => x !== o.f);
    if (lead(o.l)?.faction !== o.f) o.l = CFG0.nations[o.f].lord; if (lead(o.eld)?.faction !== o.ef || o.boss) o.eld = CFG0.nations[o.ef].lord; return o;
  }
  const RUN0 = () => ({ cap: [0, 0, 0], pow: 0, hc: 0, ai: 1, food: CFG0.food, drill: CFG0.sites.drill.power });
  const ONE0 = () => preset({ f: 'wu', l: '', n: 4, el: 0, lv: 1, seed: 1, ef: 'wei', eld: '', ai: 1 });
  function build(o) { // 설정 → 전투 하나짜리 런
    RUND.cfg = CFG0; const r = rng(o.seed * 7919 + 17), R = newRun(o.f, o.l, RUND, o.seed), ln = lead(o.l).name, card = id => CID[id];
    const val = c => { const own = new Set(R.deck.map(id => card(id).name)); return c.power + (c.tier === 'S' ? 2 : 0) + (o.q > 1 ? 1.5 * BONDS.filter(z => z.who.includes(c.name) && z.who.some(n => n !== c.name && own.has(n))).length + 2 * runRelicFit(R, c).length : 0); };
    const best = (a, f) => o.q ? [...a].sort((x, y) => f(y) - f(x))[0] : pick(a, r);
    R.relics = []; for (let i = 0; i < o.relic; i++) { const a = []; const left = relicPool(R.f, R.leader, false).filter(k => !R.relics.includes(k)); if (i % 3 === 2) left.unshift(...relicPool(R.f, R.leader, true).filter(k => !R.relics.includes(k))); while (a.length < 3 && left.length) a.push(left.splice(Math.floor(r() * left.length), 1)[0]); if (a.length) R.relics.push(best(a, k => R.deck.filter(id => RELICS[k].like(card(id))).length)); }
    const hire = s => { const all = CARDS.filter(c => c.faction === o.f && c.name !== ln && !R.deck.includes(c.id)), a = []; for (let i = 0; i < 3; i++) { const t = s ? 'S' : r() < .47 ? 'A' : 'B', p = all.filter(c => !a.includes(c)), q = p.filter(c => c.tier === t); const z = q.length ? q : s ? [] : p.filter(c => c.tier !== 'S'); if (z.length) a.push(pick(z, r)); } if (a.length) R.deck.push(best(a, val).id); };
    for (let i = 0; i < o.s; i++) hire(true); for (let i = 0; i < o.hero; i++) hire(false);
    for (let i = 0; i < o.cut && RUN_SITES.barracks.can(R, RUND); i++) RUN_SITES.barracks.act(R, RUND, RUN_SITES.barracks.cards(R, RUND)[0]);
    for (let i = 0; i < o.up; i++) { const a = RUN_SITES.drill.cards(R, RUND); if (a.length) RUN_SITES.drill.act(R, RUND, o.q ? a[0] : pick(a, r)); }
    const E = lead(o.eld), deck = autoDeck(CARDS, SOLDIERS, o.ef, o.cap, { exclude: E.name, jitter: 3, rnd: r }).map(c => c.id);
    R.acts = RUN_NATIONS.filter(f => f !== o.f && f !== o.ef); R.acts.splice(Math.floor(o.n / 4), 0, o.ef); R.at = route.length; R.feats = { act: 0, ids: [], done: [], paid: true };
    R.queue = [{ t: 'fight', f: o.ef, leader: E.id, deck, hc: o.hc, ai: 0, boss: o.boss ? CFG0.nations[o.ef].boss : null, elite: !!o.el, seed: Math.floor(Math.random() * 1e9), n: o.n }]; return R;
  }
  const powered = (c, p) => c.type === 'weather' || !p ? c : { ...c, power: Math.max(0, c.power + p) };
  const cur = () => single ? L.one : L.run;
  runSetup = (R, D, b) => { const o = B0.runSetup(R, D, b), x = cur(); o.decks[1] = o.decks[1].map(c => powered(c, x.pow)); if (single && o.boss) o.boss = { p: 1, rule: o.boss.rule, ...(x.boss > 1 ? { up: true } : {}) }; return o; };
  runSave = () => { if (!single) B0.runSave(); };
  runBadge = () => { B0.runBadge(); if (single) { const b = $('stk'); b.innerHTML = `<b>시험</b> <small>${L.one.n + 1}번째 전투 · AI ${AIN[L.one.ai]}</small>`; b.onclick = null; } };
  const wl = w => w === ME ? '승' : w === AI ? '패' : '무', sg = n => n > 0 ? '+' + n : n;
  const foeTx = (x, cap) => `적 비용 ${cap}, 전력 ${sg(x.pow)}, 라운드 점수 ${sg(x.hc)}, AI ${AIN[x.ai]}`;
  const note = (w, tx, d) => { L.log.unshift({ w: wl(w), sc: S.history.map(h => h.scores.join(':')).join(' '), tx, d, feel: '' }); L.log = L.log.slice(0, 60); save(); };
  const FEEL3 = ['쉬움', '적당', '어려움'], feelBox = () => `<div class="labfe"><small>어땠나요?</small>${FEEL3.map(t => `<button data-t="${t}" onclick="LAB.feel(this)">${t}</button>`).join('')}</div>`;
  runEnd = w => {
    if (!single) { const R = RUN.db.run, st = runNow(R), i = Math.floor(st.n / 4); note(w, `연승 ${st.n + 1}번째${st.boss ? ' 보스' : st.elite ? ' 정예' : ''} · 내 ${FAC[R.f]} ${R.deck.length}장, 보물 ${R.relics.length} · ${FAC[st.f]} 막별 비용 ${sg(L.run.cap[i])}, 전력 ${sg(L.run.pow)}, 라운드 점수 ${sg(L.run.hc)}, AI ${AIN[L.run.ai]}`, ['r', R.f, R.leader, st.n, st.boss ? 2 : st.elite ? 1 : 0, R.deck.length, runDeck(R, RUND).reduce((a, c) => a + c.power, 0), R.relics.length, R.wins, R.losses, st.f, L.run.cap[i], L.run.pow, L.run.hc, L.run.ai, L.run.food, L.run.drill, R.asc || 0, R.seed]); B0.runEnd(w); document.querySelector('#ov .rfin')?.insertAdjacentHTML('afterend', feelBox()); return; }
    const o = L.one; runLeave(); note(w, `한 판 ${o.n + 1}번째${o.boss ? ' 보스' : o.el ? ' 정예' : ''} · 내 ${FAC[o.f]} ${lead(o.l).name}, 영입 ${o.hero}·S급 ${o.s}·버림 ${o.cut}·강화 ${o.up}·보물 ${o.relic}(${QN[o.q]}) · ${FAC[o.ef]} ${lead(o.eld).name}, ${foeTx(o, o.cap)}${o.boss ? `, 보스 ${BOSSN[o.boss]}` : ''}`, ['o', o.f, o.l, o.n, o.el, o.lv, o.hero, o.s, o.cut, o.up, o.relic, o.q, o.ef, o.eld, o.cap, o.pow, o.hc, o.ai, o.boss, o.seed]);
    endScreen(w, { html: feelBox(), bt: '<button class="bp" onclick="LAB.fight()">같은 설정으로 다시</button><button onclick="lobby()">수치 바꾸기</button>' });
  };
  function fight() { single = true; closeOv(); document.querySelectorAll('.ov').forEach(e => e.remove()); R1 = build(L.one); RUN.db = { ...runBlank(), run: R1 }; runBattle(); }
  function applyRun() { const c = copy(CFG0), x = L.run; c.acts.forEach((a, i) => a.forEach(d => (d.of || [d]).forEach(z => { z.cap += x.cap[i]; z.hc = (z.hc || 0) + x.hc; }))); c.food = x.food; c.sites.drill.power = x.drill; c.sites.drill.max = x.drill * 2; RUND.cfg = c; }
  function goRun() { single = false; RUN.db = null; applyRun(); const d = runLoad(); d.top = Object.fromEntries(RUN_NATIONS.map(f => [f, CFG0.asc.length])); RUN.asc = Object.assign({ wei: 0, shu: 0, wu: 0, qun: 0 }, RUN.asc); runHome(); }

  // ── 화면 ──
  const seg = (k, list, v) => `<div class="lseg">${list.map(([id, t]) => `<button data-k="${k}" data-v="${id}" class="${String(id) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const bar = (k, name, v, lo, hi, now) => `<div class="lbar" data-k="${k}" data-lo="${lo}" data-hi="${hi}"><b>${name}</b><span><output>${lo < 0 ? sg(v) : v}</output>${now === undefined || now === v ? '' : `<small>게임 ${lo < 0 ? sg(now) : now}</small>`}</span><button data-d="-1" aria-label="${name} 줄이기">−</button><input type="range" min="${lo}" max="${hi}" value="${v}" aria-label="${name}"><button data-d="1" aria-label="${name} 늘리기">+</button></div>`;
  const list = (cs, extra) => { const h = cs.filter(c => !c.soldier && c.type !== 'weather').sort((a, b) => b.power - a.power); return `<div class="lcards">${h.map(c => mini(c)).join('')}<small>${extra}병사 ${cs.length - h.length}장 · 전력 합 ${cs.reduce((a, c) => a + c.power, 0)}</small></div>`; };
  function oneHtml() {
    const o = L.one, now = foeOf(o.f, o.n, o.el), P = deckOf(o.n, o.lv), R = build(o), mine = runDeck(R, RUND), foe = R.queue[0].deck.map(id => powered(CID[id] || SOLDIERS.find(c => c.id === id), o.pow));
    return `<section><h3>어느 전투</h3><div class="lnums">${route.map(d => `<button data-k="n" data-v="${d.n}" class="${d.n === o.n ? 'on' : ''}${d.boss ? ' bs' : ''}">${d.n + 1}${d.boss ? '<i>보스</i>' : ''}</button>`).join('')}</div>${route[o.n].of ? seg('el', [[0, '일반전'], [1, '정예전']], o.el) : ''}<p>전투를 고르면 지금 게임의 수치로 채워져요</p></section>
    <section><h3>내 덱</h3>${seg('f', RUN_NATIONS.map(f => [f, FAC[f]]), o.f)}<label>지도자 <select data-k="l">${leadersOf(o.f).map(l => `<option value="${l.id}"${l.id === o.l ? ' selected' : ''}>${l.name}</option>`).join('')}</select></label>
    <h4>덱 완성도</h4>${seg('lv', LV.map((t, i) => [i, t]), Object.keys(P).every(k => P[k] === o[k]) ? o.lv : -1)}
    ${bar('hero', '영입한 장수', o.hero, 0, 14)}${bar('s', 'S급 장수', o.s, 0, 5)}${bar('cut', '버린 카드', o.cut, 0, 10)}${bar('up', '강화 횟수', o.up, 0, 10)}${bar('relic', '보물', o.relic, 0, 8)}
    <h4>장수 고르는 방식</h4>${seg('q', QN.map((t, i) => [i, t]), o.q)}
    ${list(mine, `모두 ${mine.length}장 · `)}<div class="lrel">${R.relics.map(k => `<i>${RELICS[k].name}</i>`).join('')}</div><button class="lre" data-act="seed">다른 장수로 다시 뽑기</button></section>
    <section><h3>적</h3>${seg('ef', RUN_NATIONS.filter(f => f !== o.f).map(f => [f, FAC[f]]), o.ef)}<label>지도자 <select data-k="eld">${leadersOf(o.ef).map(l => `<option value="${l.id}"${l.id === o.eld ? ' selected' : ''}>${l.name}</option>`).join('')}</select></label>
    ${bar('cap', '덱 비용 (장수의 질)', o.cap, 24, 90, now.cap)}${bar('pow', '모든 카드 전력', o.pow, -3, 5, 0)}${bar('hc', '라운드마다 받는 점수', o.hc, -5, 10, now.hc)}
    <h4>AI 실력</h4>${seg('ai', AIN.map((t, i) => [i, t]), o.ai)}<h4>보스 규칙</h4>${seg('boss', BOSSN.map((t, i) => [i, t]), o.boss)}${list(foe, '')}</section>`;
  }
  function runHtml() {
    const x = L.run, R = LAB_R();
    return `<section><h3>적</h3><p>지금 게임 수치에 더하는 값이에요. 0이면 지금 게임과 같아요</p>${[0, 1, 2].map(i => bar('cap.' + i, `${i + 1}막 적 덱 비용`, x.cap[i], -20, 30)).join('')}${bar('pow', '적 모든 카드 전력', x.pow, -3, 5)}${bar('hc', '적이 라운드마다 받는 점수', x.hc, -5, 10)}<h4>AI 실력</h4>${seg('ai', AIN.map((t, i) => [i, t]), x.ai)}</section>
    <section><h3>나</h3>${bar('food', '군량', x.food, 1, 5, CFG0.food)}${bar('drill', '강화 한 번에 오르는 전력', x.drill, 1, 6, CFG0.sites.drill.power)}<p>${R ? `${FAC[R.f]} ${R.wins}승까지 진행 중이에요. 덱 비용과 라운드 점수는 새로 만나는 적부터, 전력과 AI는 다음 전투부터 바뀌어요.` : '나라와 지도자는 시작한 뒤에 골라요'}</p></section>`;
  }
  const LAB_R = () => { try { return JSON.parse(localStorage.getItem(RUNKEY))?.run; } catch (e) { return null; } };
  const fresh = () => L.log.filter(x => !x.up);
  const lineOf = x => [({ 승: 'W', 패: 'L', 무: 'D' })[x.w], FEEL3.indexOf(x.feel) + 1, x.sc.replace(/:/g, '-').replace(/ /g, '_') || '-', ...(x.d || ['t', x.tx])].join('~');
  function send() { // 주소 길이에 한도가 있어 넘치면 나눠서 올림(오래된 것부터)
    const last = Math.max(0, ...L.log.map(x => x.up || 0)), src = (fresh().length ? fresh() : L.log.filter(x => x.up === last)).reverse(), take = []; let len = 0;
    for (const x of src) { const n = encodeURIComponent(lineOf(x)).length + 3; if (take.length && len + n > 5500) break; take.push(x); len += n; }
    const t = new Date(), d = `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`, id = fresh().length ? last + 1 : last; take.forEach(x => { x.up = id; }); save();
    const url = `https://github.com/Cruijf/yongmin_cardgame/issues/new?title=${encodeURIComponent(`난이도 시험 기록 ${d} (${take.length}판)`)}&body=${encodeURIComponent('```\nlab1 ' + VER() + '\n' + take.map(lineOf).join('\n') + '\n```')}`;
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.click(); draw(); return url;
  }
  const VER = () => document.querySelector('meta[name="jjg-ver"]')?.content || '-';
  function logHtml() {
    const g = L.log, n = t => g.filter(x => x.w === t).length;
    return `<section class="wide"><h3>기록 <small>${g.length}판 · ${n('승')}승 ${n('패')}패${n('무') ? ` ${n('무')}무` : ''}</small></h3>${g.length ? `<div class="lbt"><button class="lbgh" data-act="send">${fresh().length ? `깃허브에 올리기 (${fresh().length}판)` : '마지막 기록 다시 올리기'}</button><button data-act="copy">기록 복사</button><button data-act="clear">기록 지우기</button></div><p>깃허브 화면이 열리면 초록색 등록 버튼을 눌러야 저장돼요. 공개 저장소라 누구나 볼 수 있고, 시험 수치와 승패만 올라가요</p><div class="llog">${g.slice(0, 12).map(x => `<div><b class="${x.w === '승' ? 'w' : 'l'}">${x.w}</b><span>${x.tx}<small>${x.sc}${x.feel ? ` · 소감 ${x.feel}` : ''}</small></span></div>`).join('')}</div>` : '<p>싸운 결과가 여기에 쌓여요</p>'}</section>`;
  }
  function draw() {
    const old = document.querySelector('.labv .body'), y = old ? old.scrollTop : 0; single = false;
    const b = scr('난이도 시험판', ['한 판', '연승 전체'], L.tab, i => { L.tab = i; save(); SFX.play('click'); draw(); }); const sc = b.closest('.sc'); sc.classList.add('labv'); const bk = sc.querySelector('.bk'); bk.onclick = () => { location.href = location.pathname; }; bk.title = '게임으로'; bk.setAttribute('aria-label', '게임으로');
    b.innerHTML = `<div class="labw">${L.tab ? runHtml() : oneHtml()}${logHtml()}</div><div class="lgo"><button data-act="reset">지금 게임 수치로</button><button class="go" data-act="go">${L.tab ? LAB_R() ? '연승 이어하기' : '연승 시작' : '이 설정으로 싸우기'}</button></div>`;
    b.scrollTop = y;
    const o = L.tab ? L.run : L.one;
    const set = (k, v) => {
      if (k.startsWith('cap.')) o.cap[+k[4]] = v; else o[k] = ['f', 'l', 'ef', 'eld'].includes(k) ? v : +v;
      if (!L.tab) { if (['n', 'el', 'f'].includes(k)) preset(o); if (k === 'lv') Object.assign(o, deckOf(o.n, o.lv)); if (k === 'ef') o.eld = CFG0.nations[o.ef].lord; if (k === 'boss' && o.boss) o.eld = CFG0.nations[o.ef].lord; }
      save(); draw();
    };
    b.querySelectorAll('button[data-k]').forEach(e => e.onclick = () => { SFX.play('click'); set(e.dataset.k, e.dataset.v); });
    b.querySelectorAll('select').forEach(e => e.onchange = () => set(e.dataset.k, e.value));
    b.querySelectorAll('.lbar').forEach(e => { const i = e.querySelector('input'), k = e.dataset.k, lo = +e.dataset.lo, hi = +e.dataset.hi;
      i.oninput = () => { e.querySelector('output').textContent = lo < 0 ? sg(+i.value) : i.value; }; i.onchange = () => set(k, +i.value);
      e.querySelectorAll('button').forEach(z => z.onclick = () => { SFX.play('click'); set(k, Math.max(lo, Math.min(hi, +i.value + +z.dataset.d))); }); });
    const act = { seed: () => { o.seed = 1 + Math.floor(Math.random() * 1e6); save(); draw(); }, send, reset: () => { if (L.tab) L.run = RUN0(); else { o.lv = 1; o.ai = 1; preset(o); } save(); draw(); }, go: () => L.tab ? goRun() : fight(), clear: () => { L.log = []; save(); draw(); },
      copy: async () => { const t = '난이도 시험 기록\n' + L.log.map(x => `${x.w} ${x.sc}${x.feel ? ` [${x.feel}]` : ''} | ${x.tx}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('기록을 복사했어요. 채팅에 붙여 넣어 주세요'); } catch (e) { overlay(`<h2>길게 눌러 복사하세요</h2><textarea class="labta" readonly>${t}</textarea><div class="sbb"><button onclick="closeOv()">닫기</button></div>`); $('ov').style.zIndex = 60; $('ov').querySelector('textarea').select(); } } };
    b.querySelectorAll('[data-act]').forEach(e => e.onclick = () => { SFX.play('click'); act[e.dataset.act](); });
  }
  lobby = () => { B0.lobby(); $('lobby').remove(); draw(); };
  return {
    start() {
      try { L = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (!L?.one || !L.run || !L.log) L = { tab: 0, one: ONE0(), run: RUN0(), log: [] };
      if (!svLoad()) newSave('wei'); LEADERS.forEach(l => { SV.leaders[l.id] = true; }); svSave(); localStorage.setItem('jjg_tut', '1'); lobby();
    },
    fight, send, move: () => [chooseMoveLoose, chooseMove, chooseMoveDeep][cur().ai](S, AI),
    feel(b) { SFX.play('click'); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); L.log[0].feel = b.dataset.t; save(); },
  };
})() : null;

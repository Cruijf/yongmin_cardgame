// ── 연승 모드 화면. 규칙은 src/run.js, 수치는 data/run.json. 다른 모드와는 아래 함수로만 이어진다 ──
// 본체가 부르는 것: runHome(입장) runLobbyTx(로비 문구) runLeave(다른 화면으로) runEnd(전투 끝) runSaveFight(내 차례) runAiLv(적 AI 단계)
// 본체에서 쓰는 것: openBattle·battleReset(전투 화면), runPay의 SV(공훈·팩권)와 지도자 해금 여부
const RUND = { cards: CARDS, get soldiers() { return SOLDIERS; }, weather: WEATHER, leaders: LEADERS, cfg: /*RUNCFG*/{} };
const RUNKEY = 'jjg_run', RUNFACE = { wei: 'wei_037', shu: 'shu_039', wu: 'wu_011', qun: 'qun_126' };
const RUN = { on: false, db: null, f: 'wei', lead: {}, asc: {} }; // on = 지금 전투가 연승 모드 전투
// 화면 종류: 할 일(step) 종류마다 하나. 새 할 일을 추가하면 여기에 화면을 붙인다
const RUNVIEW = { fight: () => runMap(), relic: () => runRelic(), recruit: () => runNow(RUN.db.run).visit ? runVisit() : runPick(), fork: () => runFork(), nation: () => runNation(), choose: () => runChoose() };

function runLoad() {
  if (RUN.db) return RUN.db;
  const t = localStorage.getItem(RUNKEY), { store, lost } = runParse(t, RUND); RUN.db = store;
  if (lost) { localStorage.setItem(RUNKEY + '_bad', t); setTimeout(() => toast('진행 중이던 연승 저장을 읽지 못해 새로 시작해요'), 300); }
  if (t == null && SV && (SV.run || SV.runWins)) { // 첫 공개판(v1)은 보관함 저장 안에 있었음
    store.wins = SV.runWins || {}; if (SV.run) store.run = runFix(runFromV1(SV.run), RUND);
    runSave(); delete SV.run; delete SV.runWins; svSave();
  }
  return store;
}
function runSave() { if (RUN.db.run) dexNote({ cards: RUN.db.run.deck.filter(id => !CID[id]?.soldier), relics: RUN.db.run.relics }); try { localStorage.setItem(RUNKEY, JSON.stringify(RUN.db)); } catch (e) { console.warn('run save', e.message); toast('저장 공간이 부족해서 저장하지 못했어요'); } }
function runPay(p) { SV.merit += p.merit; SV.tickets += p.tickets; svSave(); return p; }
function runLeave() { RUN.on = false; $('stk')?.remove(); }
const runAiLv = () => runNow(RUN.db.run)?.ai || 0;

const runFood = n => `<span class="rfood" title="군량 ${n}/${RUND.cfg.food}">${'🍚'.repeat(n)}<i>${'🍚'.repeat(Math.max(0, RUND.cfg.food - n))}</i></span>`;
const runLen = () => runRoute(RUND).length;
const runEarly = () => scProg('wei').cleared < 3; // 위 3까지는 시나리오를 먼저 권함(잠그지는 않음)
const labOpen = () => !!SV && (!runEarly() || !!runLoad().run || Object.keys(runLoad().wins).length > 0); // 난이도 시험 모드 버튼: 처음 하는 사람에게는 숨김
function runLobbyTx() { if (!SV) return '덱을 모아 세 나라 정벌'; const d = runLoad(), n = Object.values(d.wins).reduce((a, x) => a + x, 0); return d.run ? `${FAC[d.run.f]} ${d.run.wins}/${runLen()} 진행 중` : n ? `천하통일 ${n}회` : runEarly() ? '위 3단계를 깬 뒤 추천' : '덱을 모아 세 나라 정벌'; }
const mini = c => `<span class="card" style="background-image:${imgOf(c)}" title="${c.name} · 전력 ${c.power}"></span>`;
const runTag = (c, t) => `<span class="rup">${mini(c)}<em>${t}</em></span>`;
const runMini = c => { const u = runUp(RUN.db.run, c.id); return u || c.alien ? `<span class="rup">${mini(c)}${u ? `<i>+${u}</i>` : ''}${c.alien ? '<em>투항</em>' : ''}</span>` : mini(c); }; // 단련한 장수는 +표시
const runOwnLeader = l => l.id === RUND.cfg.nations[l.faction].lord || !!SV.leaders?.[l.id];
function runScr(bg = 'lobby', kind = 'etc') { // bg: 가로 화면에 깔 배경 그림, kind: 가로 화면 배치
  const b = scr('연승 모드', [], 0, () => {}), sc = b.closest('.sc'); BGM.scene('run'); sc.classList.add('rsc', 'r-' + kind); b.innerHTML = '<div class="scm"></div>';
  if (runArt()) sc.insertAdjacentHTML('afterbegin', `<i class="rbg" style="${runBg(bg)}"></i>`); return b.firstChild;
}

function runHome() { // 저장 상태에 맞는 화면으로
  if (!svLoad()) return starterPick();
  runLeave(); closeOv(); const R = runLoad().run;
  if (!R) { runNew(); return runHello(); }
  RUNVIEW[runNow(R).t]();
}
function runHello() { // 처음 들어왔을 때 한 번: 그림으로 보는 연승 모드
  const K = 'jjg_runhi'; try { if (localStorage.getItem(K) || Object.keys(runLoad().wins).length) return; localStorage.setItem(K, '1'); } catch (e) { return; }
  const e = runEarly(), st = (i, t) => `<section>${pxIcon(i)}<b>${t}</b></section>`;
  overlay(`<div class="rhi"><h2>연승 모드</h2><div>${st('swords', '이기고')}<u>▶</u>${st('card', '장수를 모아')}<u>▶</u>${st('crown', '세 나라 정벌')}</div><p>${pxIcon('warn')} 지면 처음부터</p>${e ? '<p class="rc">위 시나리오 3단계까지 먼저 해 보길 추천해요</p>' : ''}</div><button class="cta" id="rhgo">${e ? '시나리오 먼저' : '시작하기'}</button>${e ? '<button onclick="closeOv()">바로 도전</button>' : ''}`);
  $('ov').classList.add('ovx'); $('ov').style.zIndex = 40; $('rhgo').onclick = () => { SFX.play('click'); if (e) { lobby(); lobbyGo('go'); } else closeOv(); };
}
function runPickState() { // 나라·지도자 고르기 화면의 현재 선택
  const f = RUN.f, N = RUND.cfg.nations[f], ls = LEADERS.filter(l => l.faction === f && !l.scenarioOnly).sort((a, b) => (b.id === N.lord) - (a.id === N.lord));
  return { f, N, ls, cur: ls.find(l => l.id === RUN.lead[f] && runOwnLeader(l)) || ls[0], wins: runLoad().wins, asc: Math.min(RUN.asc[f] ?? 99, runAscMax(runLoad(), f, RUND)) }; // 천명: 처음에는 열린 가장 높은 단계
}
function runPickLeader(id) { const l = LEADERS.find(x => x.id === id); if (!runOwnLeader(l)) return deny('보관함에서 공훈으로 열 수 있어요'); SFX.play('click'); RUN.lead[l.faction] = id; runNew(); }
function runStart(leader) { SFX.play('turn'); RUN.db.run = newRun(RUN.f, leader, RUND, Date.now() % 1e9, runPickState().asc); RUN.db.fight = null; runSave(); runHome(); }
function runNew() {
  if (runArt()) return runNewW();
  const { f: f0, N, ls, cur, wins, asc } = runPickState(), el = runScr();
  el.innerHTML = `<div class="scn-h">약한 덱으로 시작해 세 나라를 정벌해요</div>
  <div class="rnat">${RUN_NATIONS.map(f => `<div class="fac${f === f0 ? ' on' : ''}" data-f="${f}"><div class="card" style="background-image:url(${IMG[RUNFACE[f]]})"></div><b>${FAC[f]}</b>${wins[f] ? `<small>천하통일 ${wins[f]}회</small>` : ''}</div>`).join('')}</div>
  <div class="rsec"><h4>지도자</h4><div class="rlead">${ls.map(l => { const c = scLeaderCard(l.id), ok = runOwnLeader(l); return `<button class="${l === cur ? 'on' : ''}${ok ? '' : ' lk'}" data-l="${l.id}">${c ? mini(c) : ''}<span><b>${l.name}${ok ? '' : ' 🔒'}</b><small>${l.text}</small></span></button>`; }).join('')}</div></div>
  <div class="rsec"><h4>시작 덱 <small>장수를 모으고 병사를 빼며 키워요</small></h4><div class="rcards">${N.starter.map(n => mini(CARDS.find(c => c.name === n))).join('')}<span class="rsol">+ 병사 ${RUND.cfg.soldiers}장</span></div></div>
  ${runAscBox(f0, asc)}<button class="rgo">정벌 시작</button>`; runAscTap(el);
  el.querySelectorAll('.rnat .fac').forEach(e => e.onclick = () => { SFX.play('click'); RUN.f = e.dataset.f; runNew(); });
  el.querySelectorAll('.rlead button').forEach(e => e.onclick = () => runPickLeader(e.dataset.l));
  el.querySelector('.rgo').onclick = () => runStart(cur.id);
}
function runFoeCard(x) { // 상대 하나의 미리보기
  const L = LEADERS.find(l => l.id === x.leader), lc = scLeaderCard(x.leader), B = x.boss ? BOSS_RULES[x.boss] : null;
  const top = runFoeDeck(RUN.db.run, x, RUND).filter(c => !c.soldier).sort((a, b) => b.power - a.power).slice(0, B ? 6 : 3);
  return `<div class="nxt${B ? ' boss' : ''}"><div class="nh"><i class="fc f-${x.f}">${FAC[x.f]}</i> <b>${B ? '👑 보스 ' : x.elite ? '🔥 정예 ' : '적 지도자 '}${L.name}</b> <small>${L.text}</small></div>${B ? `<div class="nr"><b>${B.name}</b> ${bossText(x.boss, runAsc(RUND, RUN.db.run.asc).bossUp)}</div>` : ''}<div class="nc">${lc ? mini(lc) : ''}${top.map(c => c.alien ? runTag(c, '용병') : mini(c)).join('')}<small>${top.length ? `강한 장수 ${top.length}명` : '장수 없이 병사만'}</small></div></div>`;
}
function runFeatBox(R) { // 이번 막의 전공과 보스에게 간 인재
  const F = R.feats; if (!F) return ''; const boss = runNext(R)?.boss;
  return `<div class="rsec"><h4>이번 막 전공 <small>${F.paid ? '달성!' : `${RUND.cfg.feats.need}개를 이루면 A급 이상 장수가 찾아와요`}</small></h4><div class="rfeat">${F.ids.map(k => { const on = F.done.includes(k); return `<span class="${on ? 'on' : ''}"><b>${on ? '✓ ' : ''}${RUN_FEATS[k].name}</b><small>${RUN_FEATS[k].text}</small></span>`; }).join('')}</div></div>
  ${R.lost.length && !boss ? `<div class="rsec"><h4>보스의 용병 <small>고르지 않은 장수 중 가장 강한 장수예요</small></h4><div class="rcards">${R.lost.map(id => runTag(CID[id], '용병')).join('')}</div></div>` : ''}`;
}
function runFoeBox(R) { const x = runNext(R); return !x ? '' : x.t === 'choose' ? `<div class="rsec"><h4>다음 상대 <small>둘 중 하나를 고르게 돼요</small></h4>${x.options.map(runFoeCard).join('')}</div>` : `<div class="rsec">${runFoeCard(x)}</div>`; }
function runDeckBox(R) { const d = runDeck(R, RUND), hs = d.filter(c => !c.soldier).sort((a, b) => b.power - a.power), n = d.length - hs.length; return `<div class="rsec"><h4>내 덱 <small>${d.length}장</small>${runRelicBox(R)}</h4><div class="rcards">${hs.map(runMini).join('')}${n ? `<span class="rsol">+ 병사 ${n}장</span>` : ''}</div></div>`; }
/** 고르기 화면 아래에 붙는 정보: 다음 상대·전공·내 덱 (가로 화면은 지휘대 한 줄) */
const runInfo = (R, foe = true) => runArt() ? runHudW(R, foe) : `${foe ? runFoeBox(R) : ''}${runNow(R).t === 'nation' ? '' : runFeatBox(R)}${runDeckBox(R)}`;
const runLand = R => R.acts[runRoute(RUND)[Math.min(runPos(R), runLen() - 1)].act] || 'lobby'; // 지금 정벌 중인 나라
function runMap() {
  if (runArt()) return runMapW();
  const el = runScr(), R = RUN.db.run, pos = runPos(R), route = runRoute(RUND), act = route[pos].act, mid = !!RUN.db.fight;
  el.innerHTML = `<div class="rtop"><span>${FAC[R.f]} · ${LEADERS.find(l => l.id === R.leader).name}</span><span>${pos + 1}/${route.length}</span>${runFood(R.food)}</div>
  <div class="rmap">${RUND.cfg.acts.map((_, i) => `<div class="ract${i === act ? ' cur' : i > act ? ' lock' : ''}"><span>${R.acts[i] ? FAC[R.acts[i]] : '?'}<small>${i < act ? '정벌 완료' : i === act ? '정벌 중' : ''}</small></span>${route.filter(d => d.act === i).map(d => `<div class="rdot${d.boss ? ' boss' : ''}${d.n < pos ? ' done' : d.n === pos ? ' now' : ''}">${d.n < pos ? '✓' : d.boss ? '👑' : d.n + 1}</div>`).join('')}</div>`).join('')}</div>
  ${runFoeBox(R)}${runFeatBox(R)}${runDeckBox(R)}<div class="rbt"><button class="rgo">${mid ? '전투 이어하기' : '출전'}</button><button class="rlink">런 포기</button></div>`;
  el.querySelector('.rgo').onclick = runBattle; el.querySelector('.rlink').onclick = runGiveup;
}
function runGiveup() {
  const R = RUN.db.run;
  overlay(`<h2>런을 포기할까요?</h2><div class="meta">모은 덱이 사라져요. 이긴 전투만큼 공훈을 받아요(+${R.wins * RUND.cfg.endMerit}).</div><div class="sbb"><button class="bp" id="rgv">포기</button><button onclick="closeOv()">계속하기</button></div>`); $('ov').style.zIndex = 40;
  $('rgv').onclick = () => { const p = runQuit(R, RUND); runArchive(RUN.db, R, Date.now()); runSave(); runPay(p); runHome(); };
}
function runNation() { // 다음에 정벌할 나라 고르기
  const el = runScr('lobby', 'pickn'), R = RUN.db.run, st = runNow(R);
  el.innerHTML = `<div class="rtop"><span>${R.acts.length ? '다음에' : '먼저'} 정벌할 나라를 고르세요</span>${runFood(R.food)}</div>
  <div class="rnats">${st.options.map(f => { const N = RUND.cfg.nations[f], B = BOSS_RULES[N.boss], L = LEADERS.find(l => l.id === N.lord); return `<button data-f="${f}">${runArt() ? `<i style="${runBg(f)}"></i>${runBust(N.lord)}` : mini(scLeaderCard(N.lord))}<span><b>${FAC[f]}</b><small>보스 ${L.name}</small><em>${B.name}</em><small>${bossText(N.boss, runAsc(RUND, R.asc).bossUp)}</small></span></button>`; }).join('')}</div>
  <div class="meta">나중에 만날수록 적이 강해져요</div>${runInfo(R, false)}`;
  el.querySelectorAll('.rnats button').forEach(b => b.onclick = () => { SFX.play('turn'); runDo(R, { t: 'nation', f: b.dataset.f }, RUND); runSave(); runHome(); });
}
function runChoose() { // 일반전과 정예전 중에 고르기
  const el = runScr(runLand(RUN.db.run), 'duel'), R = RUN.db.run, st = runNow(R), S1 = x => Math.round((1 - (1 - x) ** RUND.cfg.offers) * 100);
  el.innerHTML = `<div class="rtop"><span>상대를 고르세요</span>${runFood(R.food)}</div>
  <div class="rduel">${st.options.map((x, k) => { const d = runDef(RUND, { n: st.n, k }), rt = d.win.find(w => w.t === 'recruit'); return `<div class="${x.elite ? 'el' : ''}">${runArt() ? `<i style="${runBg(x.elite ? 'boss' : x.f)}"></i>${runBust(x.leader)}` : ''}<h4>${x.elite ? '정예전' : '일반전'}</h4>${runFoeCard(x)}<p>공훈 ${d.pay.merit}${d.win.some(w => w.t === 'relic') ? ' · 보물' : ''}${rt ? ` · 장수 영입(S급 ${S1(RUND.cfg.rates[rt.rate].S)}%)` : ''} · 야영지${rt?.defect ? '<br>적장 1명이 투항 후보로 나와요' : ''}</p><button class="rgo" data-k="${k}">${x.elite ? '정예전 도전' : '일반전 선택'}</button></div>`; }).join('')}</div>
  <div class="meta">한번 고르면 이길 때까지 바꿀 수 없어요</div>${runInfo(R, false)}`;
  el.querySelectorAll('.rgo').forEach(b => b.onclick = () => { SFX.play('click'); runDo(R, { t: 'choose', k: +b.dataset.k }, RUND); runSave(); runBattle(); });
}
function runVisit() { // 무작위 장수 1명이 야영지로 찾아옴: 뒤집힌 카드가 드러나고, 맞이하거나 돌려보냄
  const el = runScr(runLand(RUN.db.run), 'visit'), R = RUN.db.run, st = runNow(R), c = CID[st.offers[0]], fame = st.visit === 'fame';
  el.innerHTML = `<div class="rtop"><span>${fame ? '명성을 듣고 찾아왔어요' : '객잔에서 만난 장수'}</span>${runFood(R.food)}</div>${runCamp(R)}
  <div class="rvis t${c.tier}"><div class="rvc"><i class="bk"></i></div><div class="rvt"><b>${c.name}</b><span>${chipsOf(c).filter(x => x.sec === '능력' || x.sec === '병종').map(x => `<i class="k ${x.cls}">${x.html}</i>`).join('')}</span></div></div>
  <div class="rvb"><button class="rgo">맞이하기</button><button class="rlink">돌려보내기</button></div>${runInfo(R)}`;
  runFire(el); const k = cardEl({ card: c, power: c.power }, ''), v = el.querySelector('.rvis'); k.classList.add('rwk'); el.querySelector('.rvc').append(k);
  setTimeout(() => { if (!v.isConnected) return; v.classList.add('open'); SFX.play(c.tier === 'B' ? 'place' : 'combo'); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 750);
  const done = id => { SFX.play(id ? 'coin' : 'click'); runDo(R, { t: 'recruit', id }, RUND); runSave(); if (id) toast(`${c.name} 합류`); runHome(); };
  el.querySelector('.rgo').onclick = () => done(c.id); el.querySelector('.rvb .rlink').onclick = () => done(null);
}
// 영입 후보의 효과 설명: 고유 스킬 → 능력 순, 없으면 병종 설명
const runSkills = c => { const sk = c.sk ? [[SKN(c.sk), (SKKO[c.sk] || '').split(':').slice(1).join(':').trim()]] : [], ch = chipsOf(c), ab = ch.filter(x => x.sec === '능력').map(x => [x.tt, x.ds]); return sk.length + ab.length ? [...sk, ...ab] : ch.filter(x => x.sec === '병종').slice(0, 1).map(x => [x.tt, x.ds]); };
function runPick() { // 3장 중 1장 영입 또는 거르기: 누르면 선택, 버튼으로 확정
  const el = runScr(RUN.db.run.f, 'pick'), R = RUN.db.run, st = runNow(R), deck = runDeck(R, RUND); dexNote({ cards: [...st.offers, st.foe].filter(Boolean) });
  el.innerHTML = `<div class="rtop"><span>장수를 영입할까요?</span>${runFood(R.food)}</div><div class="rw"></div>
  <div class="rpk"${runArt() ? '' : ' style="display:contents"'}><div class="rwi" id="rwi"></div><div class="rbt${runArt() ? '' : ' rstick'}"><button class="rgo" disabled>영입하기</button><button class="rgo rno">영입하지 않기</button></div></div>${runInfo(R)}`;
  const box = el.querySelector('.rw'), info = el.querySelector('.rwi'), go = el.querySelector('.rpk .rgo:not(.rno)'); let cur = null;
  let shut = false; const done = async id => { if (shut) return; shut = true; SFX.play(id ? 'coin' : 'click'); runDo(R, { t: 'recruit', id }, RUND); runSave(); if (id && id !== st.foe && CID[id].tier === 'S' && FEEL.level && !CALM.matches) { await heroShow(CID[id], { short: true, skip: true, tag: '합류!' }); packClose(); if (!el.isConnected) return; } runHome(); };
  const show = c => { // 고른(또는 마우스를 올린) 장수의 효과와 인연. 없으면 안내
    if (!c) { info.innerHTML = `<p>장수를 누르면 효과를 볼 수 있어요 (지금 덱 ${R.deck.length}장)</p>${st.free ? '' : '<p>고르지 않은 장수 중 가장 강한 1명은 이번 막 보스의 용병이 돼요</p>'}`; return; }
    if (c.id === st.foe) { info.innerHTML = `<p><b>${c.name}</b>투항한 적장이라 기본 전력으로만 싸워요. 결속·인연에는 들지 않아요</p>`; return; }
    info.innerHTML = runSkills(c).map(([n, d]) => `<p><b>${n}</b>${d}</p>`).join('') + runBonds(R, RUND, c, BONDS, COMBOS).slice(0, 2).map(z => `<p class="rwb"><b>♥ ${z.name}</b>${z.who.map(n => `<i class="${z.has.includes(n) ? 'on' : ''}">${n}</i>`).join('')}</p>`).join('');
  };
  const ws = []; [...st.offers, ...(st.foe ? [st.foe] : [])].map(id => CID[id]).forEach(c => {
    const foe = c.id === st.foe, w = document.createElement('div'); w.className = 'rwc' + (foe ? ' foe' : ''); const k = cardEl({ card: foe ? { ...c, alien: true } : c, power: c.power }, ''); k.classList.add('rwk');
    const cs = foe ? '<i class="k">기본 전력만</i><i class="k">결속·인연 제외</i>' : chipsOf(c).filter(x => x.sec === '능력' || x.sec === '병종').map(x => `<i class="k ${x.cls}">${x.html}</i>`).join('');
    const bd = foe ? '' : runBonds(R, RUND, c, BONDS, COMBOS).slice(0, 2).map(z => `<div class="rwn${z.n >= z.need ? ' full' : ''}">♥ ${z.name} <b>${z.n}/${z.need}</b></div>`).join('');
    w.append(k); w.insertAdjacentHTML('beforeend', `<div class="rwx"><div class="rwp">전력 ${c.power} <small>${c.tier}급</small></div><div class="rwk2">${cs}</div>${bd}${foe ? '' : runRelicFit(R, c).slice(0, 2).map(k => `<div class="rwn full">${RELICS[k].name}</div>`).join('')}</div>`);
    w.onpointerenter = e => { if (e.pointerType === 'mouse' && !box.matches('.packed')) show(c); }; w.onpointerleave = e => { if (e.pointerType === 'mouse' && !box.matches('.packed')) show(cur); };
    w.onclick = () => { SFX.play('click'); box.querySelector('.on')?.classList.remove('on'); w.classList.add('on'); cur = c; go.disabled = false; show(c); }; box.append(w); if (!foe) ws.push({ w, c });
  });
  if (ws.length) info.innerHTML = '<p>카드를 눌러 뒤집어요</p>'; runOpen(el, R.f, [R.seed, R.log.length, st.offers].join(), ws, go, () => show(null)); go.onclick = () => cur && done(cur.id); el.querySelector('.rpk .rno').onclick = () => done(null);
}
const RUNSITE = {
  barracks: { ic: '⛺', name: '버리기', text: () => RUN_SITES.barracks.can(RUN.db.run, RUND) ? `카드 ${RUN_SITES.barracks.max(RUN.db.run, RUND)}장까지 덱에서 빼요` : `덱이 ${RUND.cfg.minDeck}장이면 더 뺄 수 없어요`, ask: '버릴 카드를 고르세요', ok: '버리기' },
  drill: { ic: '⚔', name: '강화', text: () => `장수 1명의 전력 +${RUND.cfg.sites.drill.power}`, ask: '강화할 장수를 고르세요', ok: '강화' },
  hire: { ic: '🚩', name: '영입', text: () => `장수 ${RUND.cfg.offers}명 중 1명을 골라요` },
  inn: { ic: '🏮', name: '객잔', text: () => '무작위 장수 1명이 찾아와요' },
  depot: { ic: '🍚', name: '휴식', text: () => RUN_SITES.depot.can(RUN.db.run, RUND) ? `군량 ${RUND.cfg.sites.depot.food}개를 채워요` : '군량이 가득해요' },
};
function runFork() { // 야영지: 하나만 고르거나 지나감. 고를 것이 하나뿐이면 바로 카드를 고름
  const only = runNow(RUN.db.run).options; if (only.length === 1 && RUN_SITES[only[0]].cards) return runForkCard(only[0]);
  const el = runScr(runLand(RUN.db.run), 'fork'), R = RUN.db.run, st = runNow(R);
  el.innerHTML = `<div class="rtop"><span>야영지</span>${runFood(R.food)}</div>${runCamp(R)}
  <div class="rsites">${st.options.map(k => `<button data-k="${k}"${RUN_SITES[k].can(R, RUND) ? '' : ' disabled'}><i>${runArt() ? runIc(k) : RUNSITE[k].ic}</i><b>${RUNSITE[k].name}</b><small>${RUNSITE[k].text()}</small></button>`).join('')}</div>
  <div class="meta">${R.queue.find(q => q.t === 'fight' || q.t === 'choose')?.boss ? '내일은 보스전이에요. ' : ''}${st.options.length > 1 ? '하나만 고를 수 있어요' : ''}</div><button class="rlink">그냥 떠나기</button>${runInfo(R)}`;
  runFire(el);
  el.querySelectorAll('.rsites button').forEach(b => b.onclick = () => { const k = b.dataset.k; SFX.play('click'); if (RUN_SITES[k].cards) runForkCard(k); else runForkDo({ pick: k }); });
  el.querySelector('.rlink').onclick = () => runForkDo({ pick: null });
}
function runForkDo(x) {
  const R = RUN.db.run, c = x.id && CID[[x.id].flat()[0]], more = [x.id].flat().length - 1; runDo(R, { t: 'fork', ...x }, RUND); runSave();
  if (x.pick) { SFX.play({ drill: 'anvil', barracks: 'sweep', inn: 'buff', hire: 'buff' }[x.pick] || 'coin'); if (['barracks', 'drill', 'depot'].includes(x.pick)) toast(x.pick === 'barracks' ? more ? `카드 ${more + 1}장을 덱에서 버렸어요` : `${josa(c.name, '을', '를')} 덱에서 버렸어요` : x.pick === 'drill' ? `${c.name} 전력 ${c.power + runUp(R, x.id)}` : `군량 ${R.food}개`); }
  runHome();
}
function runForkCard(k) { // 카드 고르기: 누르면 선택, 버튼으로 확정
  const el = runScr(runLand(RUN.db.run), 'list'), R = RUN.db.run, X = RUNSITE[k], deck = runDeck(R, RUND), D = RUND.cfg.sites.drill, dr = k === 'drill', one = runNow(R).options.length === 1, boss = runNow(R).at === 'camp'; let cur = null;
  const ids = RUN_SITES[k].cards(R, RUND), full = dr ? [...new Set(deck.filter(c => !c.soldier && !ids.includes(c.id)).map(c => c.id))] : []; // full: 단련 한도에 닿은 장수(고를 수 없음)
  const cell = id => { const c = deck.find(x => x.id === id), n = deck.filter(x => x.id === id).length, u = runUp(R, id), mx = full.includes(id); return `<button data-id="${id}"${mx ? ' disabled' : ''}>${mini(c)}<b>${c.name}</b><small>전력 ${c.power}${dr ? mx ? '' : ` → ${c.power + D.power}` : n > 1 ? ` · ${n}장` : ''}</small>${dr ? `<small class="rlim">${mx ? `한도 +${D.max}` : `강화 +${u}/${D.max}`}</small>` : ''}</button>`; };
  el.innerHTML = `<div class="rtop"><span>${X.ask}</span></div>${dr ? `<div class="meta">${boss ? '내일은 보스전이에요. ' : ''}장수마다 전력을 +${D.max}까지 올릴 수 있어요</div>` : k === 'barracks' ? `<div class="meta">지금 덱 ${R.deck.length}장 · ${RUND.cfg.minDeck}장까지 줄일 수 있어요</div>` : ''}<div class="rpick">${[...ids, ...full].map(cell).join('')}</div>
  <div class="rbt rstick"><button class="rgo" disabled>${X.ok}</button><button class="rlink">${one ? '그냥 떠나기' : '뒤로'}</button></div>`;
  const go = el.querySelector('.rgo'), most = RUN_SITES[k].max?.(R, RUND); let bag = [];
  if (most) { // 버리기: 여러 장. 누를 때마다 1장 더 고르고, 더 고를 수 없으면 그 카드를 뺀다
    const has = id => bag.filter(x => x === id).length;
    el.querySelectorAll('.rpick button').forEach(b => b.onclick = () => {
      const id = b.dataset.id, n = has(id), own = deck.filter(x => x.id === id).length; SFX.play('click');
      if (n && (n >= own || bag.length >= most)) bag = bag.filter(x => x !== id); else { if (bag.length >= most) bag.shift(); bag.push(id); }
      el.querySelectorAll('.rpick button').forEach(x => { const m = has(x.dataset.id); x.classList.toggle('on', !!m); if (m > 1) x.dataset.n = m; else delete x.dataset.n; });
      go.disabled = !bag.length; go.textContent = bag.length ? `${X.ok} ${bag.length}/${most}` : X.ok;
    });
  } else el.querySelectorAll('.rpick button').forEach(b => b.onclick = () => { SFX.play('click'); el.querySelector('.rpick .on')?.classList.remove('on'); b.classList.add('on'); cur = b.dataset.id; if (k === 'drill') el.querySelectorAll('.rpick button').forEach(x => { const c = deck.find(y => y.id === x.dataset.id); x.querySelector('.card').outerHTML = mini(x === b ? { ...c, power: c.power + RUND.cfg.sites.drill.power } : c); }); /* 고른 장수는 숫자가 미리 오름 */ go.disabled = false; });
  if (most) go.onclick = () => bag.length && runForkDo({ pick: k, id: bag }); else go.onclick = () => cur && runForkDo({ pick: k, id: cur }); el.querySelector('.rlink').onclick = one ? () => runForkDo({ pick: null }) : runFork;
}
function runBattle() { // 저장된 전투가 있으면 이어서, 없으면 새로
  const R = RUN.db.run, st = runNow(R), fight = RUN.db.fight; SCO = null; RUN.on = true; document.querySelectorAll('.sc,#lobby').forEach(e => e.remove());
  if (!fight) return openBattle(newGame(runSetup(R, RUND, BONDS)), `${st.n + 1}번째 전투 · ${FAC[st.f]}${st.boss ? ' · 보스전!' : st.elite ? ' · 정예전!' : ''}`, runBadge);
  gen++; battleReset(oldFight(JSON.parse(JSON.stringify(fight.S)))); bossShown = S.round; mode = 'play'; busy = false;
  if (S.phase === 'over') { S.players.forEach(P => ROWS.forEach(r => { P.board[r] = []; })); S.fin = S.history.at(-1).scores; render(); return runEnd(S.winner); } // 끝난 판의 결과 연출 중에 나갔던 전투: 바로 정산
  S.players.forEach(P => { if (P.leader) Object.assign(P.leader, LEADERS.find(l => l.id === P.leader.id)); }); // 옛 버전에서 저장한 전투도 지금 규칙·설명으로(썼는지·봉인됐는지는 그대로)
  S.players.forEach(P => ROWS.forEach(r => P.board[r].forEach(u => seen.add(u.uid)))); toast('이어서 싸워요'); runBadge(); render();
  if (fight.look) return doMove({ type: 'leader', look: true }); // 카드를 보고 나갔으면 고르기부터 이어서(본 뒤에 무르지 못하게)
  if (S.turn === AI) { busy = true; after(S.round); } // 내 행동 뒤, 상대 차례 전에 나갔던 전투
}
/** 내 행동을 한 직후 저장: 결과를 보고 새로고침해도 무를 수 없다. look: 지도자 능력으로 카드를 보는 중 */
function runSaveMid(look = false) {
  const s = pend ? pend.real : S; if (s.phase !== 'play' && s.phase !== 'over') return; // over: 결과 연출 도중에 나가도 승패가 그대로 남게
  RUN.db.fight = { key: runKey(RUN.db.run), S: JSON.parse(JSON.stringify(s)), ...(look ? { look } : {}) }; runSave();
}
function runSaveFight() { // 내 차례가 온 시점의 전투를 저장
  if (S.phase !== 'play' || S.turn !== ME || pend) return;
  RUN.db.fight = { key: runKey(RUN.db.run), S: JSON.parse(JSON.stringify(S)) }; runSave();
}
function runEnd(w) {
  const db = RUN.db, R = db.run, st = runNow(R), F = R.feats, was = [...F.done], paid = F.paid, p = runDo(R, { t: 'fight', w: w === ME ? 0 : w === AI ? 1 : -1, feats: runFeatsOf(S) }, RUND);
  const got = F.done.filter(k => !was.includes(k)).map(k => RUN_FEATS[k].name), ft = got.length ? `<br><small>전공 달성: ${got.join(', ')}${F.paid && !paid && !R.end ? '<br>명성을 들은 장수가 찾아와요' : ''}</small>` : ''; runLeave(); db.fight = null;
  const am = runAscMax(db, R.f, RUND); if (R.end) runArchive(db, R, Date.now()); const an = runAscMax(db, R.f, RUND); if (an > am) delete RUN.asc[R.f]; runSave(); runPay(p);
  const food = runFood(R.food), html = R.end === 'clear' ? `👑 ${FAC[R.f]}, 천하통일!${an > am ? `<br><span class="rast open"><small>새 천명</small><b>${an}</b></span>` : ''}` : R.end ? `군량이 떨어졌어요<br><small>${R.wins}번 이기고 런이 끝났어요</small>`
    : w === ME ? `${st.boss ? `${FAC[st.f]} 정벌 완료!<br>` : ''}${R.wins}/${runLen()} ${food}${ft}` : `${food}<br><small>${w === AI ? '군량 1개를 잃었어요.' : '군량은 그대로예요.'} 같은 상대와 다시 싸워요</small>`;
  endScreen(w, { html: `<div class="rfin">${html}</div>`, bt: `<button class="bp" onclick="runHome()">${R.end ? '새 런' : w === ME ? '다음으로' : '다시 도전'}</button><button onclick="lobby()">로비로</button>`, rw: p });
}
function runBadge() { let b = $('stk'); if (!b) { b = document.createElement('div'); b.id = 'stk'; document.body.appendChild(b); } const R = RUN.db.run, B = S.boss ? BOSS_RULES[S.boss.rule] : null; b.className = B ? 'boss' : ''; b.innerHTML = `<b>${runNow(R).n + 1}</b>/${runLen()} <small>${B ? '👑 ' + B.name + ' · ' : runNow(R).elite ? '🔥 정예 · ' : ''}${R.asc ? `천명 ${R.asc} · ` : ''}군량 ${R.food} · 전공 ${R.feats.done.length}/${RUND.cfg.feats.n}</small>`; b.onclick = () => { overlay(`${runFeatBox({ ...R, lost: [] })}<div class="sbb"><button onclick="closeOv()">닫기</button></div>`); }; }

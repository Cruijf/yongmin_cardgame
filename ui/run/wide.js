// ── 연승 모드 그림 화면(PC 가로·폰 세로). 규칙·저장은 run.js와 같고 그리는 방법만 다르다. 재질은 wide.css, 세로 배치는 tall.css. 가로로 눕힌 폰은 run.js의 간단한 화면 ──
const RUNWIDE = matchMedia('(min-width:821px) and (min-height:501px) and (orientation:landscape)');
const RUNTALL = matchMedia('(max-width:820px) and (orientation:portrait)'), runArt = () => RUNWIDE.matches || RUNTALL.matches;
RUNWIDE.onchange = RUNTALL.onchange = () => { if (!RUN.on && document.querySelector('.sc.rsc')) runHome(); }; // 창 크기가 바뀌면 맞는 화면으로 다시
const RUNIC = { food: 'sack', depot: 'sack', sword: 'swords', drill: 'swords', barracks: 'tent', inn: 'lantern', hire: 'flag' };
const runIc = k => pxIcon(RUNIC[k] || k, 'ric');
const runBg = k => BG[k] ? `background-image:url(${BG[k]})` : '';
/** 지도자 상반신 그림. 투명 초상화가 없으면 카드 그림으로 대신한다 */
function runBust(id, cls = '') { const c = scLeaderCard(id), src = c && typeof faceOf === 'function' ? faceOf(c.id) : ''; return src ? `<img class="rbust ${cls}" src="${src}" alt="" draggable="false">` : c ? `<span class="rbust alt card ${cls}" style="background-image:${imgOf(c)}"></span>` : ''; }
const runSacks = n => `<span class="rsacks" title="군량 ${n}/${RUND.cfg.food}">${Array.from({ length: RUND.cfg.food }, (_, i) => `<i class="${i < n ? '' : 'no'}">${runIc('food')}</i>`).join('')}</span>`;
const runLeaderOf = id => LEADERS.find(l => l.id === id);
const runTroops = (cards, n) => `<div class="rtroop">${cards.map(c => `<span class="rt1">${c}</span>`).join('')}${n ? `<span class="rstack"><b>${n}</b>병사</span>` : ''}</div>`;

function runNewW() { // 출정 준비: 깃발로 나라, 초상으로 지도자를 고른다
  const { f: f0, ls, cur, N, wins, asc } = runPickState(), el = runScr(f0, 'new'), lk = l => !runOwnLeader(l);
  el.innerHTML = `<div class="rflags">${RUN_NATIONS.map(f => `<button class="rflag f-${f}${f === f0 ? ' on' : ''}" data-f="${f}" aria-label="${FAC[f]}"><b>${FAC[f]}</b>${wins[f] ? `<small>통일 ${wins[f]}</small>` : ''}${RUN.db.top?.[f] ? `<small class="ra">천명 ${RUN.db.top[f]}</small>` : ''}</button>`).join('')}</div>
  <div class="rhero">${runBust(cur.id, 'big')}</div>
  <div class="rplate"><h1>${cur.name}</h1><p>${cur.text}</p>${runAscBox(f0, asc)}</div>
  <div class="rhud">
    <div class="rcol"><h4>지도자</h4><div class="rmeds">${ls.map(l => `<button class="${l === cur ? 'on' : ''}${lk(l) ? ' lk' : ''}" data-l="${l.id}" title="${l.text}"><i>${runBust(l.id)}${lk(l) ? runIc('lock') : ''}</i><b>${l.name}</b></button>`).join('')}</div></div>
    <div class="rcol grow"><h4>첫 부대</h4>${runTroops(N.starter.map(n => mini(CARDS.find(c => c.name === n))), RUND.cfg.soldiers)}</div>
    <button class="rsail"><b>출정</b></button>
  </div>`;
  runAscTap(el);
  el.querySelectorAll('.rflag').forEach(e => e.onclick = () => { SFX.play('click'); RUN.f = e.dataset.f; runNew(); });
  el.querySelectorAll('.rmeds button').forEach(e => e.onclick = () => runPickLeader(e.dataset.l));
  el.querySelector('.rsail').onclick = () => runStart(cur.id);
}

function runFoeW(R, x) { // 지휘대 왼쪽: 다음 상대
  const pick = x.t === 'choose', e = pick ? x.options[0] : x, L = runLeaderOf(e.leader), B = e.boss ? BOSS_RULES[e.boss] : null, foes = runFoeDeck(R, e, RUND).filter(c => !c.soldier).sort((a, b) => b.power - a.power).slice(0, 6);
  return `<div class="rfoe${B ? ' boss' : e.elite ? ' elite' : ''}">${runBust(e.leader)}<div><h3>${B ? '<em>보스</em>' : e.elite ? '<em>정예</em>' : ''}${L.name}</h3><p>${pick ? '다음은 일반전과 정예전 중 하나예요' : B ? bossText(e.boss, runAsc(RUND, R.asc).bossUp) : L.text}</p><div class="rtroop sm">${foes.length ? foes.map(c => c.alien ? runTag(c, '용병') : mini(c)).join('') : '<span class="rstack"><b>병</b>병사만</span>'}</div></div></div>`;
}
function runArmyW(R) { // 지휘대 가운데: 내 부대, 이번 막 전공, 놓친 인재
  const F = runNow(R).t === 'nation' ? null : R.feats, deck = runDeck(R, RUND), hs = deck.filter(c => !c.soldier).sort((a, b) => b.power - a.power);
  return `<div class="rcol grow"><h4>내 부대 <small>${deck.length}장</small>${F && R.lost.length ? `<small class="lost">보스에게 간 장수: ${R.lost.map(id => CID[id].name).join(', ')}</small>` : ''}${runRelicBox(R)}</h4>${runTroops(hs.map(runMini), deck.length - hs.length)}
    ${F ? `<div class="rseals" title="${RUND.cfg.feats.need}개를 이루면 A급 이상 장수가 찾아와요">${F.ids.map(k => `<span class="${F.done.includes(k) ? 'on' : ''}"><b>${RUN_FEATS[k].name}</b><small>${RUN_FEATS[k].text}</small></span>`).join('')}<span class="rw2${F.paid ? ' on' : ''}"><b>${Math.min(F.done.length, RUND.cfg.feats.need)}/${RUND.cfg.feats.need}</b><small>${F.paid ? '달성!' : '장수 방문'}</small></span></div>` : ''}</div>`;
}
const runHudW = (R, foe) => { const x = foe && runNext(R); return `<div class="rhud">${x ? runFoeW(R, x) : ''}${runArmyW(R)}<div class="rgoes">${runSacks(R.food)}</div></div>`; };

const RUNPTS = [[5.5, 74], [12, 45], [19.5, 68], [27.5, 40]]; // 한 막 안의 전투 위치(전체 너비·높이 %), 막마다 오른쪽으로 33.3%
// 세로: 아래에서 위로 올라가는 세 층. 층마다 방향을 바꿔 길이 꺾인다
const runPtT = (act, k) => { const x = [13, 38, 62, 85][k], y = [58, 74, 52, 60][k]; return [act % 2 ? 100 - x : x, (2 - act) * 33.33 + y * .3333]; };
function runMapW() { // 정벌 지도: 세 나라의 땅을 길로 잇는다
  const R = RUN.db.run, pos = runPos(R), route = runRoute(RUND), act = route[pos].act, x = runNow(R), el = runScr(x.boss ? 'boss' : R.acts[act], 'map');
  const tall = RUNTALL.matches, at = d => { const k = route.filter(r => r.act === d.act).indexOf(d); if (tall) return runPtT(d.act, k); const [a, b] = RUNPTS[k % RUNPTS.length]; return [a + d.act * 33.3, b]; }, P = route.map(at);
  const road = to => P.slice(0, to + 1).map(([a, b], i) => { if (!i) return `M${a * 10} ${b * 4}`; const [c, d] = P[i - 1], m = (a + c) * 5; return `C${m} ${d * 4} ${m} ${b * 4} ${a * 10} ${b * 4}`; }).join('');
  el.innerHTML = `<div class="rworld">
    ${RUND.cfg.acts.map((_, i) => `<div class="rland${i < act ? ' done' : i === act ? ' cur' : ' lock'}" style="${tall ? `top:${(2 - i) * 33.33 - (i < 2 ? 4 : 0)}%;height:${i < 2 ? 41.4 : 37.4}%` : `left:${i * 33.3 - (i ? 4 : 0)}%;width:${i === 1 ? 41.3 : 37.3}%`}"><i style="${runBg(R.acts[i] || 'lobby')}"></i></div>`).join('')}
    <svg class="rroad" viewBox="0 0 1000 400" preserveAspectRatio="none"><path class="b" d="${road(P.length - 1)}"/><path class="g" d="${road(pos)}"/></svg>
    ${RUND.cfg.acts.map((_, i) => `<div class="rlname${i === act ? ' cur' : ''}" style="${tall ? `top:${(2 - i) * 33.33}%` : `left:${i * 33.3 + 16.6}%`}"><b>${R.acts[i] ? FAC[R.acts[i]] : '미정'}</b>${i < act ? '<em>정벌</em>' : ''}</div>`).join('')}
    ${route.map((d, i) => { const N = R.acts[d.act] && RUND.cfg.nations[R.acts[d.act]], st = i < pos ? 'done' : i === pos ? 'now' : 'next'; return `<div class="rcamp ${st}${d.boss ? ' boss' : ''}${tall && P[i][0] < 50 ? ' lf' : ''}" style="left:${P[i][0]}%;top:${P[i][1]}%">${d.boss && N && st !== 'done' ? `<i class="lord">${runBust(N.lord)}</i>` : `<i>${runIc(st === 'done' ? 'flag' : d.boss ? 'gate' : 'sword')}</i>`}${st === 'now' ? `<span class="rme">${runBust(R.leader)}</span>` : ''}</div>`; }).join('')}
  </div>
  <div class="rhud">${runFoeW(R, x)}${runArmyW(R)}
    <div class="rgoes">${runSacks(R.food)}<button class="rsail"><b>${RUN.db.fight ? '이어하기' : '출전'}</b></button><button class="rlink">런 포기</button></div>
  </div>`;
  el.querySelector('.rsail').onclick = runBattle; el.querySelector('.rlink').onclick = runGiveup;
}

// 야영지: 밤, 천막 둘, 모닥불, 내 지도자. 불은 작은 도트 캔버스로 흔들린다
const runCamp = R => runArt() ? `<div class="rcampf"><canvas class="rtent" width="150" height="52"></canvas><canvas class="rfire" width="30" height="34"></canvas>${runBust(R.leader, 'rcme')}</div>` : '';
function runFire(el) {
  const t = el.querySelector('.rtent'), c = el.querySelector('.rfire'); if (!c) return;
  { const g = t.getContext('2d'), r = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
    const tent = (cx, by, h, d) => { // d: 불빛이 닿는 쪽(1 오른쪽, -1 왼쪽)
      for (let j = 0; j < h; j++) { const w = Math.round(3 + j * .82), y = by - h + j; r(cx - w - 1, y, w * 2 + 2, 1, '#140c08'); r(cx - w, y, w, 1, d < 0 ? (j % 7 ? '#a8713c' : '#8a5628') : '#4a3324'); r(cx, y, w, 1, d > 0 ? (j % 7 ? '#a8713c' : '#8a5628') : '#4a3324'); if (j > h * .4) { const o = Math.round((j - h * .4) * .45); r(cx - o, y, o * 2, 1, '#1c110b'); } }
      r(cx - 1, by - h - 5, 2, 6, '#140c08'); r(cx + 1, by - h - 5, 7, 4, '#b83a26'); r(cx + 1, by - h - 5, 7, 1, '#e8704a'); };
    r(0, 50, 150, 2, '#0a070580'); tent(26, 50, 34, 1); tent(124, 50, 34, -1);
    r(60, 48, 30, 3, '#140c08'); r(61, 47, 28, 3, '#5a3418'); r(61, 47, 28, 1, '#a86a30'); r(65, 44, 20, 3, '#472812'); r(65, 44, 20, 1, '#8a5628'); }
  const W = 30, H = 34, g = c.getContext('2d'), im = g.createImageData(W, H), f = new Uint8Array(W * H), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pal = [null, [120, 24, 12], [190, 48, 16], [232, 92, 24], [250, 146, 40], [255, 200, 84], [255, 240, 176]];
  const step = () => {
    for (let x = 0; x < W; x++) { const d = Math.abs(x - 14.5); f[(H - 1) * W + x] = d < 10 ? 37 - d * 1.1 - Math.random() * 5 : 0; }
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) { const q = Math.random() * 3 | 0, s = f[(y + 1) * W + Math.max(0, Math.min(W - 1, x + q - 1))], d = Math.abs(x - 14.5); f[y * W + x] = Math.max(0, s - (Math.random() * 2.7 | 0) - (d > 1 + y * .27 ? 3 : 0)); }
  };
  const draw = () => { for (let i = 0; i < f.length; i++) { const p = pal[Math.min(6, Math.ceil(f[i] / 6))]; im.data[i * 4 + 3] = p && f[i] > 3 ? 255 : 0; if (p) im.data.set(p, i * 4); } g.putImageData(im, 0, 0); };
  for (let i = 0; i < 50; i++) step(); draw(); if (still) return;
  const id = setInterval(() => { if (!c.isConnected) return clearInterval(id); step(); draw(); }, 90);
}

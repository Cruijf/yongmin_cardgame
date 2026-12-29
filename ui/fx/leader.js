// ── 지도자 능력 연출 ── 모양은 ui/fx/leader.css
// 1) leaderReveal: 초상화 컷인 + 지도자마다 다른 효과(LFX)  2) leaderFx: 능력 결과를 카드로 보여줌(버림·새로 얻음·공개·부활 등)
/** 지도자 id → [효과 종류, 색]. 시나리오 전용 지도자는 자기 id가 없으면 빌려 쓰는 지도자(as)를 따름 */
const LFX = {
  wei_caocao: ['cards', '#6ab4ff'], wei_simayi: ['bolt', '#b27aff'], wei_guojia: ['snow', '#a8e4ff'],
  shu_liubei: ['petal', '#ff9ec0'], shu_zhuge: ['wind', '#8ff0d0'], shu_guanyu: ['slash', '#58e08a'],
  wu_zhouyu: ['fire', '#ff7a2a'], wu_sunquan: ['wave', '#58b8ff'], wu_luxun: ['fire', '#ffb02a'],
  qun_dongzhuo: ['slash', '#ff4a3a'], qun_yuanshao: ['rays', '#ffd84a'], qun_zhangjiao: ['bolt', '#ffe45a'], qun_lubu: ['slash', '#ff5ad0'], qun_menghuo: ['petal', '#9ade4a'],
  sk_hefei: ['rays', '#6ab4ff'], sk_arrow: ['wind', '#ffd84a'], sk_ambush: ['slash', '#8ff0d0'], sk_night: ['slash', '#b27aff'], sk_baiyi: ['wave', '#d8f2ff'], sk_dingjun: ['slash', '#ffb02a'], sk_goyuk: ['fire', '#ff7a2a'], sk_pagi: ['cards', '#8ff0d0'], sk_ironwall: ['rays', '#9ab8c8'], sk_cavalry: ['wind', '#ffd84a'], sk_tiger: ['petal', '#e8923a']
};
const lfxOf = L => LFX[L.id] || LFX[L.as] || ['rays', '#ffd84a'];
/** 효과 종류별 그리기: g=캔버스, t=초, W·H=크기, r(i,k)=고정 난수, c=색 */
const LFXDRAW = {
  fire(g, t, W, H, r, c) { for (let i = 0; i < 90; i++) { const u = (t * (.5 + r(i, 1) * .7) + r(i, 2)) % 1, x = r(i, 3) * W + Math.sin(t * 5 + i) * 14, y = H * (1 - u * .95), s = (1 - u) * H * .11 * (.5 + r(i, 4)); g.globalAlpha = (1 - u) * .5; g.fillStyle = i % 3 ? c : '#ffe08a'; g.beginPath(); g.ellipse(x, y, s * .6, s, 0, 0, 7); g.fill(); } },
  petal(g, t, W, H, r, c) { for (let i = 0; i < 60; i++) { const u = (t * (.18 + r(i, 1) * .22) + r(i, 2)) % 1, x = W * (1.1 - u * 1.2), y = H * r(i, 3) + Math.sin(t * 2 + i) * 26 + u * H * .2; g.save(); g.translate(x, y); g.rotate(t * 3 + i); g.globalAlpha = .9; g.fillStyle = i % 4 ? c : '#fff'; g.beginPath(); g.ellipse(0, 0, 11 * (.6 + r(i, 4)), 5, 0, 0, 7); g.fill(); g.restore(); } },
  snow(g, t, W, H, r, c) { g.strokeStyle = c; g.lineWidth = 2; for (let i = 0; i < 46; i++) { const x = (r(i, 1) * W + t * 40 * (i % 2 ? 1 : -1) + W) % W, y = (r(i, 2) + t * (.12 + r(i, 3) * .2)) % 1 * H, s = 5 + r(i, 4) * 13; g.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 3 + i)); g.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + t; g.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g.stroke(); } },
  wind(g, t, W, H, r, c) { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = (t * (.7 + r(i, 1) * .8) + r(i, 2)) % 1, y = H * r(i, 3), x = W * (u * 1.5 - .3), l = W * (.12 + r(i, 4) * .2); g.globalAlpha = Math.sin(u * Math.PI) * .8; g.strokeStyle = i % 3 ? c : '#fff'; g.lineWidth = 1.5 + r(i, 5) * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .4, y - 26, x + l * .6, y + 26, x + l, y - 6); g.stroke(); } },
  wave(g, t, W, H, r, c) { for (let k = 0; k < 4; k++) { g.globalAlpha = .3; g.fillStyle = k % 2 ? c : '#d8f2ff'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 24) g.lineTo(x, H * (.62 + k * .08) - Math.min(1, t * 2) * H * .1 + Math.sin(x / 90 + t * (3 + k) + k * 2) * H * .05); g.lineTo(W, H); g.fill(); } for (let i = 0; i < 40; i++) { const u = (t * .8 + r(i, 1)) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#fff'; g.beginPath(); g.arc(r(i, 2) * W, H * (.66 - u * .4), 2 + r(i, 3) * 4, 0, 7); g.fill(); } },
  bolt(g, t, W, H, r, c) { const n = Math.floor(t * 7), f = 1 - (t * 7) % 1; g.shadowColor = c; g.shadowBlur = 22; for (let k = 0; k < 3; k++) { let x = r(n, k) * W, y = 0; g.globalAlpha = f; g.strokeStyle = k ? c : '#fff'; g.lineWidth = 5 - k; g.beginPath(); g.moveTo(x, y); for (let j = 1; j < 9; j++) { x += (r(n * 9 + j, k) - .5) * W * .09; y = H * j / 8; g.lineTo(x, y); } g.stroke(); } g.shadowBlur = 0; g.globalAlpha = f * .16; g.fillStyle = c; g.fillRect(0, 0, W, H); },
  slash(g, t, W, H, r, c) { for (let k = 0; k < 3; k++) { const u = (t - .25 - k * .22) / .5; if (u < 0 || u > 1.6) continue; const e = Math.min(1, u * 2.4), a = k % 2 ? -1 : 1, y0 = H * (a > 0 ? .1 : .9), y1 = H * (a > 0 ? .9 : .1), x0 = W * (.2 + k * .1), x1 = x0 + W * .55; g.globalAlpha = Math.max(0, 1 - u / 1.6); const w = H * .06 * (1 - u / 1.7), X = x0 + (x1 - x0) * e, Y = y0 + (y1 - y0) * e; g.shadowColor = c; g.shadowBlur = 26; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + X) / 2, (y0 + Y) / 2 - w * 2, X, Y); g.quadraticCurveTo((x0 + X) / 2, (y0 + Y) / 2 + w, x0, y0); g.fill(); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); g.shadowBlur = 0; } LFXDRAW.rays(g, t, W, H, r, c, .35); },
  rays(g, t, W, H, r, c, a = 1) { g.fillStyle = c; for (let i = 0; i < 18; i++) { const q = i / 18 * Math.PI * 2 + t * .35, w = .05 + r(i, 1) * .06, R = W; g.globalAlpha = .22 * a; g.beginPath(); g.moveTo(W * .25, H * .5); g.lineTo(W * .25 + Math.cos(q - w) * R, H * .5 + Math.sin(q - w) * R); g.lineTo(W * .25 + Math.cos(q + w) * R, H * .5 + Math.sin(q + w) * R); g.fill(); } for (let i = 0; i < 30; i++) { const u = (t * .5 + r(i, 2)) % 1; g.globalAlpha = (1 - u) * a; g.beginPath(); g.arc(r(i, 3) * W, H * (1 - u), 2 + r(i, 4) * 4, 0, 7); g.fill(); } },
  cards(g, t, W, H, r, c) { for (let i = 0; i < 26; i++) { const q = i / 26 * Math.PI * 2 + t * 2.2, R = W * (.12 + r(i, 1) * .42), x = W * .5 + Math.cos(q) * R, y = H * .5 + Math.sin(q) * R * .36, s = 15 + r(i, 2) * 17, f = Math.cos(t * 6 + i); g.save(); g.translate(x, y); g.rotate(q); g.scale(f, 1); g.globalAlpha = .75; g.fillStyle = i % 3 ? c : '#ffe08a'; g.fillRect(-s * .36, -s * .5, s * .72, s); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(-s * .36, -s * .5, s * .72, s); g.restore(); } }
};
async function leaderReveal(p) {
  const g0 = gen, L = S.players[p].leader, c = L && lcOf(L); if (!L || !c) return;
  const [kind, col] = lfxOf(L), face = faceCls(c.id), side = p === ME ? 1 : -1;
  SFX.play('leader'); SFX.play('l_' + kind); fxSkip = false; const fx = $('fx'); fx.classList.add('on');
  const d = document.createElement('div'); d.className = 'lcut ' + (p === ME ? 'me' : 'ai'); d.style.setProperty('--lc', col);
  d.innerHTML = `<div class="bd"></div><canvas></canvas><div class="ln"></div><div class="fc ${p === ME ? '' : 'fcl '}${face || 'ph'}"${face ? '' : ` style="background-image:${imgOf(c) || 'none'}"`}></div><div class="tx"><b${L.name.length > 3 ? ' style="zoom:.72"' : ''}>${L.name}</b><span>${L.text}</span></div>`;
  document.body.appendChild(d);
  const q = s => d.querySelector(s), ez = 'cubic-bezier(.16,.9,.3,1)';
  q('.bd').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'both' });
  q('.ln').animate([{ transform: `translateX(${-side * 100}%)` }, { transform: 'none' }], { duration: 300, easing: ez, fill: 'both' });
  q('.fc').animate([{ transform: `translateX(${-side * 70}vw) scale(1.25)`, opacity: 0 }, { transform: `translateX(${side * 18}px) scale(1.06)`, opacity: 1, offset: .22 }, { transform: 'none', opacity: 1 }], { duration: 1500, easing: ez, fill: 'both' });
  q('.tx b').animate([{ transform: 'scale(2.4)', opacity: 0, filter: 'blur(6px)' }, { transform: 'none', opacity: 1, filter: 'none' }], { duration: 260, delay: 240, easing: 'ease-in', fill: 'both' });
  q('.tx span').animate([{ transform: `translateX(${side * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 460, easing: ez, fill: 'both' });
  if (!CALM.matches) setTimeout(() => $('board').animate([{ transform: 'none' }, { transform: 'translate(-7px,4px)' }, { transform: 'translate(6px,-4px)' }, { transform: 'none' }], { duration: 240 }), 480);
  const cv = q('canvas'), W = cv.width = Math.min(1400, d.offsetWidth), H = cv.height = Math.round(W * cv.offsetHeight / d.offsetWidth), g = cv.getContext('2d'), t0 = performance.now();
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  if (!CALM.matches) (function loop() { if (!d.isConnected) return; g.globalAlpha = 1; g.clearRect(0, 0, W, H); LFXDRAW[kind](g, (performance.now() - t0) / 1000, W, H, rnd, col); requestAnimationFrame(loop); })();
  await tick(1150);
  await d.animate([{ opacity: 1, transform: 'translateY(-50%)' }, { opacity: 0, transform: 'translateY(-50%) scaleY(.05)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
  d.remove(); fx.classList.remove('on'); fxResolve = null; return g0 === gen;
}

// ── 카드가 오가는 모습 ──
const rcOf = el => { const r = el?.getBoundingClientRect(); return r && r.width ? r : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }; };
/** 카드들을 화면 가운데에 보여 주고 보낸다. cards: 카드(null이면 뒷면만), from: 시작 요소, to(i): 도착 요소(없으면 타서 사라짐) */
async function showCards(cards, { from, to, label, red, face, land }) {
  if (!cards.length) return;
  const fx = $('fx'), n = cards.length, box = document.createElement('div'), por = POR.matches; fx.classList.add('on');
  const ch = Math.min(innerHeight * (por ? .24 : .34), (innerWidth * .86 / n - 14) * 1.4), cw = ch / 1.4, cy = innerHeight * .42;
  box.className = 'lfx'; box.style.cssText = `--cw:${cw}px;--ch:${ch}px`; document.body.appendChild(box);
  const pos = r => `translate(${r.left + r.width / 2 - cw / 2}px,${r.top + r.height / 2 - ch / 2}px) scale(${Math.max(.12, Math.min(1, r.width / cw || .2))})`;
  const mid = i => `translate(${innerWidth / 2 - cw / 2 + (i - (n - 1) / 2) * (cw + 14)}px,${cy - ch / 2}px)`, a = rcOf(from);
  const es = cards.map((c, i) => {
    const e = document.createElement('div'); e.className = 'lfc'; const bk = document.createElement('div'); bk.className = 'bk'; if (c && face) e.append(cardEl(c)); else e.append(bk); box.append(e);
    e.animate([{ transform: pos(a), opacity: .4 }, { transform: mid(i), opacity: 1 }], { duration: 360, delay: i * 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }); return e;
  });
  SFX.play('deal'); await sleep(380 + n * 90);
  if (!face && cards.some(Boolean)) { // 뒤집어 앞면 공개
    const sq = (o) => Promise.all(es.map((e, i) => cards[i] && e.firstChild.animate(o, { duration: 130, fill: 'forwards' }).finished));
    await sq([{ transform: 'none' }, { transform: 'scaleX(0)' }]); es.forEach((e, i) => { if (cards[i]) e.replaceChildren(cardEl(cards[i])); }); SFX.play('buff'); await sq([{ transform: 'scaleX(0)' }, { transform: 'scale(1.08)' }, { transform: 'none' }]);
  }
  const lb = document.createElement('div'); lb.className = 'lb' + (red ? ' red' : ''); lb.textContent = label; lb.style.top = cy + ch / 2 + 16 + 'px'; box.append(lb); lb.animate([{ opacity: 0 }, { opacity: 1 }], 160);
  await tick(red ? 450 : 750); lb.remove();
  if (to) {
    await Promise.all(es.map((e, i) => e.animate([{ transform: mid(i), opacity: 1 }, { transform: pos(rcOf(to(i))), opacity: 1 }], { duration: 330, delay: i * 80, easing: 'ease-in', fill: 'both' }).finished.then(() => { e.remove(); if (land) land(i); else SFX.play('land'); })));
  } else { SFX.play('kill'); await Promise.all(es.map((e, i) => e.animate([{ transform: mid(i), filter: 'none', opacity: 1 }, { transform: mid(i), filter: 'brightness(2.6) sepia(1) saturate(4)', opacity: .9, offset: .4 }, { transform: mid(i) + ' translateY(-40px) scale(.8) rotate(8deg)', filter: 'brightness(.3)', opacity: 0 }], { duration: 520, fill: 'forwards' }).finished)); }
  box.remove(); fx.classList.remove('on'); fxResolve = null;
}
/** 가운데 큰 알림 한 줄 */
async function sayFx(t, red) {
  if (red) SFX.play('deny'); const box = document.createElement('div'); box.className = 'lfx'; box.innerHTML = `<div class="lb${red ? ' red' : ''}" style="top:44%"></div>`; box.firstChild.textContent = t; document.body.append(box); $('fx').classList.add('on');
  box.animate([{ opacity: 0, transform: 'scale(1.3)' }, { opacity: 1, transform: 'none' }], 200); await tick(750); box.remove(); $('fx').classList.remove('on'); fxResolve = null;
}
const deckEl = p => $('p' + p);
/** 상대 손패 자리: 가로는 위쪽 뒷면 줄, 세로는 상대 칸의 손패 수 */
const opHandEl = () => { const o = $('ophand'); return o.offsetWidth ? o : document.querySelector('.gside.ai .ic') || deckEl(AI); };
/** 라운드 시작: 라운드 알림과 함께 이긴 쪽 1장·진 쪽 2장(+진영 특성)을 나눠 주는 모습. 상대 카드는 뒷면으로 */
async function roundDealFx(w) {
  const D = S.dealt, g0 = gen; if (!D || S.phase === 'over') return;
  const [mine, foe] = [D.got[ME], D.got[AI]], hide = mine.map(id => document.querySelector(`#hand .card[data-uid="${id}"]`)).filter(Boolean); hide.forEach(e => { e.style.visibility = 'hidden'; });
  const b = document.createElement('div'); b.className = 'rdeal'; b.innerHTML = `<b>${S.round}라운드</b><span>${w === ME ? '이긴 쪽 1장 · 상대 2장' : w === AI ? '진 쪽 2장 · 상대 1장' : '무승부 · 모두 2장'}</span>`; document.body.append(b);
  const fx = $('fx'); fxSkip = false; fx.classList.add('on'); SFX.play('gong');
  b.animate([{ opacity: 0, transform: 'translateX(-50%) scale(1.7)', filter: 'blur(5px)' }, { opacity: 1, transform: 'translateX(-50%)', filter: 'none' }], { duration: 260, easing: 'ease-in', fill: 'both' });
  await tick(700);
  if (g0 === gen && (D.shuf[ME] || D.shuf[AI])) { await shuffleFx(D.shuf[ME] ? ME : AI); fx.classList.add('on'); }
  if (g0 === gen) {
    const op = foeDeal(foe.length);
    if (mine.length) await drawnFx(new Set(S.players[ME].hand.filter(u => !mine.includes(u.uid)).map(u => u.uid)), `추가 카드 ${mine.length}장`);
    else await sayFx(S.players[ME].hand.length >= 10 ? '손패가 가득 찼어요' : '받을 카드가 없어요', true);
    await op;
  }
  b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished.then(() => b.remove()); fx.classList.remove('on'); fxResolve = null;
}
/** 상대에게 뒷면 카드가 날아감 */
async function foeDeal(n) {
  const a = rcOf(deckEl(AI)), t = rcOf(opHandEl()), z = POR.matches ? 34 : 48;
  await Promise.all(Array.from({ length: n }, (_, i) => {
    setTimeout(() => SFX.play('land'), 330 + i * 140); const e = document.createElement('div'); e.className = 'fdeal'; e.style.width = z + 'px'; document.body.append(e); const at = (r, dy = 0) => `translate(${r.left + r.width / 2 - z / 2}px,${r.top + r.height / 2 - z * .7 + dy}px)`, m = { left: innerWidth / 2 + (i - (n - 1) / 2) * (z + 8), top: innerHeight * .2, width: 0, height: 0 };
    return e.animate([{ transform: at(a) + ' scale(.3)', opacity: 0 }, { transform: at(m) + ' rotate(-4deg)', opacity: 1, offset: .35 }, { transform: at(m), opacity: 1, offset: .65 }, { transform: at(t) + ' scale(.5)', opacity: .2 }], { duration: 1150, delay: i * 140, easing: 'ease-out', fill: 'both' }).finished.then(() => e.remove());
  }));
  if (n) SFX.play('land'), opHandEl().animate([{ filter: 'none' }, { filter: 'brightness(2)' }, { filter: 'none' }], 350);
}
/** 덱이 비어 사용한 더미를 섞는 모습 */
async function shuffleFx(p) {
  const box = document.createElement('div'); box.className = 'lfx'; box.innerHTML = `<div class="lb" style="top:62%">${p === ME ? '내' : '상대'} 덱이 비어 사용한 카드를 다시 섞어요</div>`; document.body.append(box); SFX.play('swap');
  const z = 70; for (let i = 0; i < 8; i++) { const e = document.createElement('div'); e.className = 'fdeal'; e.style.width = z + 'px'; box.append(e); const x = innerWidth / 2 - z / 2, y = innerHeight * .44 - z * .7, s = i % 2 ? 1 : -1; e.animate([{ transform: `translate(${x + s * 120}px,${y + i * 2}px) rotate(${s * 14}deg)`, opacity: 0 }, { transform: `translate(${x + s * 74}px,${y - i * 2}px) rotate(${s * 8}deg)`, opacity: 1, offset: .3 }, { transform: `translate(${x}px,${y - i * 2}px)`, opacity: 1 }], { duration: 520, delay: i * 45, easing: 'ease-in-out', fill: 'both' }); }
  await tick(1050); box.remove();
}
let newGot = new Set(); // 방금 얻은 내 카드(uid): 다음 행동까지 손패에서 빛남
/** 아직 보여 주지 않은 새 손패(uid). 들어 있는 동안 render가 자리만 비워 두고 숨김. g: 어느 판의 것인지 */
let comeSet = new Set();
const handIds = () => new Set(S.players[ME].hand.map(u => u.uid));
/** 행동 직후 render 전에 부름: 새로 들어온 카드를 연출 전까지 숨김. had: 행동 전 손패 uid */
const holdHand = had => { comeSet = new Set([...handIds()].filter(id => !had.has(id))); comeSet.g = gen; };
const isHeld = uid => comeSet.g === gen && comeSet.has(uid);
const showHeld = uid => { comeSet.delete(uid); const e = document.querySelector(`#hand .card[data-uid="${uid}"]`); if (e) e.style.visibility = ''; return e; };
/** 손패에 새로 들어온 내 카드를 보여 줌. had: 행동 전 손패 uid */
async function drawnFx(had, label = '새로 얻은 카드') {
  const got = S.players[ME].hand.filter(u => !had.has(u.uid)); if (!got.length) return;
  const el = u => document.querySelector(`#hand .card[data-uid="${u.uid}"]`);
  if (comeSet.g !== gen) { comeSet = new Set(); comeSet.g = gen; }
  got.forEach(u => { newGot.add(u.uid); comeSet.add(u.uid); const e = el(u); if (e) { e.classList.add('newin'); e.style.visibility = 'hidden'; } });
  await showCards(got.map(u => u.card), { from: deckEl(ME), to: i => el(got[i]), label, land: i => { const e = showHeld(got[i].uid); if (e) landFx(e); } });
  got.forEach(u => showHeld(u.uid));
}
/** 카드를 보고 1장 고르기(곽가: 덱 위 3장, 사마의: 상대 손패 3장). 이미 본 뒤라 취소는 없고, 고른 카드를 바꿀 수는 있다. 고른 uid를 돌려준다(도중에 나가면 null) */
async function leaderPick(p) {
  const L = S.players[p].leader, foe = (L.as || L.id) === 'wei_simayi', ids = leaderState(S, p).picks, us = (foe ? S.players[1 - p].hand : S.players[p].deck).filter(u => ids.includes(u.uid)), g0 = gen;
  const d = document.createElement('div'); d.className = 'lpick'; d.setAttribute('role', 'dialog'); d.innerHTML = `<h3>${foe ? '버리게 할 상대 손패를 고르세요' : '손패로 가져올 카드를 고르세요'}</h3><div class="lpr"></div><div class="lpd"></div><button class="skb gold" disabled>${foe ? '버리게 하기' : '가져오기'}</button>`;
  const row = d.querySelector('.lpr'), info = d.querySelector('.lpd'), ok = d.querySelector('button'); info.textContent = '카드를 누르면 설명이 나와요';
  document.body.append(d); d.animate([{ opacity: 0 }, { opacity: 1 }], 180); SFX.play('deal');
  return new Promise(res => {
    let on = null; const end = v => { clearInterval(t); d.remove(); res(v); }, t = setInterval(() => { if (g0 !== gen) end(null); }, 300);
    us.forEach((u, i) => { const k = cardEl(u); k.tabIndex = 0; row.append(k); k.animate([{ transform: 'translateY(30px) rotateY(90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i * 110, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
      k.onclick = () => { on = u; row.querySelectorAll('.card').forEach(x => x.classList.toggle('on', x === k)); info.innerHTML = cardInfo(u.card); info.scrollTop = 0; ok.disabled = false; SFX.play('pick'); }; });
    ok.onclick = () => { if (on) end(on.uid); };
  });
}
let leadN = 0; // 조조가 이번에 뽑는 수(덱이 모자라면 줄어듦)
/** 버릴 카드를 먼저 보여 줌(조조). 적용 전에 호출 */
async function leaderPre(p, mv) {
  const L = S.players[p].leader; if ((L.as || L.id) !== 'wei_caocao') return; leadN = Math.min(2, S.players[p].deck.length);
  const u = S.players[p].hand.find(x => x.uid === mv.arg), e = p === ME && document.querySelector(`#hand .card[data-uid="${mv.arg}"]`); if (!u) return;
  const w = showCards([p === ME ? u.card : null], { from: e || opHandEl(), label: p === ME ? '버린 카드' : '상대가 1장을 버려요', red: true, face: p === ME }); if (e) e.style.visibility = 'hidden'; await w;
}
/** 능력 결과. b4: 적용 전 필드(snap), had: 적용 전 내 손패 uid */
async function leaderFx(p, mv, b4, had) {
  const L = S.players[p].leader, id = L.as || L.id, P = S.players[p], O = S.players[1 - p], mine = p === ME;
  if (mine) await drawnFx(had);
  else if (id === 'wei_caocao' || id === 'wei_guojia') { const n = id === 'wei_guojia' ? 1 : leadN; if (n) await showCards(Array(n).fill(null), { from: deckEl(p), to: opHandEl, label: `상대가 ${n}장을 얻어요` }); }
  if (id === 'wei_caocao' || id === 'wei_guojia') return mine && !newGot.size ? sayFx('덱에 남은 카드가 없어요', true) : undefined; // 손패를 바꾸는 능력: 아래의 '효과를 받은 장수' 확인은 필드 능력에만
  if (id === 'wei_simayi') {
    const u = O.grave.find(x => x.uid === mv.arg); if (!u) return;
    return showCards([u.card], { from: mine ? opHandEl() : $('hand'), label: mine ? '상대가 버린 카드' : '상대가 내 손패에서 버리게 한 카드', red: true, face: true });
  }
  if (id === 'shu_liubei') {
    const u = units(P).find(x => !b4.has(x.uid)), e = u && elOf(u.uid); if (!u) return sayFx('부활할 장수가 없어요', true);
    if (e) e.style.visibility = 'hidden'; return showCards([u.card], { from: deckEl(p), to: () => e, label: '부활', land: () => { SFX.play('revive'); if (e) { e.style.visibility = ''; ring(e, '#ff9ec0'); sparks(e, '#ff9ec0'); } } });
  }
  if (id === 'qun_zhangjiao') { const c = WEATHER.find(w => w.kind === mv.arg); if (c) SFX.play('wx_' + c.kind); return c && showCards([c], { from: deckEl(p), to: () => $('grid'), label: c.name + ' 발동' }); }
  if (id === 'sk_hefei' || id === 'sk_dingjun' || id === 'sk_cavalry') return sayFx(`${mine ? '내' : '상대'} 합계 +${S.bonusWhy?.[p]?.지도자 || 4}`);
  if (id === 'sk_ironwall') return sayFx('날씨 면역');
  if (id === 'sk_baiyi') return mine ? undefined : showCards([null], { from: deckEl(p), to: opHandEl, label: '내 손패 3장을 보고 1장을 얻어요' });
  if (id === 'sk_pagi') { const u = O.grave[O.grave.length - 1]; return u && showCards([u.card], { from: mine ? opHandEl() : $('hand'), label: mine ? '상대가 버린 카드' : '상대가 내 손패에서 버리게 한 카드', red: true, face: true }); }
  if (id === 'qun_yuanshao') return sayFx(`${mine ? '내' : '상대'} 합계 +5`);
  if (id === 'wu_sunquan') return sayFx('매 라운드 시작마다 +1장');
  if (id === 'sk_tiger') return sayFx('호랑이 소환 +4');
  if (id === 'qun_menghuo') return sayFx('코끼리 소환 +5');
  const now = snap(); if ([...b4].every(([k, o]) => now.get(k)?.v === o.v)) return sayFx('효과를 받은 장수가 없어요', true);
}

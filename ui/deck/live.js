// 보관함·덱 편성 화면 (초안). 확인 페이지(dist/deck_lab.html)에서 보고, 마음에 들면 `npm run deck:apply`로 게임에 반영.
let deF = null, deT = 'all';
const dkSheet = html => { // 아래에서 올라오는 시트(상세·덱 정보·더보기)
  document.getElementById('dksh')?.remove();
  const o = document.createElement('div'); o.id = 'dksh'; o.className = 'dk-sh'; o.innerHTML = `<div class="dk-sp"><button class="dk-x" aria-label="닫기">✕</button>${html}</div>`;
  o.onclick = e => { if (e.target === o) o.remove(); }; o.querySelector('.dk-x').onclick = () => o.remove();
  document.body.appendChild(o); return o;
};
function deckEdit(f) {
  if (!svLoad()) return starterPick();
  deF = f || (hasFac(deF) ? deF : SV.fav);
  const facs = ['wei', 'shu', 'wu', 'qun'], nNew = x => Object.keys(SV.fresh || {}).filter(id => CID[id]?.faction === x).length;
  const body = scr('보관함', facs.map(x => FAC[x] + (hasFac(x) ? '' : ' 🔒') + (nNew(x) ? ` <b class="nd">${nNew(x)}</b>` : '')), facs.indexOf(deF), i => { if (!hasFac(facs[i])) return deny('장수팩을 열면 열려요'); deckEdit(facs[i]); });
  const fresh = new Set(Object.keys(SV.fresh || {}).filter(id => CID[id]?.faction === deF)); // 이번에 처음 보는 새 장수: 맨 앞에 표시
  if (fresh.size) { fresh.forEach(id => delete SV.fresh[id]); svSave(); }
  if (deT === 'new' && !fresh.size) deT = 'all';
  body.innerHTML = `<div class="dk"><div class="dk-top" id="dkt"></div><div class="dk-flt" id="dkf"></div><div class="dk-grid" id="dkg"></div><div class="dk-bar" id="dkb"></div><div class="dk-act" id="dkact"></div></div>`;
  const get = () => SV.decks[deF] || (SV.decks[deF] = []);
  let info = null, order = null, cost0 = null, costT; // order: 보던 카드 순서. 넣고 빼도 자리를 지키고, 정렬·필터를 바꾸거나 다시 들어오면 새로 정함
  const detail = c => {
    const ch = chipsOf(c), isIn = get().includes(c.id);
    const o = dkSheet(`<div class="dk-dt"><div class="dk-big" id="dkbig"></div><div class="dk-dtx"><h3>${c.name}</h3><div class="dk-tags"><i class="t${c.tier}">${c.tier}급</i><i>전력 ${c.power}</i><i>코스트 ${costOf(c)}</i>${spare(c.id) ? `<i>잔여 ${spare(c.id)}</i>` : ''}</div>${ch.map(x => `<div class="it"><b class="k ${x.cls}">${x.html}</b>${x.ds || ''}${x.fl ? `<span class="fl">${x.fl}</span>` : ''}</div>`).join('')}${c.bond.length ? `<div class="it"><b class="k">연계</b>${c.bond.join(' · ')}</div>` : ''}</div></div><button class="dk-b pri dk-w" id="dkdt">${isIn ? '덱에서 빼기' : '덱에 넣기'}</button>`);
    const k = cardEl(c, ''); k.onmouseenter = null; o.querySelector('#dkbig').append(k);
    o.querySelector('#dkdt').onclick = () => { o.remove(); toggle(c); };
  };
  const toggle = c => {
    const a = get(), isIn = a.includes(c.id); info = c.id;
    const old = cellOf(c.id)?.querySelector('.stp')?.getBoundingClientRect();
    if (isIn) a.splice(a.indexOf(c.id), 1);
    else {
      const nd = [...a.map(id => CID[id]), c]; if (nd.length > DECK_N) { draw(true); return deny('덱이 가득 찼어요'); }
      const er = checkDeck([...nd, ...soldierFill(SOLDIERS, deF, DECK_N - nd.length)], DECK_CAP); if (er.length) { draw(true); return deny(er[0]); }
      a.push(c.id);
    }
    svSave(); draw(true); stampFx(c, !isIn, old);
  };
  const cellOf = id => $('dkg').querySelector(`.dk-c[data-id="${id}"]`), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const bits = (x, y, n, cs, v) => { for (let i = 0; i < n; i++) { const d = document.createElement('i'), a = Math.random() * 6.28, q = v * (.35 + Math.random() * .65); d.className = 'dk-bit'; d.style.cssText = `left:${x}px;top:${y}px;background:${cs[i % cs.length]}`; document.body.append(d); d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * q}px,${Math.sin(a) * q + 16}px) scale(.4)`, opacity: 0 }], { duration: 380 + Math.random() * 220, easing: 'ease-out' }).onfinish = () => d.remove(); } };
  const mid = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  function motes(from, to) { const [x, y] = mid(from), [X, Y] = mid(to); for (let i = 0; i < 7; i++) { const d = document.createElement('i'); d.className = 'dk-bit'; d.style.cssText = `left:${x}px;top:${y}px;background:#ffd36a`; document.body.append(d); d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(X - x) / 2 + Math.random() * 80 - 40}px,${(Y - y) / 2}px)`, opacity: 1, offset: .5 }, { transform: `translate(${X - x}px,${Y - y}px)`, opacity: .2 }], { duration: 420, delay: i * 25, easing: 'ease-in', fill: 'both' }).onfinish = () => d.remove(); } }
  function rollCost(to) { // 코스트 숫자가 하나씩 바뀜
    const e = () => $('dkci')?.querySelector('.c b'), from = cost0; clearInterval(costT); if (from == null || from === to || calm.matches) { cost0 = to; return; }
    let v = from; if (e()) e().textContent = v; cost0 = to; costT = setInterval(() => { const b = e(); if (!b) return clearInterval(costT); v += Math.sign(to - v); b.textContent = v; b.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 160 }); if (v === to) clearInterval(costT); }, 70);
  }
  function stampFx(c, add, old) { // 넣기: 카드가 들렸다가 도장이 쾅 / 빼기: 도장이 떨어지고 카드가 가라앉음
    const w = cellOf(c.id), k = w?.querySelector('.card'), to = deckCost(myDeck(deF)); if (!w || calm.matches) { SFX.play(add ? 'smack' : 'unpick'); return rollCost(to); }
    if (add) {
      const st = w.querySelector('.stp'); SFX.play('pick'); k.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.08) rotate(-2deg)', offset: .5, easing: 'ease-in' }, { transform: 'scale(.95)', offset: .8 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      st.animate([{ transform: 'rotate(-26deg) scale(2.6)', opacity: 0 }, { transform: 'rotate(-7deg) scale(.86)', opacity: 1, offset: .6 }, { transform: 'rotate(-9deg)', opacity: 1 }], { duration: 240, delay: 210, easing: 'ease-in', fill: 'backwards' });
      setTimeout(() => { if (!st.isConnected) return; SFX.play('smack'); try { navigator.vibrate?.(14); } catch (e) { } bits(...mid(st), 16, ['#d8412d', '#ffb48a', '#7a150c'], 64); w.animate([{ transform: 'none' }, { transform: 'translate(2px,4px)' }, { transform: 'translate(-1px,-1px)' }, { transform: 'none' }], { duration: 160 }); motes(k, $('dkci').querySelector('.c b')); }, 355);
      const e = $('dkci').querySelector('.c b'), was = cost0; if (was != null) e.textContent = was; clearTimeout(rollT); rollT = setTimeout(() => rollCost(deckCost(myDeck(deF))), 640);
    } else {
      SFX.play('unpick'); if (old?.width) { const g = document.createElement('i'); g.className = 'stp fall'; g.innerHTML = '출<br>전'; const z = k.offsetWidth * .42; g.style.cssText = `left:${old.left + (old.width - z) / 2}px;top:${old.top + (old.height - z) / 2}px;width:${z}px;height:${z}px`; document.body.append(g); g.animate([{ transform: 'rotate(-9deg)' }, { transform: 'translateY(-16px) rotate(4deg) scale(1.15)', offset: .3 }, { transform: 'translate(18px,70px) rotate(50deg) scale(.7)', opacity: 0 }], { duration: 480, easing: 'ease-in' }).onfinish = () => g.remove(); }
      k.animate([{ transform: 'translateY(-8px)', filter: 'none' }, { transform: 'translateY(3px) scale(.97)', offset: .6 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); clearTimeout(rollT); rollCost(to);
    }
  }
  let rollT;
  const bonds = () => { const d = myDeck(deF), have = new Set(owned().map(c => c.name)), inN = new Set(d.map(c => c.name));
    return { inN, have, list: BONDS.map(b => ({ b, n: b.who.filter(n => inN.has(n)).length })).filter(x => x.n >= 1 && x.b.who.filter(n => have.has(n)).length >= 2).sort((x, y) => (y.n >= y.b.k) - (x.n >= x.b.k) || y.n / y.b.k - x.n / x.b.k) }; };
  const deckSheet = () => {
    const d = myDeck(deF), ids = get(), cost = deckCost(d), cnt = t => ids.filter(id => CID[id]?.tier === t).length, rows = r => d.filter(c => c.row[0] === r).length, { inN, have, list } = bonds();
    dkSheet(`<h3>${FAC[deF]} 덱 정보</h3><div class="dk-st"><div class="tS"><b>${cnt('S')}<small>/4</small></b>S</div><div class="tA"><b>${cnt('A')}</b>A</div><div class="tB"><b>${cnt('B')}</b>B</div><div class="tT"><b>${d.filter(c => c.soldier).length}</b>병사</div></div>
      <div class="dk-line"><span>코스트 <b>${cost}</b>/${DECK_CAP}</span><span>전열 <b>${rows('front')}</b></span><span>중열 <b>${rows('ranged')}</b></span><span>후열 <b>${rows('tactic')}</b></span></div>
      <h4>연계 <small>같은 덱에 모이면 보너스</small></h4>${list.length ? list.map(({ b, n }) => `<div class="dk-bd${n >= b.k ? ' on' : ''}"><div><b>${b.name}</b><em>${n}/${b.k}</em><small>+${b.bonus}</small></div><p>${b.who.map(nm => `<span class="${inN.has(nm) ? 'in' : have.has(nm) ? 'hv' : ''}">${nm}</span>`).join('')}</p></div>`).join('') : '<p class="dk-mut">덱에 연계 장수가 없어요</p>'}
      <p class="dk-mut">초록=덱 안 · 점선=보유(덱 밖) · 회색=미보유. 코스트: S 5 · A 3 · B 2 · 병사 1, 빈칸은 병사가 채워요.</p>`);
  };
  const more = () => {
    const o = dkSheet(`<h3>보관함 메뉴</h3><button class="dk-b dk-w" data-k="clear">덱 모두 비우기</button><button class="dk-b dk-w" data-k="leader">지도자 구매</button><button class="dk-b dk-w" data-k="help">표시 설명</button>`);
    o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; o.remove(); if (k === 'clear') { SV.decks[deF] = []; svSave(); draw(); } else if (k === 'leader') leaderShop(deF); else if (k === 'combo') combineHome(); else dkSheet(`<h3>표시 설명</h3><div class="dk-help"><p><i class="dk-in">출전</i> 붉은 도장 = 지금 덱에 들어 있어요</p><p><i class="dk-new">NEW</i> 새로 얻은 장수예요</p><p><i class="dk-lk">🔗</i> 넣으면 연계가 진행돼요</p><p><i class="dk-cs">A</i> 등급. 덱 코스트는 S 5 · A 3 · B 2 (합계 ${DECK_CAP} 이하)</p><p><i class="dk-sp2">+1</i> 잔여 카드 수(조합용)</p><p>도장이 없는 어두운 카드는 덱 밖이에요. 색까지 빠진 카드는 지금 넣을 수 없어요.</p></div>`); });
  };
  const draw = keep => {
    const ids = get(), d = myDeck(deF), cost = deckCost(d), inD = new Set(ids), nS = ids.filter(id => CID[id]?.tier === 'S').length, { inN, list } = bonds();
    const hint = new Map(); for (const { b, n } of list) if (n < b.k) b.who.forEach(nm => { if (!inN.has(nm)) hint.set(nm, `${b.name} ${n + 1}/${b.k}`); });
    const pct = Math.min(100, cost / DECK_CAP * 100);
    const nSp = Object.keys(SV.own).reduce((n, id) => n + (spare(id) > 0 ? spare(id) : 0), 0);
    const act = list.filter(x => x.n >= x.b.k), near = list.filter(x => x.n < x.b.k).sort((x, y) => (x.b.k - x.n) - (y.b.k - y.n))[0];
    const nearWho = near && owned(deF).filter(c => near.b.who.includes(c.name) && !inN.has(c.name)).map(c => c.name).slice(0, 2);
    $('dkt').innerHTML = `<button class="dk-cost" id="dkci"><span class="tx"><span class="c"><b>${cost}</b><u> / ${DECK_CAP}</u><i> 코스트</i></span><span class="pw"><i>전투력</i> <b>${d.reduce((a, c) => a + c.power, 0)}</b></span></span><span class="cb"><i style="width:${pct}%" class="${cost > DECK_CAP ? 'ov' : ''}"></i></span><span class="bc">${act.length ? `<em class="on">${act[0].b.name} 발동${act.length > 1 ? ` 외 ${act.length - 1}` : ''}</em>` : ''}${near && nearWho.length ? `<em>${nearWho.join('·')} 넣으면 ${near.b.name} ${near.n + nearWho.length >= near.b.k ? '발동' : '진행'}</em>` : ''}</span><small>S ${nS}/4 · 덱 정보 ›</small></button><button class="dk-b dk-ic" id="dkmore" aria-label="메뉴">⋯</button>`;
    $('dkact').innerHTML = `<button class="dk-b" id="dkauto">자동 편성</button><button class="dk-b dk-cmb${nSp ? ' on' : ''}" id="dkcmb">장수 조합${nSp ? ` <em>${nSp}</em>` : ''}</button>`;
    $('dkcmb').onclick = () => { SFX.play('click'); combineHome(); };
    $('dkci').onclick = deckSheet; $('dkmore').onclick = more;
    $('dkauto').onclick = () => { SV.decks[deF] = autoDeck(owned(deF), SOLDIERS, deF, DECK_CAP).filter(c => !c.soldier).map(c => c.id); svSave(); SFX.play('coin'); draw(); };
    $('dkf').innerHTML = [['all', '전체'], ['S', 'S'], ['A', 'A'], ['B', 'B'], ['in', '덱'], ...(fresh.size ? [['new', `새 장수 ${fresh.size}`]] : [])].map(([k, n]) => `<button class="${deT === k ? 'on' : ''}${k === 'new' ? ' nw' : ''}" data-t="${k}">${n}</button>`).join('') + `<small>${owned(deF).length}/${CARDS.filter(c => c.faction === deF).length}</small>` + sortSel(true); sortBind($('dkf'), draw);
    $('dkf').querySelectorAll('button').forEach(b => b.onclick = () => { deT = b.dataset.t; draw(); });
    const pass = c => deT === 'all' || (deT === 'in' ? inD.has(c.id) : deT === 'new' ? fresh.has(c.id) : c.tier === deT);
    const lst = owned(deF).filter(pass).sort((a, b) => (cdSort === 'base' ? fresh.has(b.id) - fresh.has(a.id) || inD.has(b.id) - inD.has(a.id) : 0) || SORTF[cdSort](a, b));
    if (keep === true && order) { const o = new Map(order.map((id, i) => [id, i])); lst.splice(0, lst.length, ...owned(deF).filter(c => o.has(c.id)).sort((a, b) => o.get(a.id) - o.get(b.id))); } else { order = lst.map(c => c.id); cost0 = cost; }
    const g = $('dkg'), top = keep === true ? g.scrollTop : 0; g.innerHTML = lst.length ? '' : '<p class="dk-mut" style="grid-column:1/-1;text-align:center;margin-top:30px">해당하는 카드가 없어요</p>';
    for (const [i, c] of lst.entries()) {
      g.insertAdjacentHTML('beforeend', sortHead(lst, i));
      const isIn = inD.has(c.id), nd = [...ids.map(id => CID[id]), c], blocked = !isIn && (nd.length > DECK_N || checkDeck([...nd, ...soldierFill(SOLDIERS, deF, DECK_N - nd.length)], DECK_CAP).length > 0);
      const w = document.createElement('div'); w.className = 'dk-c' + (isIn ? ' in' : '') + (blocked ? ' blk' : '') + (fresh.has(c.id) ? ' fresh' : '') + (info === c.id ? ' cur' : '');
      w.dataset.id = c.id; const k = cardEl(c, ''); k.onmouseenter = null; w.append(k); if (isIn) k.insertAdjacentHTML('beforeend', '<i class="stp">출<br>전</i>');
      w.insertAdjacentHTML('beforeend', `<div class="cap"><i class="cs t${c.tier}">${c.tier}</i>${!isIn && hint.has(c.name) ? '<i class="lk">🔗</i>' : ''}${spare(c.id) ? `<i class="sp">+${spare(c.id)}</i>` : ''}${fresh.has(c.id) ? '<em class="nw">NEW</em>' : ''}</div>`);
      w.onclick = () => toggle(c); w.oncontextmenu = e => { e.preventDefault(); detail(c); };
      let lp; w.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') lp = setTimeout(() => { lp = 0; detail(c); w.dataset.lp = 1; }, 450); }); // 길게 누르면 상세
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => w.addEventListener(ev, () => { clearTimeout(lp); }));
      w.addEventListener('click', e => { if (w.dataset.lp) { delete w.dataset.lp; e.stopImmediatePropagation(); } }, true);
      g.append(w);
    }
    g.scrollTop = top; const c = info && CID[info];
    $('dkb').innerHTML = c ? `<b class="t${c.tier}">${c.name}</b><span>${c.tier}급 · 전력 <b>${c.power}</b> · 코스트 <b>${costOf(c)}</b></span><button class="dk-b" id="dkd">상세</button>` : '<span class="dk-mut">카드를 누르면 덱에 넣고 빼요 · 길게 누르면 상세</span>';
    if (c) $('dkd').onclick = () => detail(c);
  };
  draw();
}

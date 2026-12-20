// 보관함·덱 편성
let deF = null, deT = 'all';
function deckEdit(f) {
  if (!svLoad()) return starterPick();
  deF = f || (hasFac(deF) ? deF : SV.fav);
  const facs = ['wei', 'shu', 'wu', 'qun'], nNew = x => Object.keys(SV.fresh || {}).filter(id => CID[id]?.faction === x).length;
  const body = scr('보관함 · 덱 편성', facs.map(x => FAC[x] + (hasFac(x) ? '' : ' 🔒') + (nNew(x) ? ` <b class="nd">${nNew(x)}</b>` : '')), facs.indexOf(deF), i => { if (!hasFac(facs[i])) return toast('장수팩을 열면 열려요'); deckEdit(facs[i]); });
  const fresh = new Set(Object.keys(SV.fresh || {}).filter(id => CID[id]?.faction === deF)); // 이번에 처음 보는 새 장수: 맨 앞에 표시
  if (fresh.size) { fresh.forEach(id => delete SV.fresh[id]); svSave(); }
  if (deT === 'new' && !fresh.size) deT = 'all';
  body.innerHTML = `<div class="dg-l"><div class="flt" id="def"></div><div class="dg-g" id="deg"></div><div class="dei" id="dei"><span class="hint">카드를 누르면 덱에 넣고 빼요</span></div></div><div class="de-r" id="der"></div>`;
  const get = () => SV.decks[deF] || (SV.decks[deF] = []), deck = () => myDeck(deF);
  let info = null;
  const kwOf = c => [...(c.kw || []).map(x => KWKO[x]), c.ability && ABKO[c.ability.key], c.sk && SKKO[c.sk]].filter(Boolean).map(x => x.split(':')[0]);
  const showInfo = c => { info = c.id; const isIn = get().includes(c.id); $('dei').innerHTML = `<b class="t${c.tier}">${c.name}</b> <span>${c.tier}급 · 전력 <b>${c.power}</b> · 코스트 <b>${costOf(c)}</b>${spare(c.id) ? ` · 잔여 ${spare(c.id)}` : ''}</span> ${isIn ? '<em class="on">덱에 있음</em>' : ''}<br><small>${[ROWKO[c.row[0]], TN[c.troop], ...kwOf(c)].filter(Boolean).join(' · ')}${c.bond.length ? ' · 연계 ' + c.bond.join('·') : ''}</small>`; };
  const draw = () => {
    const ids = get(), d = deck(), cost = deckCost(d), inD = new Set(ids), have = new Set(owned().map(c => c.name)), inN = new Set(d.map(c => c.name));
    const cnt = t => ids.filter(id => CID[id]?.tier === t).length, sol = d.filter(c => c.soldier).length;
    const bondL = BONDS.map(b => ({ b, n: b.who.filter(n => inN.has(n)).length })).filter(x => x.n >= 1 && x.b.who.filter(n => have.has(n)).length >= 2).sort((x, y) => (y.n >= y.b.k) - (x.n >= x.b.k) || y.n / y.b.k - x.n / x.b.k);
    const hint = new Map(); // 덱에 넣으면 연계가 진행되는 카드 → 진행도
    for (const { b, n } of bondL) if (n < b.k) b.who.forEach(nm => { if (!inN.has(nm)) hint.set(nm, `${b.name} ${n + 1}/${b.k}`); });
    $('def').innerHTML = [['all', '전체'], ['S', 'S'], ['A', 'A'], ['B', 'B'], ['in', '덱 안'], ['out', '덱 밖'], ...(fresh.size ? [['new', `새 장수 ${fresh.size}`]] : [])].map(([k, n]) => `<button class="${deT === k ? 'on' : ''}${k === 'new' ? ' nw' : ''}" data-t="${k}">${n}</button>`).join('') + `<span class="sp"></span><small style="opacity:.7;align-self:center">보유 ${owned(deF).length}/${CARDS.filter(c => c.faction === deF).length}</small>`;
    $('def').querySelectorAll('button').forEach(b => b.onclick = () => { deT = b.dataset.t; draw(); });
    const g = $('deg'); g.innerHTML = '';
    const pass = c => deT === 'all' || (deT === 'in' ? inD.has(c.id) : deT === 'out' ? !inD.has(c.id) : deT === 'new' ? fresh.has(c.id) : c.tier === deT);
    const list = owned(deF).filter(pass).sort((a, b) => fresh.has(b.id) - fresh.has(a.id) || inD.has(b.id) - inD.has(a.id) || 'SAB'.indexOf(a.tier) - 'SAB'.indexOf(b.tier) || b.power - a.power);
    for (const c of list) {
      const isIn = inD.has(c.id), nd0 = [...ids.map(id => CID[id]), c], full = () => [...nd0, ...soldierFill(SOLDIERS, deF, DECK_N - nd0.length)], blocked = !isIn && (nd0.length > DECK_N || checkDeck(full(), DECK_CAP).length > 0);
      const w = document.createElement('div'); w.className = 'dec' + (isIn ? ' in' : '') + (blocked ? ' blk' : '') + (fresh.has(c.id) ? ' fresh' : '') + (info === c.id ? ' cur' : ''); const k = cardEl(c, ''); k.onmouseenter = null; w.append(k);
      w.insertAdjacentHTML('beforeend', `<i class="cst t${c.tier}">${costOf(c)}</i>${isIn ? '<i class="sel">덱</i>' : ''}${fresh.has(c.id) ? '<i class="nwb">NEW</i>' : ''}${spare(c.id) ? `<i class="spr">+${spare(c.id)}</i>` : ''}${!isIn && hint.has(c.name) ? `<i class="hnt">🔗 ${hint.get(c.name)}</i>` : ''}`);
      w.onmouseenter = () => showInfo(c);
      w.onclick = () => {
        const a = get(); showInfo(c);
        if (isIn) { a.splice(a.indexOf(c.id), 1); SFX.play('click'); }
        else {
          if (nd0.length > DECK_N) return toast('덱이 가득 찼어요');
          const er = checkDeck(full(), DECK_CAP); if (er.length) return toast(er[0]);
          a.push(c.id); SFX.play('place');
        }
        svSave(); draw();
      };
      g.append(w);
    }
    if (!list.length) g.innerHTML = '<div class="emp" style="grid-column:1/-1;text-align:center;opacity:.6;margin-top:40px">해당하는 카드가 없어요</div>';
    if (info && CID[info]) showInfo(CID[info]);
    const pct = Math.min(100, cost / DECK_CAP * 100), avg = (d.reduce((a, c) => a + c.power, 0) / d.length).toFixed(1), rows = r => d.filter(c => c.row[0] === r).length;
    const left = DECK_CAP - cost, tot = d.reduce((a, c) => a + c.power, 0);
    $('der').innerHTML = `<h3>${FAC[deF]} 덱 <small>${d.length}/${DECK_N}장 + 날씨 3</small></h3>
      <div class="cbar"><i style="width:${pct}%" class="${cost > DECK_CAP ? 'ov' : ''}"></i><b>코스트 ${cost} / ${DECK_CAP}</b></div>
      <div class="dnote2">${left > 0 ? `남은 코스트 <b>${left}</b> · 병사 1장을 B급(+1)으로 바꿀 수 있어요` : '코스트가 가득 찼어요. 더 좋은 카드를 넣으려면 다른 카드를 빼야 해요'}</div>
      <div class="dgrid"><div class="ds tS"><b>${cnt('S')}<small>/4</small></b><span>S급</span></div><div class="ds tA"><b>${cnt('A')}</b><span>A급</span></div><div class="ds tB"><b>${cnt('B')}</b><span>B급</span></div><div class="ds tT"><b>${sol}</b><span>병사</span></div></div>
      <div class="dsum"><span>평균 전력 <b>${avg}</b></span><span>전력 합 <b>${tot}</b></span></div>
      <div class="drow"><span>전열 <b>${rows('front')}</b></span><span>중열 <b>${rows('ranged')}</b></span><span>후열 <b>${rows('tactic')}</b></span></div>
      <div class="dbh">연계 <small>덱 안 장수끼리 모이면 보너스</small></div>
      <div class="dbond2">${bondL.length ? bondL.map(({ b, n }) => `<div class="bd${n >= b.k ? ' on' : ''}"><div class="bh"><b>${b.name}</b><em>${n}/${b.k}</em><small>+${b.bonus}</small></div><div class="bm">${b.who.map(nm => `<span class="${inN.has(nm) ? 'in' : have.has(nm) ? 'hv' : ''}">${nm}</span>`).join('')}</div></div>`).join('') : '<div class="dnote">덱에 연계 장수가 없어요. 카드의 🔗 표시는 넣으면 연계가 진행되는 장수예요.</div>'}</div>
      <div class="dbt"><button onclick="deAuto()">자동 편성</button><button onclick="deClear()">모두 빼기</button></div><div class="dbt"><button onclick="leaderShop(deF)">지도자 구매</button><button onclick="combineHome()">카드 조합 룰렛${Object.keys(SV.own).some(id => spare(id) > 0) ? ' ✨' : ''}</button></div>
      <div class="dnote">코스트: S 5 · A 3 · B 2 · 병사 1. 빈칸은 병사가 자동으로 채워요. 같은 장수는 1장만, S급은 4장까지.<br>카드 표시: <b style="color:#8fe08a">덱</b> 덱에 있음 · <b style="color:#ffd84a">NEW</b> 새 장수 · 어둡게 = 코스트 초과 · 🔗 연계 진행</div>`;
  };
  window.deAuto = () => { SV.decks[deF] = autoDeck(owned(deF), SOLDIERS, deF, DECK_CAP).filter(c => !c.soldier).map(c => c.id); svSave(); SFX.play('coin'); draw(); };
  window.deClear = () => { SV.decks[deF] = []; svSave(); draw(); };
  draw();
}

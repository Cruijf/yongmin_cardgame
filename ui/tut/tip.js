// ── 처음 만난 순간의 한 줄 안내 ── 조건은 src/tips.js, 문구는 data/tips.json. 여기서는 가리킬 곳을 테두리로 밝히고 짧은 말풍선을 띄움
// 게임을 막지 않음: 다음 수를 두거나 말풍선을 누르거나 시간이 지나면 사라짐. 한 번 본 안내는 다시 나오지 않음
const TIP = (() => {
  const KEY = 'jjg_tips', LIFE = 6000; let el = null, cur = null, prev = null, timer = 0, late = 0;
  const seen = (() => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) { return new Set(); } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) { } };
  const AT = { mull: '#mull', score: `#p${AI} .tot`, leader: '#bLeader', pass: '#bPass', hand: '#hand', board: '#grid .cell.me', foeBoard: '#grid .cell.ai', foeLeader: `#p${AI},#p${AI} .pm,#p${AI} .pm>*` };
  const boxOf = L => { const R = L.map(e => e.getBoundingClientRect()).filter(r => r.width); if (!R.length) return null; const x = Math.min(...R.map(r => r.left)), y = Math.min(...R.map(r => r.top)); return { x, y, w: Math.max(...R.map(r => r.right)) - x, h: Math.max(...R.map(r => r.bottom)) - y }; };
  /** 가리킬 곳. 테두리는 하나만, 필드는 한 덩어리로 밝힘 */
  const spots = t => { const L = t.at === 'card' ? [...document.querySelectorAll(`#hand .card[data-uid="${t.uid}"]`)] : [...document.querySelectorAll(AT[t.at])]; return [boxOf(L)].filter(Boolean); };
  function off() { clearTimeout(timer); clearTimeout(late); el?.remove(); el = cur = null; }
  function place() {
    if (!el) return; const sp = spots(cur), W = innerWidth, H = innerHeight, b = el.querySelector('.tpb'), m = 3;
    el.querySelectorAll('.tring').forEach((e, k) => { const r = sp[k]; e.style.display = r ? '' : 'none'; if (r) e.style.cssText = `left:${r.x - m}px;top:${r.y - m}px;width:${r.w + 2 * m}px;height:${r.h + 2 * m}px`; });
    b.style.maxWidth = Math.min(W - 24, 420) + 'px'; const w = b.offsetWidth, h = b.offsetHeight, r = sp[sp.length - 1] || { x: W / 2, y: H * .4, w: 0, h: 0 }, big = /board/i.test(cur.at), cx = r.x + r.w / 2;
    // 위 → 아래 → 넓은 곳은 가장자리에 걸침. 화면 밖으로는 나가지 않음
    const up = r.y - h - 16, dn = r.y + r.h + 16, y = big ? (cur.at === 'foeBoard' ? r.y + r.h - h / 2 : r.y - h / 2) : up > 48 ? up : dn; b.style.left = Math.max(12, Math.min(W - w - 12, cx - w / 2)) + 'px'; b.style.top = Math.max(48, Math.min(H - h - 12, y)) + 'px';
    b.style.setProperty('--ax', Math.max(16, Math.min(w - 16, cx - parseFloat(b.style.left))) + 'px'); b.classList.toggle('dn', !big && up <= 48); b.classList.toggle('no', big);
  }
  function show(t) {
    off(); if (!t || TUT.on) return; cur = t; seen.add(t.id); save(); el = document.createElement('div'); el.id = 'tipx'; el.innerHTML = `<i class="tring go"></i><div class="tpb">${t.say.replace(/\*(.+?)\*/g, '<b>$1</b>')}</div>`; document.body.appendChild(el); place(); SFX.play('point', 2);
    const b = el.querySelector('.tpb'); b.onclick = off; b.animate([{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1.05, offset: .7 }, { scale: 1 }], 200); if (t.at !== 'mull') timer = setTimeout(off, LIFE);
  }
  const ask = (when, x = {}) => TUT.on || !S ? null : nextTip(TIPD, seen, when, { s: S, scn: SCO ? SCO.sc.id : null, ...x });
  addEventListener('resize', () => { if (el) place(); });
  return {
    off, place, sync() { if (cur && cur.at !== 'mull' && (sel || skSel || pvInfo)) off(); }, // 카드를 고르면 확정 버튼을 가리지 않게 물러남
    get cur() { return cur; }, mull() { const g = gen; clearTimeout(late); late = setTimeout(() => { if (g === gen && mode === 'mull' && mullReady) show(ask('mull')); }, 1500); }, // 전투 이름이 지나간 뒤,
    /** 내 차례가 시작될 때 한 번. 방금 일어난 일을 알리는 중이면 이번 차례는 쉼 */
    turn() { if (cur || TUT.on) return; const g = gen; clearTimeout(late); late = setTimeout(() => { if (g === gen && !busy && !cur && S.turn === ME && !document.querySelector('#ov,.sc')) { const t = ask('turn'); if (t?.at !== 'pass' || !canWait()) show(t); } }, 1100); }, // '내 차례' 글자가 지나간 뒤
    pre() { prev = TUT.on ? null : tipSnap(S); }, after(p, mv) { if (prev && !pend) { const t = ask('after', { prev, p, mv }); if (t) show(t); } prev = null; },
  };
})();

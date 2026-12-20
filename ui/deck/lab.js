// 확인 페이지 전용: 메모리 저장(게임 저장은 건드리지 않음)으로 보관함 화면을 열고, 보유량·새 장수를 바꿔 볼 수 있는 도구
let labLv = 'mid';
function deckLab() {
  const mk = (id, txt, fn) => { const b = document.createElement('button'); b.textContent = txt; b.onclick = fn; return b; };
  const box = document.createElement('div'); box.id = 'dklab';
  box.innerHTML = '<button class="lt" aria-label="확인 도구">🧪</button><div class="lm"><small>확인 페이지 · 저장 안 됨</small></div>';
  const lm = box.querySelector('.lm'); box.querySelector('.lt').onclick = () => box.classList.toggle('on');
  [['few', '보유 적게(초기)'], ['mid', '보유 보통'], ['many', '보유 많게']].forEach(([k, n]) => lm.append(mk(k, n, () => { labSetup(k); box.classList.remove('on'); })));
  lm.append(mk('new', '새 장수 3명 추가', () => { labFresh(3); box.classList.remove('on'); }), mk('mer', '조합 재료 +2 (잔여)', () => { labSpare(); box.classList.remove('on'); }));
  document.body.appendChild(box);
  const st = document.createElement('style'); st.textContent = '#dklab{position:fixed;right:50px;top:8px;z-index:200}.sc header{padding-right:98px!important}#dklab .lt{width:34px;height:34px;padding:0;font-size:16px;line-height:1;box-shadow:0 2px 0 #000a;opacity:.8;border-radius:50%;border:2px solid #a8803e;background:#4a3318cc;font-size:20px;cursor:pointer}#dklab .lm{display:none;position:absolute;right:0;top:42px;width:190px;background:#1d140cf2;border:2px solid #a8803e;border-radius:14px;padding:8px;flex-direction:column;gap:6px}#dklab.on .lm{display:flex}#dklab .lm button{font:800 13px sans-serif;padding:8px;border-radius:10px;border:2px solid #a8803e;background:#4a3318;color:#fff2c8;cursor:pointer}body:has(#lobby) #dklab,body:has(.ov) #dklab{display:none}#dklab small{opacity:.7;color:#fff;text-align:center}';
  document.head.appendChild(st); labSetup('mid');
}
function labRnd(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function labSetup(lv) {
  labLv = lv; localStorage.removeItem('jjg_save'); SV = null; newSave('wei');
  for (const f of ['shu', 'wu', 'qun']) if (!hasFac(f)) grantStarter(f);
  const r = labRnd(7), share = { few: 0, mid: .45, many: .9 }[lv];
  for (const c of CARDS) if (!SV.own[c.id] && r() < share * (c.tier === 'S' ? .5 : 1)) SV.own[c.id] = 1;
  if (lv !== 'few') for (const c of CARDS) if (SV.own[c.id] && r() < .22) SV.own[c.id]++;
  SV.merit = 420; SV.tickets = 2; SV.packOpen = true;
  for (const f of ['wei', 'shu', 'wu', 'qun']) SV.decks[f] = autoDeck(owned(f), SOLDIERS, f, DECK_CAP).filter(c => !c.soldier).map(c => c.id);
  svSave(); labFresh(lv === 'few' ? 0 : 3, true); labShow();
}
function labFresh(n, quiet) { // 아직 없는 위나라 카드를 n장 얻은 것처럼
  const r = labRnd(Date.now() % 1e6), a = CARDS.filter(c => c.faction === 'wei' && !SV.own[c.id]).sort(() => r() - .5).slice(0, n);
  a.forEach(c => { SV.own[c.id] = 1; (SV.fresh ||= {})[c.id] = 1; }); svSave(); if (!quiet) labShow();
}
function labSpare() { for (const c of CARDS.filter(c => c.faction === 'wei' && SV.own[c.id] && c.tier !== 'S').slice(0, 6)) SV.own[c.id] += 2; svSave(); labShow(); }
function labShow() { document.querySelectorAll('.ov,.sc,#lobby,#dksh').forEach(e => e.remove()); deT = 'all'; deckEdit('wei'); }

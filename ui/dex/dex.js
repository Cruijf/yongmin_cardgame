/* 도감: 만난 적 없는 장수는 실루엣만, 얻은 적 없는 보물은 그림자만 보인다. 기록은 dexMet(카드)·dexGot(보물 id) */
const DEXSIL = /*DEXSIL*/{}; // { u: 초상화 모양만 모은 흑백 그림, n: 한 줄 칸 수, r: 줄 수, i: { 카드 id: 칸 번호 } } (tools/build_play.mjs)
/** 실루엣 카드: 이름·전력·등급을 넣지 않는다 */
function dexSil(c) {
  const el = document.createElement('div'), k = DEXSIL.i[c.id];
  el.className = 'card dxs f-' + c.faction; el.setAttribute('aria-label', '만난 적 없는 장수');
  el.innerHTML = `<i style="background-position:${k % DEXSIL.n / (DEXSIL.n - 1) * 100}% ${Math.floor(k / DEXSIL.n) / (DEXSIL.r - 1) * 100}%;background-size:${DEXSIL.n * 100}% ${DEXSIL.r * 100}%;background-image:url(${DEXSIL.u})"></i><b>?</b>`;
  return el;
}
/** 도감의 장수 카드 한 장 */
const dexCard = (c, cls = '') => { const el = dexMet(c) ? cardEl(c, cls) : dexSil(c); if (!dexMet(c) && cls) el.className += ' ' + cls; return el; };
const DXCLOSE = `<button class="bk dxx" onclick="$('dgr').classList.remove('show')">닫기</button>`;
/** 가려진 장수의 설명 칸 */
function dexHidden(c) {
  const r = $('dgr'); r.className = 'dg-r dxr show'; r.innerHTML = '<h3>?</h3><p>전투나 영입에서 만나면 보여요</p>' + DXCLOSE; r.prepend(dexSil(c));
}
let dxCur = null;
function dgRelics(body) {
  const ids = Object.keys(RELICS), got = ids.filter(dexGot).length;
  const sec = (h, L) => `<h4>${h}</h4><div class="dxg">${L.map(k => { const X = RELICS[k], on = dexGot(k); return `<button data-k="${k}" class="${on ? '' : 'no'}${X.fac ? ' f-' + X.fac : ''}${k === dxCur ? ' cur' : ''}" aria-label="${on ? X.name : '얻은 적 없는 보물'}">${runRelicIc(k)}<b>${on ? X.name : '?'}</b></button>`; }).join('')}</div>`;
  body.innerHTML = `<div class="dg-l dxl"><div class="dxn"><b>모은 보물</b><i><u style="width:${got / ids.length * 100}%"></u></i><span><em>${got}</em> / ${ids.length}</span></div><div class="dxs-w">${sec('일반 보물', ids.filter(k => !RELICS[k].fac))}${sec('나라 보물', ['wei', 'shu', 'wu', 'qun'].flatMap(f => ids.filter(k => RELICS[k].fac === f)))}</div></div><div class="dg-r dxr" id="dgr"><div class="emp">보물을 눌러 보세요</div></div>`;
  const show = k => {
    const X = RELICS[k], on = dexGot(k), r = $('dgr'); r.classList.add('show');
    r.innerHTML = `<span class="dxi${on ? '' : ' no'}">${runRelicIc(k)}</span><h3>${on ? X.name : '?'}${X.fac ? ` <small class="f-${X.fac}">${FAC[X.fac]}</small>` : ''}</h3><p>${on ? X.text : X.fac ? '연승에서 보스를 이기면 나와요' : '연승에서 얻으면 보여요'}</p>` + DXCLOSE;
  };
  body.querySelectorAll('.dxg button').forEach(b => b.onclick = () => { body.querySelector('.dxg .cur')?.classList.remove('cur'); b.classList.add('cur'); show(dxCur = b.dataset.k); });
}

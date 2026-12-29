// ── 환경 설정: 게임 초기화 ──
// 진행 기록(jjg_*)을 모두 지우고 처음 켠 상태로 다시 시작함. 소리·손맛·정렬처럼 기기에 맞춘 설정만 남김.
// 새 기록을 추가해도 jjg_로 시작하면 함께 지워짐. 남겨야 하는 설정이면 KEEPKEY에 넣을 것
const KEEPKEY = ['jjg_mute', 'jjg_vol', 'jjg_feel', 'jjg_sort', 'jjg_hsort'];
/** 기록을 통째로 바꾼 뒤 새로고침. 새 화면이 뜰 때까지 몇 초 걸릴 수 있어서, 그동안 돌던 전투가 옛 기록을 다시 저장하지 못하게 막음 */
function reloadClean() {
  gen++; Storage.prototype.setItem = () => { }; $('offd')?.remove();
  const d = document.createElement('div'); d.id = 'offd'; d.innerHTML = '<div role="status">다시 시작하고 있어요</div>'; document.body.appendChild(d); location.reload();
}
function resetGame() {
  try { Object.keys(localStorage).filter(k => k.startsWith('jjg_') && !KEEPKEY.includes(k)).forEach(k => localStorage.removeItem(k)); } catch (_) { }
  reloadClean();
}
{
  const p = $('sndp'), r = document.createElement('div'); r.className = 'grst'; p.appendChild(r);
  const ask = on => {
    r.innerHTML = on ? '<p role="alert"><b>정말 초기화할까요?</b>모은 장수와 덱, 공훈, 시나리오·연승·천하 기록이 모두 사라지고 되돌릴 수 없어요.</p><div><button data-r="no">취소</button><button data-r="ok" class="dg">모두 지우기</button></div>' : '<button data-r="ask">게임 초기화</button>';
    if (on) { p.scrollTop = p.scrollHeight; r.querySelector('[data-r=no]').focus(); }
  };
  r.onclick = e => { const k = e.target.closest('button')?.dataset.r; if (k === 'ok') resetGame(); else if (k) ask(k === 'ask'); };
  new MutationObserver(() => { if (p.hidden) ask(false); }).observe(p, { attributes: true, attributeFilter: ['hidden'] }); // 창을 닫으면 확인 단계도 처음으로
  ask(false);
}

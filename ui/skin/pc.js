// ── 스킨: 로비 타이틀 화면, 큰 도트 초상화, 불티. 모양은 ui/skin/{common,pc,m}.css
const PCW = matchMedia('(min-width:821px)'), CALM = matchMedia('(prefers-reduced-motion:reduce)');
/** 장수 카드 id → 투명 도트 초상화 dataURL (지도자만 있음, 없으면 '') */
const faceOf = id => FACES[id] || '';
/** 초상화 CSS 클래스: --face(오른쪽을 봄)와 --facel(반전, 왼쪽을 봄) 변수를 넣어 줌. 반전 그림을 쓸 곳은 fcl(항상)·fclw(가로 화면만)·fclm(세로 화면만) 클래스를 함께 붙임 */
const faceCls = id => FACES[id] ? 'pf-' + id : '';
(() => { const s = document.createElement('style'); s.textContent = Object.keys(FACES).filter(k => !/_[lo]$/.test(k)).map(k => `.pf-${k}{--face:url(${FACES[k]});--facel:url(${FACES[k + '_l']})}${FACES[k + '_o'] ? `.pfo-${k}{--face:url(${FACES[k + '_o']})}` : ''}`).join('')
  + ['wei', 'shu', 'wu', 'qun', 'boss', 'lobby', 'bg_pack', 'bg_pack_m', 'pack_wei', 'pack_shu', 'pack_wu', 'pnl_wei', 'pnl_shu', 'pnl_wu', 'pnl_qun', 'pnw_wei', 'pnw_shu', 'pnw_wu', 'pnw_qun'].filter(k => BG[k]).map(k => `:root{--bg-${k}:url(${BG[k]})}`).join(''); document.head.appendChild(s); })();
/** 로비에서 쓰는 초상화: 카드 그림의 방향·말이 바뀌어도 로비는 처음 구도를 지킴 */
const lobFace = id => FACES[id + '_o'] ? 'pfo-' + id : faceCls(id);
const PCHERO = ['qun_024', 'shu_023', 'shu_039', 'wu_011', 'wei_037']; // 뒷줄 여포·관우, 앞줄 유비·손권·조조
function pcLobby() {
  const nu = !SV && !TUT.done; // 처음 온 사람: 튜토리얼과 바로 시작하기 두 칸만
  const x = lobbyNext(), sc = x?.sc, el = sc && LEADERS.find(l => l.id === sc.enemy.leader), nw = SV ? Object.keys(SV.fresh || {}).length : 0, can = SV && (SV.merit >= PACK_PRICE || SV.tickets);
  const sm = (k, t) => `<button class="skb" onclick="lobbyGo('${k}')">${PXI.icons[k] ? pxIcon(k) : ''}${t}${k === 'deck' && nw ? '<i class="ndot"></i>' : ''}</button>`;
  return `<div class="pcl"><div class="pcl-h">${PCHERO.map(id => `<i class="${lobFace(id)}"></i>`).join('')}</div><canvas class="emb"></canvas>
  <div class="pcl-m"><h1><span>짭국지</span><em>카드전</em></h1>
  ${nu ? `<button class="pct go nf-wei" onclick="TUT.start()"><i class="pcf ${lobFace('wei_037')}"></i><span><small>처음 오셨네요</small><b>튜토리얼</b><small>직접 두면서 배워요</small></span><u class="skb gold">시작</u></button>
  <div class="pcr one"><button class="pct pk" onclick="starterPick()"><i class="pcp"></i><i class="pcp"></i><i class="pcp"></i><span><b>바로 시작하기</b><small>초기팩을 받고 첫 전투로 가요</small></span></button></div>` : `<button class="pct go nf-${sc ? sc.enemy.faction : 'qun'}" onclick="lobbyGo('go')"><i class="pcf ${sc ? lobFace(scLeaderCard(sc.enemy.leader)?.id) : lobFace('qun_024')}"></i><span><small>${sc ? `${x.mid ? '전투 중 · ' : ''}${FAC[x.f]} 시나리오 ${x.done}/${x.n}` : '첫 전투'}</small><b>${sc ? sc.title : '초기팩 받기'}</b><small>${el ? `적 지도자 ${el.name}` : '위나라 장수들과 시작해요'}</small></span><u class="skb gold">${x?.mid ? '이어하기' : sc ? '출전' : '받기'}</u></button>
  <div class="pcr"><button class="pct wld" onclick="lobbyGo('world')"><i class="pcf ${lobFace('shu_039')}"></i><span><b>천하 모드</b><small>${worldTx()}</small></span></button>
  <button class="pct run" onclick="lobbyGo('streak')"><i class="pcf ${lobFace('qun_126')}"></i><span><b>연승 모드</b><small>${runLobbyTx()}</small></span></button>
  <button class="pct pk${can ? ' can' : ''}" onclick="lobbyGo('pack')"><i class="pcp"></i><i class="pcp"></i><i class="pcp"></i><span><b>장수팩</b><small>${can ? '지금 열 수 있어요' : '공훈을 모아 열어요'}</small></span></button></div>`}
  <div class="pcs">${sm('play', '시나리오')}${sm('deck', '보관함')}${sm('dogam', '도감')}${sm('how', '게임 방법')}</div>${labOpen() ? '<button class="pclab" onclick="lobbyGo(\'lab\')">난이도 시험 모드</button>' : ''}</div></div>`;
}
/** 불티: 캔버스가 화면에 있는 동안만 그림. 동작 줄이기 설정이면 안 그림. 발열 때문에 초당 fps번만 깨어남 */
function pcEmbers(cv, n = 46, fps = 24) {
  if (!cv) return; const g = cv.getContext('2d'), P = []; let last = 0;
  const born = (p, any) => Object.assign(p, { x: Math.random(), y: any ? Math.random() : 1.03, v: .03 + Math.random() * .07, s: .8 + Math.random() * 2.2, w: Math.random() * 6.3, h: Math.random() });
  for (let i = 0; i < n; i++) P.push(born({}, true));
  const step = t => {
    if (!cv.isConnected) return; const idle = CALM.matches || document.hidden || !cv.clientWidth; setTimeout(() => requestAnimationFrame(step), idle ? 500 : 1000 / fps - 8);
    if (idle) return; const dt = Math.min(.1, (t - last) / 1000); last = t;
    const W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (const p of P) {
      p.y -= p.v * dt; p.w += dt * 1.6; p.x += Math.sin(p.w) * .0006 + dt * .012; if (p.y < -.03 || p.x > 1.03) born(p);
      const a = Math.min(1, p.y * 1.6) * (.45 + .4 * Math.sin(p.w * 2.3)), x = p.x * W, y = p.y * H; if (a <= 0) continue;
      g.fillStyle = `rgba(255,${120 + p.h * 90 | 0},50,${a * .16})`; g.beginPath(); g.arc(x, y, p.s * 4, 0, 7); g.fill();
      g.fillStyle = `rgba(255,${190 + p.h * 50 | 0},120,${a})`; g.beginPath(); g.arc(x, y, p.s, 0, 7); g.fill();
    }
  };
  requestAnimationFrame(step);
}
// 가로로 늘어선 시나리오 족자: 마우스 휠로도 옆으로 넘김
document.addEventListener('wheel', e => { const r = PCW.matches && e.target.closest?.('.scroad'); if (r && r.scrollWidth > r.clientWidth && !e.deltaX) r.scrollLeft += e.deltaY; }, { passive: true });

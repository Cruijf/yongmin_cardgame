// ── 오프라인 실행·새 버전·기록 옮기기 ── 저장과 버전 확인은 sw.js. 여기는 환경 설정의 '기록과 오프라인' 줄과 안내 창
// 홈 화면 앱은 사파리와 저장 공간이 달라서 기록을 글자(기록 코드)로 옮김. 기기 설정(KEEPKEY)은 옮기지 않음
const OFF = (() => {
  const VER = document.querySelector('meta[name="jjg-ver"]')?.content || '', APP = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const mine = () => Object.keys(localStorage).filter(k => k.startsWith('jjg_') && !KEEPKEY.includes(k) && !k.endsWith('_bad'));
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sum = u => { let h = 2166136261; for (const b of u) h = Math.imul(h ^ b, 16777619) >>> 0; return h.toString(36); };
  const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S('deflate'))).arrayBuffer());
  /** 기록 코드: JJG1 + 압축 여부(z|p) + . + 검사값 + . + 내용 */
  async function encode() {
    const u = new TextEncoder().encode(JSON.stringify(Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])))), z = 'CompressionStream' in window, d = z ? await pipe(u, CompressionStream) : u;
    return `JJG1${z ? 'z' : 'p'}.${sum(u)}.${b64(d)}`;
  }
  /** 잘못된 코드면 예외 */
  async function decode(t) {
    const m = /^JJG1([zp])\.(\w+)\.([\w-]+)$/.exec(t.replace(/\s+/g, '')); if (!m) throw new Error('format');
    const d = un64(m[3]), u = m[1] === 'z' ? await pipe(d, DecompressionStream) : d; if (sum(u) !== m[2]) throw new Error('sum');
    const o = JSON.parse(new TextDecoder().decode(u)), ks = Object.keys(o); if (!ks.length || ks.some(k => !k.startsWith('jjg_') || KEEPKEY.includes(k) || typeof o[k] !== 'string')) throw new Error('data');
    if (o.jjg_save && !JSON.parse(o.jjg_save)?.v) throw new Error('save'); return o;
  }
  function apply(o) { // 저장하다 실패하면 원래 기록으로 되돌림
    const old = mine().map(k => [k, localStorage.getItem(k)]); const put = es => { mine().forEach(k => localStorage.removeItem(k)); es.forEach(([k, v]) => localStorage.setItem(k, v)); };
    try { put(Object.entries(o)); } catch (e) { put(old); throw e; }
  }
  const about = s => { try { const v = JSON.parse(s || 'null'); return v ? `장수 ${Object.keys(v.own || {}).length}명 · 공훈 ${v.merit ?? 0}` : '장수팩을 열기 전 기록'; } catch (e) { return ''; } };

  let el = null, back = null;
  const close = () => { el?.remove(); el = null; back?.(); back = null; };
  /** 전투 중에도 열리므로 게임 창(#ov)과 따로 둠 */
  function box(html) { el?.remove(); el = document.createElement('div'); el.id = 'offd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.innerHTML = `<div>${html}</div>`; document.body.appendChild(el); const p = $('sndp'); if (p) p.hidden = true; el.querySelectorAll('[data-x]').forEach(b => b.onclick = close); return s => el.querySelector(s); }
  async function out() {
    let code; try { code = await encode(); } catch (e) { return toast('기록을 읽지 못했어요'); }
    const q = box(`<h3>기록 내보내기</h3><p>아래 코드를 복사한 뒤, 옮길 곳에서 <b>기록 가져오기</b>에 붙여 넣으세요.</p><textarea readonly rows="4" aria-label="기록 코드"></textarea><div class="ob"><button data-x>닫기</button><button class="pri" data-c>복사하기</button></div>`), t = q('textarea'); t.value = code;
    q('[data-c]').onclick = async e => { let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (_) { t.focus(); t.setSelectionRange(0, code.length); try { ok = document.execCommand('copy'); } catch (_) { } } e.target.textContent = ok ? '복사했어요' : '글자를 길게 눌러 복사하세요'; };
  }
  function into() {
    const q = box(`<h3>기록 가져오기</h3><p>다른 곳에서 복사한 기록 코드를 붙여 넣으세요.</p><textarea rows="4" aria-label="기록 코드" placeholder="JJG1…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="oe" role="alert"></p><div class="ob"><button data-x>취소</button><button data-p>붙여넣기</button><button class="pri" data-g>가져오기</button></div>`), t = q('textarea');
    q('[data-p]').onclick = async () => { try { t.value = await navigator.clipboard.readText(); q('.oe').textContent = ''; } catch (e) { t.focus(); q('.oe').textContent = '입력 칸을 길게 눌러 붙여 넣어 주세요'; } };
    q('[data-g]').onclick = async () => {
      let o; try { o = await decode(t.value); } catch (e) { q('.oe').textContent = t.value.trim() ? '코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요' : '기록 코드를 먼저 붙여 넣어 주세요'; return; }
      const go = () => { try { apply(o); } catch (e) { return toast('저장 공간이 부족해서 가져오지 못했어요'); } reloadClean(); };
      if (!['jjg_save', 'jjg_run', 'jjg_castle'].some(k => localStorage.getItem(k))) return go();
      const c = box(`<h3>지금 기록을 바꿀까요?</h3><p>이 기기의 기록은 사라지고 되돌릴 수 없어요.</p><dl><dt>지금 기록</dt><dd></dd><dt>가져올 기록</dt><dd></dd></dl><div class="ob"><button data-x>취소</button><button class="dg" data-k>바꾸기</button></div>`);
      const d = el.querySelectorAll('dd'); d[0].textContent = about(localStorage.getItem('jjg_save')); d[1].textContent = about(o.jjg_save); c('[data-k]').onclick = go;
    };
  }
  function how() {
    box(`<h3>앱처럼 쓰기</h3><ol>${IOS ? '<li>사파리의 <b>공유</b> 버튼을 눌러요. 안 보이면 <b>⋯</b> 안에 있어요.</li><li><b>홈 화면에 추가</b>를 눌러요.</li>' : '<li>브라우저 메뉴를 열어요.</li><li><b>홈 화면에 추가</b>(또는 앱 설치)를 눌러요.</li>'}<li>인터넷이 될 때 <b>한 번 실행</b>하면 저장돼요. 그다음부터는 인터넷 없이도 돼요.</li></ol>${IOS ? '<p>홈 화면 앱은 기록이 따로예요. 먼저 <b>기록 내보내기</b>로 코드를 복사해 두고 앱에서 가져오세요.</p>' : ''}<div class="ob">${IOS ? '<button data-o>기록 내보내기</button>' : ''}<button class="pri" data-x>확인</button></div>`);
    const b = el.querySelector('[data-o]'); if (b) b.onclick = () => (mine().length ? out() : toast('아직 옮길 기록이 없어요'));
  }

  // 환경 설정 줄
  let state = null; const p = $('sndp'), r = document.createElement('div'); r.className = 'offs';
  r.innerHTML = `<span>기록과 오프라인</span><small role="status"></small><div><button data-o>내보내기</button><button data-i>가져오기</button></div>${APP ? '' : '<button data-h>홈 화면에 추가하는 방법</button>'}`; p.insertBefore(r, p.querySelector('.grst'));
  r.querySelector('[data-o]').onclick = () => (mine().length ? out() : toast('아직 옮길 기록이 없어요')); r.querySelector('[data-i]').onclick = into; if (!APP) r.querySelector('[data-h]').onclick = how;
  const can = 'serviceWorker' in navigator && /^(cruijf\.github\.io|localhost|127\.0\.0\.1)$/.test(location.hostname);
  const line = () => { r.querySelector('small').textContent = !can ? '이 페이지에서는 오프라인 저장을 쓸 수 없어요' : !state ? '오프라인 저장을 준비하고 있어요' : !state.v ? '인터넷에 연결되면 저장할게요' : state.music < state.total ? `게임은 저장됨 · 음악 ${state.music}/${state.total}곡` : '인터넷 없이도 할 수 있어요'; }; line();

  // 새 버전: 켤 때는 sw.js가 바꿔 주고, 켜 둔 채 새 버전이 나오면 로비에서 알림
  function bar() {
    const l = $('lobby'); if (!l || !state?.v || state.v === VER || l.querySelector('.offn')) return;
    const b = document.createElement('button'); b.className = 'offn'; b.innerHTML = '새 버전이 나왔어요 <b>바꾸기</b>'; b.onclick = () => location.reload(); l.appendChild(b);
  }
  let at = 0, asking = false;
  async function check() {
    if (asking || Date.now() - at < 60000) return; asking = true;
    try { const w = (await navigator.serviceWorker.ready).active; state = await new Promise((y, n) => { const c = new MessageChannel(); setTimeout(n, 120000); c.port1.onmessage = e => y(e.data); w.postMessage('check', [c.port2]); }); if (state.online) at = Date.now(); line(); bar(); } catch (e) { } asking = false;
  }
  if (can) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(() => { navigator.storage?.persist?.().catch(() => { }); setTimeout(check, 3000); }).catch(e => console.warn('sw', e.message));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('online', check);
  }
  return {
    lobby: bar,
    /** 홈 화면 앱을 처음 켰을 때: 하던 기록이 있으면 먼저 가져오게 함. 아니면 로비 그대로 */
    first(start) {
      if (!APP) return start();
      const ask = () => { const q = box('<h3>짭국지 카드전</h3><p>사파리에서 하던 기록이 있으면 가져와서 이어 할 수 있어요.</p><div class="ob"><button data-i>기록 가져오기</button><button class="pri" data-s>처음부터 시작</button></div>'); q('[data-s]').onclick = () => { close(); start(); }; q('[data-i]').onclick = () => { into(); back = ask; }; }; ask();
    }
  };
})();

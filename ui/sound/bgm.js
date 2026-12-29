// ── 배경음 ── 곡 파일은 assets/bgm/*.mp3(악보와 만드는 법은 tools/bgm). 필요할 때만 받아서 반복 재생
// 장면 바꾸기: BGM.scene('menu'|'run'|'battle'|'win'|'lose', 늦출 초). battle은 보스전·내 나라·마지막 라운드에 따라 곡을 고름
const BGM = (() => {
  const LEN = /*BGMLEN*/{}, PAD = .25, HOT = 2 ** (2 / 12); // LEN: 곡 길이(초), HOT: 마지막 라운드에는 온음 높고 그만큼 빠르게
  const BASE = ['assets/bgm/', 'https://cruijf.github.io/yongmin_cardgame/assets/bgm/']; // 단일 HTML만 따로 열었을 때는 웹에서 받음
  const cache = new Map(); let want = null, cur = null, tm = 0;
  async function load(id) { for (const b of BASE) try { const r = await fetch(b + id + '.mp3'); if (r.ok) { const d = await r.arrayBuffer(); return await new Promise((y, n) => SFX.init().decodeAudioData(d, y, n)); } } catch (e) { } return null; }
  const get = id => { let p = cache.get(id); if (p) cache.delete(id); else p = load(id).then(b => { if (!b) { cache.delete(id); console.warn('bgm', id); } return b; }); cache.set(id, p); while (cache.size > 3) cache.delete(cache.keys().next().value); return p; }; // 최근 3곡만 보관
  async function sync(delay) {
    const key = want, [id, hot] = (key || '').split('/'); if (!key || cur?.key === key || !SFX.vol('b') || SFX.muted) return; // 꺼 두었으면 받지도 않음
    const buf = await get(id); if (!buf || want !== key || cur?.key === key) return;
    const out = SFX.out(), a = out.context, t = a.currentTime, s = a.createBufferSource(), v = a.createGain();
    if (cur) { cur.v.gain.cancelScheduledValues(t); cur.v.gain.setTargetAtTime(0, t, .3); cur.s.stop(t + 2); }
    s.buffer = buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LEN[id]; if (hot) s.playbackRate.value = HOT;
    v.gain.setValueAtTime(0, t); v.gain.setTargetAtTime(1, t + delay, .35); s.connect(v); v.connect(out); s.start(t + delay, PAD); cur = { key, s, v };
  }
  const battle = () => (S.boss ? 'boss' : S.players[ME].faction + (S.players.every(P => P.lives <= 1) ? '/hot' : '')); // 양쪽 모두 한 번 더 지면 끝나는 라운드는 hot
  const go = (delay = 0) => SFX.onReady(() => sync(delay));
  return {
    scene(id, delay) { const key = id === 'battle' ? battle() : id; if (key === want) return; want = key; clearTimeout(tm); tm = setTimeout(go, 0, delay); }, // 한순간에 여러 번 바뀌면 마지막 장면만
    /** 천하 모드처럼 다른 창이 음악을 트는 동안 멈춤. scene()을 부르면 다시 켜짐 */
    stop() { want = null; clearTimeout(tm); if (cur) { const t = cur.v.context.currentTime; cur.v.gain.cancelScheduledValues(t); cur.v.gain.setTargetAtTime(0, t, .2); cur.s.stop(t + 1.5); cur = null; } },
    wake: () => go(), get now() { return cur?.key; }
  };
})();

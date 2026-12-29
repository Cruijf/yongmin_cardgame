// ── 천하 모드 ── 내정과 천하 지도는 castle/(따로 도는 페이지)를 전체 화면 창으로 띄우고, 출진과 방어전만 여기 카드 배틀로 싸움. 규칙은 src/world.js
// 주고받는 말: 창 → 게임 {jjg:'fight', key, spec} · {jjg:'lobby'} · {jjg:'ready'} / 게임 → 창 {jjg:'res', key, ok}. 결과는 jjg_wres에도 남겨 창이 새로 떠도 이어짐
let WLD = null; // 싸우는 중인 전투 {key, spec}
const WFKEY = 'jjg_wfight', WRKEY = 'jjg_wres';
const worldSaved = () => { try { const f = JSON.parse(localStorage.getItem(WFKEY)); return f?.S?.players && f.spec ? f : null; } catch (e) { return null; } };
const worldHas = () => { try { return !!JSON.parse(localStorage.getItem('jjg_castle'))?.st?.w; } catch (e) { return false; } };
const worldTx = () => { try { const w = JSON.parse(localStorage.getItem('jjg_castle'))?.st?.w; return w ? `${w.me} · 도시 ${Object.values(w.own).filter(x => x === w.me).length}/41` : '성을 키워 천하통일'; } catch (e) { return '성을 키워 천하통일'; } };
const worldFrame = () => $('world');
function worldHome() {
  gen++; pend = null; runLeave(); SCO = null; BGM.stop(); document.querySelectorAll('.sc,#lobby').forEach(e => e.remove());
  if (worldFrame()) return; const f = document.createElement('iframe'); f.id = 'world'; f.title = '천하 모드'; f.allow = 'autoplay'; f.src = 'castle/index.html?game=1'; document.body.append(f); f.focus();
}
/** 천하 모드의 장수 정보 창이 부름: 전력, 능력, 인연 조건 */
function worldHero(id) { const c = CID[id]; if (!c) return null; const cut = t => { const [n, d] = sp(t); return { n, d }; };
  return { p: c.power, ab: [c.sk && SKKO[c.sk], c.ability && ABKO[c.ability.key], ...(c.kw || []).map(k => KWKO[k])].filter(Boolean).map(cut), bond: Object.fromEntries([...BONDS, ...XBONDS].map(z => [z.name, { k: z.k, b: z.bonus }])) }; }
/** 창을 닫음(로비로 나갈 때) */
function worldLeave() { WLD = null; worldFrame()?.remove(); worldArt(null); }
const worldSay = m => worldFrame()?.contentWindow?.postMessage(m, location.origin);
addEventListener('message', e => {
  const f = worldFrame(); if (!f || e.source !== f.contentWindow || e.origin !== location.origin) return; const m = e.data || {};
  if (m.jjg === 'lobby') lobby(); else if (m.jjg === 'fight') worldFight(m.key, m.spec);
});
/** 다른 나라에서 온 장수의 카드 테두리를 지금 섬기는 나라 색으로 바꾸고(이번 전투 동안만), 나라를 넘는 인연을 켬. null이면 되돌림 */
const worldOld = {}; let worldBond = 0;
async function worldArt(spec) {
  for (const id in worldOld) { IMG[id] = worldOld[id]; delete worldOld[id]; } if (worldBond) { BONDS.splice(BONDS.length - worldBond, worldBond); worldBond = 0; } if (!spec) return;
  BONDS.push(...XBONDS); worldBond = XBONDS.length;
  const pic = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  await Promise.all([spec.me, spec.foe].flatMap(s => s.ids.map(async id => { const c = CID[id]; if (!c || c.faction === s.nat || !IMG[id]) return;
    const [a, b] = await Promise.all([pic(IMG[id]), pic(IMG[CARDS.find(x => x.faction === s.nat && IMG[x.id]).id])]); if (!a || !b || WLD?.spec !== spec) return;
    worldOld[id] ??= IMG[id]; IMG[id] = TINT.paint(a, b, [0, 0, a.width, a.height], [0, 0, b.width, b.height], a.width, a.height, c.faction, s.nat); })));
}
/** 전투를 시작하거나, 같은 전투를 하다 나갔으면 이어서 */
async function worldFight(key, spec) {
  const old = worldSaved(), mid = old?.key === key ? old : null; WLD = { key, spec: mid ? mid.spec : spec }; spec = WLD.spec; const g = ++gen; await worldArt(spec); if (g !== gen) return;
  SCO = { world: true, sc: { id: 'world', title: `${spec.to} ${spec.kind === 'def' ? '방어전' : '전투'}`, nation: spec.me.nat, enemy: { ai: worldAi(spec.lands) }, rules: spec.kind === 'def' ? { win: 'hold', margin: WHOLD } : {} } };
  closeOv(); worldFrame().hidden = true; const land = () => { if (WLD?.spec === spec) setBg(spec.land, S.players[ME].faction); };
  if (mid) { resumeBattle(mid, scnEnd, scnBadge); return land(); }
  localStorage.removeItem(WFKEY); const p = openBattle(newGame(worldSetup(spec, { cards: CARDS, soldiers: SOLDIERS, weather: WEATHER, leaders: LEADERS, bonds: BONDS, xbonds: XBONDS }, Date.now() % 1e9)), SCO.sc.title, scnBadge); land(); worldKeep({ S }); await p; // 시작하자마자 저장: 나갔다 와도 같은 손패
}
const worldKeep = f => { try { if (f) localStorage.setItem(WFKEY, JSON.stringify({ ...f, ...WLD })); else localStorage.removeItem(WFKEY); } catch (e) { console.warn('world save', e.message); } };
function worldEnd() {
  const { key, spec } = WLD, ok = worldWon(spec, S), hold = spec.kind === 'def' && S.winner !== ME;
  try { localStorage.setItem(WRKEY, JSON.stringify({ key, ok })); } catch (e) { } worldKeep(null); $('scb')?.remove();
  endScreen(ok ? ME : AI, { html: '', bt: '<button class="bp" onclick="worldBack()">천하로</button>' });
  const t = $('ov').querySelector('.et'); if (hold) { t.innerHTML = [...(ok ? '방어성공' : '방어실패')].map((c, i) => `<span style="--i:${i}">${c}</span>`).join(''); t.style.setProperty('--n', 4.4); } $('ov').querySelector('.esub').textContent = SCO.sc.title;
}
function worldBack() { SFX.play('click'); const k = WLD, r = JSON.parse(localStorage.getItem(WRKEY) || 'null'); gen++; closeOv(); SCO = null; WLD = null; worldArt(null); BGM.stop(); setBg(''); const f = worldFrame(); if (!f) return worldHome(); f.hidden = false; f.focus(); if (r && k) worldSay({ jjg: 'res', key: k.key, ok: r.ok }); }

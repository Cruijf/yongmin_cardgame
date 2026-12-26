// 오프라인 실행: 게임 본체(index.html)와 배경음을 기기에 저장해 두고 인터넷이 없을 때 꺼내 씀
// 켤 때마다 version.json(npm run pages가 만듦)으로 새 버전인지 먼저 확인하고, 다르면 새 버전을 받아서 보여 줌. 늦거나 끊기면 저장해 둔 것으로 시작
// 같은 주소(cruijf.github.io)의 다른 페이지와 저장 공간을 함께 쓰므로 이름은 jjg-로 시작
const ROOT = self.registration.scope, PAGE = 'jjg-page', MUSIC = 'jjg-bgm';
const CHECK_MS = 2500, WAIT_MS = 10000; // 새 버전 확인 / 새 버전 받기를 기다리는 최대 시간
const verOf = r => r?.headers.get('x-ver') || '';
const saved = async () => (await caches.open(PAGE)).match(ROOT);

async function savePage(res) {
  if (!res.ok) throw new Error('page ' + res.status);
  const text = await res.text(), v = /<meta name="jjg-ver" content="(\w+)">/.exec(text)?.[1];
  if (!v || !text.trimEnd().endsWith('</html>')) throw new Error('page incomplete'); // 받다 만 파일은 저장하지 않음
  await (await caches.open(PAGE)).put(ROOT, new Response(text, { headers: { 'content-type': 'text/html; charset=utf-8', 'x-ver': v } }));
}
async function latest(ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(ROOT + 'version.json?t=' + Date.now(), { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error('version ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}
let loading = null; // 같은 것을 두 번 받지 않게
const download = v => loading ||= fetch(ROOT + '?v=' + v, { cache: 'no-store' }).then(savePage).finally(() => { loading = null; });

async function open(e) {
  const old = await saved();
  if (!old) { const r = await fetch(e.request); if (r.ok) e.waitUntil(savePage(r.clone()).catch(() => { })); return r; }
  const l = await latest(CHECK_MS).catch(() => null);
  if (!l || l.v === verOf(old)) return old;
  const got = download(l.v).then(() => true, () => false); e.waitUntil(got);
  return await Promise.race([got, new Promise(r => setTimeout(r, WAIT_MS))]) ? saved() : old;
}

/** 배경음: 주소 뒤에 파일 해시를 붙여 저장. 곡이 바뀌면 새로 받고 예전 것은 지움. 저장된 곡 수를 돌려줌 */
async function syncMusic(list) {
  const c = await caches.open(MUSIC), want = Object.entries(list).map(([id, h]) => `${ROOT}assets/bgm/${id}.mp3?h=${h}`); let n = 0;
  for (const u of want) try {
    if (!await c.match(u)) { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) continue; await c.put(u, r); }
    n++; for (const k of await c.keys()) if (k.url !== u && k.url.split('?')[0] === u.split('?')[0]) await c.delete(k);
  } catch (e) { }
  for (const k of await c.keys()) if (!want.some(u => u.split('?')[0] === k.url.split('?')[0])) await c.delete(k);
  return n;
}
async function check() {
  const l = await latest(8000).catch(() => null);
  if (l && l.v !== verOf(await saved())) await download(l.v).catch(() => { });
  const c = await caches.open(MUSIC), n = l ? await syncMusic(l.bgm) : (await c.keys()).length;
  return { v: verOf(await saved()), music: n, total: l ? Object.keys(l.bgm).length : n, online: !!l };
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fetch(ROOT).then(savePage)); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(check().then(r => e.ports[0]?.postMessage(r))); });
self.addEventListener('fetch', e => {
  const u = e.request.url.split(/[?#]/)[0]; if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate' && (u === ROOT || u === ROOT + 'index.html')) e.respondWith(open(e));
  else if (u.startsWith(ROOT + 'assets/bgm/') && u.endsWith('.mp3') && !e.request.url.includes('?h=')) e.respondWith(caches.open(MUSIC).then(c => c.match(u, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});

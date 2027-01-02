// 천하 규칙(화면 없음): 41개 도시, 세력, 장수의 자리, 이동·출진·등용
const WAR = (() => {
  const CITY = Object.fromEntries('양평 690 70,북평 590 90,계 500 110,남피 540 165,평원 575 218,진양 385 150,업 460 210,북해 665 230,복양 500 270,소패 570 300,하비 650 320,진류 450 315,낙양 370 295,허창 440 372,여남 495 420,수춘 580 395,장안 270 300,안정 190 255,천수 125 310,무위 50 230,완 365 360,신야 345 415,상용 250 385,양양 335 468,한중 180 365,재동 130 425,성도 60 480,강주 160 510,영안 245 490,건녕 115 585,운남 45 630,강릉 310 525,강하 430 475,시상 510 520,건업 625 455,오 700 495,회계 675 560,장사 410 565,무릉 310 590,영릉 330 645,계양 420 640'.split(',').map(s => { const [n, x, y] = s.split(' '); return [n, { x: +x, y: +y }]; }));
  const ROAD = '양평-북평,북평-계,북평-남피,계-남피,계-진양,남피-평원,남피-업,평원-업,평원-북해,평원-복양,진양-업,진양-낙양,업-복양,북해-하비,북해-소패,복양-진류,복양-소패,소패-하비,소패-진류,하비-수춘,진류-낙양,진류-허창,낙양-장안,낙양-완,낙양-허창,허창-완,허창-여남,여남-수춘,여남-강하,수춘-건업,완-신야,신야-양양,신야-상용,상용-양양,상용-한중,장안-안정,장안-한중,안정-천수,안정-무위,무위-천수,천수-한중,한중-재동,재동-성도,재동-강주,성도-강주,성도-건녕,강주-영안,강주-건녕,건녕-운남,건녕-무릉,영안-강릉,양양-강릉,양양-강하,강릉-무릉,강릉-장사,강하-장사,강하-시상,시상-건업,시상-장사,시상-회계,건업-오,오-회계,무릉-영릉,무릉-장사,장사-계양,영릉-계양'.split(',').map(s => s.split('-'));
  const NEXT = {}; for (const [a, b] of ROAD) { (NEXT[a] ??= []).push(b); (NEXT[b] ??= []).push(a); }
  // 마을의 지형: 바다·강·산, 나머지는 들판. 북쪽은 마른 땅
  const LANDS = { sea: '양평 남피 북해 오 회계 건업', river: '평원 복양 낙양 하비 소패 수춘 양양 상용 강릉 강하 시상 강주 영안 성도 장사 무릉', hill: '북평 진양 안정 천수 무위 한중 재동 건녕 운남 영릉 계양 신야' }, DRY = '북평 계 진양 안정 천수 무위 장안 양평'.split(' ');
  const landOf = c => Object.keys(LANDS).find(k => LANDS[k].split(' ').includes(c)) || 'plain', dry = c => DRY.includes(c), WATER = (LANDS.sea + ' ' + LANDS.river).split(' ');
  // 도시 특색 하나씩: g 금, f 군량, t1~t6 병종 명산지(근위 진급과 특수 진형), 나머지는 진형 터
  const TRAIT = {}; for (const [k, v] of Object.entries({ g: '양평 업 소패 낙양 강주 강하 오 회계 계양', f: '평원 진류 여남 안정 상용 재동 건녕 무릉 영릉', t1: '무위 북평', t2: '허창 진양', t3: '건업 운남', t4: '성도 강릉', t5: '남피 한중', t6: '하비 장사', eorin: '영안 수춘 계', hagik: '완 시상 북해', bongsi: '천수 복양', eonwol: '양양 장안', palmun: '신야' })) v.split(' ').forEach(c => { TRAIT[c] = k; });
  // 세력: 색, 시작 도시(첫 번째가 수도), 장수
  const LORD = {
    조조: { c: '#4a7ac8', nat: 'wei', city: '허창 진류 여남' }, 유비: { c: '#3f9a54', nat: 'shu', city: '성도 재동 강주' }, 손권: { c: '#d8552f', nat: 'wu', city: '건업 오 회계' }, 원소: { c: '#d8a82c', nat: 'qun', city: '업 남피 평원', who: '원소 안량 문추 전풍 저수 심배 허유 국의 고람 순우경 원담 노식' },
    동탁: { c: '#5a4a6a', city: '낙양 장안 안정', who: '동탁 화웅 이유 이각 곽사 초선 황보숭 주준' }, 여포: { c: '#c03a6a', city: '복양 소패 하비', who: '여포 고순 진궁' }, 맹획: { c: '#8a4ab0', city: '운남 건녕', who: '맹획 축융 올돌골 타사대왕' },
    공손찬: { c: '#8a8f98', s: 1, city: '북평 계', who: '공손찬' }, 마등: { c: '#8a8f98', s: 1, city: '무위 천수', who: '마등' }, 유표: { c: '#8a8f98', s: 1, city: '양양 신야 강릉 강하', who: '유표 황조' }, 원술: { c: '#8a8f98', s: 1, city: '수춘', who: '원술' }, 장수: { c: '#8a8f98', s: 1, city: '완', who: '장수 포신' } };
  for (const k in LORD) { LORD[k].city = LORD[k].city.split(' '); LORD[k].who = LORD[k].who?.split(' '); }
  // 시작 장수: 군주까지 네 명(여포는 셋). 나로 시작할 때와 적일 때가 같고, 나머지는 재야로 흩어짐
  const START = { 유비: '유비 관우 장비 조운', 조조: '조조 곽가 하후돈 하후연', 손권: '손권 손견 주유 노숙', 원소: '원소 안량 전풍 저수', 동탁: '동탁 화웅 초선 이유', 여포: '여포 고순 진궁', 맹획: '맹획 축융 올돌골 타사대왕' }, PLAY = ['유비', '조조', '손권', '원소'];
  // 재야가 있는 곳: 고향이나 섬기고 지킨 곳. 내 수도가 고향이면 이웃한 내 도시에 둠
  const HOME = {}; for (const [c, w] of Object.entries({ 양평: '한당', 북평: '정보', 계: '조창 간옹 노식 장각', 남피: '장합 문추', 평원: '원담', 진양: '장료 곽회 학소', 업: '심배 고람 조비', 북해: '우금 손건 태사자 서성', 복양: '악진 정욱 반장', 소패: '조홍 이전 허저', 하비: '미축 장소 제갈근', 진류: '전위 오반', 낙양: '사마의 사마소 서황', 허창: '순욱 순유 종회 순우경', 여남: '만총 주창 여범 진도', 수춘: '조휴 손책 주태 정봉 장흠', 장안: '조진 마대', 안정: '이각 황보숭', 천수: '강유 하후패 한수 국의', 무위: '가후 마초 곽사', 완: '허유', 신야: '등애 서서 등지', 상용: '유봉', 양양: '제갈량 요화', 한중: '위연 방덕', 재동: '방통 황권 장포', 성도: '법정 관흥', 강주: '엄안 왕평', 영안: '감녕', 건녕: '마속', 강릉: '조인 관평 육항', 강하: '문빙 비의', 시상: '진무 여몽', 건업: '주치 주연 손상향 제갈각', 오: '육손 능통 주환', 회계: '우번 감택 하제 동습 주준', 장사: '황충', 무릉: '마량', 영릉: '황개 장완', 계양: '보즐' })) w.split(' ').forEach(n => { HOME[n] = c; });
  // 주인 없는 땅의 지역 세력: 네 도시는 처음부터, 다른 곳은 재야가 없을 때 지킴
  const LOCAL = { 북해: '관해', 양평: '가비능', 무릉: '목록대왕', 계양: '엄백호' }, AREA = { 가비능: '북평 계 진양 무위 안정 천수 장안', 목록대왕: '운남 건녕 성도 재동 강주 영안', 엄백호: '건업 오 회계 시상 장사 영릉 강하 강릉' };
  const localOf = c => LOCAL[c] || Object.keys(AREA).find(k => AREA[k].split(' ').includes(c)) || '관해';
  // 고향: 태수를 맡으면 효과가 커지는 곳. 재야의 자리에, 시작 장수들의 연고지를 더함
  const LIVE = { ...HOME }; for (const [c, w] of Object.entries({ 성도: '유비', 강릉: '관우 주유', 재동: '장비', 계양: '조운', 허창: '조조 곽가', 진류: '하후돈 포신', 한중: '하후연', 건업: '손권', 장사: '손견', 하비: '노숙 여포', 업: '원소 저수', 평원: '안량', 남피: '전풍', 낙양: '동탁 화웅', 장안: '이유 초선', 소패: '고순', 복양: '진궁', 운남: '맹획 올돌골', 건녕: '축융 타사대왕', 북평: '공손찬', 무위: '마등', 양양: '유표', 강하: '황조', 수춘: '원술', 완: '장수' })) w.split(' ').forEach(n => { LIVE[n] = c; });
  // 군주의 작위: 도시 수에 따라 오름
  const REALM = { 유비: ['익주목', '촉공', '촉왕'], 조조: ['연주목', '위공', '위왕'], 손권: ['양주목', '오공', '오왕'], 원소: ['기주목', '하북공', '하북왕'] }, RANKS = [[41, '황제'], [20, '왕'], [10, '공'], [5, '주목']];
  const SURE = { T: { S: 5, A: 4, B: 1 }, BASE: 10, X: 2.5, MIN: 5 }; // 맡기기: 전력이 X배 이상이고 군주를 뺀 장수가 MIN명 이상(봇 승률 95% 이상)
  const PRICE = { B: .5, A: 1, S: 2 }, ARMY = [[3, .5], [5, 1], [8, 2]]; // 등용은 전국 금, 출진은 장수 수에 따라 전국 군량 몇 시간치
  // 내 땅이 BIG곳부터 적이 거세짐: 등용은 한 번에 HELP명, 전선으로 FILL명까지 고르게 나오고, 땅은 GROW곳까지 넓히고, 침공은 FAST턴만 쉼. TWO곳부터는 두 세력이 두 곳을 노리고 둘째는 한 턴 뒤에 옴
  // BACK턴 안에 빼앗긴 도시는 되찾으러 먼저 옴. 도시를 HURT곳 잃은 세력은 병사 진급이 한 단계 높음(버티기). RANK: 적 병사가 정예, 근위가 되는 내 땅 수
  // 적의 차례: EVERY턴마다. 침공은 끝난 뒤 GAP턴을 쉬고 WARN턴 전에 예고하며 내 땅이 SAFE곳을 넘어야 시작. 연합은 ALLY[도시 수, 세력 수], 두 번 막으면 풀리고 REST턴 뒤 다시
  const FOE = { EVERY: 3, WARN: 2, GAP: 5, SAFE: 5, ALLY: [[25, 3], [15, 2]], HOLD: 2, REST: 6, ARMY: 8, UNION: 12, HERO: 10, GUEST: 4, YIELD: 6, KEEP: 40,
    BIG: 10, FAST: 3, TWO: 15, RANK: [10, 18], BACK: 9, HELP: 2, FILL: 3, HURT: 2, GROW: 2 };
  // 적끼리의 전쟁: AT턴부터, 한꺼번에 MAX곳. 나선 장수는 LEN턴 동안 떠난 도시를 비움. 이기면 WON턴, 지면 LOST턴 쉬고, 도시가 BIG곳이면 더 치지 않음. DEF: 지키는 쪽의 이점, 수도는 CAP곳 이하로 몰린 세력만
  const FEUD = { AT: 9, MAX: 2, LEN: 3, WON: 9, LOST: 6, BIG: 9, ARMY: 6, DEF: 1.15, CAP: 2 };
  const make = (heroes, bonds, castle, C) => {
    castle.geo.trait = TRAIT; castle.geo.home = LIVE; castle.geo.land = landOf; castle.geo.water = WATER; castle.geo.next = NEXT;
    const by = Object.fromEntries(heroes.map(h => [h.n, h])), H = Object.fromEntries(heroes.map(h => [h.id, h])), names = Object.keys(CITY);
    /** 새 천하. at: 장수가 있는 도시, side: 장수를 거느린 세력(없으면 재야) */
    const fresh = me => { const own = {}, at = {}, side = {}, put = (n, c, l) => { const h = by[n]; if (!h || at[h.id]) return; at[h.id] = c; if (l) side[h.id] = l; };
      for (const l in LORD) LORD[l].city.forEach(c => { own[c] = l; }); START[me].split(' ').forEach(n => put(n, LORD[me].city[0], me)); // 모두 수도에서 시작
      for (const l in LORD) if (l !== me) (START[l]?.split(' ') || LORD[l].who).forEach((n, i) => put(n, LORD[l].city[i % LORD[l].city.length], l));
      const free = names.filter(c => !own[c]), m = LORD[me].city[0], near = NEXT[m].filter(c => own[c] === me); heroes.filter(h => !at[h.id]).forEach((h, i) => { const c = HOME[h.n]; at[h.id] = c === m ? near[i % near.length] : c || free[i * 5 % free.length]; }); return { me, own, at, side, turn: 1, rest: {} }; };
    const cap = w => LORD[w.me].city[0], mine = (w, c) => w.own[c] === w.me, count = (w, l = w.me) => names.filter(c => w.own[c] === l).length, own = w => heroes.filter(h => w.side[h.id] === w.me);
    const away = (w, id) => !!w.foe?.wars?.some(x => x.ids.includes(id)), inCity = (w, c, l = w.own[c]) => heroes.filter(h => w.at[h.id] === c && !away(w, h.id) && (l ? w.side[h.id] === l : !w.side[h.id])), wild = (w, c) => heroes.filter(h => w.at[h.id] === c && !w.side[h.id]);
    /** 주인 없는 땅의 재야 가운데 등급이 가장 높은 장수. 지역 세력의 도시가 아니면 지휘하고, 이기면 등용 후보로 가장 먼저 나옴 */
    const boss = (w, c) => w.own[c] ? null : wild(w, c).filter(h => !kept(w, h)).sort((a, b) => 'SAB'.indexOf(a.r) - 'SAB'.indexOf(b.r))[0] || null;
    /** 주인 없는 땅을 지휘하는 사람 {id 재야 장수 id나 우두머리 이름, n 이름, h 재야 장수} */
    const chief = (w, c) => { if (w.own[c]) return null; const h = LOCAL[c] ? null : boss(w, c); return h ? { id: h.id, n: h.n, h } : { id: localOf(c), n: localOf(c) }; };
    const linked = (w, a) => { const s = new Set([a]), q = [a]; while (q.length) for (const n of NEXT[q.pop()]) if (mine(w, n) && !s.has(n)) { s.add(n); q.push(n); } s.delete(a); return [...s]; };
    const reach = w => names.filter(c => !mine(w, c) && NEXT[c].some(n => mine(w, n))), tired = (w, id) => (w.rest[id] || 0) > w.turn;
    const leave = (s, id) => C.leave(s, id); // 도시를 떠나면 마을 일도 그만둠
    const move = (s, ids, to) => { const w = s.w; ids = ids.filter(i => !tired(w, i) && C.where(s, i) !== 'trip'); ids.forEach(i => { leave(s, i); w.at[i] = to; if (!C.worked(castle.view(s.root, to), 'post')) w.rest[i] = w.turn + 1; }); return ids.length; };
    const food = (s, n = 1, from) => s.free ? 0 : Math.round(C.hours(s, 'f', ARMY.find(a => n <= a[0])[1]) * (from && C.worked(castle.view(s.root, from), 'base') ? .5 : 1) * (1 - (from ? C.gov(castle.view(s.root, from), 'march') : 0)) * (1 - C.court(s, 'gen')) * (1 - C.sight(s, 'w'))), rankFor = (w, l) => { const n = count(w); return Math.min(2, FOE.RANK.filter(k => n >= k).length + (n >= FOE.BIG && (w.foe?.hurt?.[l] || 0) >= FOE.HURT ? 1 : 0)); };
    const march = (s, n, from) => { const ok = C.pay(s, { f: food(s, n, from) }); if (ok) s.free = 0; return ok; };
    const pass = s => { s.w.turn++; }; // 한 턴 쉬기: 출진할 장수가 없어 막히는 일을 막음
    /** 거느릴 수 있는 장수: 10 + 도시 수 */
    const room = (w, l = w.me) => FOE.HERO + count(w, l), full = w => own(w).length >= room(w), men = (w, l) => heroes.filter(h => w.side[h.id] === l);
    const dismiss = (s, id) => { const w = s.w; if (H[id].n === w.me || C.where(s, id) === 'trip') return false; leave(s, id); delete w.side[id]; return true; };
    const lose = (s, ids) => { ids.forEach(i => { s.w.rest[i] = s.w.turn + 2; }); s.w.turn++; };
    // ── 역사 이벤트(tale.js)가 바꾸는 것 ──
    /** 제갈량은 유비가 삼고초려로만 얻음. 다른 적은 KEEP턴까지 등용하지 못함(내가 유비면 마속, 서서, 방통도). l: 등용하려는 적(없으면 나) */
    const kept = (w, h, l) => ['마속', '서서', '방통'].includes(h.n) && w.me === '유비' && !!l && w.turn < FOE.KEEP || h.n === '제갈량' && (l ? l !== '유비' && w.turn < FOE.KEEP : w.me === '유비' && !w.tale?.done.hut);
    /** 출진할 때 만나는 수비 장수. w.half {l 세력, c 도시, at 턴까지}면 절반 */
    const foes = (w, c) => { const L = inCity(w, c), x = w.half; return x && w.own[c] === x.l && (!x.c || x.c === c) && (!x.at || w.turn <= x.at) ? L.slice(0, Math.ceil(L.length / 2)) : L; };
    const strip = (s, id) => { const w = s.w; leave(s, id); castle.all(s.root).forEach(c => { if (c.trip?.id === id) c.trip = null; }); foe(w).wars.forEach(x => { x.ids = x.ids.filter(i => i !== id); }); };
    /** 소멸: 이 판에서 사라짐 */
    const kill = (s, id) => { strip(s, id); delete s.w.side[id]; delete s.w.at[id]; delete s.w.rest[id]; }, join = (s, id, c = cap(s.w), l = s.w.me) => { strip(s, id); s.w.side[id] = l; s.w.at[id] = c; delete s.w.rest[id]; };
    /** 예고된 침공을 싸움 없이 물리침 */
    const repel = (s, p) => { const f = foe(s.w); if (p === f.plan) return defend(s, true); f.more = null; return { to: p.to, by: p.by }; };
    /** 얻은 도시의 처음 레벨: 빈 땅 1, 작은 군웅 2, 큰 세력 3, 그 수도 4 */
    const worth = (l, c) => !l ? 1 : LORD[l].s ? 2 : LORD[l].city[0] === c ? 4 : 3;
    /** 이미 가진 도시에 마을을 만들고 수도 이름을 맞춤 */
    const found = (R, now) => { const m = cap(R.w); if (R.main !== m) { R.city[m] = R.city[R.main]; delete R.city[R.main]; R.main = m; } names.filter(c => mine(R.w, c)).forEach(c => castle.settle(R, c, 1, now)); };
    const hash = n => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 2 ** 32; };
    /** 물러남: 한 명만 재야로 남고 나머지는 같은 세력의 이웃 도시로. 갈 곳이 없으면 모두 재야 */
    const retreat = (w, l, c, L) => { const to = NEXT[c].find(n => w.own[n] === l) || names.find(n => w.own[n] === l), out = to && L.filter(h => h.n !== l), one = out && out[hash(w.turn * 7 + c.charCodeAt(0)) * out.length | 0]; L.forEach(h => { if (to && h !== one) w.at[h.id] = to; else delete w.side[h.id]; }); };
    /** 이김: 도시를 얻고 출진한 장수가 들어감. 적 지도자는 남은 도시로 물러나고, 세력이 사라지면 모두 재야 → 등용 후보 최대 3명 */
    /** 41곳을 모두 얻으면 그 판은 끝. 처음 부를 때의 기록을 남김 */
    const over = s => { const w = s.w, R = s.root; return count(w) < 41 ? null : w.over ??= { turn: w.turn, days: Math.floor((s.t - R.y0) / 864e5) + 1, men: own(w).length }; };
    const win = (s, ids, to, free) => { const w = s.w, l = w.own[to], foes = l ? inCity(w, to, l) : [], b = boss(w, to); if (w.half?.l === l) w.half = null; if (l && !LORD[l].s) { const f = foe(w); f.took[to] = [l, w.turn]; f.hurt[l] = (f.hurt[l] || 0) + 1; } w.own[to] = w.me; ids.forEach(i => { leave(s, i); w.at[i] = to; }); if (!free) w.turn++; castle.settle(s.root, to, worth(l, to), s.t);
      const left = l ? names.filter(c => w.own[c] === l) : []; retreat(w, l, to, foes); if (l && !left.length) heroes.forEach(h => { if (w.side[h.id] === l) delete w.side[h.id]; }); mend(w);
      const pool = wild(w, to).filter(h => !kept(w, h)).sort((x, y) => (y === b) - (x === b)), was = pool.filter(h => foes.includes(h)), r = pool.filter(h => !foes.includes(h)); return { gone: l && !left.length ? l : '', pick: [...r.slice(0, 2), ...was, ...r.slice(2)].slice(0, 3) }; };
    /** 작위 {n 이름, next 다음 작위까지 [이름, 도시 수], from 지금 작위의 도시 수} */
    const title = w => { const n = count(w), i = RANKS.findIndex(r => n >= r[0]), r = RANKS[i], up = RANKS[(i < 0 ? RANKS.length : i) - 1]; return { n: !r ? w.me : `${i ? REALM[w.me]?.[3 - i] || r[1] : r[1]} ${w.me}`, next: up && [up[1], up[0]], from: r?.[0] || 0 }; };
    const bond = (w, h) => bonds.some(b => b.who.includes(h.n) && b.who.some(n => n !== h.n && by[n] && w.side[by[n].id] === w.me)), price = (s, h) => Math.round(C.hours(s, 'g', PRICE[h.r]) * (bond(s.w, h) ? .5 : 1) * (1 - C.sight(s, 'h')));
    const hire = (s, h, c = s.w.at[h.id]) => { const p = price(s, h); if (s.g < p || full(s.w)) return false; s.g -= p; s.w.side[h.id] = s.w.me; s.w.at[h.id] = c; return true; };
    /** 주막에서 만날 장수: 보낸 장수의 인연이 먼저, 그다음 내 땅의 재야 */
    const meet = s => { const w = s.w, x = H[s.trip.id], p = heroes.filter(h => !w.side[h.id] && mine(w, w.at[h.id]) && !kept(w, h)); return p.find(h => bonds.some(b => b.who.includes(h.n) && b.who.includes(x.n))) || p[(s.trip.from / 1000 | 0) % (p.length || 1)] || null; };
    /** 전력: 카드로 나오는 장수(군주는 지도자라 뺌)의 등급 점수와 병종마다의 진급 점수 */
    const might = (L, l, rank) => L.filter(h => h.n !== l).reduce((a, h) => a + SURE.T[h.r], SURE.BASE + rank);
    /** 출진의 두 전력. ok면 카드 배틀 없이 맡길 수 있음. 적 수도는 늘 직접 싸움 */
    const sure = (s, ids, to) => { const w = s.w, l = w.own[to], L = ids.map(i => H[i]), me = might(L, w.me, Object.values(s.rank).reduce((a, b) => a + b, 0)), en = might(l ? foes(w, to) : [], l, 6 * rankFor(w, l)), no = !!l && LORD[l].city[0] === to; return { me, foe: en, no, ok: !no && L.filter(h => h.n !== w.me).length >= SURE.MIN && me >= en * SURE.X }; };
    // ── 적의 차례 ──
    const foe = w => { const f = w.foe ??= { plan: null, ally: null, allyAt: 0, done: w.turn }; f.wars ??= []; f.cool ??= {}; f.more ??= null; f.took ??= {}; f.hurt ??= {}; return f; }, plans = w => { const f = foe(w); return [f.plan, f.more].filter(Boolean); }, gap = w => count(w) >= FOE.BIG ? FOE.FAST : FOE.GAP, lords = w => Object.keys(LORD).filter(l => l !== w.me && count(w, l)), edge = (w, l, o) => names.filter(c => w.own[c] === l && NEXT[c].some(n => o(n)));
    const allies = (w, l) => { const a = foe(w).ally; return a && a.who.includes(l) ? a.who : [l]; };
    /** 쳐들어올 장수: 그 도시와 이웃한 자기 도시에서, 연합이면 함께하는 세력에서도 */
    const army = (w, p) => { const L = p.by.flatMap(l => men(w, l).filter(h => !away(w, h.id)).filter(h => l !== p.by[0] || w.at[h.id] === p.from || NEXT[p.from].includes(w.at[h.id])).sort((a, b) => (w.at[b.id] === p.from) - (w.at[a.id] === p.from) || 'SAB'.indexOf(a.r) - 'SAB'.indexOf(b.r)).slice(0, p.by.length > 1 ? Math.ceil(FOE.UNION / p.by.length) : FOE.ARMY)); return p.half ? L.slice(0, Math.ceil(L.length / 2)) : L; };
    const guard = (w, c) => inCity(w, c).filter(h => !tired(w, h.id));
    const luck = (w, n) => hash((w.seed | 0) + w.turn * 131 + n.charCodeAt(0) * 7 + (n.charCodeAt(1) | 0)); // 판마다 다른 운
    /** 떠난 도시나 칠 도시의 주인이 바뀐 전쟁을 거둠. 돌아갈 곳을 잃은 장수는 남은 도시로, 없으면 재야 */
    const mend = w => { const f = foe(w), bad = f.wars.filter(x => w.own[x.from] !== x.by || w.own[x.to] !== x.vs || f.ally && f.ally.who.includes(x.by) && f.ally.who.includes(x.vs)); if (!bad.length) return; f.wars = f.wars.filter(x => !bad.includes(x));
      for (const x of bad) for (const id of x.ids) if (w.side[id] === x.by && w.own[w.at[id]] !== x.by) { const to = names.find(n => w.own[n] === x.by); if (to) w.at[id] = to; else delete w.side[id]; } };
    /** 싸울 거리 찾기: 이길 만한 이웃 한 곳. 덜 가진 세력부터 나섬 */
    const feud = w => { const f = foe(w), T = w.turn; if (T < FEUD.AT || f.wars.length >= FEUD.MAX) return null; const busy = l => f.wars.some(x => x.by === l || x.vs === l), friend = (a, b) => f.ally && f.ally.who.includes(a) && f.ally.who.includes(b);
      for (const l of lords(w).filter(l => !LORD[l].s && !busy(l) && T >= (f.cool[l] || 0) && count(w, l) < FEUD.BIG && !plans(w).some(p => p.by.includes(l))).sort((a, b) => count(w, a) - count(w, b) || luck(w, a) - luck(w, b))) {
        const P = names.filter(c => w.own[c] === l).flatMap(from => { const L = [from, ...NEXT[from].filter(n => w.own[n] === l)].flatMap(c => inCity(w, c)).filter(h => h.n !== l).slice(0, FEUD.ARMY); return L.length < 3 ? [] : NEXT[from].filter(to => { const o = w.own[to]; return o && o !== w.me && o !== l && !LORD[o].s && !friend(l, o) && !busy(o) && (LORD[o].city[0] !== to || count(w, o) <= FEUD.CAP); }).map(to => ({ from, to, by: l, vs: w.own[to], ids: L.map(h => h.id), k: might(L, l, 0) / might(inCity(w, to), w.own[to], 0) })); }).sort((a, b) => b.k - a.k)[0];
        if (P && P.k > .9) { delete P.k; P.at = T + FEUD.LEN; P.ids.forEach(i => { w.at[i] = P.from; }); return P; } } return null; };
    /** 때가 된 전쟁의 승패. 이기면 절반이 들어가 지키고, 진 쪽은 물러남 */
    const settle = w => { const f = foe(w), ev = []; for (const x of f.wars.filter(x => x.at <= w.turn)) { const D = inCity(w, x.to), a = might(x.ids.map(i => H[i]), x.by, 0) ** 2, d = (might(D, x.vs, 0) * FEUD.DEF) ** 2, ok = luck(w, x.to) < a / (a + d); f.wars = f.wars.filter(y => y !== x); f.cool[x.by] = w.turn + (ok ? FEUD.WON : FEUD.LOST);
        if (!ok) { ev.push({ k: 'hold', ...x }); continue; } w.own[x.to] = x.by; x.ids.slice(0, Math.ceil(x.ids.length / 2)).forEach(i => { w.at[i] = x.to; }); retreat(w, x.vs, x.to, D); const gone = !count(w, x.vs); if (gone) men(w, x.vs).forEach(h => delete w.side[h.id]); mend(w); ev.push({ k: 'fall', ...x, gone }); } return ev; };
    /** 버티기: 장수가 몰린 도시에서 나와, 나와 맞닿은 도시 가운데 가장 빈 곳을 채움 */
    const spread = (w, l) => { const E = edge(w, l, n => mine(w, n)), A = names.filter(c => w.own[c] === l), z = c => inCity(w, c).length, hot = c => plans(w).some(p => p.from === c); if (E.length) for (let k = FOE.FILL; k--;) { const to = [...E].sort((a, b) => z(a) - z(b))[0], from = A.filter(c => !hot(c)).sort((a, b) => (z(b) - (E.includes(b) ? 1 : 0)) - (z(a) - (E.includes(a) ? 1 : 0)))[0], h = from && inCity(w, from).find(h => h.n !== l); if (!h || z(from) < z(to) + (E.includes(from) ? 2 : 1)) break; w.at[h.id] = to; } };
    /** 적 세력들이 한 번 움직임. 알릴 일을 돌려줌 */
    const act = s => { const w = s.w, f = foe(w), ev = [], T = w.turn, big = count(w) >= FOE.BIG; w.seed ??= Math.floor(s.root.y0 / 1000) % 1e9; const near = lords(w).filter(l => edge(w, l, n => mine(w, n)).length);
      for (const l of lords(w)) { // 등용: 자기 땅의 재야 한 명. 인연 먼저, 다음은 등급
        for (let k = big && !LORD[l].s ? FOE.HELP : 1; k-- && men(w, l).length < room(w, l);) { const names2 = men(w, l).map(h => h.n), b = h => bonds.some(b => b.who.includes(h.n) && b.who.some(n => names2.includes(n))), x = heroes.filter(h => !w.side[h.id] && w.own[w.at[h.id]] === l && !kept(w, h, l)).sort((a, z) => b(z) - b(a) || 'SAB'.indexOf(a.r) - 'SAB'.indexOf(z.r))[0]; if (x) w.side[x.id] = l; else break; }
        // 이동: 안쪽 도시의 장수 둘까지 나와 맞닿은 도시 가운데 장수가 적은 곳으로
        const E = edge(w, l, n => mine(w, n)).sort((a, z) => inCity(w, a).length - inCity(w, z).length)[0]; if (big && !LORD[l].s) spread(w, l); else if (E) men(w, l).filter(h => h.n !== l && !away(w, h.id) && !NEXT[w.at[h.id]].some(n => mine(w, n))).slice(0, 2).forEach(h => { w.at[h.id] = E; }); }
      const L = lords(w).filter(l => !LORD[l].s); // 넓히기: 한 세력만, 빈 땅이나 작은 군웅
      let grow = big ? FOE.GROW : 1; for (let i = 0; i < L.length; i++) { const l = L[(T / FOE.EVERY + i | 0) % L.length], c = names.find(c => (!w.own[c] || LORD[w.own[c]].s && w.own[c] !== w.me) && NEXT[c].some(n => w.own[n] === l && inCity(w, n).length > 2)); if (!c || plans(w).some(p => p.from === c)) continue; const o = w.own[c], src = NEXT[c].find(n => w.own[n] === l && inCity(w, n).length > 2), D = o ? inCity(w, c) : [], go = inCity(w, src).filter(h => h.n !== l)[0]; w.own[c] = l; if (o) { retreat(w, o, c, D); if (!count(w, o)) men(w, o).forEach(h => delete w.side[h.id]); } if (go) w.at[go.id] = c; ev.push({ k: 'grow', l, c }); if (!--grow) break; }
      const x = feud(w); if (x) { f.wars.push(x); ev.push({ k: 'war', ...x }); }
      const n = count(w), k = FOE.ALLY.find(a => n >= a[0])?.[1]; // 연합
      if (!f.ally && k && T >= f.allyAt && near.length > 1) { f.ally = { who: near.sort((a, z) => count(w, z) - count(w, a) || men(w, z).length - men(w, a).length).slice(0, k), held: 0 }; ev.push({ k: 'ally', who: f.ally.who }); mend(w); }
      if (!f.plan && n > FOE.SAFE && T >= (f.next || 0)) { // 침공: 지키는 장수가 적은 세 곳 가운데 하나. 수도는 노리지 않음
        const A = f.ally ? near.filter(l => f.ally.who.includes(l)) : near, P = names.filter(c => mine(w, c) && c !== cap(w)).flatMap(to => NEXT[to].filter(from => (A.length ? A : near).includes(w.own[from])).map(from => ({ from, to, by: allies(w, w.own[from]).slice().sort((a, z) => (z === w.own[from]) - (a === w.own[from])) }))).filter(p => army(w, p).length > 1), best = P => { const seen = new Set(); return P.sort((a, z) => guard(w, a.to).length - guard(w, z.to).length || army(w, z).length - army(w, a).length).filter(p => !seen.has(p.to) && seen.add(p.to)).slice(0, 3); },
          back = P.filter(p => { const k = f.took[p.to]; return big && k && k[0] === p.by[0] && T - k[1] <= FOE.BACK; }), Q = best(back.length ? back : P);
        if (Q.length) { const at = T + FOE.WARN + (s.court.sage ? 1 : 0), p = f.plan = { ...Q[hash(T * 31 + n) * Q.length | 0], at };
          if (n >= FOE.TWO) { // 둘째: 다른 세력이 다른 도시를. 연합뿐이면 한 세력이 갈라져 나옴
            const X = near.filter(l => l !== p.by[0]).flatMap(l => edge(w, l, c => mine(w, c)).flatMap(from => NEXT[from].filter(to => mine(w, to) && to !== cap(w) && to !== p.to).map(to => ({ from, to, by: [l] })))).filter(x => army(w, x).length > 1), m = best(X)[0];
            if (m) { p.by = p.by.filter(l => l !== m.by[0]); f.more = { ...m, at: at + 1 }; } }
          plans(w).forEach(p => ev.push({ k: 'plan', ...p })); } }
      return ev; };
    /** 연합과 예고가 아직 맞는지. 쳐들어올 도시를 먼저 얻으면 침공이 사라짐 */
    const check = w => { const f = foe(w), ev = []; if (f.ally && (f.ally.who.some(l => w.own[LORD[l].city[0]] === w.me || !count(w, l)) || count(w) < FOE.ALLY[1][0])) { f.ally = null; f.allyAt = w.turn + FOE.REST; ev.push({ k: 'split' }); }
      const P = plans(w), ok = P.filter(p => w.own[p.from] === p.by[0] && mine(w, p.to)); ok.forEach(p => { p.by = f.ally ? p.by.filter(l => count(w, l)) : [p.by[0]]; });
      if (ok.length < P.length) { [f.plan = null, f.more = null] = ok; if (!f.plan) f.next = w.turn + gap(w); ev.push({ k: 'off' }); } return ev; };
    /** 한 턴이 지난 뒤 한 번 부름. 쳐들어온 싸움은 due가 알려 줌 */
    const after = s => { const w = s.w, f = foe(w), ev = check(w); mend(w); if (f.done < w.turn) { ev.push(...settle(w), ...check(w)); const due1 = Math.floor(w.turn / FOE.EVERY) > Math.floor(f.done / FOE.EVERY); f.done = w.turn; if (due1) ev.push(...act(s)); } return ev; };
    const due = w => { const p = foe(w).plan; return p && p.at <= w.turn ? p : null; };
    /** 방어전 결과. 막으면 연합을 한 번 물리친 것, 지면 도시를 잃고 장수는 이웃한 내 도시로 */
    const defend = (s, ok) => { const w = s.w, f = foe(w), p = f.plan, A = army(w, p), r = { to: p.to, by: p.by }; f.plan = f.more; f.more = null; f.next = w.turn + gap(w);
      if (ok) { if (f.ally && !f.plan && p.by.some(l => f.ally.who.includes(l)) && ++f.ally.held >= FOE.HOLD) { const weak = f.ally.who.filter(l => count(w, l) <= FOE.YIELD).sort((a, z) => count(w, a) - count(w, z))[0]; f.ally = null; f.allyAt = w.turn + FOE.REST; r.split = true;
        if (weak) { r.yield = weak; names.filter(c => w.own[c] === weak).forEach(c => { w.own[c] = w.me; castle.settle(s.root, c, worth(weak, c), s.t); }); men(w, weak).forEach(h => delete w.side[h.id]); mend(w); } } return r; }
      const back = NEXT[p.to].find(n => mine(w, n)) || cap(w); inCity(w, p.to).forEach(h => { leave(s, h.id); w.at[h.id] = back; w.rest[h.id] = w.turn + 1; }); w.own[p.to] = p.by[0]; castle.lose(s.root, p.to); if (f.hurt[p.by[0]]) f.hurt[p.by[0]]--; A.filter(h => w.side[h.id] === p.by[0] && h.n !== p.by[0]).slice(0, 4).forEach(h => { w.at[h.id] = p.to; }); return r; };
    return { might, kept, boss, chief, foes, kill, join, repel, plans, away, title, room, full, men, dismiss, foe, army, guard, sure, after, due, defend, H, by, fresh, cap, mine, count, own, inCity, wild, linked, reach, tired, move, food, rankFor, march, pass, lose, win, over, bond, price, hire, meet, worth, found };
  };
  return { CITY, ROAD, NEXT, LORD, START, PLAY, HOME, LIVE, TRAIT, ARMY, FOE, FEUD, landOf, dry, make };
})();

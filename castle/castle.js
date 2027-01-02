// 내 성 규칙과 시간 계산(화면 없음). 확정되면 이 파일을 그대로 게임에 옮길 수 있게 나눠 둠. 시간은 모두 ms, 공사·연구는 분 단위 표
const CASTLE = (() => {
  const MAX = 10, MIN = 6e4, HR = 36e5;
  const T = [5, 1, 5, 20, 60, 180, 360, 720, 1080, 1440];        // 레벨 n → n+1 공사 시간(분). 0은 새로 짓기
  // at: 열리는 관청 레벨, t: 맞는 병종, c: 짓는 값 [금, 군량](레벨마다 2배), u: 장수 효과 이름
  const B = {
    hall: { n: '관청', at: 1, t: [4], tn: '연노병', u: '공사 속도' }, market: { n: '시장', at: 1, t: [6], tn: '궁병', u: '금 생산' },
    farm: { n: '농장', at: 1, t: [3], tn: '검병', u: '군량 생산' }, store: { n: '창고', at: 1, t: [2, 5], tn: '창병·극병', u: '쌓이는 시간' },
    home: { n: '마을', at: 2, t: [5], tn: '창병', u: '인구 한도', c: [100, 150] }, inn: { n: '주막', at: 2, t: [1], tn: '기병', c: [150, 150] },
    camp: { n: '훈련소', at: 3, t: [], tn: '훈련하는 병종', u: '훈련 속도', c: [300, 400] }, port: { n: '나루터', at: 4, t: [2], tn: '극병', u: '교역량', c: [700, 400] },
    school: { n: '태학', at: 5, t: [4], tn: '연노병', u: '연구 속도', c: [1200, 900] }, shrine: { n: '사당', at: 6, t: [3], tn: '검병', u: '민심', c: [1600, 1600] } };
  const KEYS = Object.keys(B), CORE = ['market', 'farm', 'store'];
  const TAX = [{ n: '가볍게', g: .8, m: 80 }, { n: '보통', g: 1, m: 60 }, { n: '무겁게', g: 1.25, m: 35 }]; // g: 금 배수, m: 민심이 향하는 값
  // 급여(단계는 나라 전체, 계산은 도시마다): 건물에서 일하는 장수만큼 그 도시에 들어오는 금에서 빠짐. 노는 장수는 받지 않음. e: 건물에 둔 장수의 효과. W: 등급별 몫, 몫 합 w일 때 w/(w+HALF)
  const PAY = [{ n: '적게', k: .5, e: .75 }, { n: '보통', k: 1, e: 1 }, { n: '후하게', k: 1.5, e: 1.25 }], WAGE = { W: { B: 1, A: 1.5, S: 2 }, HALF: 60 };
  // 배급(도시마다): f 군량 배수, m 민심
  const EAT = [{ n: '아끼기', f: 1.15, m: -12 }, { n: '보통', f: 1, m: 0 }, { n: '넉넉히', f: .88, m: 12 }];
  // 계절: 하루에 하나, 나흘이 한 해. rain: 4시간마다 비(겨울은 눈)가 올 확률. 모습에만 쓰고 생산에는 영향 없음
  const SEASON = [{ k: 'spring', n: '봄', rain: .25, f: 1 }, { k: 'summer', n: '여름', rain: .35, f: 1 }, { k: 'autumn', n: '가을', rain: .15, f: 1.4 }, { k: 'winter', n: '겨울', rain: .45, f: .6 }], DAY = 24;
  // 가뭄: 봄(첫해는 빼고)과 여름이 시작하고 at시간 뒤, 내 도시 하나와 이웃한 내 도시에 len시간. cut 군량 감소, m 민심. 푸는 양 c: 그 도시들 군량 몇 시간치(남은 시간에 비례), r: 남는 피해, up: 민심
  const DRY = { at: 6, len: 16, cut: .4, m: -10, a: [{ n: '모두 풀기', c: 10, r: 0, up: 12 }, { n: '절반 풀기', c: 5, r: .5, up: 4 }, { n: '버티기', c: 0, r: 1, up: 0 }] };
  const TECH = { crop: { n: '농사', d: '군량 +8%' }, coin: { n: '상업', d: '금 +8%' }, build: { n: '건축', d: '공사 속도 +8%' }, keep: { n: '저장', d: '쌓이는 시간 +30분' }, heal: { n: '의술', d: '인구 한도 +10%' }, drill: { n: '병법', d: '훈련 속도 +10%' } };
  const TC = [[900, 60], [5000, 240], [26000, 600]];             // 연구 [금, 분]
  const RANK = [null, { n: '정예', c: 700, m: 120, at: 1 }, { n: '근위', c: 9000, m: 480, at: 4 }], TROOP = { 1: '기병', 2: '극병', 3: '검병', 4: '연노병', 5: '창병', 6: '궁병' };
  // 주민 부탁. 값은 시장·농장의 시간당 생산을 곱함. m: 민심, p: 인구
  const ASK = {
    kite: { q: '연이 지붕에 걸렸어요', a: ['내려 주기', { m: 4 }], b: ['새 연 사 주기', { g: -.3, m: 9 }] }, roof: { q: '비가 새요', a: ['고쳐 주기', { g: -.5, m: 10 }], b: ['다음에', { m: -3 }] },
    stall: { q: '장사할 자리 좀 주세요', a: ['자릿세 받기', { g: .7, m: -3 }], b: ['그냥 내주기', { m: 6 }] }, crop: { q: '올해는 풍년이에요', a: ['곡식 거두기', { f: .8 }], b: ['잔치 열기', { m: 10 }] },
    thief: { q: '밤마다 도둑이 들어요', a: ['순찰 보내기', { f: -.4, m: 9 }], b: ['두고 보기', { m: -4 }] }, guest: { q: '이 성에서 살고 싶어요', a: ['받아들이기', { f: -.4, p: 30 }], b: ['돌려보내기', { m: -4 }] },
    well: { q: '우물이 말랐어요', a: ['새로 파기', { g: -.6, m: 12 }], b: ['참아 달라 하기', { m: -3 }] } };
  // 배우는 진형. h: 값(전국 금 몇 시간치), s: 모양(전열·중열·후열, i 보병 c 기병 a 궁노), lv: 그 도시 태학 레벨, m: 분. 특수 진형은 병종 번호를 열쇠로 쓰고 그 병종이 근위여야 배움
  const FORM = { eorin: { n: '어린진', s: '.i.ii..a.', lv: 1, h: 4, m: 60 }, hagik: { n: '학익진', s: 'c.c.i..a.', lv: 1, h: 4, m: 60 }, bongsi: { n: '봉시진', s: '.c.i.ia.a', lv: 2, h: 8, m: 180 }, eonwol: { n: '언월진', s: 'c.ci.i.a.', lv: 2, h: 8, m: 180 }, palmun: { n: '팔문금쇄진', s: 'iiic.caaa', lv: 4, h: 12, m: 480 } };
  for (const t in TROOP) FORM['t' + t] = { n: TROOP[t] + ' 진형', t: +t, lv: 3, h: 6, m: 300 };
  // 큰 공사: 수도가 아닌 도시마다 하나만. 값은 전국 금·군량 h시간치씩
  const WORK = { farm: { n: '둔전', d: '군량 2배' }, post: { n: '역참', d: '이동 후 안 쉼' }, base: { n: '군영', d: '출진 군량 절반' } }, WK = { h: 2, m: 240 };
  // 직책. 태수는 수도가 아닌 도시마다 한 명: 병종이 효과의 종류, 등급이 크기, 고향이면 더함. 조정은 수도의 네 자리: at 도시 수에 열리고 t 병종이 맞으면 더함. 급여는 일하는 장수의 두 배
  const GOV = { V: { S: .25, A: .2, B: .15 }, HOME: .1, T: { 1: ['march', '출진 군량'], 2: ['cap', '쌓이는 시간'], 3: ['f', '군량 생산'], 4: ['build', '공사 속도'], 5: ['pop', '인구 한도'], 6: ['g', '금 생산'] } };
  const COURT = { V: { S: .15, A: .1, B: .05 }, FIT: .05, BOND: .05, K: { sage: { n: '군사', at: 0, t: 4 }, gen: { n: '대장군', at: 5, t: 1 }, cens: { n: '어사대부', at: 5, t: 5 }, prem: { n: '승상', at: 10, t: 3 } } };
  // 방침: 태수가 스스로 올리는 순서. 금고가 한도의 KEEP 아래로 내려가는 공사는 하지 않음
  const PLAN = [{ n: '직접', d: '내가 올림' }, { n: '금', d: '시장부터', o: ['market', 'hall', 'farm', 'store', 'home'] }, { n: '군량', d: '농장부터', o: ['farm', 'hall', 'market', 'store', 'home'] }, { n: '고르게', d: '낮은 곳부터' }], KEEP = .3;
  // 태수의 보고: EVERY시간마다 태수를 둔 도시 하나에서, 쌓이는 것은 MAX개까지. 값 g·f는 전국 생산 몇 시간치, m 민심, p 인구, j 그 도시 공사를 몇 분 앞당김, v 다음 출진 군량 없음
  // c: 나올 조건. who 장수, at 도시, land 지형, tr 특색, sn 계절, home 고향, job 공사 중
  const REP = { EVERY: 3, MAX: 3, L: {
    ziwu: { c: { who: '위연', at: '한중' }, q: '자오곡으로 치게 해 주십시오', a: ['군량 대기', { f: -.4, v: 1 }], b: ['지키게 하기', { m: 4 }] }, wine: { c: { who: '장비' }, q: '딱 한 잔만 하겠소', a: ['함께 마시기', { g: -.2, m: 9 }], b: ['술독 치우기', { g: .2, m: -4 }] },
    ox: { c: { who: '제갈량' }, q: '목우유마를 만들었습니다', a: ['군량 나르기', { f: .5 }], b: ['목재 나르기', { g: .5 }] }, book: { c: { who: '여몽' }, q: '요즘 책을 읽고 있습니다', a: ['책 사 주기', { g: -.2, m: 9 }], b: ['훈련시키기', { f: .2, m: -3 }] },
    raid: { c: { who: '장료' }, q: '팔백 명이면 됩니다', a: ['보내기', { f: -.4, v: 1 }], b: ['말리기', { m: 4 }] }, spring: { c: { who: '관우' }, q: '춘추를 읽어 주니 다들 모입니다', a: ['서당 열기', { g: -.2, m: 9 }], b: ['장정 모으기', { p: 40, m: -2 }] },
    flood: { c: { land: 'river' }, q: '강물이 불었습니다', a: ['둑 쌓기', { g: -.3, m: 8 }], b: ['지켜보기', { f: -.1, m: -4 }] }, bandit: { c: { land: 'hill' }, q: '산길에 도적이 나옵니다', a: ['토벌하기', { f: -.2, g: .4 }], b: ['길 막기', { m: -3 }] },
    ship: { c: { land: 'sea' }, q: '먼 나라의 배가 왔습니다', a: ['세금 받기', { g: .4, m: -3 }], b: ['잔치 열기', { g: -.1, m: 9 }] }, field: { c: { land: 'plain' }, q: '놀리는 땅이 있습니다', a: ['밭 일구기', { g: -.2, f: .5 }], b: ['집 짓기', { g: -.2, p: 60 }] },
    vein: { c: { tr: 'g' }, q: '금맥을 찾았습니다', a: ['서둘러 캐기', { g: .6, m: -6 }], b: ['천천히 캐기', { g: .3 }] }, barn: { c: { tr: 'f' }, q: '곳간이 넘칩니다', a: ['거두기', { f: .5 }], b: ['나눠 주기', { f: .1, m: 8 }] },
    seed: { c: { sn: 'spring' }, q: '씨앗이 모자랍니다', a: ['보내 주기', { f: -.2, m: 8 }], b: ['버티기', { m: -4 }] }, sick: { c: { sn: 'summer' }, q: '역병이 돌고 있습니다', a: ['약 보내기', { g: -.4, m: 6 }], b: ['성문 닫기', { p: -60, m: -4 }] },
    rich: { c: { sn: 'autumn' }, q: '올해는 풍년입니다', a: ['더 거두기', { f: .5, m: -3 }], b: ['잔치 열기', { m: 9 }] }, cold: { c: { sn: 'winter' }, q: '땔감이 모자랍니다', a: ['보내 주기', { g: -.25, m: 8 }], b: ['버티기', { m: -5 }] },
    kin: { c: { home: 1 }, q: '고향 사람들이 돕겠다고 합니다', a: ['성금 받기', { g: .4 }], b: ['인사 나누기', { m: 8 }] }, hands: { c: { job: 1 }, q: '일손이 더 있으면 빨리 짓겠습니다', a: ['품삯 주기', { g: -.2, j: 60 }], b: ['그대로 두기', {}] },
    folk: { c: {}, q: '떠도는 백성이 찾아왔습니다', a: ['받아 주기', { f: -.2, p: 60 }], b: ['돌려보내기', { m: -3 }] }, learn: { c: {}, q: '아이들이 글을 배우고 싶어 합니다', a: ['스승 모시기', { g: -.2, m: 8 }], b: ['일 시키기', { g: .2, m: -4 }] } } };
  // 교역로: 내 땅으로 이어진 두 도시. 한 도시에 하나. 금은 전국 금 생산의 HOP × 거리(FAR까지), 특색이 다르면 DIFF배. 값은 전국 금 h시간치
  const TRADE = { HOP: .005, FAR: 4, DIFF: 1.5, EACH: 5, MAX: 6, h: .5, m: 120 };
  // 명소: 도시마다 하나. g·f·p는 그 도시, 나머지는 나라 전체에 더해짐. 값은 전국 금·군량 h시간치씩
  const SIGHT = { at: 5, h: 3, m: 360, K: { g: [.2, '이 도시 금'], f: [.2, '이 도시 군량'], p: [.2, '이 도시 인구 한도'], m: [1, '모든 도시 민심'], l: [.05, '연구 속도'], d: [.05, '훈련 속도'], b: [.03, '모든 도시 공사 속도'], w: [.03, '출진 군량'], h: [.05, '등용 값'], t: [.1, '교역로 금'] }, L: Object.fromEntries('성도 무후사 m,양양 융중_초려 h,한중 배장대 d,재동 검각 w,강주 파산_봉화대 w,영안 백제성 m,건녕 칠종칠금_터 w,운남 이해_호수 f,무위 천마_목장 d,천수 기산보 d,안정 소관 w,장안 미앙궁 m,낙양 백마사 m,허창 수선대 h,완 의성사 p,신야 박망파 w,상용 무당산 m,강릉 형주_고성 b,강하 황학루 t,시상 점장대 d,무릉 도화원 f,장사 악록산 l,영릉 구의산 m,계양 소선령 p,건업 석두성 b,오 고소대 g,회계 우왕릉 b,수춘 작피_저수지 f,여남 월단평 h,진류 채옹_서고 l,복양 황하_제방 f,소패 가풍대 m,하비 백문루 d,북해 공융_학당 l,평원 큰_장터 t,남피 발해_염전 g,업 동작대 l,계 황금대 h,북평 백마_목장 d,양평 요수_나루 t,진양 안문관 w'.split(',').map(s => { const [c, n, k] = s.split(' '); return [c, { n: n.replace(/_/g, ' '), k }]; })) };
  const geo = { land: () => 'plain', home: {}, trait: {}, water: [], next: {} }, RICH = 2; // 지도 정보(WAR가 채움). 재화 도시는 그 재화 생산 2배
  const traitOf = c => geo.trait[c], formOfCity = c => { const k = traitOf(c); return FORM[k] ? k : null; };
  const zero = v => Object.fromEntries(KEYS.map(k => [k, v(k)]));
  /** 저장 형태: 나라 전체(금·군량·연구·병사) + 도시마다 따로(건물·공사·쌓인 것·인구·민심·주막 탐색). main이 수도 */
  const LOCAL = ['t', 'acc', 'm', 'lv', 'on', 'jobs', 'pop', 'mood', 'tax', 'fest', 'asks', 'askAt', 'work', 'eat', 'gov', 'plan', 'sight', 'trip'], BASE = ['hall', 'market', 'farm', 'store', 'home'], SPEC = ['inn', 'camp', 'port', 'school', 'shrine'], NOASK = 9e15;
  const SAT = { prod: .2, cost: .5, time: .5, at: 3 };            // 수도가 아닌 도시: 생산·짓는 값·공사 시간 배수, 특화 건물이 열리는 관청 레벨
  const town = (now, l = 0) => ({ t: now, acc: { g: 0, f: 0 }, m: { g: 0, f: 0 }, lv: zero(k => l ? (k === 'home' ? (l > 1 ? l - 1 : 0) : SPEC.includes(k) ? 0 : l) : B[k].at > 1 ? 0 : 1), on: zero(() => []), jobs: [], pop: l ? 40 + 60 * l : 100, mood: 60, tax: 1, fest: 0, asks: [], askAt: l ? NOASK : now + 3 * MIN, eat: 1, gov: null, plan: 0, sight: null, trip: null });
  const fresh = (now, main = '수도') => ({ v: 3, g: 500, f: 500, pack: 0, rank: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }, drill: null, tech: {}, form: {}, lab: null, deal: { k: 0, n: 0 }, pay: 1, dry: null, y0: now, dryAt: now + (DAY + DRY.at) * HR, court: {}, rep: [], repAt: now + REP.EVERY * HR, trade: [], free: 0, main, city: { [main]: town(now) } });
  /** 옛 저장을 이어 받음. v1: 네 건물, v2: 수도 하나 */
  const load = (o, main = '수도') => { if (o?.v === 3) { o.form ??= {}; o.pay ??= 1; o.dry ??= null; o.court ??= {}; o.rep ??= []; o.trade ??= []; o.free ??= 0; if ('trip' in o) { const a = o.trip && o.w?.at[o.trip.id], c = o.city[o.city[a]?.lv.inn ? a : o.main]; if (o.trip) c.trip ??= o.trip; delete o.trip; } /* 탐색이 나라에 하나이던 저장 */ const cs = Object.values(o.city); o.repAt ??= cs[0].t + 6e5; if (o.y0 == null) { o.y0 = cs[0].t; o.dryAt = o.y0 + (DAY + DRY.at) * HR; } [...cs, ...Object.values(o.lost || {})].forEach(c => { c.eat ??= 1; c.gov ??= null; c.plan ??= 0; c.sight ??= null; c.trip ??= null; }); return o; } if (o?.v !== 1 && o?.v !== 2) return null; const n = fresh(o.t, main), c = n.city[main]; if (typeof o.m === 'number') o.m = { g: o.m, f: o.m };
    for (const k in o) if (k !== 'v') { if (LOCAL.includes(k)) c[k] = k === 'lv' || k === 'on' ? { ...c[k], ...o[k] } : o[k]; else n[k] = o[k]; } return n; };
  /** 한 도시를 보는 창. s.lv처럼 도시 것과 s.g처럼 나라 것을 같은 이름으로 읽고 씀 */
  const views = new WeakMap();
  const view = (R, name = R.main) => { let m = views.get(R); if (!m) views.set(R, m = {}); if (m[name]) return m[name]; const v = { root: R, name, get main() { return R.main === name; } };
    for (const k of LOCAL) Object.defineProperty(v, k, { get: () => R.city[name][k], set: x => { R.city[name][k] = x; } }); for (const k of ['g', 'f', 'pack', 'rank', 'drill', 'tech', 'form', 'lab', 'deal', 'pay', 'dry', 'court', 'rep', 'trade', 'free', 'w']) Object.defineProperty(v, k, { get: () => R[k], set: x => { R[k] = x; } }); return m[name] = v; };
  const all = R => Object.keys(R.city).map(n => view(R, n)), settle = (R, name, l, now) => { const o = R.lost?.[name]; if (o && !R.city[name]) { const d = now - o.t; o.t = now; for (const j of [o.work, o.sight]) if (j) { j.end += d; j.from += d; } o.fest = 0; R.city[name] = o; delete R.lost[name]; } R.city[name] ??= town(now, l); };
  /** 도시를 잃음. 키운 건물은 남아서 되찾으면 이어지고, 하던 공사와 쌓인 것은 사라짐 */
  const lose = (R, name) => { const c = R.city[name]; if (!c) return; c.jobs = []; c.acc = { g: 0, f: 0 }; c.m = { g: 0, f: 0 }; c.on = zero(() => []); c.gov = null; c.trip = null; (R.lost ??= {})[name] = c; delete R.city[name]; if (views.get(R)) delete views.get(R)[name]; if (R.dry) { R.dry.c = R.dry.c.filter(n => n !== name); if (!R.dry.c.length) R.dry = null; } };
  const prod = l => Math.round(120 * 1.35 ** (l - 1));            // 시간당 기본 생산
  const slots = l => l >= 7 ? 3 : l >= 4 ? 2 : l ? 1 : 0;
  const bondsIn = (ids, H, bonds) => { const ns = ids.map(i => H[i].n); return bonds.filter(b => b.who.filter(w => ns.includes(w)).length > 1); };
  const hash = n => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 2 ** 32; };
  /** 금·군량 각각의 한도: 내 도시 수로 정해짐. room: 더 받을 수 있는 양(이미 넘었으면 0) */
  const limit = R => Math.round(15 * Object.keys(R.city).length ** 1.5) * 100, room = (s, k) => Math.max(0, Math.floor(limit(s.root || s) - s[k])), TOP = .8; // TOP: '몇 시간치' 값은 한도의 80%까지
  /** 받을 양을 한도에 맞춤. 줄었으면 cut */
  const clip = (s, x) => { for (const k of ['g', 'f']) if (x[k] > room(s, k)) { x[k] = room(s, k); x.cut = 1; } return x; };
  const make = (H, bonds) => {
    const tech = (s, k) => s.tech[k] || 0;
    const heroUp = (s, b, h) => ((b === 'camp' ? s.drill?.t === h.t : B[b].t.includes(h.t)) ? .2 : .1) * PAY[s.pay].e;
    const bonus = (s, b, ids = s.on[b]) => ids.reduce((a, i) => a + heroUp(s, b, H[i]), 0) + (bondsIn(ids, H, bonds).length ? .1 : 0);
    // 명소와 교역로
    const sight = (s, k) => { const K = SIGHT.K[k][0]; if ('gfp'.includes(k)) return s.sight && s.sight.end <= s.t && SIGHT.L[s.name]?.k === k ? K : 0; const R = s.root; let n = 0; for (const c in R.city) { const o = R.city[c]; if (o.sight && o.sight.end <= o.t && SIGHT.L[c]?.k === k) n += K; } return n; };
    const sightCost = s => ({ g: hours(s, 'g', SIGHT.h), f: hours(s, 'f', SIGHT.h) }), sightNo = s => s.sight ? { k: 'busy' } : s.lv.hall < SIGHT.at ? { k: 'lv', at: SIGHT.at } : poor(s, sightCost(s));
    const found = s => { if (sightNo(s) || !pay(s, sightCost(s))) return false; s.sight = { from: s.t, end: s.t + SIGHT.m * MIN }; return true; };
    /** 내 땅으로만 가는 가장 짧은 길. 없으면 null */
    const path = (R, a, b) => { if (!R.city[a] || !R.city[b]) return null; const p = { [a]: '' }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) { const L = [b]; while (p[L[0]]) L.unshift(p[L[0]]); return L; } for (const n of geo.next[c] || []) if (R.city[n] && !(n in p)) { p[n] = c; q.push(n); } } return null; };
    const kind = c => { const k = traitOf(c); return k === 'g' || k === 'f' ? k : FORM[k]?.t ? 't' : 'x'; }, memo = new WeakMap();
    /** 교역로들. path가 없으면 끊긴 길, on이면 금이 들어옴, v: 전국 금 생산에 곱하는 몫 */
    const routes = s => { const R = s.root || s; if (!R.trade.length) return []; const key = Object.keys(R.city).length + R.main + R.trade.map(t => t.a + t.b).join() + Object.keys(R.city).join(''); let m = memo.get(R); if (m?.key !== key) memo.set(R, m = { key, L: R.trade.map(t => { const p = path(R, t.a, t.b); return { a: t.a, b: t.b, path: p, v: p ? worthOf(p) : 0 }; }) }); return m.L.map((x, i) => ({ ...x, end: R.trade[i].end, from: R.trade[i].from })); };
    const worthOf = p => TRADE.HOP * Math.min(TRADE.FAR, p.length - 1) * (kind(p[0]) !== kind(p[p.length - 1]) ? TRADE.DIFF : 1), whole = s => all(s.root).reduce((a, c) => a + plain(c, 'market'), 0);
    const routeOf = (s, c = s.name) => routes(s).find(t => t.a === c || t.b === c), tradeMax = s => Math.min(TRADE.MAX, 1 + Math.floor(Object.keys(s.root.city).length / TRADE.EACH)), tradeGold = (s, v) => whole(s) * v * (1 + sight(s, 't'));
    const trading = s => { if (!s.trade.length) return 0; const t = routeOf(s); return t && t.path && t.end <= s.t ? tradeGold(s, t.v) / 2 : 0; };
    /** 이 도시와 이을 수 있는 도시들 [{c, v, g 시간당 금, n 거리}] */
    const mates = s => Object.keys(s.root.city).filter(c => c !== s.name && !routeOf(s, c)).map(c => ({ c, p: path(s.root, s.name, c) })).filter(x => x.p).map(x => ({ c: x.c, n: x.p.length - 1, v: worthOf(x.p), g: tradeGold(s, worthOf(x.p)) })).sort((a, b) => b.v - a.v || a.n - b.n);
    const tradeCost = s => ({ g: hours(s, 'g', TRADE.h) }), tradeNo = s => routeOf(s) ? { k: 'busy' } : s.trade.length >= tradeMax(s) ? { k: 'max' } : poor(s, tradeCost(s));
    const link = (s, c) => { if (tradeNo(s) || routeOf(s, c) || !path(s.root, s.name, c) || !pay(s, tradeCost(s))) return false; s.trade.push({ a: s.name, b: c, from: s.t, end: s.t + TRADE.m * MIN }); return true; };
    const cut = s => { s.root.trade = s.trade.filter(t => t.a !== s.name && t.b !== s.name); };
    // 태수의 보고
    const repFit = (s, k) => { const c = REP.L[k].c, h = H[s.gov]; return (!c.who || c.who === h.n) && (!c.at || c.at === s.name) && (!c.land || c.land === geo.land(s.name)) && (!c.tr || c.tr === traitOf(s.name)) && (!c.sn || c.sn === sky(s).season) && (!c.home || geo.home[h.n] === s.name) && (!c.job || s.jobs.length); };
    const reports = R => { R.rep = R.rep.filter(r => R.city[r.c]?.gov === r.by); const now = all(R)[0].t; for (; R.repAt <= now; R.repAt += REP.EVERY * HR) { if (R.rep.length >= REP.MAX) { R.repAt = now + REP.EVERY * HR; break; } const L = all(R).filter(c => c.gov && !R.rep.some(r => r.c === c.name)); if (!L.length) continue; const x = Math.round(R.repAt / 1000), c = L[hash(x) * L.length | 0], ks = Object.keys(REP.L).filter(k => repFit(c, k) && k !== R.repK), own = ks.filter(k => REP.L[k].c.who), P = own.length && hash(x + 1) < .5 ? own : ks, k = P[hash(x + 2) * P.length | 0]; R.repK = k; R.rep.push({ c: c.name, k, by: c.gov, id: x }); } };
    const repGain = (s, k, i) => { const x = { ...REP.L[k][i ? 'b' : 'a'][1] }; for (const q of ['g', 'f']) if (x[q]) x[q] = Math.sign(x[q]) * hours(s, q, Math.abs(x[q])); return clip(s, x); };
    const reply = (s, i) => { const r = s.rep.find(r => r.c === s.name); if (!r) return null; const x = repGain(s, r.k, i); if (s.g + (x.g || 0) < 0 || s.f + (x.f || 0) < 0) return null; gain(s, x); s.pop = Math.max(20, s.pop); if (x.j && s.jobs[0]) s.jobs[0].end = Math.max(s.t, s.jobs[0].end - x.j * MIN); if (x.v) s.free = 1; s.root.rep = s.rep.filter(q => q !== r); return x; };
    /** 이 장수가 이 도시의 태수일 때 {k 종류, n 이름, v 크기, home 고향} */
    const govOf = (s, id) => { const h = H[id], [k, n] = GOV.T[h.t], home = geo.home[h.n] === s.name; return { k, n, v: GOV.V[h.r] + (home ? GOV.HOME : 0), home }; };
    const gov = (s, k) => { if (!s.gov) return 0; const g = govOf(s, s.gov); return g.k === k ? g.v : 0; };
    /** 조정 자리의 크기. id: 맡겨 볼 장수 */
    const courtOf = (s, k, id = s.court[k]) => { if (!id) return null; const h = H[id], K = COURT.K[k], fit = K.t === h.t, L = Object.keys(COURT.K).filter(j => j !== k && s.court[j] && s.court[j] !== id).map(j => s.court[j]), bond = L.some(i => bonds.some(b => b.who.includes(h.n) && b.who.includes(H[i].n))); return { v: COURT.V[h.r] + (fit ? COURT.FIT : 0) + (bond ? COURT.BOND : 0), fit, bond }; };
    const court = (s, k) => courtOf(s, k)?.v || 0, seat = (s, k) => Object.keys(s.root.city).length >= COURT.K[k].at;
    /** 임명. 하던 일은 그만둠. 같은 장수면 자리를 비움 */
    const appoint = (s, id) => { if (s.main || where(s, id) === 'trip') return 'no'; const was = s.gov === id; leave(s, id); s.gov = was ? null : id; return was ? 'off' : 'on'; };
    const enthrone = (s, k, id) => { if (!seat(s, k) || where(s, id) === 'trip') return 'no'; const was = s.court[k] === id; leave(s, id); if (was) return 'off'; s.court[k] = id; return 'on'; };
    /** 방침대로 다음에 올릴 건물. 없으면 null */
    const next = s => { const P = PLAN[s.plan]; if (!s.gov || !s.plan || s.jobs.length) return null; const x = spec(s), L = P.o ? [...P.o] : [...BASE].sort((a, b) => s.lv[a] - s.lv[b]); if (x && s.lv[x]) L.push(x); const keep = KEEP * limit(s.root);
      return L.find(b => { if (why(s, b)) return false; const c = cost(s, b); return (!c.g || s.g - c.g >= keep) && (!c.f || s.f - c.f >= keep); }) || null; };
    const popMax = (s, l = s.lv.home) => Math.round((150 + 150 * l) * (1 + bonus(s, 'home') + gov(s, 'pop') + sight(s, 'p') + .1 * tech(s, 'heal')));
    const moodTo = s => Math.max(0, Math.min(100, TAX[s.tax].m + EAT[s.eat].m + (harm(s) === 1 ? DRY.m : 0) + 3 * s.lv.shrine + 20 * bonus(s, 'shrine') + Math.round(100 * court(s, 'cens')) + sight(s, 'm')));
    /** 가뭄 피해 0~1 */
    const harm = s => s.dry?.c.includes(s.name) ? s.dry.a == null ? 1 : DRY.a[s.dry.a].r : 0;
    /** 이 도시에 들어오는 금 가운데 급여로 나가는 몫. i: 급여 단계 */
    const wage = (s, i = s.pay) => { let n = 0; for (const b of KEYS) for (const id of s.on[b]) n += WAGE.W[H[id].r]; if (s.gov) n += 2 * WAGE.W[H[s.gov].r]; if (s.main) for (const k in s.court) n += 2 * WAGE.W[H[s.court[k]].r]; return n / (n + WAGE.HALF) * PAY[i].k; };
    /** 전국으로 본 급여 몫 */
    const wageAll = (s, i) => { let a = 0, b = 0; for (const c of all(s.root)) { const g = base(c, 'market') * TAX[c.tax].g; a += g; b += g * wage(c, i); } return a ? b / a : 0; };
    /** 인구가 올려 주는 금·군량 생산 비율: 100명마다 2.5% */
    const popUp = s => s.pop / 4000;
    const popTo = s => popMax(s) * (.5 + s.mood / 200);
    /* 같은 건물이 여러 도시에 있으면 가장 높은 레벨이 기준이고, 나머지는 레벨마다 조금씩 도움 */
    const top = (s, b) => Math.max(...all(s.root).map(c => c.lv[b])), sum = (s, b) => all(s.root).reduce((a, c) => a + c.lv[b], 0) - top(s, b), mans = (s, b) => all(s.root).reduce((a, c) => a + (c.lv[b] ? bonus(c, b) : 0), 0), pace = (s, b) => .05 * (top(s, b) - 1) + .03 * sum(s, b) + mans(s, b), cap0 = s => view(s.root);
    const worked = (s, k) => s.work?.k === k && s.work.end <= s.t;
    /* 장수·민심·세금을 뺀 생산. 전국 몇 시간치로 매기는 값의 기준 */
    const plain = (s, b, l = s.lv[b], x = 0) => prod(l) * (s.main ? 1 : SAT.prod) * (1 + x + .08 * tech(s, b === 'farm' ? 'crop' : 'coin') + popUp(s)) * (traitOf(s.name) === (b === 'farm' ? 'f' : 'g') ? RICH : 1) * (b === 'farm' && worked(s, 'farm') ? 2 : 1);
    const base = (s, b, l) => plain(s, b, l, bonus(s, b) + gov(s, b === 'market' ? 'g' : 'f') + court(s, 'prem') + sight(s, b === 'market' ? 'g' : 'f')) * (.7 + s.mood / 200);
    const hours = (s, k, h) => Math.min(TOP * limit(s.root), Math.round(all(s.root).reduce((a, c) => a + plain(c, k === 'g' ? 'market' : 'farm'), 0) * h / 10) * 10);
    /** 철에 따른 농장 생산. 값의 기준(hours)에는 넣지 않음 */
    const crop = s => SEASON[(Math.floor((s.t - s.root.y0) / (DAY * HR)) % 4 + 4) % 4].f;
    const rate = (s, b, l) => base(s, b, l) * (b === 'market' ? TAX[s.tax].g * (1 - wage(s)) + trading(s) / base(s, b, l) : EAT[s.eat].f * crop(s) * (1 - DRY.cut * harm(s)));
    const cap = (s, l = s.lv.store) => (480 + (l - 1) * 30 + 300 * bonus(s, 'store') + 30 * tech(s, 'keep')) * (1 + gov(s, 'cap')); // 쌓이는 시간(분)
    const time = (s, b) => T[s.lv[b]] * (s.main ? 1 : SAT.time) / (1 + bonus(s, 'hall') + gov(s, 'build') + sight(s, 'b') + .08 * tech(s, 'build'));
    const cost = (s, b) => { const c = cost1(s, b), k = s.main ? 1 : SAT.cost; return { g: Math.round(c.g * k), f: Math.round(c.f * k) }; };
    const cost1 = (s, b) => { const l = s.lv[b], c = Math.round(100 * 2.1 ** (l - 1)); if (b === 'market') return { g: 0, f: c }; if (b === 'farm') return { g: c, f: 0 };
      if (B[b].c) return { g: Math.round(B[b].c[0] * 1.7 ** l), f: Math.round(B[b].c[1] * 1.7 ** l) }; const x = b === 'hall' ? Math.round(250 * 2.2 ** (l - 1)) : Math.round(40 * 2.1 ** (l - 1)); return { g: x, f: x }; };
    const live = (s, h) => { s.mood += (moodTo(s) - s.mood) * (1 - Math.exp(-.12 * h)); s.pop += (popTo(s) - s.pop) * (1 - Math.exp(-.25 * h)); };
    const pile = (s, to) => { // 15분씩 끊어 계산하고, 한도가 찬 뒤에는 한 번에 넘김
      while (s.t < to) { const c = cap(s), day = s.root.y0 + (Math.floor((s.t - s.root.y0) / (DAY * HR)) + 1) * DAY * HR, d = Math.min((to - s.t) / MIN, Math.min(s.m.g, s.m.f) < c - 1e-9 ? Math.min(15, (day - s.t) / MIN) : 1e9), e = k => Math.max(0, Math.min(d, c - s.m[k])) / 60, eg = e('g'), ef = e('f');
        s.acc.g += rate(s, 'market') * eg; s.acc.f += rate(s, 'farm') * ef; s.m.g += eg * 60; s.m.f += ef * 60; live(s, d / 60); s.t = to - s.t - d * MIN < 1 ? to : s.t + d * MIN; } };
    /** 모든 도시를 now까지 흘려보냄. 끝난 일 [{k:'b' 건물|'t' 연구|'d' 훈련, c:도시, …}]을 돌려줌. 시계를 뒤로 돌리면 지난 시간 0, 남은 시간은 그대로 */
    const step = (R, now) => {
      if (R.root) R = R.root; const done = [], cs = all(R), t0 = cs[0].t, back = now < t0 ? t0 - now : 0;
      if (back) { [R.drill, R.lab].forEach(j => { if (j) { j.end -= back; j.from -= back; } }); R.dryAt -= back; R.repAt -= back; R.y0 -= back; R.trade.forEach(j => { j.end -= back; j.from -= back; }); if (R.dry) { R.dry.end -= back; R.dry.from -= back; } cs.forEach(s => { s.t -= back; s.jobs.forEach(j => { j.end -= back; j.from -= back; }); if (s.askAt < NOASK) s.askAt -= back; s.fest = Math.max(0, s.fest - back); for (const j of [s.work, s.sight, s.trip]) if (j) { j.end -= back; j.from -= back; } }); return done; }
      for (; ;) { const j = [R.drill, R.lab, R.dry, { end: R.dryAt, dry: 1 }].filter(j => j && j.end <= now).sort((a, b) => a.end - b.end)[0]; cs.forEach(s => walk(s, j ? j.end : now, done)); if (!j) break;
        if (j === R.dry) { R.dry = null; done.push({ k: 'e' }); } else if (j.dry) { const c = cs[hash(Math.round(j.end / 1000)) * cs.length | 0].name; R.dry = { c: [c, ...(geo.next[c] || []).filter(n => R.city[n])], from: j.end, end: j.end + DRY.len * HR, a: null }; R.dryAt = j.end + (Math.floor((j.end - R.y0) / (DAY * HR)) % 4 ? 3 : 1) * DAY * HR; done.push({ k: 'r', c }); } else if (j === R.drill) { R.rank[j.t]++; R.drill = null; done.push({ k: 'd', t: j.t, r: R.rank[j.t] }); } else if (FORM[j.t]) { R.form[j.t] = 1; R.lab = null; done.push({ k: 'j', t: j.t }); } else { R.tech[j.t] = (R.tech[j.t] || 0) + 1; R.lab = null; done.push({ k: 't', t: j.t, lv: R.tech[j.t] }); } }
      const n = R.rep.length; reports(R); if (R.rep.length > n) done.push({ k: 'o' }); for (const [L, k] of [[R.trade, 'w'], [cs.map(c => c.sight && { ...c.sight, c: c.name }).filter(Boolean), 's']]) for (const j of L) if (j.end > t0 && j.end <= now) done.push({ k, c: j.c || j.a, b: j.b });
      return done; };
    const walk = (s, now, done) => {
      for (; ;) { const x = next(s); if (x) { build(s, x); done.push({ k: 'p', c: s.name, b: x }); } const j = s.jobs.filter(j => j.end <= now).sort((a, b) => a.end - b.end)[0]; if (!j) break; pile(s, j.end); s.jobs.splice(s.jobs.indexOf(j), 1); s.lv[j.b]++; if (j.b === 'hall' && s.main) s.pack++; done.push({ k: 'b', c: s.name, b: j.b, lv: s.lv[j.b] }); }
      pile(s, now);
      while (s.askAt <= now) { if (s.asks.length < 2) { const ks = Object.keys(ASK).filter(k => !s.asks.some(a => a.k === k)); s.asks.push({ k: ks[hash(Math.round(s.askAt / 1000)) * ks.length | 0], id: s.askAt }); } else { s.askAt = now + 90 * MIN; break; } s.askAt += 90 * MIN; } };
    const pay = (s, c) => { if (s.g < (c.g || 0) || s.f < (c.f || 0)) return false; s.g -= c.g || 0; s.f -= c.f || 0; return true; };
    const poor = (s, c) => s.g < (c.g || 0) || s.f < (c.f || 0) ? { k: 'poor', g: s.g < (c.g || 0), f: s.f < (c.f || 0), over: Math.max(c.g || 0, c.f || 0) > limit(s.root) } : null;
    /** 수도는 10곳 모두. 다른 도시는 기본 다섯 곳과 특화 건물 하나(water: 나루터를 지을 수 있는 곳) */
    const spec = s => SPEC.find(k => s.lv[k] || s.jobs.some(j => j.b === k)), fit = (s, b) => s.main || BASE.includes(b) || (spec(s) ? spec(s) === b : b !== 'port' || !!geo.water.includes(s.name)), at = (s, b) => s.main || BASE.includes(b) ? B[b].at : SAT.at;
    const open = (s, b) => fit(s, b) && s.lv.hall >= at(s, b);
    /** 못 올리는 이유. 올릴 수 있으면 null */
    const why = (s, b) => {
      if (!open(s, b)) return { k: 'shut' }; if (s.lv[b] >= MAX) return { k: 'max' }; if (s.jobs.some(j => j.b === b)) return { k: 'busy' };
      if (b === 'hall') { const low = CORE.filter(x => s.lv[x] < s.lv.hall); if (low.length) return { k: 'low', low }; if (!s.main && s.lv.hall >= cap0(s).lv.hall) return { k: 'main' }; } else if (s.lv[b] >= s.lv.hall) return { k: 'hall' };
      return s.jobs.length >= (s.main ? 2 : 1) ? { k: 'crew' } : poor(s, cost(s, b)); };
    const build = (s, b) => { if (why(s, b) || !pay(s, cost(s, b))) return false; s.jobs.push({ b, from: s.t, end: s.t + time(s, b) * MIN }); return true; };
    /** k: 'g' 금 또는 'f' 군량. 하나씩 거두고 거둔 양을 돌려줌 */
    const takeAll = (R, k) => all(R).reduce((a, c) => a + take(c, k), 0);
    const take = (s, k) => { const a = s.acc[k], all = Math.floor(a), n = Math.min(all, room(s, k)); if (n) { s[k] += n; if (n === all) s.acc[k] = s.m[k] = 0; else { s.acc[k] = a - n; s.m[k] *= 1 - n / a; } } return n; }; // 한도에 걸린 몫은 창고에 그대로
    const where = (s, id) => { for (const c of all(s.root)) { if (c.trip?.id === id) return 'trip'; if (c.gov === id) return 'gov'; for (const b of KEYS) if (c.on[b].includes(id)) return b; } if (Object.values(s.court).includes(id)) return 'court'; };
    const leave = (s, id) => { for (const k in s.court) if (s.court[k] === id) delete s.court[k]; all(s.root).forEach(c => { if (c.gov === id) c.gov = null; for (const b of KEYS) if (c.on[b].includes(id)) c.on[b] = c.on[b].filter(i => i !== id); }); };
    /** 배치·해제. 자리가 없으면 맨 앞 장수와 바꿈 */
    const put = (s, b, id) => { const w = where(s, id); if (w === 'trip' || !slots(s.lv[b])) return 'no'; const mine = s.on[b].includes(id); leave(s, id); if (mine) return 'off'; if (s.on[b].length >= slots(s.lv[b])) s.on[b].shift(); s.on[b].push(id); return 'on'; };
    // 주막: 도시마다 따로 장수를 보내고(수도 밖은 얻는 양 절반), 돌아오면 셋 중 하나를 고름
    const tripGain = (s, h, id) => { const k = (s.main ? .5 : .25) * h * (1 + .15 * (s.lv.inn - 1)) * (B.inn.t.includes(H[id].t) ? 1.2 : 1); return [clip(s, { g: Math.round(prod(cap0(s).lv.market) * k) }), clip(s, { f: Math.round(prod(cap0(s).lv.farm) * k) }), { m: Math.round(6 + 2 * h) }]; };
    const send = (s, id, h) => { if (s.trip || !s.lv.inn) return false; leave(s, id); s.trip = { id, h, from: s.t, end: s.t + h * HR }; return true; };
    const gain = (s, x) => { clip(s, x); s.g = Math.max(0, s.g + (x.g || 0)); s.f = Math.max(0, s.f + (x.f || 0)); s.mood = Math.max(0, Math.min(100, s.mood + (x.m || 0))); s.pop += x.p || 0; };
    /** i=2이고 만난 장수가 있으면 화면이 등용(WAR.hire)을 먼저 처리하고 'hero'를 넘김 */
    const back = (s, i) => { if (!s.trip || s.trip.end > s.t) return null; const x = i === 'hero' ? {} : tripGain(s, s.trip.h, s.trip.id)[i]; gain(s, x); s.trip = null; return x; };
    // 훈련소·태학
    const holds = (s, k) => all(s.root).some(c => traitOf(c.name) === k); // 그 특색의 도시를 가졌는지
    /** 이 도시에서 배울 수 있는 진형. 그 도시의 태학에서 배움 */
    const formOf = s => { const k = formOfCity(s.name); if (!k) return null; const F = FORM[k], c = hours(s, 'g', F.h); return { k, ...F, c, have: !!s.form[k], min: F.m / (1 + pace(s, 'school') + court(s, 'sage') + sight(s, 'l')), no: s.lab ? { k: 'busy' } : F.t && s.rank[F.t] < 2 ? { k: 'rank' } : s.lv.school < F.lv ? { k: 'lv', at: F.lv } : poor(s, { g: c }) }; };
    const learn = s => { const d = formOf(s); if (!d || d.have || d.no || !pay(s, { g: d.c })) return false; s.lab = { t: d.k, from: s.t, end: s.t + d.min * MIN }; return true; };
    const workCost = s => ({ g: hours(s, 'g', WK.h), f: hours(s, 'f', WK.h) }), workNo = s => s.main || s.work ? { k: 'busy' } : s.lv.hall < SAT.at ? { k: 'lv', at: SAT.at } : poor(s, workCost(s));
    const raise = (s, k) => { if (!WORK[k] || workNo(s) || !pay(s, workCost(s))) return false; s.work = { k, from: s.t, end: s.t + WK.m * MIN }; return true; };
    /** 지금의 계절·날씨·가뭄. 날씨는 도시마다 다르고, 가뭄이면 늘 맑음 */
    const sky = s => { const R = s.root, d = Math.floor((s.t - R.y0) / (DAY * HR)), i = (d % 4 + 4) % 4, S = SEASON[i], w = Math.floor(s.t / (4 * HR)), n = [...s.name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), drought = harm(s); return { season: S.k, name: S.n, year: Math.floor(d / 4) + 1, drought, weather: !s.dry?.c.includes(s.name) && hash(w ^ n) < S.rain ? i === 3 ? 'snow' : 'rain' : 'clear' }; };
    /** 구휼: i번째 답을 고르는 값과 고르기 */
    const reliefCost = (s, i) => Math.min(TOP * limit(s.root), Math.round(s.dry.c.reduce((a, n) => a + plain(view(s.root, n), 'farm'), 0) * DRY.a[i].c * (s.dry.end - s.t) / (DRY.len * HR) / 10) * 10);
    const relief = (s, i) => { if (!s.dry || s.dry.a != null || !pay(s, { f: reliefCost(s, i) })) return false; s.dry.a = i; s.dry.c.forEach(n => gain(view(s.root, n), { m: DRY.a[i].up })); return true; };
    const drillOf = (s, t) => { const r = RANK[s.rank[t] + 1]; if (!r) return null; return { ...r, r: s.rank[t] + 1, min: r.m / (1 + pace(s, 'camp') + court(s, 'gen') + sight(s, 'd') + .1 * tech(s, 'drill')), no: s.drill ? { k: 'busy' } : r.at > 1 && !holds(s, 't' + t) ? { k: 'land' } : top(s, 'camp') < r.at ? { k: 'lv', at: r.at } : poor(s, { f: r.c }) }; };
    const drill = (s, t) => { const d = drillOf(s, t); if (!d || d.no || !pay(s, { f: d.c })) return false; s.drill = { t, from: s.t, end: s.t + d.min * MIN }; return true; };
    const labOf = (s, k) => { const l = tech(s, k); if (l > 2) return null; return { c: TC[l][0], min: TC[l][1] / (1 + pace(s, 'school') + court(s, 'sage') + sight(s, 'l')), no: s.lab ? { k: 'busy' } : top(s, 'school') < l * 2 + 1 ? { k: 'lv', at: l * 2 + 1 } : poor(s, { g: TC[l][0] }) }; };
    const study = (s, k) => { const d = labOf(s, k); if (!d || d.no || !pay(s, { g: d.c })) return false; s.lab = { t: k, from: s.t, end: s.t + d.min * MIN }; return true; };
    // 나루터: 군량 시세가 4시간마다 바뀜. 한 시세에 사고팔 수 있는 양이 정해져 있음
    const block = s => Math.floor(s.t / (4 * HR)), priceAt = k => Math.round((.6 + .8 * hash(k)) * 100) / 100, price = s => priceAt(block(s));
    const dealMax = s => Math.round(300 * 1.6 ** (top(s, 'port') - 1) * (1 + mans(s, 'port') + .1 * sum(s, 'port')) / 10) * 10, dealLeft = s => dealMax(s) - (s.deal.k === block(s) ? s.deal.n : 0);
    /** 한도 때문에 사고팔 수 있는 양 */
    const dealRoom = (s, buy) => buy ? room(s, 'f') : Math.floor((room(s, 'g') + .5) / (price(s) * .95));
    const deal = (s, buy, n) => { n = Math.min(n, dealLeft(s), dealRoom(s, buy), buy ? Math.floor(s.g / price(s)) : Math.floor(s.f)); if (n < 1) return 0; const c = Math.round(n * price(s)); if (buy) { s.g -= c; s.f += n; } else { s.f -= n; s.g += Math.min(room(s, 'g'), Math.round(c * .95)); } if (s.deal.k !== block(s)) s.deal = { k: block(s), n: 0 }; s.deal.n += n; return n; };
    // 사당: 축제
    const festCost = s => Math.round(prod(s.lv.farm) * (s.main ? 1 : SAT.cost)), party = s => { if (s.fest > s.t || !s.lv.shrine || !pay(s, { f: festCost(s) })) return false; gain(s, { m: 18 + 2 * s.lv.shrine }); s.fest = s.t + 8 * HR; return true; };
    // 주민 부탁
    const askGain = (s, k, i) => { const x = { ...ASK[k][i ? 'b' : 'a'][1] }; if (x.g) x.g = Math.round(prod(s.lv.market) * x.g); if (x.f) x.f = Math.round(prod(s.lv.farm) * x.f); return clip(s, x); };
    const answer = (s, id, i) => { const a = s.asks.find(a => a.id === id); if (!a) return null; const x = askGain(s, a.k, i); if (s.g + (x.g || 0) < 0 || s.f + (x.f || 0) < 0) return null; gain(s, x); s.asks.splice(s.asks.indexOf(a), 1); return x; };
    return { sight, sightCost, sightNo, found, routes, routeOf, tradeMax, tradeGold, mates, tradeCost, tradeNo, link, cut, repGain, reply, gov, govOf, court, courtOf, seat, appoint, enthrone, next, sky, wage, wageAll, harm, reliefCost, relief, hours, worked, workCost, workNo, raise, pay, holds, formOf, learn, top, sum, pace, spec, fit, at, takeAll, leave, heroUp, bonus, popMax, moodTo, popTo, popUp, rate, cap, time, cost, step, why, open, build, take, where, put, tripGain, send, back, drillOf, drill, labOf, study, block, priceAt, price, dealMax, dealLeft, dealRoom, deal, festCost, party, askGain, answer };
  };
  return { REP, TRADE, SIGHT, GOV, COURT, PLAN, MAX, B, KEYS, CORE, FORM, WORK, PAY, EAT, DRY, SEASON, geo, traitOf, BASE, SPEC, SAT, view, all, settle, lose, TAX, TECH, RANK, TROOP, ASK, fresh, load, limit, room, prod, slots, bondsIn, make };
})();

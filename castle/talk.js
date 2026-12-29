// 주민의 말: 민심 다섯 단계 × 하는 일, 거기에 지금 도시 사정(축제·가뭄·계절·비·눈·세금·배급·공사·탐색·전선·밤). 무엇을 하라고 시키는 말은 넣지 않음
// TALK.start(이름표 칸, 상태) 상태가 바뀔 때마다 / stop() / pause(bool) / tap(x, y) 그 자리 주민이 바로 말함 / ask(부탁 종류, 민심, id) 부탁 첫마디
const TALK = (() => {
  const T = s => s.split('|'), LV = m => m < 30 ? 0 : m < 50 ? 1 : m < 70 ? 2 : m < 85 ? 3 : 4;
  // 하는 일마다 [원망, 불만, 보통, 기쁨, 아주 기쁨]
  const SAY = {
    man: ['떠날까 봐|이게 사는 건가|한숨만 나와|웃을 일이 없네', '요즘 팍팍해|어깨가 무겁네|그럭저럭 버텨|술값도 없네', '밥은 먹었나?|날이 좋군|오늘도 한 걸음|별일 없지?', '살맛 나는군!|여기 살길 잘했어|콧노래가 절로 나|오늘도 좋은 날!', '이런 날이 오다니!|만세!|평생 여기 살래|자랑하고 다닌다네'],
    woman: ['쌀독이 비었어|친정으로 갈까|아이들이 걱정이야|눈물이 다 나네', '장보기가 무서워|반찬이 또 줄었어|살림이 빠듯해|바람이 차네', '저녁은 뭘 하지|빨래가 잘 마르네|시장에 들러야지|꽃이 피었네', '오늘은 고깃국!|새 옷을 지었어|이웃이 다 웃네|우리 동네 최고야', '매일이 명절 같아|친정도 이리 오라 했어|노래가 절로 나와|걱정이 없네'],
    kid: ['배고파|집에 갈래|엄마가 울었어|놀 힘도 없어', '심심해|간식 없어?|또 죽이야?|아빠가 화났어', '나 잡아 봐라!|멍멍이다!|같이 놀자!|나 키 컸다!', '야호!|떡 또 먹었다!|난 장군 될래!|여기가 제일 좋아!', '우리 성이 최고!|나 매일매일 신나!|이만큼 먹었어!|안 잘 거야!'],
    elder: ['말세로다|이런 때는 처음이야|젊은이가 다 떠나네|하늘도 무심하지', '옛날이 좋았지|무릎이 시리구먼|쯧쯧|세상이 어수선해', '볕이 따뜻하구먼|천천히 가세|옛날엔 다 밭이었어|허허', '오래 살고 볼 일이야|태평성대로다|손주가 셋이라네|허허, 좋구나', '죽어도 여한이 없네|요순시절이 따로 없구나|내 평생 제일이야|춤이라도 출까'],
    farmer: ['씨앗까지 먹었어|밭을 버릴까|허리만 부러지네|거둬도 남는 게 없어', '벌레가 또 생겼네|땅이 딱딱해|소도 지쳤어|올해는 어렵겠어', '싹이 올라왔네|흙냄새 좋다|잡초도 부지런해|이랴!', '이삭이 묵직해!|곳간이 모자라네|땅이 웃는구나|소도 살쪘어', '대풍이다, 대풍!|쌀이 산더미야!|밭만 봐도 배불러|이 땅에 뼈를 묻겠네'],
    porter: ['품삯이 밀렸어|더는 못 들겠어|짐보다 맘이 무거워|신발이 다 해졌네', '아이고, 허리야|또 언덕이네|좀 쉬었다 가자|짐이 줄지를 않아', '비켜요, 비켜!|영차|한 번만 더 가자|어디 보자, 다음은', '가뿐하다!|짐이 많아 신나네|한 섬 더 얹어!|품삯이 두둑해', '날아갈 것 같네!|열 섬도 거뜬해!|일할 맛 난다!|자, 또 가져와!'],
    merchant: ['손님이 없어|가게를 접을까|외상만 쌓였네|파리만 날려', '깎아 달라고만 해|본전도 못 건져|장사가 시원찮네|다들 구경만 하네', '골라 골라!|싸게 드려요|멀리서 온 물건이오|어서 오세요!', '없어서 못 팔아!|덤도 드려요!|또 다 팔렸네|단골이 늘었어!', '금고가 안 닫혀!|천하 제일 시장이오!|오늘은 다 반값!|줄을 서시오, 줄을!'],
    guard: ['민심이 흉흉해|밤길이 뒤숭숭해|나도 굶었다고|싸움이 또 났군', '투구가 무겁다|교대는 언제지|다들 날이 섰군|눈초리가 따갑네', '이상 무!|통과!|오늘은 조용하군|거기, 천천히!', '도둑이 없어 심심해|충성!|백성이 인사를 하네|이 성은 끄떡없다!', '백성이 떡을 주네!|천하무적!|어깨가 절로 펴진다|이 성을 지켜 영광이다!'] };
  // 도시 사정. n: 그때 민심이 낮으면(50 미만) 쓰는 말, y: 높으면 쓰는 말
  const NOW = {
    fest: { n: '잔치라도 하니 낫네|오늘만은 웃자|배불리 먹는 게 얼마 만이야|떡이다!', y: '얼쑤!|한 잔 받게!|춤추자!|북소리 좋다!|오늘 밤은 안 자!|풍악을 울려라!' },
    dry: { n: '우물이 바닥났어|논이 갈라졌어|물 한 모금이 귀해|하늘만 원망스럽네|목이 탄다', y: '비야, 오너라|구름 한 점 없네|물을 나눠 마시자|개울이 말랐네|이 고비만 넘기자' },
    dry5: { n: '물이 조금 돌아왔어|아직은 모자라', y: '우물에 물이 고였어!|한숨 돌렸네|한 고비 넘겼어' },
    spring: { n: '꽃은 피는데 내 맘은…|봄이 와도 춥네', y: '꽃비가 내리네|봄바람 좋다|나물 캐러 갈까|씨 뿌리는 철이네|졸음이 솔솔' },
    summer: { n: '더워서 더 지치네|그늘도 없네', y: '덥다, 더워|매미가 우렁차네|개울에 발 담갔어|수박이 달더라|그늘이 최고야' },
    autumn: { n: '낙엽처럼 쓸쓸하네|겨울은 또 어찌 나나', y: '하늘이 높구나|단풍이 곱네|감이 잘 익었어|바람이 선선해|낙엽 밟는 소리 좋다' },
    winter: { n: '땔감도 없어|손이 꽁꽁 얼었어|이 추위를 어찌 나나', y: '입김 좀 봐!|아랫목이 그립네|군밤 냄새다|국물이 최고지|손이 시리네' },
    rain: { n: '비까지 오네|지붕이 또 새겠어|신발이 다 젖었어', y: '비가 오네|빗소리 좋다|처마 밑으로!|전 부치는 냄새다|땅이 촉촉해졌네' },
    snow: { n: '눈이 쌓이면 어쩌지|발이 푹푹 빠지네', y: '눈이다!|눈사람 만들까|온 동네가 하얗네|발자국이 났네|미끄러워, 조심!' },
    tax2: { n: '또 세금이야?|주머니가 텅 비었어|세금 내면 끝이야|벌어도 남는 게 없네', y: '세금이 좀 세네|나라 살림이 크군|허리띠 졸라매자' },
    tax0: { n: '세금이라도 가벼우니|조금은 숨통이 트여', y: '세금이 가벼워졌어!|돈이 좀 모이네|저금도 했다네|주머니가 두둑해' },
    eat0: { n: '배급이 또 줄었어|죽이 물이야, 물|배에서 소리가 나', y: '배급이 줄었네|오늘은 조금만 먹자|아껴 먹어야지' },
    eat2: { n: '밥은 먹여 주네|배라도 부르니 됐지', y: '밥이 고봉이야!|배불러서 못 걷겠네|쌀밥이다, 쌀밥!|한 그릇 더!' },
    work: { n: '망치 소리에 잠을 못 자|귀가 다 울리네|또 공사야?', y: '뭘 짓는 거지?|슥삭슥삭|완성되면 볼만하겠어|동네가 달라지네' },
    trip: { n: '떠난 사람은 살았을까|나도 따라갈걸', y: '탐색대는 어디쯤일까|좋은 소식 오려나|누굴 데려올까?' },
    drill: { n: '우리 아들도 끌려갔어|함성이 무섭네', y: '훈련 소리 우렁차다|병사들이 늠름해|나도 창 들어 볼까' },
    front: { n: '적이 코앞이래|짐을 싸 둬야 하나|밤에 횃불을 봤어', y: '국경이 가깝다지|성벽이 든든하네|올 테면 와 보라지' },
    night: { n: '잠이 안 와|밤이 길구나|등불 기름도 없네', y: '달이 밝네|이제 자야지|별이 쏟아지겠어|야식 생각나네' },
    big: { n: '사람만 많고 정은 없네|시끄러워 죽겠네', y: '언제 이렇게 커졌지|길이 북적북적해|큰 도시가 다 됐네' },
    small: { n: '다들 어디로 갔나|텅 비었네', y: '조용해서 좋아|이웃이 다 아는 얼굴이야|아담한 게 좋지' } };
  const ROLE = { hammer: ['삯도 없이 두드린다|못이 휘었네', '손에 물집이 잡혔어|나무가 모자라', '뚝딱뚝딱|자, 하나 더!|반듯하게, 반듯하게', '튼튼하게 짓자!|내 솜씨 좀 보게|신나게 두드려!', '백 년은 갈 거야!|명작이 나오겠어!'], drill: ['배고파서 못 찌르겠다', '하나, 둘… 어휴', '하나! 둘!|찔러!|발 맞춰!', '하나! 둘! 셋!|더 빠르게!|기합 좋다!', '우와아!|덤벼라!|하나! 둘! 만세!'], dog: ['끄응', '킁킁', '멍!', '멍멍!', '왈왈! 멍!'], hen: ['꼬…', '꼬꼬', '꼬꼬댁', '꼬꼬댁!', '꼬꼬댁꼬꼬!'], ox: ['음머…', '음머', '음머', '음머!', '음머어!'] };
  // 장수: 이름난 이는 제 말투로, 나머지는 무장·문관과 민심에 따라
  const HERO_ALL = [['백성이 굶는데 칼이 무슨 소용인가|병사들 눈빛이 어둡군', '오늘도 이상 없군|몸이 근질근질하군|칼이나 갈아 둘까', '좋은 성이로다!|이 성은 내가 지킨다|병사들 사기가 높군!'], ['민심이 걱정이오|곳간을 다시 살펴야겠소', '책 읽기 좋은 날이오|장부는 다 맞춰 두었소|한 수 생각났소', '백성이 웃으니 되었소|태평한 거리로다|글 읽는 소리가 들리는구려']];
  const NM = Object.fromEntries(HEROES.map(h => [h.id, h.n])), HERO_SAY = { 유비: '백성이 먼저요|두 아우는 어디 있나', 관우: '의리는 산과 같다|수염이 바람에 날리는군', 장비: '술 어디 있어?|내가 바로 장비다!', 조운: '제가 지키겠습니다|맡겨 주십시오', 제갈량: '내일은 바람이 불겠군요|모두 헤아려 두었습니다', 황충: '늙었다고? 활을 가져와라!', 마초: '말을 달리고 싶군', 조조: '재주만 있다면 누구든 좋다|천하가 눈앞이다', 하후돈: '한쪽 눈이면 충분하다', 허저: '배고프다|주공은 어디 계신가', 전위: '주공 곁은 내가 지킨다', 장료: '팔백이면 넉넉하다', 사마의: '서두를 것 없지|때를 기다릴 뿐', 곽가: '술 한 잔이면 계책이 나오지', 손권: '강동은 굳건하다', 손책: '한판 붙어 볼까?', 주유: '거문고 소리가 틀렸군|바람만 불어 준다면', 감녕: '방울 소리 들었나?', 손상향: '활쏘기 겨뤄 볼래?', 여포: '나를 막을 자 누구냐|적토마는 어디 있나', 동탁: '술과 고기를 가져와라!', 초선: '달이 숨어 버렸네요', 원소: '우리 집안을 모르는가', 맹획: '이번엔 안 잡힌다!', 축융: '내 칼은 빗나가지 않아', 장각: '누런 하늘이 온다', 화웅: '누가 나와 겨루겠나' };
  // 광장에서 마주 선 두 사람: 묻고 답하기
  const DUO = ['옆집도 떠났대/우리도 갈까?|쌀 좀 꿔 줘/나도 없어|언제 나아질까/글쎄…|소문 들었어?/쉿, 조용히', '요즘 어때?/말도 마|얼굴이 왜 그래?/잠을 설쳤어|장사 되나?/영 아니야|날씨 참/내 맘 같네', '밥 먹었어?/방금 먹었지|어디 가?/그냥 걷는 중|장기 한 판?/한 수 물러 줘|아이는 잘 크고?/벌써 이만해|그 얘기 들었어?/무슨 얘기?', '좋은 일 있어?/매일이 좋지!|이사 온대!/또? 북적북적하네|아들이 장가간다네/잔치다, 잔치!|한 잔 할까?/내가 살게!|요즘 살 만하지?/말해 뭐 해!', '이런 태평이 있나/오래오래 가야지|노래 한 곡 하게/못 할 것도 없지!|또 웃네?/웃음이 안 멈춰|어디서 왔소?/소문 듣고 왔지요|한 상 차렸네/벌써 세 상째야!'].map(s => T(s).map(p => p.split('/')));
  // 부탁의 첫마디 [민심 낮음, 보통, 높음]. 뜻은 castle.js의 ASK와 같게
  const ASK = {
    kite: ['연이 지붕에 걸렸어요. 하나뿐인데…|되는 일이 없어요. 연도 걸렸어요', '연이 지붕에 걸렸어요|제 연이 저 위에 있어요!', '연이 너무 높이 날았어요! 지붕에 걸렸어요|헤헤, 연이 또 지붕에 갔어요'],
    roof: ['비가 새는데 아무도 안 와요|방 안이 물바다예요', '비가 새요|천장에서 물이 똑똑 떨어져요', '다 좋은데 비가 조금 새요|지붕에 구멍이 났지 뭐예요'],
    stall: ['장사라도 해야 먹고살아요|팔 자리도 없어요', '장사할 자리 좀 주세요|여기서 장사해도 될까요?', '장사가 잘돼서 자리를 넓히고 싶어요|저도 여기서 가게를 열래요!'],
    crop: ['그래도 곡식은 잘 익었어요|농사만은 풍년이에요', '올해는 풍년이에요|이삭이 아주 묵직해요', '풍년이에요! 곳간이 넘쳐요|이런 풍년은 처음이에요!'],
    thief: ['또 도둑이에요. 못 살겠어요|밤이 무서워서 못 자요', '밤마다 도둑이 들어요|간밤에 닭이 없어졌어요', '웬일로 도둑이 들었어요|평화롭던 골목에 도둑이라니요'],
    guest: ['갈 곳이 없어요. 여기라도…|고향을 잃었어요. 살게 해 주세요', '이 성에서 살고 싶어요|저희 식구가 살 곳을 찾아요', '살기 좋다는 소문에 왔어요!|다들 여기가 제일이래요. 저도 살래요'],
    well: ['우물마저 말랐어요|물도 없이 어떻게 살아요', '우물이 말랐어요|두레박이 바닥에 닿아요', '사람이 늘어 우물이 말랐어요|물맛 좋던 우물이 말랐어요'] };

  let el = null, st = null, tm = 0, held = false, seen = [], ups = [], next = 0, wait = null;
  const pick = a => { const f = a.filter(s => !seen.includes(s)), s = (f.length ? f : a)[Math.random() * (f.length || a.length) | 0]; seen.push(s); if (seen.length > 24) seen.shift(); return s; };
  // 날씨·때와 어긋나는 말은 거름
  const fits = x => { const h = st.hour, dark = h >= 20 || h < 5, wet = st.weather === 'rain' || st.weather === 'snow', w = st.season === 'winter', d = st.drought > 0; return !((dark || wet) && /빨래|볕|날이 좋|하늘이 높|구름|매미|그늘|좋은 날/.test(x) || st.season && st.season !== 'spring' && /꽃이 피/.test(x) || (w || d) && /싹|이삭|대풍|산더미|잡초|땅이 웃/.test(x) || d && /개울에|촉촉|곳간이 모자/.test(x) || dark && /저녁은|안녕히/.test(x)); }, ok = a => { const f = a.filter(fits); return f.length ? f : a; };
  const now = () => { const h = st.hour, a = []; if (st.fest) a.push('fest', 'fest', 'fest'); if (st.drought > 0) { const k = st.drought > .5 ? 'dry' : 'dry5'; a.push(k, k, k); } else if (st.weather === 'rain' || st.weather === 'snow') a.push(st.weather, st.weather); if (NOW[st.season]) a.push(st.season); if (st.tax === 2) a.push('tax2', 'tax2'); if (st.tax === 0) a.push('tax0'); if (st.eat === 0) a.push('eat0', 'eat0'); if (st.eat === 2) a.push('eat2'); if (st.busy?.length) a.push('work'); if (st.trip) a.push('trip'); if (st.drill) a.push('drill'); if (st.front) a.push('front'); if (h >= 20 || h < 5) a.push('night', 'night'); if (st.pop > 900) a.push('big'); if (st.pop < 200) a.push('small'); return a; };
  function line(a) { const v = LV(st.mood); if (a.k === 'hero') return pick(T(HERO_SAY[NM[a.c]] ? HERO_SAY[NM[a.c]] : st.front && Math.random() < .3 ? '국경이 심상치 않군|경계를 늦추지 마라' : HERO_ALL[FOLKART.hero.arms(a.c) ? 0 : 1][v < 2 ? 0 : v < 3 ? 1 : 2])); const r = ROLE[a.role] || ROLE[a.k]; if (r) return pick(T(r[v])); const N = now().filter(k => a.k !== 'kid' || ['fest', 'dry', 'spring', 'summer', 'winter', 'rain', 'snow'].includes(k)); if (N.length && Math.random() < (st.fest || st.drought > 0 ? .55 : .4)) return pick(ok(T(NOW[N[Math.random() * N.length | 0]][v < 2 ? 'n' : 'y']))); return pick(ok(T((SAY[a.k] || SAY.man)[v]))); }

  // ── 말풍선 ── 머리 위에서 사람을 따라감. 한 번에 둘까지
  const spot = a => { const [ox, oy] = TOWN.orig(TOWN.rot), p = TOWN.rotT(TOWN.rot, a.x, a.y); return [p[0] - p[1] + ox, ((p[0] + p[1]) >> 1) + oy - (TOWN.rise?.(a.x, a.y) || 0) - ({ kid: 11, dog: 8, hen: 6, ox: 12, hero: 20 }[a.k] || 15)]; };
  const put = u => { const [x, y] = spot(u.a); if (x === u.x && y === u.y) return; u.x = x; u.y = y; u.e.style.setProperty('--x', x); u.e.style.setProperty('--y', y); };
  const drop = u => { u.e.remove(); ups = ups.filter(o => o !== u); };
  /** 화면 안에 넉넉히 들어오는 사람인지 */
  const inside = a => { const o = el.getBoundingClientRect(), v = el.parentElement.getBoundingClientRect(), z = +el.style.getPropertyValue('--z') || 1, [x, y] = spot(a), X = o.left + x * z, Y = o.top + y * z; return X > v.left + 70 && X < v.right - 70 && Y > v.top + 90 && Y < v.bottom - 40; };
  const far = a => { const [x, y] = spot(a); return ups.every(u => Math.abs(u.x - x) > 90 || Math.abs(u.y - y) > 34); };
  function say(a, s) { ups.filter(u => u.a === a).forEach(drop); if (ups.length > 1) drop(ups[0]); const e = document.createElement('span'); e.className = 'tk'; e.setAttribute('aria-hidden', 'true'); e.textContent = s; if (a.k === 'hero' && NM[a.c]) { const b = document.createElement('b'); b.textContent = NM[a.c]; e.prepend(b); } const u = { a, e, t: performance.now() + 1700 + s.length * 110 }; put(u); el.append(e); ups.push(u); }
  const talkers = () => FOLK.list.filter(a => !a.hide && !a.gone && !['dog', 'hen', 'ox'].includes(a.k) && a.x > 8 && a.y > 8 && a.y < 505 && inside(a) && far(a));
  function auto() {
    if (wait) { const [a, s] = wait; wait = null; if (!a.hide && a.q[0]?.[0] === 'talk') { ups.slice().forEach(drop); say(a, s); return 4200; } }
    const L = talkers(); if (!L.length) return 1500; const duo = L.filter(a => a.k !== 'hero' && a.q[0]?.[0] === 'talk' && a.met);
    for (const a of duo) { const b = duo.find(b => b !== a && b.q[0][1] === a.q[0][1]); if (b && Math.random() < .7) { const d = DUO[LV(st.mood)], p = pick(d); ups.slice().forEach(drop); say(a, p[0]); wait = [b, p[1]]; return 1500; } }
    const a = L[Math.random() * L.length | 0]; say(a, line(a)); return 2400 + Math.random() * 2600; }
  function beat() { if (!st || held || document.hidden) return; const t = performance.now(); for (const u of ups.slice()) if (t > u.t || u.a.hide || u.a.gone) drop(u); else { if (!u.e.isConnected) el.append(u.e); put(u); } if (t > next && el.offsetParent) next = t + auto(); }
  const run = () => { next = Math.max(next, performance.now() + 900); clearInterval(tm); tm = st?.calm && !held ? setInterval(beat, 200) : 0; }, clear = () => { ups.slice().forEach(drop); wait = null; };
  FOLK.tick(beat); // 주민을 그리는 박자에 맞춤
  return {
    start(e, s) { el = e; if (st && (LV(st.mood) !== LV(s.mood) || !st.fest !== !s.fest || st.drought !== s.drought || st.weather !== s.weather)) { clear(); next = performance.now() + 600; } st = s; run(); }, // 민심 단계가 바뀌면 곧바로 새 말
    stop() { clear(); st = null; clearInterval(tm); tm = 0; next = 0; },
    pause(b) { held = !!b; if (held) clear(); run(); },
    /** 그림의 (x, y)에 있는 주민이 말함. 없으면 false, 장수면 말 대신 그 장수의 id. r: 손가락 여유 */
    tap(x, y, r = 14) { if (!st || held) return false; let b = null, q = r; for (const a of FOLK.list) { if (a.hide || a.gone) continue; const [X, Y] = spot(a), d = Math.hypot(x - X, y - Y - 8); if (d < q) { q = d; b = a; } } if (!b) return false; if (b.k === 'hero') return b.c; say(b, line(b)); next = performance.now() + 3500; return true; },
    ask(k, m, id = 0) { const a = ASK[k]; if (!a) return ''; const L = T(a[m < 50 ? 0 : m < 70 ? 1 : 2]); return L[Math.round(id / 1000) % L.length]; },
    all: () => [...Object.values(SAY).flat(), ...Object.values(NOW).flatMap(o => [o.n, o.y]), ...Object.values(ROLE).flat(), ...Object.values(ASK).flat()].flatMap(T).concat(DUO.flat(2)), LV, line(a, s) { const o = st; st = s; const x = line(a); st = o; return x; }, get ups() { return ups.map(u => [u.a.k, u.e.textContent]); } };
})();

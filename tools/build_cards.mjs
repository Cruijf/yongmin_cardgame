// 짭국지 roster.js / game.js → data/cards.json 변환. 사용: node tools/build_cards.mjs <짭국지 src 경로>
import fs from 'fs';
import path from 'path';
const src = process.argv[2] || '../cruijf/dice-formation-war/src';
const roster = fs.readFileSync(path.join(src, 'roster.js'), 'utf8');
const game = fs.readFileSync(path.join(src, 'game.js'), 'utf8');

const raw = [...roster.matchAll(/const X?RAW=`([\s\S]*?)`/g)].flatMap(m => m[1].trim().split('\n'));
const hsyn = new Function('return ' + game.match(/const HSYN=(\[[\s\S]*?\n \{[^\n]*\}\]);/)[1])();

const ABIL = { guard: 'ironwall', first: 'vanguard', rage: 'desperate', buff: 'morale', aoe: 'firestrike', pierce: 'breakthrough' };
const BASE = { S: 9, A: 6, B: 3 };
const TIER = { S: 'S', A: 'A', B: 'B' };
const OVERRIDE = { 여포: 15, 관우: 12, 조조: 11, 제갈량: 11, 조운: 11, 장비: 11, 유비: 10 };
const pinyin = {};

const faction = t => t.includes('W') ? 'wei' : t.includes('S') ? 'shu' : t.includes('O') ? 'wu' : 'qun';
const rows = (f, sk, tier) => f === 1 ? ['front', 'ranged'] : f === 4 && tier !== 'B' && (sk === 'aoe' || sk === 'buff') ? ['tactic'] : [2, 3, 5].includes(f) ? ['front'] : ['ranged'];
const power = (tier, sk, val, name) => {
  if (OVERRIDE[name]) return OVERRIDE[name];
  let p = BASE[tier];
  if (['first', 'rage', 'pierce'].includes(sk) && val >= 2.5 || sk === 'pierce' && val >= 1.5) p += 1;
  if (['buff', 'aoe', 'guard'].includes(sk)) p -= 1; // 능력 가치가 전력 대신 붙는 유형
  return Math.max(2, p);
};

const cards = raw.map((l, i) => {
  const [name, f, tier, tags, y0, y1, w, sk, val] = l.split('|');
  const fi = +f, v = +val;
  return {
    id: `${faction(tags)}_${String(i).padStart(3, '0')}`, name, faction: faction(tags), tier: TIER[tier],
    troop: fi, row: rows(fi, sk, tier), power: power(tier, sk, v, name), immune: tier === 'S',
    ability: { key: ABIL[sk], val: v }, bond: hsyn.filter(z => z.who.includes(name)).map(z => z.n),
    years: [+y0, +y1],
  };
});
// 밸런스 보정(시뮬 기반): 진영·등급별 전력 가감
const FACTION_ADJ = { wei: { S: -1, A: 3, B: 1 }, wu: { S: 1, A: 3, B: 3 }, shu: { A: 2, B: 2 }, qun: { S: -2, A: 0, B: 0 } }; // 12/21 진영 쌍 승률 조정(tools/pairs.mjs). 결속·콤보 추가(12/21)는 data/bonds.json·cards.json에 직접 반영됨
for (const c of cards) c.power += (FACTION_ADJ[c.faction] || {})[c.tier] || 0;
// 병종 개편 보정: 검병은 수비형이라 +1, 연노병은 저격(-3)이라 -1
const TROOP_ADJ = { 3: { A: 1, B: 1 }, 4: { A: -1, B: -1 } };
for (const c of cards) c.power += (TROOP_ADJ[c.troop] || {})[c.tier] || 0;
// 짭국지에 없는 카드게임 전용 장수
cards.push({ id: 'qun_161', name: '초선', faction: 'qun', tier: 'S', troop: 4, row: ['tactic'], power: 8, immune: true, ability: { key: 'morale', val: 1.5 }, bond: [], years: [190, 192] });
// 군웅 S급 확대: A급 4명 승급(영웅 면역·전력 지정)
const PROMOTE = { 공손찬: 8, 화웅: 9, 고순: 8, 진궁: 8 };
for (const c of cards) if (c.faction === 'qun' && PROMOTE[c.name]) Object.assign(c, { tier: 'S', immune: true, power: PROMOTE[c.name] });
// 12/17 장수 정리(JIN 요청): ①출처 미확인 인물 ②낮은 등급(B) 과다 → 진영별 B급 5~6장만 남김. id는 그대로 유지(되돌리려면 CUT에서 이름 삭제)
const CUT = [
  '조무', '사찬', // 출처 미확인(주창·올돌골·타사대왕·축융은 연의 핵심 인물이라 JIN 요청으로 유지)
  '호열', '위관', '전속', '제갈서', '채모', '등충', '하후무', '조상', '이통', // 위 B
  '진도', '마충', '진식', '미방', '장익', '장억', '곽준', '부융', '풍습', '장남', '동윤', // 촉 B
  '육적', '고옹', '전종', '손환', // 오 B
  '고간', '장보', '장량', '곽도', '도겸', '유장', '공손도', // 군웅 B
];
for (let i = cards.length - 1; i >= 0; i--) if (CUT.includes(cards[i].name)) cards.splice(i, 1);
// 결속: 빠진 인물을 제외하고, 남은 인원이 k명 미만이면 k를 낮추거나(2명 이상) 삭제
const bondsOut = [];
for (const z of hsyn) {
  const who = z.who.filter(n => !CUT.includes(n)), k = Math.min(z.k || z.who.length, who.length);
  if (k >= 2) bondsOut.push({ ...z, who, k });
}
// 12/17 JIN 요청: 반동탁 연합은 구성이 어려워(조조·유비 등 타 진영 포함) 군웅 3인(원소·원술·공손찬)이 필드에 있으면 +2
for (const z of bondsOut) if (z.n === '반동탁 연합') { z.who = ['원소', '원술', '공손찬']; z.k = 3; z.bonusFix = 2; }
for (const c of cards) c.bond = bondsOut.filter(z => z.who.includes(c.name)).map(z => z.n);
// S급 고유 스킬(S급 전원). 설명은 ui/play.src.html SKKO 참고
const SKILL = { 관우: 'yi', 유비: 'inden', 장비: 'roar', 조운: 'changban', 제갈량: 'palgin', 공손찬: 'baima', 화웅: 'huaxiong', 고순: 'xianzhen', 진궁: 'chen', 안량: 'twin', 문추: 'twin', 마초: 'first', 등애: 'yinping', 태사자: 'arrow', 감녕: 'night', 장료: 'hefei', 여몽: 'baiyi', 하후돈: 'berserk', 허저: 'ward', 손견: 'tiger', 손책: 'duel', 손권: 'prom', 육손: 'fireriver', 노숙: 'supply', 강유: 'recall', 하후연: 'swift', 황충: 'dingjun', 원소: 'ally', 방통: 'fengchu', 순욱: 'seal', 위연: 'ambush', 조조: 'tianxia', 곽가: 'sinsan', 사마의: 'hubal', 가후: 'dokssa', 주유: 'fireloop', 황개: 'goyuk', 여포: 'bijang', 동탁: 'pogjeong', 초선: 'igan', 맹획: 'mangwik', 장각: 'taiping' };
for (const c of cards) if (SKILL[c.name] && c.tier === 'S') c.sk = SKILL[c.name];
const MERC = ['이각', '곽사', '순우경', '포신'];
for (const c of cards) {
  const kw = [];
  if (c.faction === 'wei') { if (c.row.includes('tactic')) kw.push('mojak'); }
  if (c.faction === 'shu' && c.bond.length) { if (c.tier !== 'S') kw.push('uihyeongje'); }
  if (c.name === '여포') kw.push('baesin');
  if (MERC.includes(c.name)) kw.push('yongbyeong');
  c.kw = kw;
}
// 성장·손패 간섭 키워드(12/17 고증 정비: 전력 순위가 아니라 사적·연의 일화에 맞춰 장수별 지정). 부여 시 전력 -1. 설명은 ui/play.src.html KWKO 참고
const GMAP = {
  // 위: 방덕 관을 싣고 출전(불사)·조인 번성 수성(대기만성)·조창 젊은 맹장(성장)·서서 팔문금쇄진 파훼(파기)·정욱 십면매복(교체)·순유 책사 첩보(정찰)·종회 대군 지휘(눈덩이)
  방덕: 'bulsa', 조인: 'manseong', 조창: 'seongjang', 서서: 'pagi', 정욱: 'gyoche', 순유: 'jeongchal', 종회: 'nundeongi',
  // 촉: 관흥 젊은 장수(성장)·엄안 노익장(대기만성)·요화 끝까지 생존(불사)·손건 사자·첩보(정찰)·법정 한중 전략(눈덩이)·마속 가정 오판(교체)·마량 책사(파기)
  관흥: 'seongjang', 엄안: 'manseong', 요화: 'bulsa', 손건: 'jeongchal', 법정: 'nundeongi', 마속: 'gyoche', 마량: 'pagi',
  // 오: 주환 젊은 명장(성장)·정보 노장(대기만성)·주태 열두 상처(불사)·능통 소요진(눈덩이)·감택 사항서(정찰)·서성(파기)·제갈근 외교(교체)
  주환: 'seongjang', 정보: 'manseong', 주태: 'bulsa', 능통: 'nundeongi', 감택: 'jeongchal', 서성: 'pagi', 제갈근: 'gyoche',
  // 군웅: 장수 끈질긴 재기(불사)·허유 배반(교체)·한수 이간(파기)·원술 세력 불리기(눈덩이)·저수 점성·첩보(정찰)·노식 노장(대기만성)·황보숭 황건 토벌(성장)
  장수: 'bulsa', 허유: 'gyoche', 한수: 'pagi', 원술: 'nundeongi', 저수: 'jeongchal', 노식: 'manseong', 황보숭: 'seongjang',
};
for (const c of cards) if (GMAP[c.name] && c.tier !== 'S') { c.kw.push(GMAP[c.name]); c.power = Math.max(2, c.power - 1); }
for (const c of cards) c.power = Math.max(2, c.power); // 전력 하한 2: 진영 보정·성장 카드 감점이 겹쳐 1이 되지 않게
// 12/17 JIN 요청: 위 A급 명장 상향(진영 보정·성장 감점이 겹쳐 지나치게 낮았음)
const FIXP = { 전위: 5, 장합: 5, 서황: 5, 조창: 6, 마대: 6, 주치: 6, 국의: 7, 곽회: 4, 만총: 4, 문빙: 4 };
for (const c of cards) if (FIXP[c.name]) c.power = FIXP[c.name];
// 12/26 JIN 요청: 문관 차림 보병 5명을 그림에 맞는 병종으로(전력은 그대로)
const RETROOP = { 미축: [6, 'ranged'], 제갈각: [6, 'ranged'], 보즐: [6, 'ranged'], 곽회: [6, 'ranged'], 육손: [4, 'tactic'],
  // 12/28 JIN 요청: 6명을 모을 수 없던 병종 채우기(전력은 그대로)
  서황: [2, 'front'], 강유: [5, 'front'], 화웅: [2, 'front'], 올돌골: [2, 'front'],
  왕평: [3, 'front'], 황권: [3, 'front'], 이각: [2, 'front'], 곽사: [2, 'front'] }; // 새 그림과 함께 반영
for (const c of cards) if (RETROOP[c.name]) { c.troop = RETROOP[c.name][0]; c.row = [RETROOP[c.name][1]]; }
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/cards.json', JSON.stringify(cards, null, 1));
fs.writeFileSync('data/bonds.json', JSON.stringify(bondsOut.map(z => ({ name: z.n, who: z.who, k: z.k || z.who.length, bonus: z.bonusFix ?? Math.max(1, Math.round(((z.atk || 0) + (z.hp || 0)) * 10)), flavor: z.h })), null, 1));
const c = {}; cards.forEach(x => c[x.faction + x.tier] = (c[x.faction + x.tier] || 0) + 1);
console.log(cards.length, 'cards,', hsyn.length, 'bonds', c);

// 사건 상성 12종. 매치업마다 양측 1개씩. 낼 때 조건 충족 시 라운드당 1회 발동.
// gain: 사건 발동 시 아군 합계 보너스(매치업 균형용). when(card,row) → 조건, hit: 대상 열·선정 방식·수치 (stay: 잔류 무효)
const A = c => c.tier === 'A' || c.tier === 'S';
export const EVENTS = [
  { id: 'gaejeong', gain: 2, name: '가정 전투', owner: 'wei', vs: 'shu', when: (c, r) => r === 'ranged', hit: { row: 'ranged', pick: 'max', n: 2 } },
  { id: 'jeonggunsan', gain: 1.5, name: '정군산', owner: 'shu', vs: 'wei', when: c => A(c), hit: { row: 'tactic', pick: 'min', n: 2 } },
  { id: 'hapi', gain: 2.5, name: '합비 방어전', owner: 'wei', vs: 'wu', when: (c, r) => r === 'front', hit: { row: 'front', pick: 'max', n: 2 } },
  { id: 'chibi', gain: 3, name: '적벽대전', owner: 'wu', vs: 'wei', when: (c, r) => r === 'tactic', hit: { row: 'tactic', pick: 'all', n: 1 } },
  { id: 'gwando', gain: 0, name: '관도대전', owner: 'wei', vs: 'qun', when: (c, r) => r === 'tactic', hit: { row: 'any', pick: 'max', n: 2 } },
  { id: 'baekma', gain: 3, name: '백마·연진', owner: 'qun', vs: 'wei', when: c => c.tier === 'S', hit: { row: 'front', pick: 'max', n: 2 } },
  { id: 'yeongneung', gain: 0, name: '이릉대전', owner: 'wu', vs: 'shu', when: (c, r) => r === 'ranged', hit: { row: 'ranged', pick: 'max', n: 2 } },
  { id: 'dandobuhoe', gain: 2, name: '단도부회', owner: 'shu', vs: 'wu', when: c => c.tier === 'S', hit: { row: 'front', pick: 'min', n: 2 } },
  { id: 'namman', name: '남만 정벌', owner: 'shu', vs: 'qun', when: (c, r) => r === 'ranged' && c.tier === 'S', hit: { stay: true } },
  { id: 'dokcheon', gain: 4, name: '독천·밀림', owner: 'qun', vs: 'shu', when: (c, r) => r === 'front', hit: { row: 'ranged', pick: 'min', n: 2 } },
  { id: 'gangdong', gain: 1.5, name: '강동 평정', owner: 'wu', vs: 'qun', when: (c, r) => r === 'front', hit: { row: 'front', pick: 'max', n: 2 } },
  { id: 'nakyang', gain: 3, name: '낙양 약탈', owner: 'qun', vs: 'wu', when: (c, r) => r === 'tactic', hit: { row: 'ranged', pick: 'min', n: 2 } },
];

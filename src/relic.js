// 보물(연승 모드): 이번 런 동안 가는 효과. 여기는 정의만 있고 발동은 engine.js의 relicOn 한 곳에서 처리한다.
//   when 때: play 장수 배치 | weather 날씨 부름 | kill 적 파괴 | lost 내 장수 파괴됨 | round 라운드 시작 | always 늘(전력·합계 계산에 바로 들어감)
//   do 효과: bonus 합계 +n | strike 맞은편 적 -n | back 손패로 | draw n장(손패가 max장 이하일 때),  troop 이 병종일 때만,  round 라운드당 한도(한 행동에는 언제나 1번)
//   like: 어울리는 장수 고르기(영입 화면 표시와 봇의 판단용)
const ATK_SK = ['huaxiong', 'arrow', 'night', 'duel', 'fireriver', 'ambush', 'goyuk', 'fireloop', 'taiping', 'pogjeong'];
export const RELICS = {
  jeokto: { name: '적토마', text: '기병을 놓으면 맞은편 적 1명 전력 -2', when: 'play', troop: 1, do: 'strike', n: 2, like: c => c.troop === 1 },
  jegal: { name: '제갈연노 도면', text: '연노병이 같은 줄의 다른 연노병 1명마다 +2 (원래 +1)', when: 'always', k: 2, like: c => c.troop === 4 },
  byeongbu: { name: '병부', text: '같은 줄에 병사가 3명이면 각각 전력 +2', when: 'always', min: 3, n: 2, like: c => !!c.soldier },
  eonwol: { name: '청룡언월도', text: '내 행동으로 적 장수를 파괴하면 이번 라운드 합계 +3', when: 'kill', do: 'bonus', n: 3, like: c => c.tier === 'S' ? ATK_SK.includes(c.sk) : c.tier === 'A' && ['vanguard', 'firestrike', 'breakthrough'].includes(c.ability?.key) },
  baekuseon: { name: '백우선', text: '덱에 날씨 카드 1장을 더하고, 내가 날씨를 부르면 이번 라운드 합계 +3', when: 'weather', do: 'bonus', n: 3, cards: 1, like: c => ['fireloop', 'taiping'].includes(c.sk) },
  oksae: { name: '전국옥새', text: '켜진 인연 하나마다 합계 +2', when: 'always', n: 2, like: c => !!c.bond?.length },
  hwata: { name: '화타의 약상자', text: '라운드마다 처음 파괴된 내 장수가 손패로 돌아와요', when: 'lost', do: 'back', round: 1, like: () => false },
  mokwoo: { name: '목우유마', text: '라운드를 시작할 때 손패가 3장 이하면 2장을 더 뽑아요', when: 'round', do: 'draw', n: 2, max: 3, like: () => false },
};

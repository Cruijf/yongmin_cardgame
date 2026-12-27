// 보물(연승 모드): 이번 런 동안 가는 효과. 여기는 정의만 있고 발동은 engine.js의 relicOn 한 곳에서 처리한다.
//   when 때: play 장수 배치 | weather 날씨 부름 | kill 적 파괴 | lost 내 장수 파괴됨 | hurt 적의 공격을 받음 | skill 내 공격 스킬이 피해를 줌 | pass 패스 | leader 지도자 능력 사용 | round 라운드 시작 | always 늘(전력·합계 계산에 바로 들어감)
//   do 효과: bonus 합계 +n(also: 카드도 뽑음, hand: 남은 손패 1장마다 n·최대 max) | strike 맞은편 적 -n | chain 쓰러진 적의 옆칸 적 -n | sharp 그 스킬의 피해 +n | back 손패로 | draw n장(손패가 max장 이하일 때) | mate 인연 동료를 덱에서 | again 지도자 능력을 한 번 더
//   조건: troop 이 병종일 때만, kw 이 능력을 가진 장수일 때만, corps 군단이 켜졌을 때만, behind 지난 라운드를 졌을 때만, round 라운드당 한도(한 행동에는 언제나 1번), once 한 판에 한 번
//   fac: 나라 보물(그 나라로 1막·2막 보스를 이겼을 때만 나옴), no: 이 지도자에게는 나오지 않음
//   투항 장수·포로·용병은 병종·인연처럼 모든 보물에서 세지 않는다
const ATK_SK = ['huaxiong', 'arrow', 'night', 'duel', 'fireriver', 'ambush', 'goyuk', 'fireloop', 'taiping', 'pogjeong', 'bijang'];
const DMG_SK = ['huaxiong', 'night', 'fireriver', 'ambush', 'goyuk'];
export const RELICS = {
  jeokto: { name: '적토마', text: '기병을 놓으면 맞은편 적 1명 전력 -4', when: 'play', troop: 1, do: 'strike', n: 4, like: c => c.troop === 1 },
  jegal: { name: '제갈연노 도면', text: '연노병이 같은 줄의 다른 연노병·궁병 1명마다 전력 +3 (S급은 오르지 않아요)', when: 'always', k: 3, bow: true, like: c => c.troop === 4 || c.troop === 6 },
  byeongbu: { name: '병부', text: '같은 줄에 병사가 3명 이상이면 각각 전력 +2', when: 'always', min: 3, n: 2, like: c => !!c.soldier },
  eonwol: { name: '청룡언월도', text: '내 행동으로 적 장수를 파괴하면 이번 라운드 합계 +6', when: 'kill', do: 'bonus', n: 6, like: c => c.tier === 'S' ? ATK_SK.includes(c.sk) : c.tier === 'A' && ['vanguard', 'firestrike', 'breakthrough'].includes(c.ability?.key) },
  baekuseon: { name: '백우선', text: '내가 날씨를 부르면 이번 라운드 합계 +10', when: 'weather', do: 'bonus', n: 10, like: c => ['fireloop', 'taiping'].includes(c.sk) },
  oksae: { name: '전국옥새', text: '동료 인연이 2명만 모여도 켜지고, 켜진 인연 하나마다 합계 +3', when: 'always', n: 3, need: 2, like: c => !!c.bond?.length },
  hwata: { name: '화타의 약상자', text: '라운드마다 처음 파괴된 내 장수가 손패로 돌아와요', when: 'lost', do: 'back', round: 1, like: () => false },
  uicheon: { name: '의천검', text: '내 필드의 검병 1명마다 합계 +2', when: 'always', n: 2, like: c => c.troop === 3 },
  jangpal: { name: '장팔사모', text: '전열의 창병·극병 전력 +2', when: 'always', n: 2, like: c => c.troop === 5 || c.troop === 2 },
  manseok: { name: '만석궁', text: '후열 3칸이 모두 궁병·연노병이면 합계 +12', when: 'always', n: 12, like: c => (c.troop === 4 || c.troop === 6) && (!c.row || c.row.some(r => r !== 'front')) },
  bangcheon: { name: '방천화극', text: '내 필드에 S급이 1명뿐이면 그 장수 전력 +6', when: 'always', n: 6, like: () => false },
  byeongbeop: { name: '병법서', text: '4칸 이상 진형이 켜져 있으면 합계 +6', when: 'always', n: 6, need: 4, like: () => false },
  dongjak: { name: '동작대 기와', text: '라운드를 이기지 못하면 다음 라운드 합계 +5', when: 'round', behind: true, do: 'bonus', n: 5, like: () => false },
  chilseong: { name: '칠성보도', text: '라운드마다 첫 공격 스킬의 피해 +4', when: 'skill', round: 1, do: 'sharp', n: 4, like: c => c.tier === 'S' ? DMG_SK.includes(c.sk) : c.tier === 'A' && ['vanguard', 'firestrike'].includes(c.ability?.key) },
  swaesaseul: { name: '연환 쇠사슬', text: '적을 파괴하면 옆칸의 가장 강한 적 1명 전력 -5', when: 'kill', do: 'chain', n: 5, like: c => RELICS.eonwol.like(c) },
  chaejjik: { name: '고육 채찍', text: '적의 공격을 받을 때마다 합계 +2', when: 'hurt', do: 'bonus', n: 2, like: () => false },
  dunjeon: { name: '둔전 장부', text: '패스할 때 남은 손패 1장마다 합계 +2 (최대 +8)', when: 'pass', do: 'bonus', n: 2, hand: true, max: 8, like: () => false },
  suljan: { name: '도원의 술잔', text: '한 판에 한 번, 인연 장수를 놓으면 동료 1장을 덱에서 가져와요', when: 'play', once: true, do: 'mate', like: c => !!c.bond?.length },
  geumnang: { name: '금낭', text: '지도자 능력을 한 판에 2번 쓸 수 있어요', when: 'leader', do: 'again', no: ['wu_sunquan'], like: () => false },
  guseok: { name: '구석', text: '군단 전력 +3이 +4로', fac: 'wei', when: 'always', n: 1, like: () => false },
  maengdeok: { name: '맹덕신서', text: '라운드마다 처음 군단을 켜면 1장을 뽑아요', fac: 'wei', when: 'play', corps: true, round: 1, do: 'draw', n: 1, like: () => false },
  chulsa: { name: '출사표', text: '인덕이 손패 7장 이하에도 켜져요 (원래 3장)', fac: 'shu', when: 'always', deok: 7, like: () => false },
  ssanggo: { name: '쌍고검', text: '의형제 능력을 가진 장수를 놓을 때마다 합계 +4', fac: 'shu', when: 'play', kw: 'uihyeongje', do: 'bonus', n: 4, like: c => !!c.kw?.includes('uihyeongje') },
  nuseon: { name: '누선', text: '수전 전력 +1이 +3으로', fac: 'wu', when: 'always', n: 2, like: () => false },
  gojeong: { name: '고정도', text: '인연이 켜진 장수 전력 +3', fac: 'wu', when: 'always', n: 3, like: c => !!c.bond?.length },
  anjang: { name: '서량 안장', text: '경기병 전력 +2가 +3으로', fac: 'qun', when: 'always', n: 1, like: c => c.troop === 1 },
  kkitbal: { name: '할거의 깃발', text: '라운드가 끝나도 남는 장수가 1명에서 2명으로', fac: 'qun', when: 'always', stay: 2, like: () => false },
  mokwoo: { name: '목우유마', text: '라운드를 시작할 때 손패가 3장 이하면 1장을 더 뽑아요', when: 'round', do: 'draw', n: 1, max: 3, like: () => false },
};
/** 나라 f·지도자 leader가 얻을 수 있는 보물 id. nation: true 나라 보물만, false 일반 보물만 */
export const relicPool = (f, leader, nation) => Object.keys(RELICS).filter(k => { const X = RELICS[k]; return (nation ? X.fac === f : !X.fac) && !X.no?.includes(leader); });

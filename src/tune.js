// 밸런스 수치 모음: 병종 효과와 진영 특성 조건. 시뮬(tools/sim.mjs)이 CFG.tune으로 덮어써서 실험한다.
export const TUNE = {
  bond: { 3: 12, 4: 14, 5: 16, 6: 18, 8: 20 },  // 결속 배율(÷10): 진형 칸 수별. 3칸 ×1.2, 4칸 ×1.4, 5칸 ×1.6, 6칸(병종 특수 진형) ×1.8, 8칸 ×2
  sword: { per: 1, max: 2 },            // 검병 방어: 같은 줄 아군 보병 1명당 +per (최대 max)
  smash: { on: true, wx: 5 },           // 파괴: 피해가 보이는 전력 이상이면 파괴. wx 줄 날씨는 원래 전력이 wx 이하인 가장 약한 1명을 파괴
  hero: { atk: true, wx: 5 },           // 영웅(S급, 진형 모드): atk 공격 피해를 받음, wx 줄 날씨가 내리는 동안 전력 -wx (0이면 영향 없음). 파괴·탈취는 되지 않음
  halberd: { front: 1 },                // 극병 선봉: 전열에 서면 +front (진형 모드)
  bow: { cover: 1 },                    // 궁병 엄호: 바로 앞칸에 아군이 있으면 +cover (진형 모드)
  repeater: { per: 1, max: 2 },         // 연노병 연발: 같은 줄의 다른 연노병 1명당 +per (최대 max, 진형 모드)
  spear: { perCav: 2, max: 4, hit: 2 }, // 창병 카운터: 상대 기병 1기당 +perCav (최대 max), 낼 때 상대 기병 1기 -hit
  redraw: { win: 1, lose: 2, max: 10 }, // 라운드 시작 지급: 이긴 쪽 win장, 진 쪽(무승부는 둘 다) lose장. 손패가 max장이면 더 받지 않음
  crossbow: { dmg: 3 },                 // 연노병 저격: 상대 최강 1기 -dmg
  archer: { col: 1 },                   // 궁병 광역: 상대 같은 세로줄 전체 -col
  tempo: 3,                             // 선공 보정: 1라운드 합계
  wei: { corps: 3 },                    // 위 군단: 같은 줄 위나라 장수 3명 이상이면 +corps
  wu: { bond: 1, navy: 1, navyMin: 2 }, // 오: 인연 보너스 +bond, 수전(후열에 navyMin명 이상이면 +navy)
  qun: { cav: 2, aid: 0 },              // 군웅: 경기병(기병 +cav), 라운드마다 합계 보너스 (할거 보정)
  // S급 고유 스킬: 인연이 적거나 모으기 어려워 가치가 낮은 장수는 스킬로 보완한다(12/27 JIN)
  sk: {
    twin: { solo: 2, pair: 4 },         // 안량·문추 쌍웅: 혼자 +solo, 함께 +pair
    xianzhen: { solo: 3, lubu: 5 },     // 고순 함진영: 평소 +solo, 여포가 있으면 +lubu
    baima: { per: 2, max: 6 },          // 공손찬 백마의종: 내 필드 기병 1장당 +per (자신 포함)
    huaxiong: 5,                        // 화웅의 칼: 상대 전열 1장 -
    first: 6,                           // 마초 기선: 내 필드 장수가 상대보다 많지 않으면 +
    ambush: 4,                          // 위연 자오곡 기책: 상대 중·후열 1장 -
    yinping: { n: 2, up: 6 },           // 등애 음평 우회: 상대 중열이 n장 이하면 +up
    roar: 3,                            // 장비 호통: 상대 차례를 넘기고 자신 +
    goyuk: 2,                           // 황개 고육지계: 상대를 때리는 대신 자신 -
    swift: 3,                           // 하후연 신속: 상대 차례를 넘기고 자신 +
    supply: 5,                          // 노숙 군량 지원: 합계 +
  },
  shu: { deokK: 3, jgMin: 2, broTop: 6 } // 촉: 인덕(손패 deokK장 이하일 때 드로우), 제갈연노(같은 줄 연노 jgMin장 이상), 의형제(덱 위 broTop장에서 탐색)
};

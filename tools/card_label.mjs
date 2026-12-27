// 카드 그림 오른쪽 아래(정보 띠)에 새기는 능력 이름. 규칙(src/engine.js skillParts)과 같게 유지한다.
// S급은 일반 발동 능력 대신 고유 스킬을 쓰고, B급은 발동 능력이 없다.
const ABIL = { ironwall: '면역', vanguard: '선제공격', desperate: '역전', morale: '응원', firestrike: '화공', breakthrough: '결정타' };
const ACTIVE = ['vanguard', 'desperate', 'firestrike', 'breakthrough'];
/** 고유 스킬 이름(ui/play.src.html SKKO와 같은 이름, 띠에 들어가도록 띄어쓰기와 '의'만 줄임) */
export const SK_LABEL = { yi: '의리', roar: '호통', changban: '장판파', palgin: '팔진도', hubal: '후발제인', dokssa: '독사', fireloop: '적벽화공', goyuk: '고육지계', bijang: '무쌍일기토', pogjeong: '폭정', mangwik: '칠종칠금', huaxiong: '화웅의칼', twin: '쌍웅', first: '기선', yinping: '음평우회', arrow: '신사', night: '백기야습', hefei: '합비방어', baiyi: '백의도강', berserk: '광기', ward: '엄호', tiger: '강동호랑이', duel: '일기토', fireriver: '이릉화공', recall: '북벌', swift: '신속', dingjun: '노장일격', ambush: '자오곡기책', taiping: '태평요술' };
/** { text, icon }: icon은 일반 능력 그림 키, 없으면 null */
export function cardLabel(c) {
  const k = c.ability?.key;
  if (!k) return { text: '병사', icon: null };
  if (!ACTIVE.includes(k) || c.tier === 'A') return { text: ABIL[k], icon: k };
  if (c.tier !== 'S') return { text: '', icon: null };
  if (!SK_LABEL[c.sk]) throw new Error(`${c.name}: 스킬 ${c.sk}의 카드 표시 이름이 없음`);
  return { text: SK_LABEL[c.sk], icon: null };
}

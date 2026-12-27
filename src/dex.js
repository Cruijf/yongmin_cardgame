// 도감 기록: 만난 장수(내 카드로 가졌거나 적으로 만남)와 얻은 보물. 저장 이름은 jjg_dex(ui/play.src.html의 DEX)
export const dexBlank = () => ({ v: 1, c: {}, r: {} }); // c: {장수 카드 id: 1}, r: {보물 id: 1}
export function dexParse(text) { try { const o = JSON.parse(text); return o?.v === 1 && o.c && o.r ? { v: 1, c: { ...o.c }, r: { ...o.r } } : dexBlank(); } catch { return dexBlank(); } }
/** 기록 추가. 새로 적힌 것이 있으면 true */
export function dexAdd(dex, { cards = [], relics = [] }) {
  let n = 0; for (const [k, ids] of [['c', cards], ['r', relics]]) for (const id of ids) if (id && !dex[k][id]) { dex[k][id] = 1; n++; } return n > 0;
}
/** 기록이 생기기 전의 저장에서 되살림(여러 번 불러도 같음). save: 보관함, runs: 연승 저장, D: { cards, leaders, scenarios, nations } */
export function dexRestore(dex, save, runs, D) {
  const ids = new Set(D.cards.map(c => c.id)), byName = n => D.cards.find(c => c.name === n)?.id, face = id => { const l = D.leaders.find(x => x.id === id); return l && (D.cards.find(c => c.name === l.name && c.faction === l.faction)?.id || byName(l.name)); };
  const cards = [...Object.keys(save?.own || {}), ...Object.keys(save?.leaders || {}).map(face)], relics = [];
  for (const s of D.scenarios) if ((save?.scn?.[s.nation]?.cleared || 0) >= s.step) cards.push(face(s.leader), face(s.enemy.leader), ...[...(s.ally.must || []), ...(s.ally.support || []), ...s.enemy.cards].map(byName));
  for (const R of [...(runs?.hist || []), runs?.run].filter(Boolean)) {
    relics.push(...(R.relics || [])); cards.push(face(R.leader), ...(R.deck || []));
    for (const l of R.log || []) { if (l.id && l.t === 'recruit') cards.push(l.id); if (l.t === 'relic') relics.push(l.id); if (l.t === 'fight' && l.boss) cards.push(face(D.nations[l.f]?.lord)); }
  }
  return dexAdd(dex, { cards: cards.filter(id => ids.has(id)), relics });
}

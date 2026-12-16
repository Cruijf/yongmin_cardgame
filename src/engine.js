// 규칙 엔진: UI 없는 순수 로직. 덱·생명은 외부 입력(런 모드 대비). 상태는 JSON 직렬화 가능.
export const ROWS = ['front', 'ranged', 'tactic'];
export const HAND = 10, MULLIGAN = 2, LIVES = 2;

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const inst = (c, uid) => ({ uid, card: c, power: c.power, row: null });

/** setup: { decks:[cards[],cards[]], bonds, seed, lives } */
export function newGame({ decks, bonds = [], seed = 1, lives = LIVES }) {
  const r = rng(seed), uid = { n: 0 };
  const players = decks.map(d => {
    const deck = shuffle(d.map(c => inst(c, ++uid.n)), r);
    return { deck, hand: deck.splice(0, HAND), grave: [], board: { front: [], ranged: [], tactic: [] }, lives, passed: false, mulligans: MULLIGAN };
  });
  const s = { players, bonds, round: 1, turn: r() < .5 ? 0 : 1, phase: 'play', winner: null, log: [], rngSeed: Math.floor(r() * 2 ** 31), history: [] };
  s.first = s.turn;
  return s;
}

/** 멀리건: 손패 1장을 덱 아래로 보내고 새로 1장 드로우 */
export function mulligan(s, p, uid) {
  const P = s.players[p];
  if (s.round !== 1 || P.mulligans <= 0) throw new Error('멀리건 불가');
  const i = P.hand.findIndex(u => u.uid === uid); if (i < 0) throw new Error('손패에 없음');
  P.deck.push(...P.hand.splice(i, 1)); P.hand.push(P.deck.shift()); P.mulligans--;
  return s;
}

const units = P => ROWS.flatMap(r => P.board[r]);
const bondBonus = (s, P, u) => {
  let b = 0;
  for (const z of s.bonds) if (u.card.bond.includes(z.name) && units(P).filter(x => z.who.includes(x.card.name)).length >= z.k) b += z.bonus;
  return b;
};
export function unitPower(s, p, u) {
  const P = s.players[p];
  if (u.card.immune) return u.power + bondBonus(s, P, u);
  const morale = P.board[u.row].filter(x => x !== u && x.card.ability.key === 'morale').length;
  return Math.max(1, u.power + morale + bondBonus(s, P, u));
}
export const rowScore = (s, p, row) => s.players[p].board[row].reduce((a, u) => a + unitPower(s, p, u), 0);
export const score = (s, p) => ROWS.reduce((a, r) => a + rowScore(s, p, r), 0);

const weakest = (P, row) => P.board[row].filter(u => !u.card.immune).sort((a, b) => a.power - b.power)[0];
const strongest = (P, row) => P.board[row].filter(u => !u.card.immune).sort((a, b) => b.power - a.power)[0];
const kill = (P, u) => { P.board[u.row] = P.board[u.row].filter(x => x !== u); P.grave.push(u); };

export function legalMoves(s, p) {
  if (s.phase !== 'play' || s.turn !== p) return [];
  const m = [{ type: 'pass' }];
  for (const u of s.players[p].hand) for (const row of u.card.row) m.push({ type: 'play', uid: u.uid, row });
  return m;
}

export function apply(s, p, mv) {
  if (s.phase !== 'play' || s.turn !== p) throw new Error('차례가 아님');
  const P = s.players[p], O = s.players[1 - p];
  if (mv.type === 'pass') P.passed = true;
  else {
    const i = P.hand.findIndex(u => u.uid === mv.uid); if (i < 0) throw new Error('손패에 없음');
    const u = P.hand[i]; if (!u.card.row.includes(mv.row)) throw new Error('배치 불가 열');
    P.hand.splice(i, 1); u.row = mv.row;
    const behind = score(s, p) < score(s, 1 - p); // 낼 때 기준으로 뒤질 때
    P.board[mv.row].push(u);
    const { key, val } = u.card.ability, n = Math.ceil(val);
    if (key === 'desperate' && behind) u.power += n;
    if (key === 'vanguard') { const t = weakest(O, mv.row === 'tactic' ? 'front' : mv.row); if (t) t.power = Math.max(1, t.power - Math.floor(val)); }
    if (key === 'firestrike') { const r = mv.row === 'tactic' ? 'front' : mv.row; O.board[r].forEach(t => { if (!t.card.immune) t.power = Math.max(1, t.power - 1); }); }
    if (key === 'breakthrough') { const r = mv.row === 'tactic' ? 'front' : mv.row; if (rowScore(s, 1 - p, r) >= 10) { const t = strongest(O, r); if (t) kill(O, t); } }
  }
  if (s.players.every(x => x.passed)) return endRound(s);
  // 다음 차례: 상대가 패스했으면 계속 내 차례
  s.turn = O.passed ? p : 1 - p;
  if (P.hand.length === 0 && !P.passed) P.passed = true, s.turn = O.passed ? p : 1 - p;
  if (s.players.every(x => x.passed)) return endRound(s);
  return s;
}

function endRound(s) {
  const a = score(s, 0), b = score(s, 1);
  const w = a > b ? 0 : b > a ? 1 : -1;
  s.history.push({ round: s.round, scores: [a, b], winner: w });
  if (w !== 0) s.players[0].lives--;
  if (w !== 1) s.players[1].lives--;
  for (const P of s.players) { for (const r of ROWS) { P.grave.push(...P.board[r]); P.board[r] = []; } P.passed = false; }
  const dead = s.players.map(P => P.lives <= 0);
  if (dead[0] || dead[1]) { s.phase = 'over'; s.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0; return s; }
  s.round++; s.turn = w >= 0 ? w : s.first; // 승자가 선공
  return s;
}

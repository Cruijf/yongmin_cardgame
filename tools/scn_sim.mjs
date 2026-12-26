// 시나리오 난이도 점검: node tools/scn_sim.mjs [판수=40]  (env SEARCH=1 이면 적이 단계별 탐색 AI 사용, ONLY=wei_04 처럼 특정 전투만)
// 내 보관함 두 경우로 클리어율을 잰다: all = 모든 장수 보유, starter = 그 국가 초기팩만
import fs from 'fs';
import { newGame, apply, score } from '../src/engine.js';
import { starterKit } from '../src/deck.js';
import { chooseMove, chooseMoveSearch } from '../src/ai.js';
import { scnSetup, scnResult, SCN_AI } from '../src/scenario.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), soldiers = J('soldiers.json'), weather = J('weather.json'), leaders = J('leaders.json'), bonds = J('bonds.json'), S = J('scenarios.json');
const N = +process.argv[2] || 40, SEARCH = !!process.env.SEARCH, ONLY = process.env.ONLY?.split(',');
// 방어전의 내 쪽: 기본 AI는 뒤지면 라운드를 포기해 점수차 한도를 넘기므로, 상대가 패스했으면 한도 안에서 멈추고, 아니면 안전해질 때까지 계속 낸다
const holdMove = s => {
  const lead = score(s, 0) - score(s, 1), m = chooseMove(s, 0); if (s.players[1].passed && lead >= -s.scn.hold) return { type: 'pass' };
  if (m.type !== 'pass' || !s.players[1].passed && lead + s.scn.hold >= 4 * s.players[1].hand.length) return m; // 남은 적 손패(장당 약 4점)로도 한도를 못 넘길 때만 먼저 패스
  const c = structuredClone(s); c.players[0].lives = 1; return chooseMove(c, 0);
};
const rows = [];
for (const sc of S) {
  if (ONLY && !ONLY.includes(sc.id)) continue;
  const row = { id: sc.id, title: sc.title };
  for (const [k, owned] of [['all', cards], ['starter', starterKit(cards, sc.nation)]]) {
    let c = 0;
    for (let i = 0; i < N; i++) {
      const s = newGame(scnSetup(sc, { owned, cards, soldiers, weather, leaders, bonds }, i * 97 + 13)); s.auto = [true, true];
      const lv = SCN_AI[sc.enemy.ai] || SCN_AI[0];
      let g = 0; while (s.phase !== 'over' && g++ < 600) { if (s.phase === 'reward') break; const p = s.turn; apply(s, p, p === 1 && SEARCH && lv[0] ? chooseMoveSearch(s, 1, { rollouts: lv[0], top: lv[1] }) : p === 0 && s.scn?.hold != null ? holdMove(s) : chooseMove(s, p)); }
      if (scnResult(sc, s).clear) c++;
    }
    row[k] = +(c / N).toFixed(2);
  }
  rows.push(row); console.log(JSON.stringify(row));
}

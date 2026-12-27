// 난이도 시험 기록(깃허브 이슈 본문)을 표로. 사용: gh api 'repos/Cruijf/yongmin_cardgame/issues?creator=Cruijf&state=all&per_page=100' | node tools/lab_read.mjs
// 줄 형식(ui/lab/lab.js lineOf): 승패~소감~라운드 점수~종류(o 한 판 | r 연승 | t 글)~아래 KEYS 차례의 값
import fs from 'fs';
const KEYS = { o: 'f l n el lv hero s cut up relic q ef eld cap pow hc ai boss seed', r: 'f l n kind deck power relic wins losses ef dcap pow hc ai food drill asc seed' };
export function labParse(body) {
  const m = /```\s*lab1 (\S+)\s*\n([\s\S]*?)```/.exec(body.replace(/\r/g, '')); if (!m) return [];
  return m[2].trim().split('\n').map(l => { const [w, feel, sc, t, ...v] = l.split('~'); if (t === 't') return { ver: m[1], w, feel: +feel, sc, t, tx: v.join('~') };
    return { ver: m[1], w, feel: +feel, sc: sc.replace(/-(?=\d+(_|$))/g, ':').replace(/_/g, ' '), t, ...Object.fromEntries(KEYS[t].split(' ').map((k, i) => [k, /^-?\d+$/.test(v[i]) ? +v[i] : v[i]])) }; });
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (const i of JSON.parse(fs.readFileSync(0, 'utf8')).reverse()) { const a = i.pull_request ? [] : labParse(i.body || ''); if (a.length) { console.log(`#${i.number} ${i.title} (${i.state})`); a.forEach(x => console.log(' ', JSON.stringify(x))); } }
}

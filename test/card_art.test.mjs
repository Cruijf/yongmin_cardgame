import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { cardLabel, SK_LABEL } from '../tools/card_label.mjs';
import { skillParts } from '../src/engine.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));

test('카드 그림에 새긴 전력이 실제 전력과 같음 (다르면 tools/render_cards.mjs로 그림을 다시 생성)', () => {
  const pw = J('assets/cards/_powers.json');
  const bad = [...J('data/cards.json'), ...J('data/soldiers.json')].filter(c => pw[c.id] !== c.power).map(c => `${c.name} 그림 ${pw[c.id]} / 실제 ${c.power}`);
  assert.deepEqual(bad, []);
});

test('카드 그림에 새긴 능력 이름이 실제 능력과 같음 (다르면 tools/render_cards.mjs로 그림을 다시 생성)', () => {
  const lb = J('assets/cards/_labels.json'), all = [...J('data/cards.json'), ...J('data/soldiers.json')];
  assert.deepEqual(all.filter(c => lb[c.id] !== cardLabel(c).text).map(c => `${c.name} 그림 ${lb[c.id]} / 실제 ${cardLabel(c).text}`), []);
  // 띠에 적힌 발동 능력은 실제로 발동할 수 있어야 함
  for (const c of all) { const i = cardLabel(c).icon; if (['vanguard', 'desperate', 'firestrike', 'breakthrough'].includes(i)) assert.ok(skillParts(c)?.ab, c.name); }
  // 고유 스킬 이름은 화면 설명(SKKO)과 같은 이름(띄어쓰기·'의'만 생략)
  const src = fs.readFileSync(new URL('../ui/play.src.html', import.meta.url), 'utf8'), KO = Object.fromEntries([...src.match(/SKKO = \{(.*?)\};/)[1].matchAll(/(\w+): '([^:']+):/g)].map(m => [m[1], m[2]])), z = t => t.replace(/[ 의]/g, '');
  for (const [k, v] of Object.entries(SK_LABEL)) assert.equal(z(v), z(KO[k]), k);
});

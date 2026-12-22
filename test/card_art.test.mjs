import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));

test('카드 그림에 새긴 전력이 실제 전력과 같음 (다르면 tools/render_cards.mjs로 그림을 다시 생성)', () => {
  const pw = J('assets/cards/_powers.json');
  const bad = [...J('data/cards.json'), ...J('data/soldiers.json')].filter(c => pw[c.id] !== c.power).map(c => `${c.name} 그림 ${pw[c.id]} / 실제 ${c.power}`);
  assert.deepEqual(bad, []);
});

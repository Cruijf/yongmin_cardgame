import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { starterKit, autoDeck, checkDeck, deckCost, DECK_N } from '../src/deck.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const cards = J('cards.json'), soldiers = J('soldiers.json');

test('병사 카드: 진영마다 6종, 전력 1~4', () => {
  for (const f of ['wei', 'shu', 'wu', 'qun']) {
    const s = soldiers.filter(c => c.faction === f);
    assert.equal(s.length, 6); assert.ok(s.every(c => c.power >= 1 && c.power <= 4 && c.soldier && c.tier === 'T'));
  }
});
test('초기팩 덱은 24장이고 상한 60 안', () => {
  for (const f of ['wei', 'shu', 'wu', 'qun']) {
    const kit = starterKit(cards, f), d = autoDeck(kit, soldiers, f, 60);
    assert.equal(d.length, DECK_N); assert.deepEqual(checkDeck(d, 60), []);
    assert.equal(kit.filter(c => c.tier === 'S').length, 1);
  }
});
test('자동 편성은 코스트 상한을 지킴', () => {
  for (const cap of [40, 50, 60, 75]) { const d = autoDeck(cards, soldiers, 'shu', cap); assert.ok(deckCost(d) <= cap); assert.deepEqual(checkDeck(d, cap), []); }
});

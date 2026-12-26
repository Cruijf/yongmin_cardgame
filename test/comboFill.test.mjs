import test from 'node:test';
import assert from 'node:assert/strict';
import { comboFill } from '../src/combine.js';

const cards = [['s', 'S', 9], ['a1', 'A', 6], ['a2', 'A', 5], ['b1', 'B', 4], ['b2', 'B', 2], ['b3', 'B', 3]].map(([id, tier, power]) => ({ id, tier, power }));
const fill = (own, picked = []) => comboFill(cards, picked, id => (own[id] || 0) - picked.filter(x => x === id).length);

test('자동 채우기: A급 1장과 B급 2장, 많이 겹친 카드와 약한 카드부터, S급은 쓰지 않음', () => {
  assert.deepEqual(fill({ s: 5, a1: 1, a2: 1, b1: 1, b2: 1, b3: 3 }), ['a2', 'b3', 'b3']);
  assert.deepEqual(fill({ a1: 2, a2: 1, b1: 1, b2: 1, b3: 1 }), ['a1', 'b2', 'b3']);
});
test('자동 채우기: 모자라면 있는 만큼만', () => {
  assert.deepEqual(fill({ s: 2, b1: 1, b2: 1, b3: 1 }), ['b2', 'b3']);
  assert.deepEqual(fill({ a1: 4, b1: 1 }), ['a1', 'b1']);
  assert.deepEqual(fill({ s: 3 }), []);
});
test('자동 채우기: 이미 고른 재료는 두고 3장까지만 채움', () => {
  const own = { s: 1, a1: 3, b1: 3, b2: 3 };
  assert.deepEqual(fill(own, ['b1']), ['a1', 'b2']);
  assert.deepEqual(fill(own, ['s']), ['b2', 'b1']);
  assert.deepEqual(fill(own, ['b1', 'b1']), ['a1']);
  assert.deepEqual(fill(own, ['b1', 'b1', 'b1']), []);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { comboOdds, rollTier, pickResult, comboTable } from '../src/combine.js';
const cards = JSON.parse(fs.readFileSync(new URL('../data/cards.json', import.meta.url)));

test('재료는 3~5장만', () => {
  assert.equal(comboOdds(['S', 'A']), null); assert.equal(comboOdds(['B', 'B', 'B', 'B', 'B', 'B']), null);
  assert.ok(comboOdds(['B', 'B', 'B']));
});
test('확률 합은 1, 요구 조건 충족', () => {
  for (const r of comboTable()) assert.ok(Math.abs(r.S + r.A + r.B - 1) < 1e-9, r.mats);
  const o = t => comboOdds(t.split(''));
  assert.ok(o('SBB').S >= .5, 'S+2장 → S 높은 확률');
  assert.ok(o('ABB').S < .03 && o('ABB').S + o('ABB').A >= .6, 'A+2장 → A 이상 높음, S 희박');
  assert.ok(o('AAA').S <= .05);
  assert.ok(o('BBB').S > 0 && o('BBB').S <= .005, 'B 3장 → S 아주 희박');
  assert.ok(o('SSS').S > o('SAA').S && o('SAA').S > o('SBB').S);
});
test('부스트는 B 절반을 A로', () => {
  const a = comboOdds(['A', 'B', 'B']), b = comboOdds(['A', 'B', 'B'], true);
  assert.equal(a.S, b.S); assert.ok(Math.abs(b.B - a.B / 2) < 1e-3);
});
test('몬테카를로: BBB에서 S 비율 ≈ 0.3%', () => {
  const o = comboOdds(['B', 'B', 'B']); let s = 0, N = 200000; for (let i = 0; i < N; i++) if (rollTier(o) === 'S') s++;
  assert.ok(Math.abs(s / N - .003) < .0012, String(s / N));
});
test('결과 장수: 다수 진영·해당 등급·재료 제외', () => {
  const m = cards.filter(c => c.faction === 'shu' && c.tier === 'S').slice(0, 2).concat(cards.find(c => c.faction === 'wei' && c.tier === 'B'));
  for (let i = 0; i < 50; i++) { const r = pickResult(cards, m, 'S', {}); assert.equal(r.faction, 'shu'); assert.equal(r.tier, 'S'); assert.ok(!m.includes(r)); }
});

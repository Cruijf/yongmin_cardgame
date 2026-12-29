import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const R = f => fs.readFileSync(new URL('../' + f, import.meta.url)), V = JSON.parse(R('version.json'));
test('version.json은 index.html과 같은 버전(npm run pages 결과를 함께 커밋)', () => {
  const html = R('index.html').toString(), v = /<meta name="jjg-ver" content="(\w+)">/.exec(html)?.[1];
  assert.equal(V.v, v); assert.ok(html.trimEnd().endsWith('</html>'));
});
test('곡 해시가 실제 파일과 같음', () => {
  assert.deepEqual(Object.keys(V.bgm), Object.keys(JSON.parse(R('assets/bgm/list.json'))));
  for (const [k, h] of Object.entries(V.bgm)) assert.equal(createHash('sha1').update(R(`assets/bgm/${k}.mp3`)).digest('hex').slice(0, 10), h);
});
test('천하 모드 파일 해시가 실제 파일과 같음', () => {
  assert.ok(Object.keys(V.castle).length > 40);
  for (const [f, h] of Object.entries(V.castle)) assert.equal(createHash('sha1').update(R(f)).digest('hex').slice(0, 10), h, f);
});

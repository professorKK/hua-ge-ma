import { readable } from '../src/runtime/scan-check.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import jsQR from 'jsqr';
import { prepare, stickers } from '../src/hand.js';
import { GLYPHS, parse } from '../src/engine/ink.js';
import { fitMessage } from '../src/engine/icon-page.js';
import { sizesFor } from '../src/engine/words.js';
import { search } from '../src/engine/search.js';
import { toSVG } from '../src/engine/doodle-svg.js';
import { INKS } from '../src/inks.js';
import { FILLS } from '../src/engine/icon-svg.js';
import { glyphs } from '../src/lettering.js';

const table = JSON.parse(readFileSync('assets/hanzi.json')).chars;
function decode(art) {
  const n = (art.size + 8) * 6;
  const data = new Uint8ClampedArray(n * n * 4).fill(255);
  art.matrix.forEach((row, y) =>
    row.forEach((bit, x) => {
      if (!bit) return;
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 6; i++) {
          const k = 4 * ((24 + y * 6 + j) * n + 24 + x * 6 + i);
          data[k] = data[k + 1] = data[k + 2] = 0;
        }
    }),
  );
  return jsQR(data, n, n)?.data;
}
test('the artwork loads offline with a scannable sample', () => {
  const { art, text } = JSON.parse(readFileSync('assets/welcome.json'));
  assert.equal(decode(art), text);
  assert.equal(toSVG(art).includes('NaN'), false);
  const html = readFileSync('index.html', 'utf8');
  assert.doesNotMatch(html, /<(?:script|link|img)\b[^>]*\b(?:src|href)=["'](?:https?:|\/\/)/i);
  assert.ok(html.includes('Copyright (c) 2026 Arman Khan'));
});
test('Latin characters, Chinese glyphs, and all stickers have finite pen strokes', () => {
  assert.ok(Object.keys(table).length > 9500);
  for (const key of [...Object.keys(glyphs), '你好世界', '扫码试试', '畫個碼', ...stickers.map(([ch]) => ch)]) {
    const { message, unknown } = prepare(key, table);
    assert.equal(unknown, '');
    for (const c of message) {
      const strokes = parse(GLYPHS[c]);
      assert.ok(strokes.length && strokes.every((s) => s.pts.flat().every(Number.isFinite)), c);
    }
  }
  assert.equal(prepare('Hi🧊', table).unknown, '🧊');
  assert.equal(prepare('你好，World！', table).message, '你好,World!');
  assert.ok(sizesFor('Hello', '你好').every((n) => n >= 4));
});
test('empty caption in icon mode leaves no text line', () => {
  assert.deepEqual(fitMessage('', 10), { lines: [], kept: '' });
});
test('the visible words do not replace the payload', async () => {
  const text = 'https://ExAmple.com/AbC?A=你好';
  const { message } = prepare('你好', table);
  let seed = 0;
  const [art] = await search(
    { text, message, look: 'doodle', ms: 250 },
    () => true,
    () => ++seed,
  );
  assert.ok(art);
  assert.equal(decode(art), text);
  assert.doesNotMatch(toSVG(art), /NaN|Infinity/);
});

test('the five pens have sticker fills and recolour without changing the drawing', () => {
  const { art } = JSON.parse(readFileSync('assets/welcome.json'));
  const expected = ['#000000', '#1c3aa9', '#a81c14', '#0d5a36', '#5a2391'];
  assert.deepEqual(Object.values(INKS), expected);
  const drawing = toSVG(art, INKS.绿色);
  for (const ink of expected) {
    assert.match(FILLS[ink], /^#[0-9a-f]{6}$/);
    const result = toSVG(art, ink);
    assert.ok(result.includes(ink));
    assert.ok(result.replaceAll(ink, INKS.绿色) === drawing);
  }
});

test('cancelled scans stop before allocating a canvas', async () => {
  assert.equal(await readable(null, 21, 'test', () => false), false);
});

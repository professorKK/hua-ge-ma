// QR solver regression fixtures, inspired by Arman Khan's Doodle QR tests (MIT).
// Run via python3 tests/verify.py. stdout is one JSON object per solved matrix.
const assert = require('node:assert/strict');
const { solve, settled, fits, VERSIONS } = require('../src/engine/qr.js');

const samples = {
  1: ['https://a.co/X', '你好，世界', '01234567890123456789012345678901234567890'],
  2: ['http://ExAmple.com:8080/P?Q=a#B', '小猫与咖啡 ☕'],
  3: ['https://ExAmPle.com/AbC?tag=Qr&v=0123#Hi', 'HTTPS://A.BC/ABCD-1234'],
  4: ['https://例子.测试/作品?名称=你好&ID=7#世界', 'https://ex.org/%E5%AD%97?x=a+b%2BC&X=b'],
  5: ['hTtPs://MixED.Example/AbC/路径?Search=你好&From=QR#PartTwo'],
  6: ['https://example.org/post/2137633801539092532?s=20&title=HelloWorld'],
  7: ['https://example.org/文章/手绘二维码?source=海报&campaign=Spring-2027#试试'],
  8: ['https://example.org/?tags=' + 'aB3_%2F-'.repeat(17)],
  9: ['a'.repeat(230)],  // Last version with an 8-bit byte count, at capacity.
  10: ['b'.repeat(271)], // First version with a 16-bit byte count, at capacity.
  11: ['https://e.co/long?data=' + 'AaBbC'.repeat(50) + '#Section-12'],
  12: ['https://e.co/画稿?text=' + '扫码试试'.repeat(24)],
  13: ['https://e.co/?share=' + 'xYz01'.repeat(79) + '#Footer'],
};

const selected = process.argv.slice(2).map(Number);
for (const version of selected.length ? selected : Object.keys(VERSIONS).map(Number)) {
  assert.ok(samples[version], 'Expected a QR version between 1 and 13');
  const size = 17 + 4 * version;
  // Aim at a large X to exercise the artwork constraints over the entire grid.
  const target = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) =>
    Number(Math.abs(x - y) < 2 || Math.abs(x + y - size + 1) < 2)));
  const weight = target.map(row => row.map(pixel => 1 + 2 * pixel));
  const { t } = VERSIONS[version];
  const budgets = new Set([0, 1, Math.floor(t / 2), t]);

  for (const text of samples[version]) {
    assert.ok(fits(text, version), `V${version} fixture exceeds capacity`);
    for (const spend of budgets) {
      const mask = spend === 0 ? undefined : (version + spend) % 8;
      const result = solve({ text, version, target, weight, spend, mask });
      assert.equal(result.matrix.length, size);
      if (mask !== undefined) assert.equal(result.mask, mask);
      if (!spend) {
        const { known } = settled(text, version, result.mask);
        known.forEach((row, y) => row.forEach((bit, x) => {
          if (bit !== null) assert.equal(result.matrix[y][x], bit, `V${version} moved (${x}, ${y})`);
        }));
      }
      console.log(JSON.stringify({ text, version, spend, mask: result.mask, matrix: result.matrix }));
    }
  }
}

for (const [version, capacity] of [[1, 17], [9, 230], [10, 271], [13, 425]]) {
  assert.equal(fits('x'.repeat(capacity), version), true);
  assert.equal(fits('x'.repeat(capacity + 1), version), false);
  assert.throws(() => solve({ version, text: 'x'.repeat(capacity + 1) }), /too long/i);
}

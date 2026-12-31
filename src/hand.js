import { glyphs } from './lettering.js';
import { motifs } from './motifs.js';
import { GLYPHS } from './engine/ink.js';

// Each sticker is a full pen drawing, fitted along with the letters by the solver.
export const stickers = [
  ['♡', 'heart', '爱心'],
  ['☆', 'star', '星星'],
  ['☀', 'sun', '太阳'],
  ['☁', 'cloud', '云朵'],
  ['🐱', 'cat', '小猫'],
  ['🐶', 'dog', '小狗'],
  ['🐰', 'rabbit', '兔子'],
  ['🐟', 'fish', '小鱼'],
  ['🪐', 'planet', '行星'],
  ['✿', 'flower', '小花'],
  ['☕', 'cup', '杯子'],
  ['♪', 'music', '音符'],
  ['🍒', 'cherry', '樱桃'],
  ['🌈', 'rainbow', '彩虹'],
  ['✈', 'plane', '纸飞机'],
  ['☺', 'smile', '笑脸'],
];
const ids = stickers.map((_, i) => String.fromCharCode(0xe000 + i));
const round = (v) => +v.toFixed(3);

// Convert absolute SVG curves into the spline knots understood by the QR engine.
function asInk(d, sx, sy) {
  const parts = d.match(/[MLQCZ]|-?(?:\d*\.)?\d+/g);
  const lines = [];
  let x = 0,
    y = 0,
    i = 0,
    stroke;
  const point = (x, y) => round(x * sx) + ',' + round((y - 10) * sy + 2);
  const take = () => +parts[i++];
  while (i < parts.length) {
    const cmd = parts[i++];
    if (cmd === 'Z') {
      stroke.push('z');
      continue;
    }
    if (cmd === 'M') {
      x = take();
      y = take();
      stroke = [point(x, y)];
      lines.push(stroke);
      continue;
    }
    if (cmd === 'L') {
      const u = take(),
        v = take();
      if (Math.hypot(u - x, v - y) > 0.12) {
        stroke.push(point(u, v) + '!');
      }
      x = u;
      y = v;
      continue;
    }
    if (cmd !== 'C' && cmd !== 'Q') throw Error('Unknown path command ' + cmd);
    const a = take(),
      b = take(),
      c = take(),
      e = take();
    const u = cmd === 'C' ? take() : c,
      v = cmd === 'C' ? take() : e;
    const steps = Math.max(
      3,
      Math.ceil((Math.hypot(a - x, b - y) + Math.hypot(c - a, e - b) + Math.hypot(u - c, v - e)) / 2),
    );
    for (let j = 1; j <= steps; j++) {
      const t = j / steps,
        s = 1 - t;
      const mix = (p, q, r, w) =>
        cmd === 'Q'
          ? s * s * p + 2 * s * t * q + t * t * r
          : s ** 3 * p + 3 * s * s * t * q + 3 * s * t * t * r + t ** 3 * w;
      stroke.push(point(mix(x, a, c, u), mix(y, b, e, v)));
    }
    x = u;
    y = v;
  }
  return lines.map((line) => line.join(' ')).join(' / ');
}
for (const [ch, [, d]] of Object.entries(glyphs)) {
  if (d) GLYPHS[ch] = asInk(d, 0.296, 0.34);
}
for (const [i, [, key]] of stickers.entries()) GLYPHS[ids[i]] = asInk(motifs[key], 0.42, 0.42);

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function hanziInk(src) {
  const lines = src
    .split('.')
    .map((line) => line.match(/../g).map((pair) => [...pair].map((c) => alphabet.indexOf(c))));
  const pts = lines.flat(),
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    width = Math.max(...xs) - x0,
    height = Math.max(...ys) - y0;
  const scale = 4.1 / Math.max(1, width, height);
  return lines
    .map((line) =>
      line.map(([x, y]) => round((x - x0) * scale) + ',' + round((y - y0 - height / 2) * scale - 0.05)).join(' '),
    )
    .join(' / ');
}

export function prepare(raw, table) {
  const han = {},
    unknown = new Set(),
    result = [];
  for (const ch of raw
    .normalize('NFKC')
    .replace(/[\ufe0e\ufe0f]/gu, '')
    .replace(/[❤♥]/gu, '♡')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/。/g, '.')
    .replace(/\s+/g, ' ')
    .trim()) {
    const i = stickers.findIndex(([key]) => key === ch);
    if (i !== -1) result.push(ids[i]);
    else if (table[ch]) {
      han[ch] = GLYPHS[ch] ??= hanziInk(table[ch]);
      result.push(ch);
    } else if (ch === ' ' || (GLYPHS[ch] && !ids.includes(ch))) result.push(ch);
    else unknown.add(ch);
  }
  return { message: result.join(''), han, unknown: [...unknown].join('') };
}

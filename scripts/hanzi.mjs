// Convert Hanzi Writer medians into an independent, offline, editable character table.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const source = 'node_modules/hanzi-writer-data/';
const chars = {};
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function pack(value) {
  return alphabet[Math.min(63, Math.max(0, Math.round(value / 16)))];
}
for (const file of readdirSync(source).sort()) {
  if (!/^\p{Script=Han}\.json$/u.test(file)) continue;
  const { medians } = JSON.parse(readFileSync(source + file, 'utf8'));
  if (!medians?.length) continue;
  chars[file.slice(0, -5)] = medians.map((s) => s.map(([x, y]) => pack(x) + pack(900 - y)).join('')).join('.');
}
const notice =
  'InkQR Hanzi Strokes — 2026-12-31. Converted from hanzi-writer-data 2.0.1 / Make Me a Hanzi. Retained median strokes only, flipped Y, quantized to 64 × 64. Copyright (C) 1999 Arphic Technology Co., Ltd. No warranty. Freely redistributable under the ARPHIC PUBLIC LICENSE, see licenses/ARPHICPL.TXT.';
writeFileSync('assets/hanzi.json', JSON.stringify({ notice, chars }));
console.log(Object.keys(chars).length, 'characters');

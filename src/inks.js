// Doodle QR's ink / desk pairs and hand-drawn pen marks (MIT, Arman Khan).
import { FILLS } from './engine/icon-svg.js';

export const INKS = { 黑色: '#000000', 蓝色: '#1c3aa9', 红色: '#a81c14', 绿色: '#0d5a36', 紫色: '#5a2391' };
// The desk under each ink, light enough for that ink to be read on it (5:1 or better).
const DESKS = {
  '#000000': '#ffd22e',
  '#1c3aa9': '#a9d3ff',
  '#a81c14': '#ffc6cd',
  '#0d5a36': '#b4e39a',
  '#5a2391': '#dac6ff',
};
const SCRIBBLES = [
  'M13 27Q20 14 24 15T21 32Q30 14 33 16T31 33Q39 18 43 19',
  'M13 18Q23 14 44 17 28 21 14 25 30 23 44 26 30 29 16 33',
  'M14 31Q19 13 23 16T25 32Q30 14 34 16T36 32Q39 24 43 17',
  'M43 17Q30 14 15 19 30 19 42 24 28 24 15 29 30 29 41 32',
  'M13 21Q21 13 23 20T18 32Q32 12 34 20T30 32Q38 24 43 22',
];
const RING = 'M44 8C28-1 5 4 3 22 1 42 26 47 42 41 60 34 57 10 34 5';

export function mountInks(container, select) {
  Object.entries(INKS).forEach(([name, value], i) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'ink', value, checked: value === INKS.绿色 });
    input.setAttribute('aria-label', name);
    label.title = name;
    label.style.setProperty('--c', value);
    label.append(input);
    label.insertAdjacentHTML(
      'beforeend',
      `<svg viewBox="0 0 58 48" aria-hidden="true"><path class="tint" fill="${FILLS[value]}" d="M9 14Q28 5 49 12 53 24 47 36 28 42 10 35 5 24 9 14Z"/><path class="swatch" d="${SCRIBBLES[i]}"/><path class="ring" pathLength="1" d="${RING}"/></svg>`,
    );
    container.append(label);
  });

  container.addEventListener('change', (e) => select(e.target.value));
}

export function applyInk(ink, look) {
  const root = document.documentElement;
  root.dataset.look = look;
  root.style.setProperty('--ink', ink);
  root.style.setProperty('--desk', DESKS[ink]);
  root.style.setProperty('--fill', FILLS[ink]);
  document.querySelector('meta[name=theme-color]').content = DESKS[ink];
  for (const pen of document.querySelectorAll('#inks input')) pen.checked = pen.value === ink;
}

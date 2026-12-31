import { motifs } from './motifs.js';

const paths = {
  wifi: 'M2 8Q12 0 22 8 M5.5 12Q12 6.5 18.5 12 M9 16Q12 13 15 16 M12 20h.1',
  link: 'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2 M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
  qr: 'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 15h3v3h3v3 M15 21h.1 M21 15h.1',
  x: 'M5 5l14 14M5 19 19 5',
  check: 'M5 12l4 4L19 6',
  wait: 'M21.5 12a9.5 9.5 0 1 1-9.5-9.5',
  bad: 'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0M12 7v6M12 17h.1',
  undo: 'M9 5 3 11l6 6 M3 11h12a6 6 0 0 1 6 6v2',
  shuffle: 'M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2q3 0 5-3m4-6q2-3 5-3h2m-4-4 4 4-4 4',
  replay: 'M4 11a8 8 0 1 1 1 6M4 4v7h7',
  stop: 'M5 5h14v14H5Z',
  skip: 'M4 5l7 7-7 7M13 5l7 7-7 7',
  share: 'M5 10H3v11h18V10h-2M12 15V2M7 7l5-5 5 5',
};
export const icon = (name) =>
  '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
export const motif = (key, stroke = 0.8, fill = 'none') =>
  '<svg aria-hidden="true" viewBox="-.35 -.35 10.7 10.7" stroke-linecap="round" stroke-linejoin="round" fill="' +
  fill +
  '" stroke="currentColor" stroke-width="' +
  stroke +
  '"><path d="' +
  motifs[key] +
  '"/></svg>';

export function decorate() {
  document.querySelectorAll('[data-i]').forEach((node) => (node.innerHTML = icon(node.dataset.i)));
}

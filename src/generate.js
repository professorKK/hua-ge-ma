import { INKS } from './inks.js';
import { search } from './engine/search.js';
import { sizesFor } from './engine/words.js';
import { fits } from './engine/qr.js';
import { fitMessage, versionFor } from './engine/icon-page.js';
import { toSVG as doodleSVG, QUIET } from './engine/doodle-svg.js';
import { toSVG as iconSVG } from './engine/icon-svg.js';
import { raster, readable, reads } from './runtime/scan-check.js';
import { create } from 'qrcode/lib/core/qrcode.js';
import { prepare } from './hand.js';

const table = JSON.parse(document.getElementById('hanzi').textContent).chars;
const welcome = JSON.parse(document.getElementById('welcome').textContent);
const workerCode = document.getElementById('worker').textContent;
const maxThreads = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 3) - 1));
const threads = [];
let serial = 0,
  searches = 0;
let url;
function pool() {
  if (!threads.length && 'Worker' in window) {
    try {
      url ??= URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' }));
      for (let i = 0; i < maxThreads; i++) threads.push(new Worker(url));
    } catch {
      /* fallback to the main thread */
    }
  }
  return threads;
}
export function cancelWork() {
  serial++;
  for (const w of threads) {
    if (w.complete) {
      w.complete([]);
      w.postMessage({ id: serial });
    }
  }
}
function clearPool() {
  for (const w of threads.splice(0)) w.terminate();
}
async function candidates(job, live) {
  // Release layout caches periodically. No background searching once the user has a result.
  if (++searches % 8 === 0) clearPool();
  const id = ++serial;
  const ask = (w) =>
    new Promise((resolve) => {
      const timer = setTimeout(() => w.onerror(), 15000);
      w.complete = (pages) => {
        clearTimeout(timer);
        w.complete = w.onmessage = w.onerror = null;
        resolve(pages);
      };
      w.onerror = () => {
        w.terminate();
        const index = threads.indexOf(w);
        if (index >= 0) threads.splice(index, 1);
        w.complete([]);
      };
      w.onmessage = ({ data }) => {
        if (id !== data.id) return;
        if (data.error) console.warn(data.error);
        w.complete(data.pages ?? []);
      };
      w.postMessage({ job, id });
    });
  let results = (await Promise.all(pool().map(ask))).flat();
  if (!threads.length && live()) results = await search(job, live);
  return results.sort((a, b) => a.score - b.score);
}
function modules(art) {
  return art.size + 2 * (art.quiet ?? QUIET);
}
// Only keep the latest render. Preview, replay and export use the same SVG.
let render;
export function svgOf(art, ink) {
  if (render?.art !== art || render.ink !== ink) render = {art, ink, svg: drawSVG(art, ink)};
  return render.svg;
}
function drawSVG(art, ink) {
  if (art.style === 'plain') {
    const n = art.size,
      side = n + 8;
    let d = '';
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (art.matrix[n * y + x]) d += 'M' + x + ' ' + y + 'h1v1h-1Z';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ' +
      side +
      ' ' +
      side +
      '" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="#fff"/><path fill="' +
      ink +
      '" d="' +
      d +
      '"/></svg>'
    );
  }
  return (art.style === 'icons' ? iconSVG : doodleSVG)(art, ink);
}

export function validate({ text, label, look }) {
  if (!text.trim()) return { problem: '请先输入链接或文本' };
  if (look === 'plain') return {};
  const { message, han, unknown } = prepare(label, table);
  if (unknown) return { problem: '暂时画不了「' + unknown + '」，请换成常用汉字或英文。' };
  const version = look === 'icons' ? versionFor(text) : 5;
  if (!version || !fits(text, version))
    return { problem: '扫码内容太长，留给图案的空间不够。请缩短内容或改用标准码。', fallback: true };
  if ([...message].length > 32 || (look === 'icons' && fitMessage(message, version).kept !== message))
    return { problem: '文字排不下，请缩短文字，或换一种风格。' };
  if (look === 'doodle' && (message.match(/\p{Script=Han}/gu) ?? []).length > 9)
    return { problem: '汉字太多会挤在一起，请缩短文字，建议使用 2～4 个字。' };
  return { message, han };
}

// Only the grid dimensions are needed to start drawing the corner marks.
export function initialVersion(spec, message) {
  return spec.look === 'icons' ? versionFor(spec.text) : sizesFor(spec.text, message)[0];
}

export async function checkInk(art, ink, text, live) {
  const side = modules(art);
  const svg = svgOf(art, ink);
  if (!(await readable(await raster(svg, side * 11), side, text, live))) return false;
  const image = await raster(svg, 2048);
  return live() && reads(image, side, text);
}
export async function generate(spec, prepared, live, first, versionHint) {
  const { text, label, look, ink } = spec;
  const { message, han } = prepared;
  // As in Doodle QR, only accept a drawing that reads in all five inks.
  // Standard QR uses ordinary square modules and is checked on each change.
  const test = async (art) => {
    if (!live() || !(await checkInk(art, ink, text, live))) return false;
    if (look !== 'plain') {
      const side = modules(art);
      for (const other of Object.values(INKS)) {
        if (!live()) return false;
        if (other === ink) continue;
        const image = await raster(drawSVG(art, other), side * 11);
        if (!(await readable(image, side, text, live))) return false;
      }
    }
    return live();
  };
  if (look === 'plain') {
    for (let offset = 0; offset < 8 && live(); offset++) {
      let qr;
      try {
        const maskPattern = spec.mask === undefined && offset === 0 ? undefined : ((spec.mask ?? 0) + offset) % 8;
        qr = create([{ data: text, mode: 'byte' }], { errorCorrectionLevel: 'M', maskPattern });
      } catch {
        return { problem: '内容超过标准码的容量，请缩短扫码内容。' };
      }
      const art = {
        style: 'plain',
        size: qr.modules.size,
        quiet: 4,
        matrix: [...qr.modules.data],
        mask: qr.maskPattern,
      };
      if (await test(art)) return { art };
    }
    return { problem: '未通过扫码检测，请精简内容后重试。' };
  }
  if (first && text === welcome.text && label === welcome.label && look === 'doodle' && (await test(welcome.art)))
    return { art: welcome.art };
  // Fit the first search into the three corner strokes. If a layout fails
  // the scan checks, retry with the full range of grid sizes and durations.
  const budget = look === 'icons' ? [600, 1200, 1700] : [1050, 1600, 2200];
  if (versionHint) budget[0] = look === 'icons' ? 300 : 520;
  for (const [index, ms] of budget.entries()) {
    const version = index === 0 ? versionHint : undefined;
    if (!live()) break;
    for (const art of await candidates({ text, message, look, han, ms, version }, live)) {
      if (!live()) return {};
      if (await test(art)) return { art };
    }
  }
  return { problem: '这张没有通过检测。试试「换一张」、缩短文字或改用标准码。', fallback: true };
}

export async function picture(entry, side = 2048) {
  const { art, text, ink } = entry;
  const c = await raster(svgOf(art, ink), side);
  if (!reads(c, modules(art), text)) throw Error('导出尺寸下未能识别，请换一张再试。');
  return c;
}

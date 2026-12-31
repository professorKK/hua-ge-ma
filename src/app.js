import { t, setupLanguage, message } from './language.js';
import { turnPage, cancelTurn, reducedMotion } from './page-turn.js';
import { startCorners, penDelay, cornerDuration } from './first-strokes.js';
import { icon, motif, decorate } from './icons.js';
import { INKS, applyInk, mountInks } from './inks.js';
import { generate, svgOf, cancelWork, validate, initialVersion, picture, checkInk } from './generate.js';
import { SIDE, play, method, film } from './runtime/film.js';
import { canvas, raster } from './runtime/scan-check.js';

import { wifiText } from './wifi.js';

const $ = (id) => document.getElementById(id);
const controls = ['replay', 'png', 'svg', 'video', 'share'];
const state = {
  wifi: false,
  look: 'doodle',
  ink: INKS.绿色,
  verified: false,
  shown: null,
  busy: false,
  generation: 0,
  scene: 0,
  video: 0,
  history: [],
};
function preset() {
  if (state.wifi) {
    const raw = $('ssid').value;
    const typed = $('wifiLabel').value;
    return {
      raw,
      typed,
      text: wifiText(raw, $('wifiPass').value, $('security').value),
      label: typed.trim() || 'WiFi',
      look: state.look,
      ink: state.ink,
    };
  }
  const raw = $('content').value;
  const typed = $('caption').value;
  const value = raw.trim();
  const text = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#].*)?$/i.test(value) ? 'https://' + value : value;
  let host = '';
  try {
    host = new URL(text).hostname.replace(/^www\./, '');
  } catch {}
  const suggestion =
    state.look === 'icons' ? 'Hi!' : host && host.length <= 23 ? 'Hi visit ' + host : 'hi! scan me';
  return { raw, typed, text, label: typed.trim() || suggestion, suggestion, look: state.look, ink: state.ink };
}
const thumbnail = (entry) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgOf(entry.art, entry.ink));
let timer, toastTimer, videoMethod;

decorate();
function toast(msg) {
  const node = document.querySelector('.toast');
  node.textContent = t(msg);
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (node.hidden = true), 3100);
}
function guard(fn) {
  return async (...args) => {
    try {
      await fn(...args);
    } catch (e) {
      console.warn(e);
      toast(e.message ?? '请重试');
    }
  };
}

function dialog(id, title) {
  for (const node of $('dialog').querySelectorAll(':scope > section')) node.hidden = node.id !== id;
  $('dialogTitle').textContent = t(title);
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}
$('close').onclick = () => $('dialog').close();
$('dialog').addEventListener('close', () => state.video++);
$('dialog').onclick = (e) => {
  if (e.target !== $('dialog')) return;
  const r = $('dialog').getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('dialog').close();
};
$('status').onclick = () => {
  if (!state.shown || state.busy) return;
  $('decoded').textContent = state.wifi ? 'Wi-Fi · ' + state.shown.raw : state.shown.text;
  $('checks').innerHTML = ['清晰图', '缩小图', '低分辨率', '轻微模糊', '倾斜与低对比度']
    .map((label) => '<span>' + icon('check') + t(label) + '</span>')
    .join('');
  dialog('verification', '扫码检测通过');
};
function status(kind, text) {
  $('status').disabled = kind !== 'ok';
  $('status').dataset.state = kind;
  $('statusIcon').innerHTML = icon(kind === 'ok' ? 'check' : kind);
  message($('report'), kind === 'ok' ? '能扫！' : text);
}
function sync(spec = state.shown ?? preset()) {
  const plain = state.look === 'plain',
    ready = !!state.shown && !state.busy;
  $('caption').disabled = plain;
  $('wifiLabel').disabled = $('clearWifiLabel').disabled = plain;
  if (!state.wifi) $('caption').placeholder = plain ? t('标准码不显示文字') : spec.suggestion;
  $('content').setAttribute('aria-invalid', String($('status').dataset.state === 'bad' && !!$('content').value));
  document.querySelectorAll('[data-style]').forEach((b) => (b.checked = b.value === state.look));
  applyInk(state.ink, state.look);
  $('sheet').setAttribute('aria-busy', state.busy);
  // A new sheet goes on top as soon as generation starts.
  const past = state.history.length - (state.shown ? 1 : 0);
  $('paper').dataset.past = Math.min(2, Math.max(0, past));
  for (const id of controls) $(id).disabled = !ready || (!state.verified && id !== 'replay');
  $('video').hidden = plain || !videoMethod;
  $('undo').disabled = state.history.length <= (ready ? 1 : 0);
  const draft = state.wifi && !state.shown;
  $('shuffle').disabled = state.busy || (state.wifi ? !wifiReady() : !$('content').value.trim());
  $('shuffle').querySelector('i').innerHTML = icon(draft ? 'qr' : 'shuffle');
  message($('shuffle').querySelector('span'), state.busy ? '正在画码…' : draft ? '生成二维码' : '换一张');
}
function stop() {
  state.scene++;
  $('art').querySelector('canvas')?.remove();
  $('replay').querySelector('i').innerHTML = icon('replay');
  message($('replay').querySelector('span'), '重播');
}
function setSpec(entry) {
  $(state.wifi ? 'ssid' : 'content').value = entry.raw;
  $(state.wifi ? 'wifiLabel' : 'caption').value = entry.typed;
  state.ink = entry.ink;
  state.look = entry.look;
}
function restore() {
  show({ ...state.history.at(-1), ink: state.ink }, { record: false, verify: true });
}
async function recheck(entry) {
  const live = () => state.shown === entry;
  let ok = false;
  try {
    ok = await checkInk(entry.art, entry.ink, entry.text, live);
  } catch (e) {
    console.warn(e);
  }
  if (!live()) return;
  state.verified = ok;
  if (ok) status('ok', '扫码检测通过');
  else status('bad', '请换支笔或换一张');
  sync();
}

function show(entry, { record = true, release, opening, draw = false, verify = false } = {}) {
  setSpec(entry);
  state.busy = false;
  state.shown = entry;
  if (record) {
    state.history.push(entry);
    if (state.history.length > 30) state.history.shift();
  }
  $('pending').hidden = true;
  const img = new Image();
  img.alt = '二维码';
  img.src = thumbnail(entry);
  if (opening?.layer.parentElement !== $('art')) opening = null;
  if (opening && !reducedMotion.matches) $('art').prepend(img);
  else $('art').replaceChildren(img);
  state.verified = !verify;
  if (verify) {
    status('wait', '正在检测');
    recheck(entry);
  } else status('ok', '扫码检测通过');
  sync();
  if (draw && !reducedMotion.matches) preview(entry, { opening, release });
}
function problem(text, fallback = false) {
  cancelTurn();
  stop();
  state.busy = false;
  message($('notice'), text);
  $('mascot').innerHTML = motif('cloud');
  $('fallback').hidden = !fallback;
  $('pending').hidden = false;
  status('bad', state.wifi || $('content').value.trim() ? '尚未生成' : '等待输入');
  sync();
}
function interrupt(direction) {
  const release = turnPage(direction);
  ++state.generation;
  clearTimeout(timer);
  cancelWork();
  stop();
  return release;
}
function update({ delay = 0, first = false, mask, turn = false } = {}) {
  if (state.wifi && !wifiReady()) return draftWifi();
  if (state.wifi) revealPassword(false);
  $('pending').classList.remove('network');
  $('networkName').hidden = true;
  const release = interrupt(turn ? 1 : 0);
  const version = state.generation;
  const live = () => state.generation === version;
  const spec = { ...preset(), mask };
  state.shown = null;
  state.busy = true;
  $('art').replaceChildren();
  $('pending').hidden = !!release;
  $('mascot').innerHTML = motif('cat');
  message($('notice'), '正在画码…');
  $('fallback').hidden = true;
  status('wait', '正在检测');
  sync(spec);
  const prepared = validate(spec);
  if (prepared.problem)
    return problem(
      state.wifi && prepared.fallback ? '网络信息较长，请使用标准码。' : prepared.problem,
      prepared.fallback,
    );
  let opening;
  let versionHint;
  if (release && spec.look !== 'plain') {
    const layer = previewLayer();
    $('art').append(layer);
    versionHint = initialVersion(spec, prepared.message);
    opening = startCorners(layer, 17 + 4 * versionHint, () => state.ink, release.started);
  }
  timer = setTimeout(async () => {
    try {
      const result = await generate(spec, prepared, live, first, versionHint);
      if (!live()) return;
      if (result.problem) return problem(result.problem, result.fallback);
      show(
        { ...spec, ink: state.ink, art: result.art },
        {
          release,
          opening,
          verify: spec.ink !== state.ink,
          draw: !first,
        },
      );
    } catch (e) {
      console.error(e);
      if (live()) problem('这次绘制没有完成，请换一张，或使用标准码。', true);
    }
  }, delay);
}
function wifiReady() {
  const name = $('ssid').value;
  return (
    name.length > 0 &&
    new TextEncoder().encode(name).length <= 32 &&
    ($('security').value === 'nopass' || !!$('wifiPass').value)
  );
}
function revealPassword(visible) {
  $('wifiPass').type = visible ? 'text' : 'password';
  $('reveal').setAttribute('aria-pressed', String(visible));
}
function draftWifi() {
  interrupt(0);
  state.shown = null;
  state.history = [];
  state.busy = state.verified = false;
  if (state.look === 'plain') state.look = 'doodle';
  const open = $('security').value === 'nopass';
  $('passwordRow').hidden = open;
  if (open) {
    $('wifiPass').value = '';
    revealPassword(false);
  }
  message($('wifiTip'), open ? '开放网络，无需密码即可加入' : '二维码含密码，请只分享给信任的人');
  $('art').replaceChildren();
  $('pending').classList.add('network');
  $('pending').hidden = false;
  $('fallback').hidden = true;
  $('mascot').innerHTML = icon('wifi');
  $('networkName').hidden = false;
  $('networkName').textContent = $('ssid').value || 'Wi-Fi';
  const long = new TextEncoder().encode($('ssid').value).length > 32;
  const hint = long
    ? '网络名称不能超过 32 字节'
    : !$('ssid').value
      ? '输入 Wi-Fi 名称'
      : !wifiReady()
        ? '输入 Wi-Fi 密码'
        : '点击「生成二维码」预览';
  message($('notice'), hint);
  $('ssid').setCustomValidity(long ? t(hint) : '');
  status('idle', '待生成');
  sync();
}
function switchMode(wifi) {
  if (state.wifi === wifi) return;
  state.wifi = wifi;
  state.history = [];
  state.shown = null;
  if (state.look === 'plain') state.look = 'doodle';
  document.body.classList.toggle('wifi', wifi);
  $('wifiMode').setAttribute('aria-pressed', String(wifi));
  $('linkMode').setAttribute('aria-pressed', String(!wifi));
  $('wifiFields').hidden = !wifi;
  $('linkFields').hidden = wifi;
  revealPassword(false);
  if (wifi) draftWifi();
  else {
    $('wifiPass').value = '';
    update({ first: true });
  }
}
$('wifiMode').onclick = () => switchMode(true);
$('linkMode').onclick = () => switchMode(false);
$('reveal').onclick = () => revealPassword($('wifiPass').type === 'password');
$('security').onchange = draftWifi;
for (const id of ['ssid', 'wifiPass', 'wifiLabel']) {
  $(id).oninput = draftWifi;
  $(id).onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing && wifiReady()) {
      $(id).blur();
      $('shuffle').click();
    }
  };
}
for (const [button, id] of [
  ['clearSsid', 'ssid'],
  ['clearWifiLabel', 'wifiLabel'],
]) {
  $(button).onclick = () => {
    $(id).value = '';
    draftWifi();
    $(id).focus();
  };
}
function undo() {
  if ($('undo').disabled) return;
  interrupt(-1);
  if (state.shown) state.history.pop();
  restore();
}
$('undo').onclick = undo;
$('shuffle').onclick = () =>
  update({
    turn: !!state.shown,
    mask: state.look === 'plain' ? ((state.shown?.art.mask ?? 0) + 1) % 8 : undefined,
  });
for (const id of ['content', 'caption']) {
  $(id).oninput = (e) => update({ delay: e.isComposing ? 1150 : 370 });
  $(id).oncompositionend = () => update({ delay: 260 });
  $(id).onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      $(id).blur();
      if (state.busy) update();
    }
  };
}
for (const button of document.querySelectorAll('[data-clears]')) {
  button.onclick = () => {
    const input = $(button.dataset.clears);
    input.value = '';
    input.focus();
    update();
  };
}
function style(look) {
  if (look === state.look) return;
  state.look = look;
  if (state.wifi && !state.shown && look !== 'plain') return draftWifi();
  update({ turn: true });
}
document.querySelectorAll('[data-style]').forEach((button) => (button.onchange = () => style(button.value)));
$('fallback').onclick = () => style('plain');
mountInks($('inks'), (ink) => {
  if (ink === state.ink) return;
  state.ink = ink;
  if (!state.shown) return applyInk(ink, state.look);
  stop();
  restore();
});
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || $('dialog').open || !(e.ctrlKey || e.metaKey)) return;
  if (!e.shiftKey && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undo();
  }
});

const drawSeconds = { doodle: 3.6, icons: 4.2, plain: 2 };
function previewLayer() {
  const layer = canvas(Math.min(1400, Math.max(680, Math.round($('sheet').clientWidth * devicePixelRatio))));
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}

const preview = guard(async (entry, transition) => {
  const { opening, release } = transition ?? {};
  const automatic = !!transition;
  const scene = ++state.scene;
  const live = () => scene === state.scene && state.shown === entry;
  const layer = opening?.layer ?? previewLayer();
  if (!opening) $('art').append(layer);
  $('replay').querySelector('i').innerHTML = icon(automatic ? 'skip' : 'stop');
  message($('replay').querySelector('span'), automatic ? '跳过' : '结束');
  try {
    const finished = await raster(svgOf(entry.art, entry.ink), layer.width);
    if (!live()) return;
    if (opening) await opening.finish(entry.art.size);
    else if (release) {
      const remaining = penDelay - (performance.now() - release.started);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
    }
    const seconds = automatic ? drawSeconds[entry.look] - (opening ? cornerDuration / 1000 : 0) : 5.5;
    if (live()) await play(entry.art, finished, layer, seconds, live, !!opening);
  } finally {
    if (live()) stop();
  }
});

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) stop();
});
$('replay').onclick = () => {
  cancelTurn();
  if ($('art').querySelector('canvas')) return stop();
  preview(state.shown);
};

function download(blob, ext) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '画个码-' + Date.now() + '.' + ext;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function png(entry) {
  const c = await picture(entry);
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error('图片导出失败'))), 'image/png'),
  );
}
$('png').onclick = guard(async () => {
  const entry = state.shown;
  const blob = await png(entry);
  if (entry === state.shown) download(blob, 'png');
});
$('svg').onclick = guard(() => {
  const { art, ink } = state.shown;
  const svg = svgOf(art, ink).replace('<svg ', '<svg width="2048" height="2048" ');
  download(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'svg');
});
$('share').hidden = !navigator.canShare?.({ files: [new File([''], 'inkqr.png', { type: 'image/png' })] });
$('share').parentElement.hidden = $('share').hidden;
$('share').onclick = guard(async () => {
  const entry = state.shown;
  const blob = await png(entry);
  if (entry === state.shown)
    try {
      await navigator.share({ files: [new File([blob], '画个码.png', { type: 'image/png' })] });
    } catch (e) {
      if (e.name !== 'AbortError') toast('分享失败，可保存 PNG 后再分享。');
    }
});
method().then((how) => {
  videoMethod = how;
  if (how) $('video').querySelector('span').textContent = how.ext === 'mp4' ? 'MP4' : 'WebM';
  sync();
});
$('video').onclick = guard(async () => {
  const entry = state.shown,
    token = ++state.video;
  stop();
  const live = () => token === state.video && $('dialog').open;
  const bar = document.querySelector('progress');
  bar.value = 0;
  message($('filmText'), '正在准备绘制过程…');
  dialog('encoding', '导出动画');
  try {
    const out = await picture(entry, SIDE);
    if (!live()) return;
    const blob = await film(
      videoMethod,
      entry.art,
      out,
      (p) => {
        bar.value = p;
        message(
          $('filmText'),
          (document.documentElement.lang === 'en' ? 'Drawing ' : '正在绘制 ') + Math.round(p * 100) + '%',
        );
      },
      live,
    );
    if (blob && live()) download(blob, videoMethod.ext);
  } finally {
    if (live()) $('dialog').close();
  }
});
setupLanguage();
update({ first: true });

const words = {
  网络名称: 'Network',
  密码: 'Password',
  加密方式: 'Security',
  手绘文字: 'Lettering',
  '输入 Wi-Fi 名称': 'Enter Wi-Fi name',
  '输入 Wi-Fi 密码': 'Enter Wi-Fi password',
  清空网络名称: 'Clear network name',
  显示密码: 'Show password',
  无密码: 'Open network',
  '二维码含密码，请只分享给信任的人': 'This QR contains the password. Share only with trusted people.',
  '开放网络，无需密码即可加入': 'Anyone can join this open network.',
  生成二维码: 'Generate QR',
  待生成: 'Ready to draw',
  '点击「生成二维码」预览': 'Tap Generate QR to preview',
  '网络名称不能超过 32 字节': 'Network name must fit in 32 bytes',
  '网络信息较长，请使用标准码。': 'Use standard QR for longer network details.',
  '能扫！': 'It scans!',
  正在检测: 'Checking…',
  扫码检测通过: 'Scan verified',
  清晰图: 'Sharp',
  缩小图: 'Small',
  低分辨率图: 'Low resolution',
  低分辨率: 'Low resolution',
  轻微模糊: 'Blurred',
  倾斜与低对比度: 'Tilted, low contrast',
  链接: 'Link',
  文字: 'Text',
  风格: 'Style',
  涂鸦: 'Doodle',
  图标: 'Icons',
  墨水: 'Ink',
  保存: 'Save',
  图片: 'Image',
  矢量: 'Vector',
  视频: 'Video',
  分享: 'Share',
  换一张: 'Shuffle',
  返回: 'Back',
  重播: 'Replay',
  跳过: 'Skip',
  结束: 'Stop',
  '正在画码…': 'Drawing…',
  切换到标准码: 'Use standard QR',
  粘贴链接: 'Paste a link',
  清空链接: 'Clear link',
  清空文字: 'Clear text',
  关闭: 'Close',
  撤销: 'Back',
  编辑二维码: 'Edit QR code',
  二维码预览: 'QR preview',
  手绘二维码: 'Hand-drawn QR code',
  黑色: 'Black',
  蓝色: 'Blue',
  红色: 'Red',
  绿色: 'Green',
  紫色: 'Purple',
  '以下 5 种情况下均读回了原文': 'All five scans matched the input',
  '检测使用本地 jsQR 模拟。屏幕反光、打印质量和相机不同都会影响扫码，使用前请拿手机试扫。':
    'Tested locally with jsQR. Check with your phone before printing or sharing.',
  '请保持窗口可见。关闭对话框可取消导出。': 'Keep this window visible. Close the dialog to cancel.',
  '正在准备绘制过程…': 'Preparing…',
  导出动画: 'Export animation',
  标准码不显示文字: 'No text in standard QR',
  请换支笔或换一张: 'Try another pen',
  尚未生成: 'Not ready',
  等待输入: 'Enter a link',
  请先输入链接或文本: 'Enter a link or text',
  '扫码内容太长，留给图案的空间不够。请缩短内容或改用标准码。': 'Shorten the link or use standard QR.',
  '文字排不下，请缩短文字，或换一种风格。': 'Try shorter text or change styles.',
  '汉字太多会挤在一起，请缩短文字，建议使用 2～4 个字。': 'Try 2–4 Chinese characters.',
  '内容超过标准码的容量，请缩短扫码内容。': 'Too much data. Shorten the input.',
  '未通过扫码检测，请精简内容后重试。': 'Scan failed. Try shorter text.',
  '这张没有通过检测。试试「换一张」、缩短文字或改用标准码。':
    'Scan failed. Shuffle, shorten the text or use standard QR.',
  '这次绘制没有完成，请换一张，或使用标准码。': 'Try shuffling or using standard QR.',
  '分享失败，可保存 PNG 后再分享。': 'Save a PNG to share it.',
  请重试: 'Try again',
  图片导出失败: 'Image export failed',
  '导出尺寸下未能识别，请换一张再试。': 'Scan failed at export size. Try shuffling.',
};
let english = false;
export function t(text) {
  if (!english) return text;
  if (text.startsWith('暂时画不了')) return 'Unsupported character. Try other text.';
  return words[text] ?? text;
}
export function setupLanguage() {
  const entries = [];
  for (const element of document.querySelectorAll('header *, main *, dialog *')) {
    if (['report', 'notice', 'filmText'].includes(element.id) || element.matches('#shuffle span,#replay span'))
      continue;
    for (const node of element.childNodes) {
      if (node.nodeType === 3 && words[node.data.trim()]) {
        const original = node.data;
        entries.push(() => (node.data = original.replace(original.trim(), t(original.trim()))));
      }
    }
    for (const attr of ['title', 'aria-label', 'placeholder']) {
      const original = element.getAttribute(attr);
      if (words[original]) entries.push(() => element.setAttribute(attr, t(original)));
    }
  }
  const button = document.getElementById('language');
  button.onclick = () => {
    english = !english;
    document.documentElement.lang = english ? 'en' : 'zh-CN';
    button.textContent = english ? '中文' : 'EN';
    entries.forEach((f) => f());
    for (const el of document.querySelectorAll('[data-message]')) el.textContent = t(el.dataset.message);
    document.title = english ? '画个码 · Ink QR' : '画个码 · 手绘二维码工作室';
  };
}
export function message(el, text) {
  el.dataset.message = text;
  el.textContent = t(text);
}

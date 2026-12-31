# 画个码 · Ink QR

**[在线预览](https://www.haloxixihaha.cc.cd/)**

[![画个码](preview.png)](https://www.haloxixihaha.cc.cd/)

双击 `index.html` 即可使用，建议用 Chrome 或 Edge 打开。Linux 桌面也可在项目目录执行 `./run.sh`。成品已内嵌绘图引擎、字形、二维码编码器、扫码器和视频封装库，离线可用。

窗口宽度达到 1000 像素时使用左右两栏，较窄时自动切换成单列。点击 EN 或中文切换语言。

## 做第一张码

1. 在「链接」中粘贴网址或文本。直接输入 example.org 这类域名会自动补上 https://，两端空白会去掉。
2. 「文字」控制画面上的字。留空时涂鸦按域名生成问候语，图标默认使用 Hi!。每行末尾的叉号可清空该行。
3. 点「涂鸦」或「图标」选择风格，点黑、蓝、红、绿、紫任意一支笔切换墨色。默认使用绿色。背景、文字和按钮会同步换色，图标模式还会显示配套的填充色。换墨水会保留同一张图的布局，返回时也会沿用当前墨色。点「换一张」后，当前页向左轻转淡出，新纸露出时就开始落笔。涂鸦约 3.6 秒，图标约 4.2 秒，标准码约 2 秒。点「跳过」直接看成品，点「重播」再看一遍。点「返回」，当前页向右淡出，露出上一张。开启系统的「减少动态效果」时会直接切换。
4. 标题旁的「能扫！」可以点开查看解码原文。确认无误后，在「保存」一行直接导出 PNG、SVG 或绘制过程视频。PNG 输出 2048 × 2048，SVG 保留矢量路径。视频为 1200 × 1200，约 9.5 秒。支持 H.264 的浏览器优先导出 MP4，其余视浏览器能力改用 WebM 或隐藏视频项。标准码可以在页面逐格绘制和重播，不支持视频导出。
5. 系统分享依赖浏览器支持和权限。重要作品请及时下载。

## 扫码与打印

- 涂鸦与图标用 QArt 方式选择填充位，给笔画留出空间，也会用掉部分纠错余量。手绘模式采用 L 级纠错。选短链接，手写文字尽量只填 2～4 个汉字或一两个英文单词。复杂汉字在较小尺寸下可能断笔。
- 新生成的涂鸦和图标会用五种墨水逐一检测。换色后会再次检查当前二维码，确认通过再开放保存。网页用 jsQR 分别检查清晰图、缩小图、低分辨率图、模糊图以及倾斜低对比度图，读回原文才允许保存。修改内容会立即停用旧作品的下载。页面不会访问二维码中的网址，也没有短链或后台跳转服务。
- 保留完整白边。展示和印刷前，用要使用的手机和尺寸实际试扫。手绘模式不适合所有读码器。链接很长、打印很小或需要常规编码时可在手绘容量不足时使用「切换到标准码」，使用 node-qrcode、标准填充和 M 级纠错。
- 输入框限制扫码内容 1800 个 UTF-16 代码单元。编码容量还与 UTF-8 字节数和二维码版本有关。手写文字最多 32 个字符，涂鸦最多 9 个汉字，实际可排字数受字形宽度等影响。超出范围会提示缩短。

## 二次开发

日常使用只需要 `index.html`。修改源码后在项目目录使用 Node.js 22 或更高版本重建。

```bash
npm ci
npm run build
npm test
```

- `src/page.html` 与 `src/style.css` 是界面，`src/app.js` 管理输入、历史、动画和导出。
- `src/page-turn.js` 沿用 Doodle QR 原版 320 毫秒的换页动效。`src/first-strokes.js` 在后台生成和检测新码时绘制三个定位框。导出的图片和绘制视频不含界面动画。
- `src/generate.js` 和 `src/worker.js` 调度多线程绘图、筛选候选图，处理长内容和标准模式。
- `src/engine/` 为手绘二维码引擎，`src/runtime/` 负责读回检测和动画视频。
- `src/lettering.js`、`src/motifs.js` 和 `src/hand.js` 提供单线字形、手绘素材和笔画转换。
- `assets/hanzi.json` 是可直接复制的文鼎授权笔画数据。每字按笔顺排列，点号分隔笔画，两个字符分别表示横、纵坐标，取值表在 `scripts/hanzi.mjs`。运行 `node scripts/hanzi.mjs` 可重新生成，修改后需重新构建。
- `assets/welcome.json` 是首屏示例的笔画数据，加载时同样需要解码检测。
- `build.mjs` 将应用打包为单个 HTML。若自行部署到网页，只需发布这个文件。服务器须允许本地页面的内联脚本、样式、data 图片及 blob 工作线程。

用独立解码器交叉验证二维码矩阵需要 Python 3.10 或以上版本。可在虚拟环境运行以下命令。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r tests/requirements.txt
.venv/bin/python tests/verify.py
```

该测试覆盖 13 个版本和 8 种掩码。它检查底层矩阵，成品还要经过浏览器里的实际图像检测。

## 代码与素材来源

参考页面为 [qr.321.market](https://qr.321.market/)。本项目从 [iarmankhan/doodle-qr 的 MIT 版本](https://github.com/iarmankhan/doodle-qr/tree/86665009d4947b10d3ec0890e574ac97457fb4f3) 引入手绘引擎、换页动效、墨水色板和主题配色、视频逻辑与扫码检测，并独立制作了中文界面、字形与素材，修改了文字排版、链接原文保留和检测逻辑。未确认参考站和该仓库的作者关系。算法背景可读 [Russ Cox 的 QArt Codes](https://research.swtch.com/qart)。

其他组件包括 [jsQR](https://github.com/cozmo/jsQR)、[node-qrcode](https://github.com/soldair/node-qrcode)、dijkstrajs 和 mp4-muxer。汉字笔画源自 [Hanzi Writer Data 2.0.1](https://github.com/chanind/hanzi-writer-data) 与 Make Me a Hanzi，提取、转换后的数据继续按文鼎公共授权书提供。各组件的版权与许可见 `licenses/`，已嵌入成品的HTML 许可模板。请在重新分发时保留相应声明。

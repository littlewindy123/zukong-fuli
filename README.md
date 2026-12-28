# 足控福利

Forma 是一套本地运行的三维足部动作展示和视频对照工具。项目包含 5 款虚拟模型的造型参数、8 段编排、14 段按关键姿势重建的动作和 5 组单机位跟踪数据。原片选段共 819 帧。受遮挡的动作和深度由模型推算。

## Day 2 · 足弓阴影与脚趾回勾

[![同款烟灰色薄袜，左边是上版，右边是新版。点击查看 8 秒同步实录。](promo/day2-sole-cover.jpg)](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/day2-sole.mp4)

[播放或下载左右同步视频](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/day2-sole.mp4) · [看这次的源码和复测方法](bijou/README.md)

看左边脚心那块三角形的暗影。用照片做参考时，我们高估了足弓的凹陷，渲染时内侧又没吃到足够的补光。今天把弧度调缓，重新分配了足底的间接光，也微调了小趾长度和弯曲时的趾根褶皱。

两边都是「初晴」穿烟灰色薄袜做「双足开合」。镜头、场景和动作时间一致。第 2 秒看足弓，第 3 秒看脚趾回勾。视频为 1920 × 1080、60 帧/秒、8 秒，无音轨。

[基础版](demo/forma.html) 可以直接下载后在浏览器里打开。视频里的新版使用独立的本地模型资源，仓库提供实时渲染源码和测试。

## 《夜色》

<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night.mp4"><img src="promo/forma-night-cover.jpg" alt="Forma 夜色，金链与绛红甲面" width="302"></a>

[播放或下载配乐版](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night.mp4) · [静音版](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night-silent.mp4) · [封面](promo/forma-night-cover.jpg) · [X 配文](promo/forma-night-X.txt)

18 秒竖版循环。画面来自项目的 WebGL 三维模型，使用原创配乐。两个版本均为 1080 × 1350、60 帧/秒的 H.264 视频。配乐版带有 AAC 立体声音轨。

## 在另一台电脑上打开

```sh
git clone https://github.com/littlewindy123/zukong-fuli.git
cd zukong-fuli
```

下载完成后，双击 [demo/forma.html](demo/forma.html) 即可离线使用基础版。它使用程序生成的网格，支持旋转、调整和线框预览，需要浏览器开启 WebGL 2。完整版的五组原片对照和三维动作放映室需要另备本地资源。

## 重建基础版

开发环境使用 Windows x64、Git 和 Python 3.12 或更新版本。测试环境为 Python 3.13。

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe prepare.py --build
```

脚本从固定版本获取 Humanoit 源码，并校验 Three.js、Tabler Icons、esbuild 和 fflate 软件包的 SHA-256。只需准备依赖时可省略 `--build`。构建结果在 `outputs/forma.html`，不会覆盖仓库内的演示文件。

## 继续开发完整版

准备好依赖后，在 `work` 目录执行相应脚本。本地专用资源不会随仓库分发。

1. 模型与皮肤。使用本机获授权的包和转换流程。现有脚本 `acquire.mjs` 读取本地 `body.pack`，`limb.mjs` 把 `form.bin` 转换为 `legs.gz`。需另备 `porcelain-color.png`、`porcelain-gray.png` 与 `porcelain-normal.png`。
2. 三维研究版。模型与纹理齐备后执行 `python feet.py study`，生成 `work/study.html`。
3. 完整展示。另需 `shapes.json`、`pair-cards.json` 以及 `tracking/paired0.mp4` 到 `tracking/paired4.mp4` 等本地预览和对照片段。第二、第四、第五组另有同帧素足版，命名为 `paired1-clear.mp4`、`paired3-clear.mp4` 和 `paired4-clear.mp4`。执行 `python feet.py dev`，生成 `work/test-feet.html`。
4. 放映室。使用 Node.js、Playwright、FFmpeg 和 Python 视频依赖。准备本地的 `tracking/first-frames.json` 和视频后运行 `node tracking/reel-record.cjs`，再运行 `python tracking/build-screen.py verify`。生成的离线页面与 `forma-clips` 目录需要放在一起。

## 代码目录

- [宣传片制作](promo/README.md) 包含拍摄、剪辑、配乐、片名合成和逐帧验证脚本。

- `work/feet.py` 组装交互展示，`work/curator.js` 与 `work/bare-ui.js` 管理播放和视角。
- `work/motion-*.js`、`work/pose-viewer.js` 负责驱动脚踝、前掌和脚趾。
- `work/tracking/` 包含拟合、轨迹、碰撞检查、渲染和端到端测试。
- `work/screen.tpl`、`work/screen.js`、`work/screen.css` 组成静音放映室。
- `work/model.py` 和 `work/build.py` 提供不依赖真人视频和 Epic 模型的早期程序化示例。

## 本地资源

公开仓库包含项目源码、去标识化的数值参数、基础示例、Day 2 对比视频与《夜色》宣传素材。完整版本另需在本机依法取得的人体模型、皮肤贴图及自行提供的视频和预览文件。请将这些资源保留在本地。请勿公开含有授权资源的 HTML、未获授权的原始片段、用户资料或登录凭据。

## 依赖

Humanoit 基于 [azakhary/humanoit](https://github.com/azakhary/humanoit/tree/29ef3b4d429ff6211194d36fe369158e784d0e1c) 的代码，局部修改见 `work/patches`，随附原 MIT 许可声明。另使用 Three.js、Tabler Icons 和 fflate。第三方资源适用各自的许可条款。

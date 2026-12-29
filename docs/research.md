# 早期动作研究与本地放映室

[项目首页](../README.md) · [离线工作室](../demo/README.md) · [Bijou](../bijou/README.md)

早期的 `work/` 管线用于让三维模型和单机位视频在同一动作时刻对齐。它包含 5 款虚拟模型的造型参数、8 段编排、14 段按关键姿势重建的动作及 5 组单机位跟踪数据。参考选段共计 819 帧。被遮挡的部分和深度由模型估算。原片未随仓库分发。

## 代码入口

- [feet.py](../work/feet.py) 组装展示页面，[curator.js](../work/curator.js) 与 [bare-ui.js](../work/bare-ui.js) 管理播放与视角。
- [pose-viewer.js](../work/pose-viewer.js) 与 `work/motion-*.js` 驱动脚踝、前掌和脚趾。
- [tracking](../work/tracking/) 包含拟合、轨迹、碰撞检查、渲染和端到端测试。
- [screen.tpl](../work/screen.tpl)、[screen.js](../work/screen.js) 和 [screen.css](../work/screen.css) 组成静音放映室。

## 使用已有资源重建

先按[基础环境说明](../demo/README.md#构建和复测)准备依赖，在根目录运行 `python prepare.py`。以下命令从 `work` 目录执行。

1. 模型与皮肤。使用本机获授权的包和转换流程。现有脚本 `acquire.mjs` 读取本地 `body.pack`，`limb.mjs` 把 `form.bin` 转换为 `legs.gz`。需另备 `porcelain-color.png`、`porcelain-gray.png` 与 `porcelain-normal.png`。
2. 三维研究版。模型与纹理齐备后执行 `python feet.py study`，生成 `work/study.html`。
3. 完整展示。另需 `shapes.json`、`pair-cards.json` 以及 `tracking/paired0.mp4` 到 `tracking/paired4.mp4` 等本地预览和对照片段。第二、第四、第五组另有同帧素足版，命名为 `paired1-clear.mp4`、`paired3-clear.mp4` 和 `paired4-clear.mp4`。执行 `python feet.py dev`，生成 `work/test-feet.html`。
4. 放映室。使用 Node.js、Playwright、Chrome、FFmpeg 和 [Python 视频依赖](../requirements-video.txt)。准备 `tracking/first-frames.json` 和本地视频后运行下列命令。生成的离线页面需要与 `forma-clips` 目录放在一起。

```powershell
$env:FFMPEG = (Get-Command ffmpeg).Source
node tracking/reel-record.cjs
python tracking/build-screen.py verify
```

## 依赖与素材范围

- 公开工作室使用程序生成的网格。Bijou 和放映室另需兼容的本地人体模型、贴图或视频。生成的本地页面可能内嵌这些内容，请保留在本机。
- [Humanoit](https://github.com/azakhary/humanoit/tree/29ef3b4d429ff6211194d36fe369158e784d0e1c) 的固定版本和补丁见 [prepare.py](../prepare.py) 与 [work/patches](../work/patches/)。[上游 MIT 声明](../work/patches/LICENSE-HUMANOIT) 适用于对应代码。
- 另使用 Three.js、Tabler Icons、fflate 和 esbuild。依赖及素材遵循各自的许可条款。随附的第三方声明不授予整个项目或影片的使用许可。

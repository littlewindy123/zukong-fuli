# Forma · 影片与动作对照

[返回项目首页](../README.md) · [打开双视图的步骤](../demo/README.md) · [白露的实现](../bijou/README.md)

## 白露 V6 · Foot Rig in Motion

<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4"><img src="bailu-v6-cover.jpg" width="344" alt="白露 V6 的雾蓝菱格、银月脚链与关节示意"></a>

[完整短片](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4) · [原尺寸封面](bailu-v6-cover.jpg)

**前 7.60 秒看表面，后 7.60 秒看关节。** 两段按同一时间表演示提踵、离地、屈伸和落地。骨骼外形用于解释绑定，着色点标示动作涉及的关节。

| 内容 | 参数 |
| --- | --- |
| 成片 | H.264，1080 × 1350，60 fps，912 帧，英文字幕，无音轨 |
| 双视图 | [demo/index.html](../demo/index.html) 同时读取原片和偏移 456 帧的画面，各取转场前的 6.50 秒 |
| 首页动图 | [7.60 秒循环](forma-motion.webp)，两路已渲染画面同步排列，20 fps，另有[静帧](forma-motion.jpg) |
| 造型 | 白露、雾蓝菱格、银月脚链。本地构建使用 `?shape=13&sock=6&jewel=4&panel=look#window`，袜厚调到 13 |

影片的动作、甲面图案、机位和灯光为拍摄专用。上述参数可打开同款脚型与配饰。公开回放页只播放渲染结果。

## Day 2 · 足弓阴影与回勾

[![初晴双足开合，左右分别为历史调整前后](day2-sole-cover.jpg)](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/day2-sole.mp4)

[8 秒同步视频](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/day2-sole.mp4) · [当前版本复测](../bijou/README.md#回勾时的袜面贴合)

左右都是初晴穿烟灰薄袜做「双足开合」。同一机位下，第二秒看足弓的三角形阴影，第三秒看趾根的形态和袜面。历史版本在回勾时仍有局部穿插。视频为 1920 × 1080、60 fps，无音轨。

## 夜色

<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night.mp4"><img src="forma-night-cover.jpg" alt="夜色，金链与绛红甲面" width="302"></a>

18 秒，4:5 竖构图，1080 × 1350，60 帧/秒。1080 帧 WebGL 三维画面，原创电钢琴与鼓点，80 BPM。片头和片尾的签名跨越循环接点。

[配乐版](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night.mp4) · [静音版](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night-silent.mp4) · [封面](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/forma-night-cover.jpg) · [配文](https://github.com/littlewindy123/zukong-fuli/blob/main/promo/forma-night-X.txt)

| 起始秒数 | 素材 | 镜头 |
| --- | --- | --- |
| 0 | unison | 纱袜与绛红色甲面 |
| 2.25 | glint | 黑色坡跟，金链向前滑过 |
| 4.50 | mirror | 银色甲面近景 |
| 6.75 | petal | 白花在双脚交叠时翻转 |
| 9.75 | roll | 同一空间中转向足底 |
| 12 | swivel | 珍珠脚链与提跟 |
| 14.25 | velvet | 镜面轻触 |
| 16.50 | unison | 收回，接回第一帧 |

### 继续制作

公开目录保留成片与制作脚本。完整工作副本另含本地录制素材、母版、配乐和题字运行库。只需观看时直接使用上方 MP4。以下命令从工程的 `promo` 目录运行。

- 使用 Python 3.13、NumPy、SciPy、OpenCV、Node.js 24、Chrome、FFmpeg 及 FFprobe。将 FFmpeg 和 FFprobe 放入 PATH。
- `film/index.html` 是 HyperFrames 时间轴。完整版用 `film/picture.mp4`、`film/score.wav` 和本地 GSAP 即可预览。时间轴由 HyperFrames 播放器或导出脚本控制。
- 仅重做片名、混音或成片时，可直接沿用完整工作副本里的无字画面，跳过录制和剪辑。导出默认写入 `../outputs`。下方命令改用新目录，以保留已有成品。

```powershell
python -m pip install numpy scipy opencv-python
npm install --no-save --ignore-scripts playwright@1.62.1 gsap@3.14.2 hyperframes@0.10.57
Copy-Item -LiteralPath node_modules/gsap/dist/gsap.min.js -Destination film/gsap.min.js
$env:FORMA_OUTPUT = 'proof/export'
python score.py
node titles.cjs
python master.py
python verify.py
```

### 重录与重剪

工作副本里的 `shots` 保存五个新录镜头，另有两组毛绒鞋素材可替换使用。既有动作位于 `../work/tracking/screen-renders`。要重录，请在工作副本里生成 `../work/study.html`，再运行以下命令。已有素材时，只执行最后一条即可更新无字画面。

```powershell
node capture.cjs test
node capture.cjs render
python edit.py
```

`edit.py` 中的 `cuts` 表控制源帧范围、景别与色调。剪辑结束后，重新执行题字、合成与验证步骤。`verify.py` 校验视频流一致性、音轨、时长、画面亮度和首尾接点，并生成 `proof/final.jpg` 供逐镜检查。

# Forma · 夜色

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

## 继续制作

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

## 重录与重剪

工作副本里的 `shots` 保存五个新录镜头，另有两组毛绒鞋素材可替换使用。既有动作位于 `../work/tracking/screen-renders`。要重录，请在工作副本里生成 `../work/study.html`，再运行以下命令。已有素材时，只执行最后一条即可更新无字画面。

```powershell
node capture.cjs test
node capture.cjs render
python edit.py
```

`edit.py` 中的 `cuts` 表控制源帧范围、景别与色调。剪辑结束后，重新执行题字、合成与验证步骤。`verify.py` 校验视频流一致性、音轨、时长、画面亮度和首尾接点，并生成 `proof/final.jpg` 供逐镜检查。

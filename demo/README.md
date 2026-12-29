# 公开演示 · Forma

[返回首页](../README.md) · [English](../README.en.md) · [白露 V6 的源码和测试](../bijou/README.md)

## 选择入口

| 想做的事 | 打开 | 本地文件 |
| --- | --- | --- |
| 改造型、旋转、播放、导出图片 | [三维工作室](forma.html) | 只需 `forma.html`，浏览器需支持 WebGL 2 |
| 对照成片的材质与关节 | [白露 V6 同步回放](index.html) | 保留 `demo/` 和 `promo/` 的相对位置，浏览器需支持 H.264 |

在 GitHub 打开 HTML 链接会看到文件页。只取工作室时，用文件页的 **Download raw file** 下载，随后用浏览器打开。体验两个入口可[下载仓库 ZIP](https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip)，解压后打开 `demo/index.html`。两页都可离线运行。

## 跟着看一次回勾

1. 在工作室点 **聚焦足趾**，选 **足底**，再开 **关节示意**。
2. 把进度条拖到 **1.15 s** 和 **3.20 s**。前一次抬趾，后一次回勾。拖动后动作会暂停，仍可旋转和缩放。
3. 切换 **足趾** 调整第二趾长度。关节中心从调整后的网格截面重新计算，甲片和皮肤使用同一套运动权重。
4. 在 **外观** 选 **白模** 观察轮廓，切回 **日光** 或 **暮蓝** 恢复材质。**导出图片** 会保留当前角度、动作和可见的辅助线。

![公开工作室的前掌近景、关节示意与外观面板](studio.jpg)

### 常用操作

| 操作 | 工作室 | V6 同步回放 |
| --- | --- | --- |
| 播放或暂停 | 播放按钮，或页面空白处聚焦时按空格 | 同左 |
| 检查局部 | `G` 聚焦足趾，`F` 重新取景 | 选「叠加」后拖动白线 |
| 调整观察角度 | 拖动旋转，右键拖动平移，滚轮或双指缩放 | 成片保留原机位 |
| 精确定位 | 进度条每格 0.01 秒 | 左右方向键或步进键，每次移动 1/60 秒 |
| 撤销与重做 | `Ctrl/Cmd + Z`，`Ctrl/Cmd + Shift + Z` | 不编辑模型 |

可用 `?lang=en` 或 `?lang=zh` 指定界面语言。工作室的动作时间、相机和关节显隐独立于造型历史。切换语言不会丢失这些状态。

## 两套画面如何生成

**工作室** 由 [model.py](../work/model.py) 生成网格。[toe-rig.js](../work/toe-rig.js) 为拇趾设置两个转动点，其余各三个。连续权重将每段的旋转平滑传给皮肤和甲片。标记跟随同一组变换。整足围绕后跟接触区微调角度，给回勾留出空间。模型用于造型和动画观察。

**同步回放** 读取[同一条成片](../promo/bailu-v6.mp4)的两个时间段。右侧比左侧晚 456 帧，对应同一动作时刻。对照页取每段转场前的 6.50 秒，完整短片保留转场和字幕。关节标记来自动画绑定，骨骼表面是示意。页面只读取视频，不解包 V6 模型。

## 构建和复测

已有工作室文件无需安装依赖。从源码构建使用 Windows x64、Git、Python 3.12 或更新版本，在仓库根目录运行。

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe prepare.py --build
```

[prepare.py](../prepare.py) 下载固定版本的依赖，校验包的 SHA-256，在临时目录中生成网格并打包到 `outputs/forma.html`。它保留仓库里的 `demo/forma.html`。仅准备依赖可省略 `--build`。

以下命令需要 Node.js 20 或更新版本和 Chrome。在非默认安装位置时，可以将 `CHROME` 设为浏览器可执行文件路径。

```sh
npm install --no-save --no-package-lock --ignore-scripts playwright-core@1.66.1 three@0.181.2 three-mesh-bvh@0.9.5
node demo/smoke.cjs
node demo/replay-check.cjs
node demo/mesh-check.cjs demo/forma.html --stress --mixed
```

| 检查 | 覆盖范围 |
| --- | --- |
| [smoke.cjs](smoke.cjs) | 离线 WebGL 输出、撤销重做、切换左右足、时间轴、关节、双语、窄屏和 PNG 下载 |
| [replay-check.cjs](replay-check.cjs) | 两路播放时钟、循环、步进、变速、叠加分界线和横竖屏 |
| [mesh-check.cjs](mesh-check.cjs) | 从 WebGL 读取实际皮肤顶点和索引，在前掌区域检测不共享顶点的三角面。默认 21 个姿势，两个选项一起启用时共 221 个 |

复测新构建时，将 `outputs/forma.html` 作为第一个参数传给 `smoke.cjs` 或 `mesh-check.cjs`。网格检测跳过甲片及长度不超过 0.0001 毫米的交线。它只覆盖脚本中列出的参数和时刻，无法判断造型是否自然。Bijou 的模型、袜面、挂饰与录制另有[本地检查](../bijou/README.md#复测)。

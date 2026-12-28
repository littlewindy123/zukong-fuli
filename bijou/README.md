# Forma · 珠光

[看 Day 2 同步对比视频](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/day2-sole.mp4) · [回到项目首页](../README.md)

这一版研究一个容易混淆的问题。照片里的深色区域可能来自遮光，也可能来自实际轮廓。我们把脚型、姿势、相机和光照拆开检查。先从侧面和白模看足弓轮廓，再用正面同机位看光照，最后检查双脚运动时的变化。

## 代码入口

| 想看什么 | 文件 |
| --- | --- |
| 静止时的足弓和趾根、离地后的前掌和脚跟 | [plantar.js](src/plantar.js)、[window-form.js](src/window-form.js) |
| 脚趾比例、甲床和关节位置 | [morph.js](src/morph.js)、[digit-chain.js](src/digit-chain.js) |
| 足弓补光、皮肤褶皱和袜面 | [surface.js](src/surface.js)、[form.js](src/form.js)、[silk.js](src/silk.js) |
| 实录里的「双足开合」与新动作「轻展回勾」 | [flexion.js](src/flexion.js)、[studies.js](src/studies.js) |
| 脚踝与小腿联动 | [ankle.js](src/ankle.js)、[motion.js](src/motion.js) |

实录两边都用同一套「双足开合」动作。每一帧用相同的动作时间分别驱动两个版本。镜头和袜子设定相同，左边为优化前，右边为优化后。对比包含模型和渲染两方面的改动。前掌回勾到最大时，袜面局部仍有轻微穿插。

## 不带模型检查源码

从仓库根目录运行。沿用项目的 Windows x64、Git 和 Python 3.12 以上环境。根目录的准备脚本固定了依赖版本。

```powershell
python prepare.py
python bijou/build.py --check
```

检查会打包 JavaScript 并验证界面模板、图标和资源占位符。它不会读取私人模型。只想体验公开的程序化基础版，可以直接下载 [demo/forma.html](../demo/forma.html)。

## 用已有的本地资源构建

本目录包含模拟器源码。公开版本没有人体网格、原始皮肤贴图、真人视频或含模型的打包网页。渲染实录使用本地授权资源。已有兼容资源包的开发者可将 `BIJOU_ASSETS` 指向私有资源目录。默认读取 `bijou/.cache`，需要 `model.gz`、`model.json`、`grain.webp` 和 `walnut.webp`。依赖默认读取根目录的 `work`，也支持用 `BIJOU_VENDOR` 指定已有依赖目录。

```powershell
python bijou/build.py
```

输出到 `outputs/bijou/index.html`。在支持 WebGL 2 的浏览器里打开并在地址结尾加 `#window-unwind`，即可进入初晴的「轻展回勾」。切换至「双足开合」可以复查视频动作。

## 复测

使用 Node.js 和 Playwright，在仓库根目录运行。已安装 Chrome 时可以设置 `CHROME` 为浏览器可执行文件路径，或者使用 Playwright 的 Chromium。

```powershell
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node bijou/tests/inspect.cjs unwind-check
$env:STEPS = 'bloom,unwind'
$env:SHOES = '0'
node bijou/tests/inspect.cjs continuity
```

`unwind-check` 以每秒 60 次采样检查 8.8 秒的关节动画，覆盖循环接缝、脚踝对齐、趾端位移和取景范围。结果写入 `outputs/bijou/checks`。

如需复查前掌皮肤是否相交，可额外用 Blender 4.5 执行以下步骤。完整导出会占用约 1.4 GB 空间，建议用数据盘。

```powershell
$env:CHECKS = '{"still":1,"unwind":528,"bloom":384}'
node bijou/tests/inspect.cjs window-check
$env:USER_TMP = (Resolve-Path 'outputs/bijou/checks/retake').Path
blender -b --factory-startup --python-exit-code 1 --python bijou/tests/window-check.py
```

本次抽样未发现两段动作的前掌皮肤三角面相交。检测不包括袜面、鞋和甲床，也无法判断外观是否自然。

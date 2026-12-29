# Bijou · 白露 V6

[项目首页](../README.md) · [公开工作室](../demo/forma.html) · [Day 2 同机位对照](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/day2-sole.mp4)

Bijou 是 Forma 的双足动画与材质实验。它在同一套绑定上切换 **14 款脚型、16 段动作、10 款袜子和 7 款脚链**。仓库提供源码和测试。运行这套场景需要本地模型与贴图，基础工作室使用独立的程序化网格。

### 先看这三个时刻

下表的地址后缀用于本地构建的 `outputs/bijou/index.html`。每次只改一个参数，便于区分视角、动作和材质对轮廓的影响。

| 观察点 | 地址后缀 | 应看到的变化 |
| --- | --- | --- |
| 放松，0.60 s | `?shape=13&tick=360&view=toes#window-unwind` | 中间三趾互相靠近，趾腹侧缘略微压平 |
| 舒展，1.40 s | `?shape=13&tick=840&view=toes#window-unwind` | 相邻趾腹离开，挤压形变随之消退 |
| 回勾，2.68 s | `?shape=12&sock=2&tick=1608#window-bloom` | 观察初晴的烟灰袜尖是否持续包住前掌 |

## 代码入口

| 想看什么 | 文件 |
| --- | --- |
| 静止时的足弓和趾根、离地后的前掌和脚跟 | [plantar.js](src/plantar.js)、[window-form.js](src/window-form.js) |
| 脚趾比例、甲床和关节位置 | [morph.js](src/morph.js)、[digit-chain.js](src/digit-chain.js) |
| 足弓补光、皮肤褶皱和袜面 | [surface.js](src/surface.js)、[form.js](src/form.js)、[silk.js](src/silk.js) |
| Day 2 的「双足开合」与新动作「轻展回勾」 | [flexion.js](src/flexion.js)、[studies.js](src/studies.js) |
| 脚踝与小腿联动 | [ankle.js](src/ankle.js)、[motion.js](src/motion.js) |
| 脚链、吊坠和搭配存档 | [pearls.js](src/pearls.js)、[charms.js](src/charms.js)、[collection.js](src/collection.js) |
| 逐趾轴线、甲片贴合与接触形变 | [bailu-axis.js](src/bailu-axis.js)、[bailu-beds.js](src/bailu-beds.js)、[bailu-contact.js](src/bailu-contact.js) |
| 录制、回放与旧数据校验 | [take.js](src/take.js)、[collection.js](src/collection.js) |

Day 2 短片以同一机位、同一袜款和相同动作时间对照两个历史版本。第二秒看足弓的明暗变化，第三秒看回勾时的前掌。片中仍可见当时的袜面穿插。复测当前实现请使用上表入口。

## 回勾时的袜面贴合

当前源码让袜面采样点和皮肤使用相同的软组织位移，再按关节姿势计算包裹轮廓。在趾背和位置较低的小趾外缘增加采样点，并保留前掌卸力回弹后最突出的部分。动作幅度、面料厚度和透明度保持原样。

在本地构建的 `index.html` 地址后加 `?sock=2#window-bloom`，查看「初晴」穿烟灰薄袜做「双足开合」。在 2.68 秒附近暂停，观察两侧前掌。换成 `?sock=2#window-unwind` 可以检查「轻展回勾」的 3.05 秒附近。省略 `sock` 时仍以原肤打开。

可用 `shape` 选择脚型，编号 0 至 13 与脚型面板顺序一致，默认 12（初晴）。在内置动作中，`tick` 以 1/600 秒为单位暂停，复查 60 帧每秒的检测记录时，用从 0 开始的帧号乘 10 即可。省略 `tick` 可正常播放。

- `?shape=10&sock=2&tick=690#window-unwind` 定位到「水仙」烟灰薄袜的前掌，动作时间为 1.15 秒。
- `?shape=6&sock=2&tick=2600#window-bloom` 定位到「木槿」烟灰薄袜的小趾外侧，动作时间约为 4.33 秒。

## 白露与渔网袜

打开脚型面板选择「白露」，或在本地构建的页面地址后加 `?shape=13#window`。在同一视角切换「初晴」和「白露」，可以对比前掌宽度、趾长顺序和跟部轮廓。原先的脚型编号和默认脚型不变。

[白露的形变函数](src/bailu.js) 在共用的成年足部网格上重塑前掌、足弓、后跟和内外踝。第六版保留原编号和配饰。每根脚趾的长度、关节、趾腹和甲床由[趾形参数](src/bailu-digits.js)共同控制。只在切换脚型时沿网格邻边平滑趾根，保留趾缝和甲床的边界。足底由承重转为离地时，限制软组织的回弹幅度，同步修正光照法线。

改趾长时，白露沿用上一组足部基础形状并重新计算各趾的局部形变。调整前掌宽度或其他基础参数时会重建缓存。先在校准宽度下处理趾腹和侧缘，再还原目标宽度，避免把相邻趾根一并拉过中线。

使用 `?shape=13#window-fold` 观察展趾和卷趾。白露赤足版的二、三趾分别控制弯曲幅度，还原实拍中卷曲的先后。切换动作时该修正跟随混合权重变化。使用 `?shape=13&tick=360#window-unwind` 可在 0.60 秒暂停，观察放松时趾腹的弧度。用 `?shape=13&tick=360&view=toes#window-unwind` 可直接进入白露的前掌近景。此入口会收起动作面板，保留原有的播放、旋转和缩放。

第六版沿[趾体中线](src/bailu-axis.js)同步校正皮肤、甲片和关节，减少放松时的侧偏。[趾侧轮廓](src/bailu-profile.js)按趾分别收放，[甲片与甲床](src/bailu-beds.js)共用局部坐标。脚离地放松时减轻近端的弯曲，末端仍保留弧度。主动展趾和回勾按五趾的驱动力逐渐接管动作。双脚靠近时限制大幅展趾的拇趾外展，深回勾时为第四趾留出空间。五张独立生成的参考图仅用于外形判断，参数为模型造型值。

[相邻趾腹形变](src/bailu-contact.js) 只在白露赤足离地放松时介入。二、三趾和三、四趾分开计算。每次换脚型时，在两侧趾腹选取采样点，预先计算皮肤受挤后的位移和法线。动作播放时在前掌坐标系中估计两侧间距，绕趾根关节分摊收拢角度，贴近的侧面略微压平，趾腹下方相应隆起。展趾、承重、主动卷曲或穿鞋袜时退出这组形变。另在赤足负重侧倾、第三趾先于第四趾弯曲时，让外侧两趾绕趾根稍微外展，为第四趾留出空间。两组驱动是无量纲的造型权重，不能用于测量真实压力。

[皮肤着色](src/surface.js) 用随关节运动的五段线估算相邻脚趾的遮光，再根据光源方向、皮肤厚度和接触状态近似透光。趾甲周围和受压区保留阴影。透光仅作用于白露皮肤，在叠加袜面之前计算。

足底的回弹量按跖骨头下方和各趾的软组织分别计算，甲床不随足垫增厚。提踵时以当前皮肤采样点补偿原肤的离地间隙，穿袜或鞋时保持原有的接触解算。离地放松时减淡趾腹横纹，卷趾时恢复部分纹理。趾根浅处补入散射光，保留趾缝深处的遮光。白露的两款渔网袜使用同一套网线坐标连接脚背与趾套，在足弓和后跟补充网格行距变化及柔和的线边阴影。

- `?shape=13&sock=9#window-unwind` 让白露穿墨茶渔网做轻展回勾。
- `?shape=13&sock=10&panel=look#window` 打开栗棕细网，进入搭配面板调节粗细。

网眼使用材质计算两组交叉纱线，袜尖由动态袜面跨过趾缝。两层衔接处沿相机视线把贴肤层投影到袜面，避免脚背出现两套错开的网纹。穿插检测检查几何包裹面，重影需要另看斜前方和足底的实机画面。

### 录制和回放

录制会保存卷趾动作在混合过程中的权重。过去只存通用关节值，白露回放时第二、三趾会偏离原轨迹。新增的第 28 个值仅在需要时写入。旧的 16、19 和 27 值格式仍可读取，回放保留旧效果。历史数据里没有的驱动无法反推。

## 试穿和切换动作

进入「搭配」选择丝袜和脚链，点「动作」切换。新花纹会跟随脚背曲面，在袜尖接缝处渐隐。脚链可点按或拖动，放开后会自然摆回。搭配存档保留袜款、厚度和脚链编号，原来的编号仍然有效。

雾蓝菱格在足弓外侧延长了花纹向足底展开的过渡，以减少菱线在弧面上折回。星芒的小星和青玉的尾珠也可以单独点按或拖动。更换脚链、摘下脚链或穿鞋后，旧的点击区域会随之清除。

| 参数 | 原有编号 | 新增编号 |
| --- | --- | --- |
| `sock` | 0 原肤、1 珍珠白、2 烟灰、3 墨黑、4 月白针织 | 5 莓红点纱、6 雾蓝菱格、7 香槟细闪、8 墨藤蕾丝、9 墨茶渔网、10 栗棕细网 |
| `jewel` | 0 无、1 珍珠、2 黑曜、3 金坠 | 4 银月、5 青玉、6 樱结、7 星芒 |

- `?shape=12&sock=6&jewel=4&panel=look#window` 打开搭配面板，试穿雾蓝菱格和银月脚链。
- `?shape=10&sock=4&tick=1680#window-cross` 暂停在「交叠轻摆」中点。此时切换至「双足开合」，从侧面观察后脚的袜尖经过前脚跟。
- `?shape=10&sock=1&tick=2520#window-rise` 暂停在「提踵落地」的第 252 帧。帧号从 0 开始。

`#window-` 后可接任一内置动作的编号。校正前掌与地面的接触时，袜面沿前掌局部方向压平，避免提踵时纱线折回。模型根据内侧实际宽度分配袜尖空间，根据实际腿围调整小腿角度。退出或进入「交叠轻摆」时，按另一只脚的高度和角度调整前后间距，动作和过渡时长不变。

## 不带模型检查源码

从仓库根目录运行。构建支持 Windows 和 Linux 的 x86-64 环境，需要 Git 和 Python 3.12 或更新版本。根目录的准备脚本固定了依赖版本。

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

输出到 `outputs/bijou/index.html`。在支持 WebGL 2 的浏览器里打开并在地址结尾加 `#window-unwind`，即可进入初晴的「轻展回勾」。切换至「双足开合」可以复查 Day 2 的动作。

## 复测

### V6 回归样本

下表记录了本地构建使用 [`2c1e2d9`](https://github.com/littlewindy123/zukong-fuli/commit/2c1e2d9d4fccb76b3c3a86f94fce85efaaa09bba) 的模型与动作代码时得到的结果。距离单位为模型空间的毫米。下方命令可复测相同的动作与参数。

| 检查 | 样本 | 结果 |
| --- | --- | --- |
| 白露前掌 | 42 组姿势与 9 组手调，双足 | 102 只前掌未检出自交，双脚间未检出相交 |
| 录制回放 | 卷趾切回静止，检查十片趾甲 | 中心位置最大偏差 0.0213 mm，检查阈值 0.08 mm |
| 初晴烟灰薄袜 | 双足开合和轻展回勾，60 Hz | 912 帧中未检出袜面与身体、双袜或双腿之间的穿插 |
| 白露雾蓝菱格及两款渔网 | 每款 1 个静止姿势、4 个动作和 3 个过渡，3 Hz | 合计 279 个采样时刻未检出上述穿插 |

袜面样本没有启用袜面自交检查。检测覆盖选定的姿势与采样时刻，无法排除其他组合、连续帧之间或材质纹理上的问题。公开仓库的 [GitHub Actions](https://github.com/littlewindy123/zukong-fuli/actions/workflows/demo.yml) 单独检查程序化工作室和成片回放。

### 运行方法

使用 Node.js 和 Playwright，在仓库根目录运行。已安装 Chrome 时可以设置 `CHROME` 为浏览器可执行文件路径，或者使用 Playwright 的 Chromium。

```powershell
npm install --no-save --package-lock=false playwright three@0.181.2 three-mesh-bvh@0.9.5
npx playwright install chromium
node bijou/tests/inspect.cjs bailu-check
node bijou/tests/inspect.cjs take-check
node bijou/tests/inspect.cjs wardrobe-check
node bijou/tests/inspect.cjs unwind-check
$env:STEPS = 'bloom,unwind'
$env:SHOES = '0'
node bijou/tests/inspect.cjs continuity
node bijou/tests/inspect.cjs silk-check
```

- [take-check](tests/take-check.cjs) 对照录制与回放时十片趾甲中心的位置，要求偏差小于 0.08 毫米。还检查动作混合、旧存档和非法权重。
- [wardrobe-check](tests/wardrobe-check.cjs) 保存再恢复一组搭配，实际拾取星芒小星和青玉尾珠，检查拖动、卸下和窄屏按钮。
- [unwind-check](tests/unwind-check.cjs) 以每秒 60 次采样检查 8.8 秒的关节动画，覆盖循环接缝、脚踝对齐、趾端位移和取景范围。结果写入 `outputs/bijou/checks`。

运行 `node bijou/tests/inspect.cjs bailu-check` 会检查默认白露双足的回弹量，确保在竖直抬升时足垫不会因卸力而反向移动。另查提踵姿势的最低点是否在地面以上 0.15 毫米以内。先抽查 42 个静止、动作或过渡姿势，再通过界面的滑块逐项修改第二趾长度、第三趾长度、趾距或前掌宽度，补测 9 个姿势。每组都检查左右前掌及双脚之间的相交。自交检测排除共享顶点的皮肤三角面，交线阈值为 0.0001 毫米。结果写入 `outputs/bijou/checks/bailu-check.json`。同时检查十片趾甲，要求甲底内圈位于皮肤内、甲面中心露在皮肤外。允许趾甲自由缘自然伸出。另查轻展回勾 0.60 秒时右脚两组趾腹均有挤压、1.40 秒已放开，并复测 3.83、3.91、3.96、4.04 秒回收段的趾缝。走步时另测 0.92、0.95、0.98 和 1.00 秒。袜面由下文的独立检查覆盖。

复测白露的雾蓝菱格、两款渔网袜及部分动作切换可使用以下采样设置。

```powershell
$env:SHAPES = '13'
$env:SOCK = '6,9,10'
$env:RATE = '3'
$env:MOTIONS = 'window,fold,bloom,unwind,sole'
$env:SWITCHES = 'bloom>unwind,unwind>fold,fold>bloom'
$env:PHASES = '2'
node bijou/tests/inspect.cjs silk-check
```

`silk-check` 默认检查「初晴」穿烟灰薄袜的「双足开合」384 帧和「轻展回勾」528 帧。它使用 `three-mesh-bvh` 对变形后的三角面求交，包括袜面与本脚或另一只脚的皮肤、甲面，两只袜面之间，以及两腿和双脚之间。可选检查单只袜面上不共享顶点的面片。按着色器的丢弃阈值排除袜面不可见的部分。接地时从普通视角看不到的相交仍然记入结果。

| 环境变量 | 取值 |
| --- | --- |
| `SHAPES` | 脚型 0 至 13，默认 12 |
| `SOCK` | 穿袜编号 1 至 10，默认 2 |
| `RATE` | 每秒 1 至 240 帧，默认 60 |
| `MOTIONS` | 循环动作编号，另有 `still` 普通静止和 `window` 窗边静止。单独指定 `SWITCHES` 时只测过渡 |
| `SWITCHES` | 有方向的过渡，如 `cross>bloom,bloom>cross` |
| `PHASES` | 起点 0、1、2、3、4 依次表示开头、1/4、1/2、3/4 和最后一个采样帧，默认全部。静止出发只有一个起点 |
| `SELF` | 设成 1 增加袜面自身相交检查，耗时较长 |

除 `RATE` 和 `SELF` 外均支持逗号分隔列表和 `all`。可以先复查卷趾和双向切换，再扩大范围。

```powershell
$env:SHAPES = '12'
$env:SOCK = '1'
$env:MOTIONS = 'fold'
node bijou/tests/inspect.cjs silk-check

$env:SHAPES = '10'
$env:SOCK = '4'
$env:MOTIONS = 'wave,rise'
$env:SWITCHES = 'cross>bloom,bloom>cross'
$env:PHASES = '2'
$env:SELF = '1'
node bijou/tests/inspect.cjs silk-check
```

全量复测可将 `SHAPES`、`MOTIONS`、`SWITCHES`、`PHASES` 设为 `all`，`SOCK` 设为 `1,2,3,4`、`5,6,7,8` 或 `9,10`。在 60 帧每秒下，每个脚型和袜款组合有 6,185 个动作帧、2 个静止帧和 99,644 个过渡帧。完整过渡包括 16 个动作的 240 个有向切换以及进出两种静止姿势。建议按脚型和袜款分批运行。

结果写入 `outputs/bijou/checks`，默认文件为 `silk-check.json`。其他脚型在文件名中标明脚型、袜款和采样率。自选动作、过渡或自检的文件名带 `-extended`，同一组合后一次会覆盖前一次。每个用例按帧去重，发现相交时命令返回非零退出码。`hits` 为两侧袜面与本脚相交的面片对数，`across` 为两侧袜面与对侧身体、两袜之间的面片对数，`legs` 为两侧身体相交的面片对数，`folds` 为两侧袜面自身的结果。循环的帧号 0 为初态，过渡的帧号 0 为切换后第一次更新。

检测使用标准速度、同一脚型、无鞋、无饰品。它不覆盖任意切换时刻、手动触压、自定义录制或采样时刻之间的姿势。

如需复查前掌皮肤是否相交，可额外用 Blender 4.5 执行以下步骤。完整导出会占用约 1.4 GB 空间，建议用数据盘。

```powershell
$env:CHECKS = '{"still":1,"unwind":528,"bloom":384}'
node bijou/tests/inspect.cjs window-check
$env:USER_TMP = (Resolve-Path 'outputs/bijou/checks/retake').Path
blender -b --factory-startup --python-exit-code 1 --python bijou/tests/window-check.py
```

本次抽样未发现两段动作的前掌皮肤三角面相交。检测不包括袜面、鞋和甲床，也无法判断外观是否自然。

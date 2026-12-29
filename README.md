<p align="center">
<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="promo/forma-motion.jpg">
    <img src="promo/forma-motion.webp" width="100%" alt="Forma 白露 V6，同一段提踵和卷趾动作的表面渲染与关节回放。点击查看 15.2 秒短片。">
  </picture>
</a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4"><strong>技术短片</strong></a> ·
  <a href="https://github.com/littlewindy123/zukong-fuli/raw/refs/heads/main/demo/forma.html"><strong>离线工作室</strong></a> ·
  <a href="https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip">项目 ZIP</a> ·
  <a href="README.en.md">English</a>
</p>

# Forma · 三维足部建模与动画

脚趾放松时为什么看着还在用力？我们把五趾拆开看，逐个转到正面和侧面，再把它们放回同一段动作。**白露 V6** 调整了每根趾的轴线、关节弯曲和相邻接触。上方两幅画面共用同一套动作数据，左边看表面，右边看关节。

## 从这里开始

- **看成片。** [白露 V6](promo/bailu-v6.mp4) 长 15.2 秒，60 fps，英文字幕，无声。另有[高清封面](promo/bailu-v6-cover.jpg)。
- **对照关节。** 解压[项目 ZIP](https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip)，打开 `demo/index.html`。选「叠加」并拖动白线，或用方向键逐帧看。
- **调整模型。** 在 [forma.html](demo/forma.html) 文件页点 **Download raw file**，用支持 WebGL 2 的浏览器打开。单个文件即可离线使用。

工作室提供三种程序化预设。影片使用 **Bijou** 的白露模型。仓库包含白露的造型与动画代码，原始人体网格、贴图和参考影像保留在本地。

## 试一次回勾

在工作室按 `G` 聚焦足趾，打开「关节示意」，把时间从 **1.15 秒** 拖到 **3.20 秒**。再切到「足底」或「白模」，试着调短第二趾，观察关节位置和轮廓如何一起变化。

[![公开三维工作室，暮蓝灯光下的前掌近景与五趾关节示意](demo/studio.jpg)](demo/README.md)

[操作与构建指南](demo/README.md) · [网格生成](work/model.py) · [五趾运动链](work/toe-rig.js) · [离线测试](demo/smoke.cjs)

## V6 改了什么

- **放松与回勾分开调。** 减轻放松时的侧偏，让每根趾按自己的节奏弯曲。甲片与甲床共用局部坐标。[趾形](bijou/src/bailu-digits.js) · [甲床](bijou/src/bailu-beds.js)
- **贴合时给相邻趾留空间。** 中间三趾靠近时，接触侧略微压平。展开后释放这部分形变。袜尖则跟随前掌和软组织一起变化。[接触形变](bijou/src/bailu-contact.js) · [袜面](bijou/src/silk.js)
- **录制后还能对上原动作。** 保存卷趾的混合权重，回放时对照十片趾甲的位置。旧格式仍可读取。[录制回放](bijou/src/take.js) · [误差检查](bijou/tests/take-check.cjs)

Bijou 提供 14 款脚型、16 段内置动作、10 款袜子和 7 款脚链。短片使用雾蓝菱格与银月脚链，另行编排镜头和动作。骨骼外形用于解释动画绑定。

[白露 V6 实现与本地复测](bijou/README.md) · [影片与历史对照](promo/README.md) · [早期动作研究](docs/research.md)

## 帮我们看一眼

如果某个角度还是让你觉得别扭，欢迎[发一条反馈](https://github.com/littlewindy123/zukong-fuli/issues/new?template=motion.yml)。告诉我们**第几秒、哪个视角、哪根趾**，或者附上模型截图。我们会更容易复现你看到的问题。

[参与开发](CONTRIBUTING.md) · [公开演示检查](https://github.com/littlewindy123/zukong-fuli/actions/workflows/demo.yml) · [依赖与素材范围](docs/research.md#依赖与素材范围)

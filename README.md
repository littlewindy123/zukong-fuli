<p align="center">
<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="promo/forma-motion.jpg">
    <img src="promo/forma-motion.webp" width="100%" alt="Forma 白露 V6，同一段提踵和卷趾动作的表面渲染与关节回放。点击获取 15.2 秒短片。">
  </picture>
</a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4"><strong>白露 V6 短片 · MP4</strong></a> ·
  <a href="https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip"><strong>下载项目 ZIP</strong></a> ·
  <a href="demo/forma.html">单文件工作室</a> ·
  <a href="README.en.md">English</a>
</p>

# Forma · 三维足部动画工作室

**在浏览器里塑造脚型，实时预览五趾屈伸。** 改变一根脚趾的长度，Forma 会根据新轮廓重新定位关节。可以随时定格、360° 旋转模型，导出当前视角的 PNG。

## 白露 V6 · 从表面到骨架

脚跟抬起，雾蓝菱格随前掌弯曲，银月脚链轻轻摆动。**第 7.6 秒**，画面切到骨架，同一段提踵、卷趾与落地再次上演。这一次，每一趾的弯曲都能对应到具体的关节。

[下载完整短片](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4) · [高清封面](promo/bailu-v6-cover.jpg) · [更多作品](promo/README.md)

1080 × 1350 · 60 fps · 15.2 秒 · 英文字幕 · 无声

**双视图回放**　解压[项目 ZIP](https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip)，打开 `demo/index.html`。两路画面可以并排播放，也可以切到「叠加」，拖动白线对照同一帧的关节与轮廓。支持 0.25× 慢放和方向键逐帧查看。

## 从看动作到调模型

在回放页点「打开三维工作室」，直接进入下图的**回勾示例**。这里可以编辑埃及型、希腊型、罗马型三款程序化脚型，独立调整前掌宽度、足弓高度和五趾长度。

[![Forma 三维工作室，暮蓝灯光下的回勾姿势，五趾关节和星月甲面清晰可见](demo/studio.jpg)](demo/README.md)

- **动作与绑定**　示例停在 **3.20 秒**。在「足趾」里缩短第二趾，切到「足底」，把时间拖回 **1.15 秒**。来回拖动时间轴，观察关节如何带动趾尖抬起、回勾。
- **灯光与材质**　用「白模」检查轮廓，切到「日光」或「暮蓝」，搭配纯色、法式或星月甲面。
- **单文件离线运行**　在 [forma.html 文件页](demo/forma.html) 点 **Download raw file**，用支持 WebGL 2 的浏览器打开。选「整体 → 回勾示例」即可复现上图。

[工作室操作与构建](demo/README.md) · [网格生成](work/model.py) · [关节绑定](work/toe-rig.js) · [离线测试](demo/smoke.cjs)

## 白露 V6 的制作技术

我们用 **Bijou** 双足动画系统制作白露 V6。它支持 14 款脚型、16 段内置动作、10 款袜子和 7 款脚链。仓库提供白露的造型、动画代码与渲染回放。原始人体网格、贴图和参考影像保留在本地。公开工作室使用独立的程序化模型。

| 画面细节 | 实现 |
| --- | --- |
| 五趾有各自的放松方向和弯曲节奏，甲片随末节一起转动 | [趾形](bijou/src/bailu-digits.js) · [甲床](bijou/src/bailu-beds.js) |
| 中间三趾接触时侧面略微压平，分开后回弹，袜面随之变形 | [接触形变](bijou/src/bailu-contact.js) · [袜面](bijou/src/silk.js) |
| 从卷趾切回静止时保留动作混合权重，用十片趾甲的位置核对回放精度 | [动作录制](bijou/src/take.js) · [回放测试](bijou/tests/take-check.cjs) |

[Bijou 实现与复测](bijou/README.md) · [早期动作研究](docs/research.md) · [开发指南](CONTRIBUTING.md) · [公开演示检查](https://github.com/littlewindy123/zukong-fuli/actions/workflows/demo.yml) · [依赖与素材范围](docs/research.md#依赖与素材范围)

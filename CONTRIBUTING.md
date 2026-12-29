# 参与 Forma · Contributing

遇到一个不自然的姿势，给出能复现的观察就很有帮助。[提交反馈](https://github.com/littlewindy123/zukong-fuli/issues/new?template=motion.yml)时请尽量带上时间、视角和参数。例如「希腊型，足底视角，3.20 秒，第四趾回勾时向外跳」。

## 修改和验证

- **公开工作室** 改 [work/app.js](work/app.js)、[events.js](work/events.js)、[toe-rig.js](work/toe-rig.js)、[nail-finish.js](work/nail-finish.js)、[labels.js](work/labels.js)、[index.in](work/index.in) 或 [model.py](work/model.py)。从仓库根目录运行 `python prepare.py --build`，先检查 `outputs/forma.html`，准备更新演示时再同步到 `demo/forma.html`，运行 `python demo/build-check.py` 核对。
- **同步回放** 使用 [demo/index.html](demo/index.html) 和 [promo/bailu-v6.mp4](promo/bailu-v6.mp4)。注意两路时钟、拖动后的停帧与横屏播放。
- **Bijou** 在 [bijou/src](bijou/src/) 开发。没有模型时可用 `python prepare.py` 和 `python bijou/build.py --check` 验证打包。若有兼容资源，可补做[本地测试](bijou/README.md#复测)。

[公开检查命令](demo/README.md#构建和复测)覆盖浏览器交互、视频同步和前掌网格。涉及外观的改动，建议附一对同视角、同时间的截图，写明测试范围。请勿提交原始参考影像、私有模型、贴图、带有私有内容的生成页面或凭据。

## In English

A reproducible observation is useful on its own. Include the timestamp, view, preset and relevant controls in a [report](https://github.com/littlewindy123/zukong-fuli/issues/new?template=motion.yml).

Edit the source under `work/`, rebuild with `python prepare.py --build`, and test `outputs/forma.html` before updating the checked-in studio. Run `python demo/build-check.py` after copying it. The replay page reads one local MP4. Keep its two passes aligned when editing the player. See the [build and test commands](README.en.md#build-and-test).

For a visual change, include matched views where possible and name the checks you ran. Keep reference footage, licensed models, textures, embedded private builds and credentials local.

# 足控福利

Forma 是一套本地运行的三维足部动作展示和视频对照工具。项目包含 5 款虚拟模型的造型参数、8 段编排、13 段按关键姿势重建的动作和 5 组单机位跟踪数据。原片选段共 819 帧。受遮挡的动作和深度由模型推算。

## 代码目录

- `work/feet.py` 组装交互展示，`work/curator.js` 与 `work/bare-ui.js` 管理播放和视角。
- `work/motion-*.js`、`work/pose-viewer.js` 负责驱动脚踝、前掌和脚趾。
- `work/tracking/` 包含拟合、轨迹、碰撞检查、渲染和端到端测试。
- `work/screen.tpl`、`work/screen.js`、`work/screen.css` 组成静音放映室。
- `work/model.py` 和 `work/build.py` 提供不依赖真人视频和 Epic 模型的早期程序化示例。

## 本地资源

仓库只提供项目源码和去标识化的数值参数。完整版本另需在本机依法取得的人体模型、皮肤贴图及自行提供的视频和预览文件。请将这些资源保留在本地。避免提交内嵌资源的 HTML、渲染成片、用户资料或登录凭据。

## 依赖

Humanoit 基于 [azakhary/humanoit](https://github.com/azakhary/humanoit/tree/29ef3b4d429ff6211194d36fe369158e784d0e1c) 的代码，局部修改见 `work/patches`，随附原 MIT 许可声明。另使用 Three.js、Tabler Icons 和 fflate。第三方资源适用各自的许可条款。

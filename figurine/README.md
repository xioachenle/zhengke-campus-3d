# 冬日灭霸 · 3D 手办

根据提供的雪夜捧杯照片，制作了大头、短身比例的静态手办。姿势固定，没有动作、骨骼和蒙皮。没有改动校园游戏。眼镜、手指、围巾流苏、咖啡杯等都使用立体几何，衣服背面、鞋侧和帽子按参考造型补全。

- 双击 Winter-Thanos.html 可以离线查看精细模型。拖动旋转，滚轮或双指缩放，放大后按住 Shift 拖动可以上下移动。Home 键重置视角。点击摄影棚切换背景。雪景和飘雪只存在于预览页。
- Winter-Thanos.blend 是 Blender 4.5 工程，包含可编辑的分件、摄影机和灯光。按 F12 可以渲染。Winter-Thanos.png 是透明背景成图。
- Winter-Thanos.glb 含 124,556 个三角面，保留独立部件和顶点环境遮蔽，适合近看。Winter-Thanos-Lite.glb 含 36,495 个三角面和 5 组材质，适合场景展示，近看细节会简化。轻量版依赖顶点颜色，导入后请保留 COLOR_0。
- 模型约高 0.36 米，原点在两脚之间，GLB 使用 Y 轴向上，面向 +Z 轴，头部稍向一侧转动。在 Three.js 中将模型等比放大五倍，高度约为 1.8 米。

## 重建

用装有 bpy 4.5.3 及 numpy 的 Python 3.11 在此文件夹中执行 `python model.py --render`，再执行 `python lite.py`。denim.py 为牛仔裤和鞋的构建模块。脚本会重写同名成品，请另存手工编辑的工程。
用 Node.js 执行 `npm install` 再运行 `node build.cjs`，将精细模型、Three.js、界面和脚本合成离线网页。如需复测，安装 Playwright 和 Chromium 后运行 `node check.cjs` 和 `node check-lite.cjs`。

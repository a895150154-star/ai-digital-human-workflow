# Shotcraft Remotion Bridge

这是 `video-shotcraft` 的隔离 Remotion 插片工程，不是新的主时间轴。

## 职责边界

- Shotcraft：提供镜头配方、准确 demo 源码和已调参数。
- Remotion：只渲染复杂、完整、自包含的无声插片。
- HyperFrames：拥有口播、字幕、音乐、数字人、全片时间轴、预览和最终渲染。

不要在运行时从 `~/.codex/skills/video-shotcraft` import 代码。选中卡片后，先运行项目根目录的 `shotcraft:resolve`，完整阅读配方与准确 demo，再把所需源码和依赖复制到本目录并按当前 run 的文案、素材和设计 tokens 改造。

当前 `ShotcraftBlurSlide` 是桥接烟雾测试：保留官方 `blur-slide` 的同进度位移/模糊/透明度和时值比例，但把中文语义分组与项目色板做成 props。

```bash
npm install
npm run typecheck
npm run still:example
npm run render:example
```

真实 run 的插片输出统一写到：

```text
assets/video/<topic-slug>/shotcraft/<shot-id>.mp4
```

默认 `H.264 + yuv420p + 1920×1080 + 30fps + 无音轨`。只有确实需要叠在人物或素材上方的透明小组件才使用 VP9 WebM；普通全屏镜头不要为了透明通道增加复杂度。

接入具体 HyperFrames run 时，把验证后的文件复制到该工程自己的 `assets/shotcraft/` 并使用 `assets/shotcraft/<file>` 根相对路径。HyperFrames 工程不得用 `../` 直接读取项目总资产目录。

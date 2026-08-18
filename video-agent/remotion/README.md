# Remotion 工程目录

Remotion 是本项目的默认主时间轴。新 run 在这里建独立工程，不再新建 HyperFrames 工程。

HyperFrames 工程目录已移除。不要重建 `hyperframes/`。

## 规则

- 每个 run 使用 `remotion/<run-id>/`，不覆盖旧工程。
- 口播、字幕、音乐、SFX 和最终混音都由 Remotion 持有；数字人工作副本必须静音。
- 统一 Fish 母带用 `Audio` 播放；禁止把字幕或母带烘焙进人物片段。
- `video-shotcraft` 提供镜头词汇和准确 demo。把 demo 与 `PageCam` 复制进当前工程，不要从 skill 目录运行时 import。
- 先 `npx remotion still` 验收静帧，再渲预览 MP4，再走项目门禁。
- 用户明确确认预览后才允许正式渲染到 `output/<run-id>/video.mp4`。

## 已验证工程

- `shotcraft-bridge/`：旧插片桥，仅用于核验历史 Shotcraft 计划。
- `grok-bot-digital-coworkers-v1/`、`singflow-let-it-be-v1/`：已用 Remotion 全时间轴的先例。
- `singflow-promo-v1/`：产品宣传片重做中。

`project-template.json` 是与具体实现无关的工程清单。新 run 复制后填写契约哈希、时长和预览路径。

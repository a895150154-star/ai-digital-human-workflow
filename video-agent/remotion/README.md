# Remotion 工程目录

Remotion 是本项目的默认主时间轴。新 run 在这里建独立工程，不要重建 `hyperframes/`。

## 规则

- 每个 run 使用 `remotion/<run-id>/`，不覆盖旧工程。
- 口播、字幕、音乐、SFX 和最终混音都由 Remotion 持有；数字人工作副本必须静音。
- 统一配音母带用 `Audio` 播放；禁止把字幕或母带烘焙进人物片段。
- `video-shotcraft` 提供镜头词汇和准确 demo。把 demo 与 `PageCam` 复制进当前工程，不要从 skill 目录运行时 import。
- 先 `npx remotion still` 验收静帧，再直接渲 1080p 内容锁定版。
- 新工程复制 `remotion/package-template.json`。
- 内容锁定版必须带正式旁白、字幕、全部素材、低位持续 BGM 和选择性 SFX；除数字人口型外不得留半成品。
- 正式交付默认只生成带 BGM 版本；无 BGM 版本仅在用户明确要求时生成。
- 统一使用 `npm run render:profile -- --project remotion/<run-id> --composition <id> --profile <profile-id>`。

## 预览命令

```bash
npm run render:profile -- --project remotion/<run-id> --composition <id> --profile content-lock-review
npm run render:profile -- --project remotion/<run-id> --composition <id> --profile final-delivery
npm run render:patch -- --run <run-id> --project remotion/<run-id> --composition <id> --base <approved-1080.mp4> --output <patched.mp4>
```

## 随仓库提供的工程

- `shotcraft-bridge/`：旧插片桥，仅用于核验历史 Shotcraft 计划。
- `package-template.json` / `project-template.json`：新 run 的工程模板。

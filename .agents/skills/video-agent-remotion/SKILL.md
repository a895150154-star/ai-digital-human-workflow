---
name: video-agent-remotion
description: Produce video-agent runs on a Remotion master timeline with Fish/HeyGen digital humans, unified master audio, captions, Shotcraft cards, quality gates, and publishable delivery. Use when making, continuing, or rendering a video-agent video, promo, or talking-head piece, or when the user says Remotion, Vincent, video-shotcraft, or no HyperFrames.
---

# video-agent Remotion 生产

`video-agent/` 的新任务默认走 Remotion。HyperFrames 工程目录已移除。

先读 `video-agent/AGENTS.md`、`logs/production-lessons.md` 和本 skill。镜头卡再读 `~/.codex/skills/video-shotcraft`。React/逐帧工艺可参考 `$yyl-remotion-video`，但不要用它的“成片无声、后期再配音”默认。

## 所有权

| 职责 | 所有者 |
|---|---|
| 主时间轴、预览、终渲 | Remotion `remotion/<run-id>/` |
| 口播母带 | 一条 Fish WAV，Remotion `Audio` 播放 |
| 字幕 | Remotion 层，不烧进人物片 |
| 音乐 / SFX | Remotion；有 BGM 时另渲一版无 BGM |
| 镜头词汇 | video-shotcraft；复制准确 demo，不凭卡名重写 |
| 数字人 | 静音 CFR 工作副本；原始付费结果不覆盖 |

## 新 run

1. 定 `runType` 与 `sourceMode`。无旁白产品片可在 Goal 写明，仍用 Remotion 工程。
2. 复制 `prompts/` 到 `logs/runs/<run-id>/`。
3. 复制 `remotion/project-template.json` 思路，建 `remotion/<run-id>/`（1920×1080、30fps）。
4. 口播片：写完整口播 → 测时母带 → 锁定 `timeline-contract.json`（`engine: remotion`）。
5. 选择性数字人：默认 `voiceover`；付费前占位预览并记录费用。
6. Shotcraft：先选语义家族，再选卡；读配方全文和准确 demo TSX；copy 进当前工程。
7. 人物片用 `scripts/prepare-remotion-avatar-clips.mjs` 一类流程做静音 CFR 副本。
8. 静帧 → 预览 MP4 → `lint/validate/inspect/preview/semantic:preview` → 1.0x 完播 → 用户确认 → `output/<run-id>/`。

## 从 HyperFrames 迁过来的硬规则

详见 [transferred-lessons.md](transferred-lessons.md)。摘要：

- 工程能打开 ≠ 成片合格。必须有真实预览 MP4 和 1.0x 试听。
- 一条母带，禁止人物片自带声音造成双音轨。
- 人脸/肩部安全区先测再放字；标题和字幕不同时抢同一语义。
- 事实镜头先用第一方页面或产品截图，不用程序化卡片凑数。
- 改非人物镜头不得重做已付费数字人。
- 禁止 `Date.now()` / 无种子 `Math.random()`。

## 不要做

- 不要重建 `hyperframes/`。
- 不要把 Shotcraft 卡用 GSAP/HTML 近似。
- 不要让 HyperFrames `check` 代替 Remotion 预览门禁。
- 不要把 `video-shotcraft` 当成 Video Use 实拍引擎。

## 验证

```bash
cd video-agent
npm run check:init
cd remotion/<run-id> && npx tsc --noEmit
npx remotion still src/index.ts <Comp> preview-stills/qa.png --frame=<N> --scale=0.5
```

布局与命令见 [layout.md](layout.md)。

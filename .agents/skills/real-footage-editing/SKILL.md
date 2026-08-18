---
name: real-footage-editing
description: 把已授权的实拍口播原片转成可审计、可恢复的粗剪：导入检查、按源文件缓存词级转录、先提交剪辑策略并等待确认、生成全区间 EDL、用 FFmpeg 执行粗剪并完成切点质检。用于“实拍口播粗剪”“剪气口”“剪废话”“去掉口误/重复/停顿”“生成剪辑 EDL”“按词级时间戳剪视频”，或用户提供真人录制素材并要求后期收紧节奏时。
---

# Real Footage Editing

保留原片和原意，只对时间轴做可追溯的取舍。将它视为 `video-agent/` 中的可选输入分支，不覆盖数字人生成链路。

## 准备

1. 读取目标项目的 `AGENTS.md`、`config/services.json` 和 `docs/REAL_FOOTAGE_EDITING.md`。
2. 读取 [references/cutting-rules.md](references/cutting-rules.md)，用其作为 EDL 和切点的硬约束。
3. 确认原片已授权，并为 run 设置 `sourceMode: recorded-talking-head`。
4. 只读取原片；将源清单、转录、策略、EDL、粗剪和 QC 写入 `logs/runs/<run-id>/edit/`。

## 执行流程

1. 用 `ffprobe` 记录时长、规格、帧率、音轨、旋转/HDR 信息和源文件哈希，生成 `source-manifest.json`。
2. 先按“源路径 + 内容哈希”查找已有词级转录。源未变化时必须复用缓存。
3. 若无缓存，优先接收用户提供的规范化词级转录。仅在 `elevenLabsScribe.enabled` 为 `true` 时考虑 Scribe；在首次未缓存调用前记录素材数、总时长和预估费用，并获得明确许可。不得把 Scribe 用作 TTS。
4. 保留素材的真实语言，生成便于阅读的 `takes-packed.md`；不翻译、润色或音译原话。
5. 写 4–8 句 `edit-strategy.md`，说明保留/删除原则、结构、预计成片时长、风险和低置信度项。未获得策略确认时停止，不执行剪切。
6. 在确认后生成 `edit-plan.json`。从 0 到源结尾的每个区间都必须分类为 `keep` 或 `delete`，不允许缺口、重叠或未声明丢弃。
7. 先运行 `npm run validate:edit-plan -- <plan>`。通过后，用项目的 `npm run rough-cut -- <plan> <output>` 执行本地确定性 FFmpeg 粗剪。若项目明确配置了 `videoUse.command`，可在获得用户许可后改用该引擎；不得将包中的 `video-shotcraft` 链接当成 Video Use 可执行依赖。
8. 对每个切点前后约 1.5 秒检查画面和波形，以 1.0x 完整试听，将结果写入 `cut-qc.md`。最多自动修复 3 轮；仍有问题时停止并如实报告。
9. 粗剪通过后才进入 HyperFrames 字幕、信息图形和正式预览门禁。

## 依赖与停止边界

- `ffmpeg`/`ffprobe` 是本地粗剪的硬依赖。缺失时只产出方案，不声称已剪辑。
- 词级转录是生成安全 EDL 的硬输入。无缓存、无用户转录且未获付费许可时停止。
- Video Use 引擎未包含在此 skill 中。只有命令已配置且验证时才能调用；不安装、猜测或静默替换第三方引擎。
- 原片永远不可变。修复时只生成新版本的 EDL、粗剪和 QC 报告。

## 重跑边界

- 源哈希未变：复用转录。
- 只修改剪辑范围：从 EDL 验证和粗剪重跑。
- 只修复一个切点：生成新 EDL 版本，重跑粗剪和切点 QC。
- 只修改 HyperFrames 信息图形：复用已通过的粗剪，不重跑转录或切辑。

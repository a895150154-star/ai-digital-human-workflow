---
name: video-agent-remotion
description: Produce video-agent runs on a Remotion master timeline with Fish/HeyGen digital humans, unified master audio, captions, Shotcraft cards, quality gates, and publishable delivery. Use when making, continuing, or rendering a video-agent video, promo, or talking-head piece, or when the user says Remotion, Vincent, video-shotcraft, or no HyperFrames.
---

# video-agent Remotion 生产

`video-agent/` 的新任务默认走 Remotion。HyperFrames 工程目录已移除。

先读 `logs/active-checklist.md`。写稿再读 `brand/script-style.md`，做画面再读 `brand/visual-style.md` 和本 skill，付钱前再读 `config/services.json`。禁止通读 `logs/production-lessons.md` 或 `brand/brand-guide.md`。母带与时间契约锁定后，写一页 `visual-direction.json` 就开时间轴；只读选中的 Talkcraft / Shotcraft 卡，不要通读配方全书。React/逐帧工艺可参考 `$yyl-remotion-video`，但不要用它的“成片无声、后期再配音”默认。

## 所有权

| 职责 | 所有者 |
|---|---|
| 主时间轴、预览、终渲 | Remotion `remotion/<run-id>/` |
| 口播母带 | 一条 Fish WAV，Remotion `Audio` 播放 |
| 字幕 | Remotion 层，不烧进人物片 |
| 音乐 / SFX | Remotion；内容锁定版即完整混音，正式默认只交付带 BGM 版 |
| 视觉导演 | video-talkcraft；三面分层、主体接力、配方来源、选择性运镜/转场/SFX、QA 锚点 |
| 镜头词汇 | 每镜从 Remotion native、video-shotcraft、video-talkcraft 中选一个主要来源，复制准确实现，不凭卡名重写 |
| 数字人 | 静音 CFR 工作副本；原始付费结果不覆盖 |

## 新 run

1. 定 `runType` 与 `sourceMode`。无旁白产品片可在 Goal 写明，仍用 Remotion 工程。
2. 优先运行 `npm run run:create -- --run <run-id> --goal "..." --target-seconds <秒> --user-source-count <数量>`，建立 `production-brief.json`、`source-inventory.json` 与 schema 4 `state.json`。每个用户附件当场存进 `assets/` 并登记处置，数量必须对上。对话附件不会自动落盘；清单缺失或本地文件不在时，必须回读用户贴附件的那一轮并原样保存。禁止用 `/tmp`、其他 run 的旧图或截聊天界面顶替。只有落盘完成后才只引用本地路径，不要再翻已经存盘的附件。
3. 复制 `remotion/project-template.json` 思路，并用 `remotion/package-template.json` 建 `remotion/<run-id>/`（1920×1080、30fps）。渲染用仓库根的 `npm run render:profile`。
4. 口播片：写完整口播 → Fish 分段配音 → `npm run voice:transcribe -- --run <run-id>` 测时 → 锁定 `timeline-contract.json`（`engine: remotion`）。转写脚本会给每段限时，超时杀一次再跑；还不成就按音频时长和口播稿回退，继续出片，不要停下来等用户。
5. 视觉导演：按 `prompts/visual-direction.json` 写一页三面分层、主体接力、配方来源、选择性运镜/转场/SFX 和 QA 锚点。写完立刻建/改 `Video.tsx`。`visual-direction:validate` 与搜图并行，第一版 1080 前通过。
6. 选择性数字人：默认 `voiceover`；按视觉导演计划为人物节点规划动态占位与 `alternativeVisual`，Phase A 不调用付费口型。
7. 镜头配方：每镜只选一个主要来源。信息、数据、流程、金句、素材入场优先用配方卡，不要默认 `remotion-native`。点名时扫 taxonomy 卡名表，选定后再读那张卡和 TSX，copy 进当前工程。禁止通读配方全书。
8. 人物片用 `scripts/prepare-remotion-avatar-clips.mjs` 一类流程做静音 CFR 副本。
9. Phase A：静帧 → 带正式 BGM/SFX/全部素材的 1080p `content-lock-review`（不对口型）→ `lint/validate/inspect/preview/visual-direction:validate/semantic:preview` → 1.0x 完播 → 用户内容确认。
10. Phase B：向用户报告数字人片段数、总秒数和费用/上限。批准后只生成那些短片，换掉占位，立刻 `npm run render:patch` 一次接回已确认的 1080。不要再 1.0x 已确认预览，不要重做全片语义、人物三态或抽帧读图。拒绝或不需要且画面不用改时，把已通过门禁的 1080 预览复制为 `output/<run-id>/video.mp4`。

## 动态占位与统一 1080 预览

- 新 run 先检查 `assets/video/` 与 `logs/previews/` 中可复用的已授权人物视频。存在候选时，内容锁定版必须使用 `dynamic-authorized-non-lipsync`，不得用静态头像替代。
- 动态占位预切为独立 4–8 秒、静音 CFR30、从 0 开始的工作片，并显示“动态占位｜暂未对口型”。没有动态候选时才能用 `static-layout-only`，同时记录检查范围和兜底原因并提前告知用户。
- `content-lock-review`：1920×1080、CRF 18，供用户确认完整内容；正式旁白、字幕、用户/网络素材、动效、低位持续 BGM 和选择性 SFX 全部到位，只有付费口型尚未完成。
- `final-delivery`：同一 1920×1080、CRF 18；只在内容确认和数字人决策闭环后写入 `output/`。默认仅交付带 BGM 版。
- 使用 `npm run render:profile -- --project remotion/<run-id> --composition <id> --profile <profile-id>`，不要在每个 run 重新猜渲染参数。

## 从 HyperFrames 迁过来的硬规则

详见 [transferred-lessons.md](transferred-lessons.md)。摘要：

- 工程能打开 ≠ 成片合格。必须有真实预览 MP4 和 1.0x 试听。
- 一条母带，禁止人物片自带声音造成双音轨。
- 人脸/肩部安全区先测再放字；标题和字幕不同时抢同一语义。
- 人物视频默认是稳定口播态的最前景视觉层；禁止在其上放持续全帧的半透明蒙层、渐变、纹理、暗角或氛围罩。调色直接作用于视频本身，文字只用局部柔影/底板。
- 人物构图或标题/字幕位置**第一次定下来时**，在 1080 预览或 still 上取 entry / settled / exit 三态，与同时刻源帧比较亮度、肤色、对比度和遮挡。不要在写 `Video.tsx` 之前拼对照表。只换口型、构图没变时，不要重做三态，也不要抽帧读图核检嘴型。
- 事实镜头先用第一方页面或产品截图，不用程序化卡片凑数。已有官方图直接用；不要为本 run 写抓取脚本。
- 在线素材用 `assets:search` / `assets:fetch`；每镜最多看 2 张缩略图。禁止原图像素读图。事实证据和真实操作缺素材时阻断，不静默改用 Remotion。母带锁定后马上写时间轴，边搜边填槽。
- 画面均衡读取 `config/visual-balance.json`，硬门槛未过不得交内容锁定版。
- 改非人物镜头不得重做已付费数字人。
- 有已授权动态人物缓存时，不得把静态头像称作“数字人占位预览”。
- 禁止 `Date.now()` / 无种子 `Math.random()`。

## 不要做

- 不要重建 `hyperframes/`。
- 不要把 Shotcraft 卡用 GSAP/HTML 近似。
- 不要在同一镜头同时套用 Shotcraft 与 Talkcraft 的主相机、主环境或主转场系统。
- 不要让 Talkcraft 覆盖字幕、时间戳、人物策略、素材授权、渲染配置或交付路径。
- 不要让 HyperFrames `check` 代替 Remotion 预览门禁。
- 不要把 `video-shotcraft` 当成 Video Use 实拍引擎。

## 验证

```bash
cd video-agent
npm run check:init
npm run visual-direction:validate -- --run <run-id>
cd remotion/<run-id> && npx tsc --noEmit
npx remotion still src/index.ts <Comp> preview-stills/qa.png --frame=<N> --scale=0.5
npm run render:patch -- --run <run-id> --project remotion/<run-id> --composition <id> --base <approved-1080.mp4> --output <patched.mp4>
```

布局与命令见 [layout.md](layout.md)。

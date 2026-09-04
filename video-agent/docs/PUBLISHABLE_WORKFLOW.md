# 可直接发布的视频生产链路

本项目把“生成了 MP4”和“得到可直接发布的成片”视为两个不同状态。新建 run 使用 `state.json` schemaVersion 4，并按下面顺序推进：

```text
productionContract / sourceIntake → goal → research → script → masterMedia
     → storyboard → timelineContract → visualDirection
     → avatarSegments / visualAssets / motionDesign
     → composition → contentLockPreview → qualityGates → semanticReview
     → contentLockApproval → avatarDecision → optional paid mediaGeneration
     → finalRender → deliveryPackaging → retrospective
```

## 1. 锁定母带与时间轴

完整口播或实拍粗剪通过检查后，将本地路径、SHA-256 和实测时长写入 `state.json#stages.masterMedia`。随后把 `prompts/timeline-contract.json` 复制到 run 目录并填写：

- 母带与正文的本地路径、SHA-256；
- 1920×1080、30fps 的总时间轴；
- 连续覆盖全片的 scene；
- 每个 scene 的原文、语义意图、视觉主张和禁止误读；
- 人物脸部框、字幕安全区、主要画面占用区；
- 进入、退出和至少 3 帧的转场余量。

只有 `status=locked` 后，视觉导演才能开始。`visual-direction.json` 一经写出即可写时间轴和搜图；校验须在第一版用户预览前通过，人物/素材/合成阶段要标成功也须校验通过。任何母带或正文变更都会改变哈希，使旧视觉导演、Shotcraft 计划和语义审片结果失效。

## 2. 保留 Agent 的创作自由

契约冻结“镜头必须表达什么”和“不能伤害什么”，不冻结具体动画实现。`video-talkcraft` 先把创作选择记录进 `visual-direction.json`，Agent 可以在语义边界内选择：

- 人物还是旁白画面；
- 实拍、截图、图表或信息动画；
- Remotion native、Shotcraft 或 Talkcraft 作为每镜唯一主要配方来源；
- 构图、节奏、缓动、运镜方向和局部转场。

人物可见、字幕需要避让或镜头需要跨场连续时，直接在 Remotion 主时间轴实现。复杂 3D、数据或逐帧镜头复制所选配方库的准确 TSX 进当前工程，默认 in-composition，不再渲无声插片回接另一条时间轴。品牌、人物、字幕和素材规则不得被配方 demo 覆盖。

## 3. 视觉导演与配方交接

`visual-direction.json` 必须绑定锁定的时间契约、母带哈希和正文哈希，并连续覆盖全片。每镜必须记录三面分层、主体接力、同屏预算、空象限、安全区、一个主要配方来源、选择性系统、转场、SFX 和 QA 锚点。先运行：

```bash
npm run visual-direction:validate -- --run <run-id>
```

只有 `motionSource=video-shotcraft` 的镜头进入 `shotcraft-plan.json`。该计划必须同时绑定 `visual-direction.json`、锁定时间契约、母带/正文哈希和当前 catalog revision，并用 `visualDirectionShotId` 指回视觉导演镜头。新 run 的镜头必须满足：

- 在 `remotion/<run-id>/` 内实现，`renderer` 为 `remotion-native` 或 `remotion-shotcraft`；
- 口播、字幕和混音由 Remotion 持有，不得烘焙进人物片；
- 画面占用区不遮挡人物脸部和字幕安全区；
- 时长与锁定的 scene 一致，并保留转场余量。

`motionSource=video-talkcraft` 的镜头直接读取项目 `$video-talkcraft` 配方卡和 TSX；不得复制其旧时间戳、字幕、人物、独立渲染或交付规则。历史 HyperFrames 插片计划仍可用 `npm run shotcraft:verify` 核验。新 run 的任一视觉导演或配方校验失败时，不得把下游阶段标记为成功。

## 4. 真实预览与语义审片

Remotion 先渲染带完整旁白、字幕、素材、BGM、SFX 和动态数字人占位的 1080p 内容锁定版，再依次执行：

```bash
npm run inspect -- <preview-media> content-lock-review
npm run preview -- <preview-media> content-lock-review
npm run visual-direction:validate -- --run <run-id>
npm run semantic:preview -- <run-id> <preview-media>
```

`semantic:preview` 按每个 scene 的进入、中点和退出抽取三帧，并生成 run 内的 `semantic-qc.json`。审片必须逐镜确认：

- 画面确实承接当前口播；
- 没有触发 `forbiddenMisread`；
- 人物脸、嘴、眼睛和肩部未被遮挡；
- 字幕安全区正确；
- Remotion 没有烘焙字幕或重复文字；
- 首尾帧和相邻镜头连续；
- 三面分层、主体接力、配方、转场、SFX 和 QA 锚点与 `visual-direction.json` 一致；
- 数据、名称和证据与来源一致。

所有 scene 及汇总检查为 `succeeded`、没有未解决问题，并记录 reviewer、reviewedAt 和预览 SHA-256 后，`semanticReview` 才能成功。之后仍需 1.0x 完整播放和用户内容确认。数字人口型是下一阶段的独立付费决定；批准时只替换已批准片段并一次 `render:patch` 接回，不要重跑全片语义或已确认预览的 1.0x；拒绝时用预先规划的替代画面替换全部占位。

## 5. 发布包

正式成片输出到独立目录：

```text
output/<run-id>/
├── video.mp4
├── subtitles.srt
├── sources.md
├── asset-license-manifest.json
├── quality-report.md
└── delivery-manifest.json
```

`cover-3x4.jpg`、`publish-copy.md` 和无 BGM 视频只在用户当次明确要求时增加，不是默认阻断项。

`delivery-manifest.json` 必须记录最终视频 SHA-256、媒体规格、每个交付物路径、事实与授权检查、实际成本、1.0x 完播和用户确认。运行：

```bash
npm run validate:delivery -- <run-id>
```

只有 `deliveryPackaging.status=succeeded` 且该命令通过，production run 才达到“可直接发布”的交付边界。上传到平台或公开发布仍是单独的外部动作，不由本地成片门禁自动执行。

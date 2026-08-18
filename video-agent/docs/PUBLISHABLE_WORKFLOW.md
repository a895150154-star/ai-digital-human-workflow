# 可直接发布的视频生产链路

本项目把“生成了 MP4”和“得到可直接发布的成片”视为两个不同状态。新建 run 使用 `state.json` schemaVersion 3，并按下面顺序推进：

```text
goal → research → script → masterMedia → storyboard → timelineContract
     → avatarSegments / visualAssets / motionDesign → mediaGeneration
     → composition → qualityGates → semanticReview → previewApproval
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

只有 `status=locked` 后，人物选择、素材、Shotcraft 和合成才能进入成功状态。任何母带或正文变更都会改变哈希，使旧契约和旧动效计划失效。

## 2. 保留 Agent 的创作自由

契约冻结“镜头必须表达什么”和“不能伤害什么”，不冻结具体动画实现。Agent 可以在语义边界内选择：

- 人物还是旁白画面；
- 实拍、截图、图表或信息动画；
- Shotcraft 语义家族、卡片与 style；
- 构图、节奏、缓动、运镜方向和局部转场。

人物可见、字幕需要避让或镜头需要跨场连续时，直接在 Remotion 主时间轴实现。复杂 3D、数据或逐帧镜头复制 Shotcraft demo 进当前工程，默认 in-composition，不再渲无声插片回接另一条时间轴。

## 3. Shotcraft 镜头交接

`shotcraft-plan.json` 必须绑定锁定的 `timeline-contract.json`、母带哈希、正文哈希和当前 Shotcraft catalog revision。新 run 的镜头必须满足：

- 在 `remotion/<run-id>/` 内实现，`renderer` 为 `remotion-native` 或 `remotion-shotcraft`；
- 口播、字幕和混音由 Remotion 持有，不得烘焙进人物片；
- 画面占用区不遮挡人物脸部和字幕安全区；
- 时长与锁定的 scene 一致，并保留转场余量。

历史 HyperFrames 插片计划仍可用 `npm run shotcraft:verify` 核验。新 run 默认 `shotcraft:validate` / `shotcraft:resolve` 即可；失败时不得把 `motionDesign` 或 `composition` 标记为成功。

## 4. 真实预览与语义审片

Remotion 渲染真实预览后依次执行：

```bash
npm run inspect -- <preview-media>
npm run preview -- <preview-media>
npm run semantic:preview -- <run-id> <preview-media>
```

`semantic:preview` 按每个 scene 的进入、中点和退出抽取三帧，并生成 run 内的 `semantic-qc.json`。审片必须逐镜确认：

- 画面确实承接当前口播；
- 没有触发 `forbiddenMisread`；
- 人物脸、嘴、眼睛和肩部未被遮挡；
- 字幕安全区正确；
- Remotion 没有烘焙字幕或重复文字；
- 首尾帧和相邻镜头连续；
- 数据、名称和证据与来源一致。

所有 scene 及汇总检查为 `succeeded`、没有未解决问题，并记录 reviewer、reviewedAt 和预览 SHA-256 后，`semanticReview` 才能成功。之后仍需 1.0x 完整播放和用户预览确认。

## 5. 发布包

正式成片输出到独立目录：

```text
output/<run-id>/
├── video.mp4
├── cover-3x4.jpg
├── subtitles.srt
├── publish-copy.md
├── sources.md
├── asset-license-manifest.json
├── quality-report.md
└── delivery-manifest.json
```

`delivery-manifest.json` 必须记录最终视频 SHA-256、媒体规格、每个交付物路径、事实与授权检查、实际成本、1.0x 完播和用户确认。运行：

```bash
npm run validate:delivery -- <run-id>
```

只有 `deliveryPackaging.status=succeeded` 且该命令通过，production run 才达到“可直接发布”的交付边界。上传到平台或公开发布仍是单独的外部动作，不由本地成片门禁自动执行。

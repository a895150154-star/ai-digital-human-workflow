# AI 视频生产工作流

每个 run 的 `logs/runs/<run-id>/state.json` 是唯一机器状态来源，记录运行类型、目标与实际时长、阶段状态、输入、输出、参数和错误。`run-log.md` 记录人类可读事件历史。恢复时从首个未成功阶段继续，不得重复已成功的付费任务。

## Run 类型

| 类型 | 用途 | 允许付费生成 | 正式 `output/` | 技术经验 | 品牌更新 |
|---|---|---:|---:|---:|---:|
| `smoke-test` | 验证工具、媒体或合成环境 | 否 | 否 | 可以 | 否 |
| `prototype` | 验证真实生产链路 | 获得许可后可以 | 不要求 | 必须记录已验证经验 | 默认否 |
| `production` | 正式交付 | 获得许可后可以 | 必须 | 必须记录 | 成片确认或发布反馈后可以 |

运行类型必须写入 `goal-analysis.md`、`state.json`、`run-log.md` 和 `lessons.md`。测试或原型不能因为已生成 MP4 就被视为正式成片。

## 选题发现与事实核验的分工

当主题未定或用户要求近期趋势时，在创建正式 run 前使用 `$last30days` 发现话题。该步默认使用 `creator` register、30 天窗口和免费来源，不读取浏览器 Cookie。原始结果保存到 `logs/topic-research/`，候选整理使用 `prompts/topic-selection.md`。

执行新研究前先运行 `npm run check:research-network`。如果必需的 Reddit 或 Hacker News 公开端点无法访问，本阶段必须标记为“执行环境阻断”，请求联网权限后原样重跑，不得把空结果解释为“没有趋势”。联网授权要覆盖候选发现和候选评估后的补充取证，直到 `--finalize`；不能在后续阶段退回受限沙箱。网络检查通过且所有取证阶段实际联网成功但仍无候选时，才接受 Skill 的信心门槛结论。

这两类证据不能混用：

- 话题证据：社区讨论、热度、评论、GitHub star 或跨平台共振，用来回答“是否值得讲”。
- 事实证据：官方文档、官方公告、官方 GitHub release、研究原文或其他第一方来源，用来回答“脚本能否这样说”。

用户如果只要3个候选或明确说暂不写脚本，工作流必须停在选题确认。候选确认后再创建 run，用 `prompts/research.md` 建立逐条事实表；未核验为通过的条目不得进入口播。

## 输入模式分支

- `digital-human-generated`：先完成品牌化口播和完整配音测时，再由 GPT 选择少量数字人片段；其余口播使用本地视觉素材，付费生成后进入正式合成。
- `recorded-talking-head`：原片导入 → 词级转录 → 剪辑策略 → 用户确认 → 全时间轴 EDL → 粗剪 → 切点 QC，然后以通过的粗剪替代数字人生成片段进入合成。

实拍分支不翻译或改写已录制的话，不整体变速，不在策略确认前剪切。详细 EDL 和重跑边界见 `docs/REAL_FOOTAGE_EDITING.md`。

## 阶段表

| 阶段 | 主要输入 | 必须输出 | 检查点 | 失败与重跑 |
|---|---|---|---|---|
| 0. 选题发现（条件步骤） | 目标观众、平台、时长、比例、近期领域 | 联网检查、`logs/topic-research/` 原始结果、`topic-selection.md` | 必需来源已通过联网检查；实际来源与缺失来源如实标注；候选有受众价值和可验证事实 | 联网被阻时获得权限后原样重跑；仅在健康来源上调整领域/窗口；未选中不进入脚本 |
| 1. Goal 分析 | 用户 Goal、run 类型、平台、时长、比例 | `goal-analysis.md`、初始 `state.json`、`lessons.md` | 成功标准、交付边界与成本边界明确 | 只修改 Goal 文件，不影响后续未开始阶段 |
| 1A. 实拍粗剪（条件分支） | 已授权原片、词级转录、策略确认 | `edit/source-manifest.json`、`transcript.words.json`、`edit-plan.json`、粗剪、`cut-qc.md` | 源不变；时间轴无缺口；切点通过画面/波形/1.0x 试听 | 源未变不重转录；改取舍只从 EDL 重跑 |
| 2. 研究核验 | Goal、品牌资料、已选话题证据 | `research.md` | 关键事实来自官方/第一方；保存来源并区分事实、宣传、社区观点与推断 | 更新来源后仅重跑受影响脚本段落 |
| 3. 品牌化口播 | 研究、品牌、历史脚本 | `script.md` | 完整口播自然连贯，正常朗读通过 | 修订完整段落，不用碎句补丁 |
| 4. 母带、字幕与统一时间轴 | 已批准口播、实测配音或实拍粗剪、数字人策略 | 母带路径/哈希、`subtitles.md`、`storyboard.md`、锁定的 `timeline-contract.json` | scene 连续覆盖母带；每镜都有原文、语义意图、视觉主张、禁止误读、人物与字幕安全区 | 母带或正文变化后旧契约及所有下游时间计划失效；未变化时只改受影响 scene |
| 4A. 语义动效计划 | 锁定的 timeline contract、Shotcraft 配置 | 按需生成 `shotcraft-plan.json` 与 `shotcraft-resolved.json` | 动效先选语义家族再选卡；计划绑定母带/正文哈希和 catalog revision | 只改受影响动效；不得改变锁定语义；口播、字幕和混音仍由 Remotion 主轴持有 |
| 5. 数字人分段 | 已批准口播、实测配音、分镜、服务配置 | `digital-human-segments.json`、本地占位预览 | 总秒数、覆盖率、片段数和单段时长通过策略检查；预计费用已记录 | 只重新切分受影响段；超限需要单独批准 |
| 6. 数字人与声音生成 | 已通过策略的短片段、授权资产、用户付费许可 | 原始音频/视频片段、任务日志 | 仅提交选中片段；声音、动作、口型、停顿和衔接通过 | 复用成功任务，仅重做缺陷片段；非数字人镜头修改不得触发重生成 |
| 7. 视觉素材 | 实测分镜、`visual-assets.json`、素材源配置 | 本地图片/B-roll、`asset-manifest.json`、Remotion 回退说明 | 自动候选通过来源/许可证/画幅/分辨率门禁；每个素材可追溯 | 单镜头重新搜索或下载；不得重做数字人 |
| 8. 合成 | 全部媒体、字幕、Shotcraft demo 副本、Remotion 工程 | 可编辑工程 | Shotcraft 计划先通过 `shotcraft:validate`；主时间轴完整、无缺失引用；`tsc` / still 通过 | 只改受影响 Sequence；人物片未变则不重做数字人 |
| 9. 真实预览与质量门禁 | 已通过工程检查的合成工程 | 预览 MP4、inspect 输出、普通预览帧、逐镜语义帧、`semantic-qc.json` | `lint → validate → inspect → preview → semantic:preview → 1.0x 人工检查` 全部成功 | 修复具体失败项后重跑该门禁及之后步骤；预览变化使旧 semantic QC 失效 |
| 10. 用户确认 | 真实预览与质检结果 | 确认时间和范围 | 明确同意正式渲染；时长偏差一并确认 | 未确认不得正式渲染 |
| 11. 正式渲染与最终检查 | 已确认工程 | `output/<run-id>/video.mp4` | 再次检查播放、规格、音画、响度、哈希和事实 | 创建新版本，不覆盖旧成片 |
| 12. 发布包装 | 已通过最终检查的成片 | 3:4 封面、SRT、发布文案、来源、授权清单、质检报告、delivery manifest | `npm run validate:delivery -- <run-id>` 通过且无未解决风险 | 只修复缺失或失败的包装项；视频内容变化则回到正式渲染 |
| 13. 复盘 | 成片、发布包、日志和反馈 | `video-retrospective.md`、品牌候选决策 | 技术经验已沉淀；品牌更新有正式证据 | 回滚无证据的规范变更 |

## 质量门禁状态语义

`qualityGates` 包含以下子检查：

- `remotionCheck`：Remotion 工程 `tsc` / still / 组合校验；不等于真实成片质检。
- `hyperframesCheck`：旧 HyperFrames 工程检查；新 run 默认 `skipped`。
- `previewRendered`：真实预览 MP4 已生成。
- `projectLint`：项目密钥与文本检查通过。
- `projectValidate`：项目结构与服务边界检查通过。
- `mediaInspect`：ffprobe 确认真实预览含有效视频流和音频流。
- `previewFrames`：已抽取检查帧并生成报告。
- `manualPlaybackAt1x`：已按正常速度完整观看和试听。

只有全部必需子检查为 `succeeded`，高层 `qualityGates.status` 才能设为 `succeeded`。Remotion Studio 可打开、`tsc` 通过或时间轴代码正确，都不能替代真实预览渲染。

`semanticReview` 在真实预览之后逐 scene 检查语义对应、禁止误读、人物遮挡、字幕安全区、Remotion 烘焙文字、转场接缝和来源准确性。它绑定预览 SHA-256；预览文件变化后旧结果自动失效。完整说明见 `docs/PUBLISHABLE_WORKFLOW.md`。

## 时长管理

- `duration.targetSeconds` 来自 Goal。
- `duration.actualSeconds` 来自真实时间轴或渲染媒体。
- 偏差超过 `config/project.json` 的阈值时，记录 `approvalRequired: true`。
- 用户确认应记录时间与范围；不能从“继续修改项目”等非预览确认消息中推断。
- 实际时间轴调整后，同步更新 `storyboard.md`、`subtitles.md`、SRT/VTT 和 Remotion 工程；旧时间表标记为 `superseded`。

## GPT 选择性数字人决策

1. 先完成并检查完整配音，以实测时间戳作为唯一切分依据；不得用文案字数直接提交付费任务。
2. GPT 从完整分镜逐镜头选择 `avatar` 或 `voiceover`。默认 `voiceover`；只有人物连接、观点表达或语义转折明显受益时才选择 `avatar`。
3. 如果整条内容都更适合信息画面，GPT 可以选择 0 个数字人片段，不得为了满足流程强制出镜。
4. `storyboard.md` 必须为每个选择保存理由，且为每个 `voiceover` 镜头指定截图、图表、信息卡、B-roll 或动画等替代画面。
5. `digital-human-segments.json` 只保存被选中的付费数字人片段，并汇总实测配音时长、数字人秒数、覆盖率、片段数和预计费用。
6. 从 `config/project.json#workflow.avatarUsagePolicy` 读取硬限制。允许 GPT 在限制内自主决定；任何超限只能通过带时间和范围的用户批准覆盖。
7. 使用占位数字人完成免费本地预览并检查叙事节奏。占位预览未完成、费用未批准时，不得调用数字人付费生成。
8. 已成功片段以输入音频、数字人、模型和参数为缓存边界；只有这些输入发生变化时才允许重生成。

## 经验沉淀

每个 run 的 `lessons.md` 区分已验证技术经验、技术候选和品牌候选。技术经验只要已发生、可复现且有证据，就可以在 run 完成前写入 `logs/production-lessons.md`。测试和原型可以贡献技术经验，但不能仅凭测试内容更新品牌规范。

## 跨任务交接

同一个 run 需要切换到新的 Codex 任务继续时，使用 `prompts/project-handoff.md` 生成该 run 的 `handoff-prompt.md`。交接内容至少包含：工作区绝对路径、Run ID、当前状态、已成功且不得重做的缓存产物、未消耗的付费许可、剩余门禁、用户明确偏好、候选组件、关键证据文件、下一步命令与禁止事项。

交接提示词不得包含密钥、Cookie 或私人服务 ID，也不得把“曾经批准过某项费用”扩张成新的服务或更高费用。新任务仍以 `state.json` 和 `run-log.md` 为事实来源，先读取现状再行动；交接文本只负责减少重复工作，不替代预览确认、付费门禁或正式渲染门禁。

可复用视觉做法优先沉淀到 `remotion/` 工程约定和 `.agents/skills/video-agent-remotion/`，并标注来源 run、验证范围和晋级门槛。候选组件可以被新 run 主动选择，但只有正式成片确认或发布反馈后，才能把稳定审美写入 `brand/`。

Shotcraft 语义动效计划与 Remotion 主轴规则见 `docs/SHOTCRAFT_WORKFLOW.md`。它是可选视觉分支，不改变完整口播、选择性数字人、素材授权、预览确认和最终渲染门禁。

## 安全全自动视觉素材链路

1. 完整配音测时与 `avatar/voiceover` 决策完成后，为每个镜头填写 `visual-assets.json`；事实镜头优先第一方证据，概念镜头才使用素材库。
2. 运行 `npm run assets:search -- --run <run-id>`。脚本自动搜索已配置免费来源，保存候选、评分、跳过的 provider 和错误。
3. 自动选择只允许用于带完整 provider license 的候选。官方截图与 Openverse 默认为 `review-required`；未知许可证直接拒绝。
4. 运行 `npm run assets:fetch -- --run <run-id> --auto-select`，把已通过门禁的文件冻结到 `assets/images/<slug>/broll/` 或 `assets/video/<slug>/broll/`，并生成 `asset-manifest.json`。
5. 没有安全候选时使用 `remotion-graphic` 回退；不得抓取搜索引擎图片，也不得静默调用付费图片生成。
6. `assets:validate` 通过后，Remotion 才能把本地素材写入画面层。完整真实预览仍需用户确认。

详细字段、命令和重跑边界见 `docs/VISUAL_ASSETS.md`。

## 默认 Fish Audio + HeyGen 链路

1. 在脚本阶段为每个自然语义段写短而具体的情绪、语速、重音与停顿指令；长导演说明不得直接进入生成文本。
2. 分别核验 Fish API 与登录网页的额度和费用，按当前获批入口以 `1.0x` 生成完整授权声音；转写候选，拒绝标签泄漏、错读和异常停顿。
3. 以完整 Fish 母带实测时间戳做分镜和选择性数字人决策；默认目标覆盖率约 22%–30%，不得用字数估算代替实测。
4. 使用授权动态预览或旧视频完成本地人物占位，逐镜头检查出镜频率、正常亮度、运镜目的、人物避让与素材接管；占位必须明确标注未对口型。
5. 记录选中片段、人物、模型、预计成本和批准上限；用户确认本地预览后，HeyGen 只接收从统一母带切出的外部 WAV，不得使用内置声音。
6. 保留原始付费结果；需要兼容处理时创建静音 CFR 工作副本。全片声音仍使用统一 Fish 母带，避免重复播放。
7. 完成后验证口型、停顿、外部音频一致性和真实钱包差额，并把画面账单从估算更新为实际消费。
8. 登录、余额、上传、生成或下载失败时停止，不静默切换入口、音色、人物或后端。

## 备选即梦链路

只有用户明确同意才能启用。使用浏览器既有登录状态，从 `config/services.json` 读取角色、音色和基础模式；只接收通过选择性数字人策略的自然语义片段，并遵守当前参考视频时长和平台硬限制。提交前记录预计积分并取得许可，结果下载到 `assets/video/<topic-slug>/jimeng/segment-NNN.mp4`。失败时停止排查，不切回其他后端。

## 状态检查命令

```bash
npm run status
npm run validate:run -- <run-id>
```

`status` 汇总所有 run；`validate:run` 检查状态字段、必需文件、付费素材路径、合成工程、门禁证据、预览确认和正式输出是否一致。

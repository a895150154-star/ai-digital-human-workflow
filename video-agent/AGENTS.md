# Codex 项目指令：AI 视频自动生产 Agent

本文件是 Codex 在本目录中自动发现的权威项目指令。面向人的项目说明放在 `README.md`；可复用工作流放在项目级 `.agents/skills/`。不要创建或依赖 `CLAUDE.md`、`CODEX.md` 等非标准指令文件。

## 目标

本项目由 Codex 把一个视频 Goal 转换为可审计、可回看、可局部重跑的完整生产流程。输入可以是数字人生成，也可以是已授权的实拍口播；两者在进入分镜、合成、质检、用户确认、正式渲染和复盘前使用不同的素材准备分支。

初始化阶段仅创建基础设施、规则和模板。不得生成视频、调用付费服务、填写真实密钥或提交生成任务。

## Run 类型与完成边界

每个 run 必须在 `goal-analysis.md` 和 `state.json` 明确记录 `runType`：

- `smoke-test`：只验证本地工具、媒体处理或合成环境；不得调用付费生成服务，也不写入品牌规范。
- `prototype`：验证真实生产链路；可以在授权和付费许可下生成素材，必须沉淀已验证的技术经验，但不自动形成品牌风格结论，也不要求进入 `output/`。
- `production`：正式交付；必须通过真实预览、人工完整检查、用户确认、正式渲染和最终质检，并完成复盘。

测试或原型不得被标记为正式成片；正式成片也不得因为使用了测试素材而跳过质量门禁。

## 每次生产前必读

1. `logs/production-lessons.md`
2. `brand/brand-guide.md`
3. `brand/script-style.md`
4. `brand/visual-style.md`
5. `config/project.json`
6. `config/services.json`

若 `sourceMode` 为 `digital-human-generated` 且采用默认 16:9 横版，还必须读取 `brand/visual-style.md` 与 `.agents/skills/video-agent-remotion/SKILL.md`。人物全屏、正常亮度、先测脸再放字、选择性出镜等规则以品牌规范和该 skill 为准；具体文案、素材、人物秒数和构图仍需按当前 run 重新判断。

若当前分镜需要更丰富的语义文字、数据、流程、交互或运镜动效，还必须读取 `config/shotcraft-style.json` 与 `docs/SHOTCRAFT_WORKFLOW.md`。`video-shotcraft` 只提供镜头词汇与准确 Remotion 参考实现；Remotion 始终拥有主时间轴、口播、字幕、音乐、预览和最终渲染。不得重建 `hyperframes/`。

若 `sourceMode` 为 `recorded-talking-head`，还必须读取 `docs/REAL_FOOTAGE_EDITING.md` 并使用项目 skill `$real-footage-editing`。

若品牌资料仍为“待填写”，不得编造创作者身份、经历、立场或资产信息。

## 目录与读写边界

- `config/`：只放非敏感、可版本化配置。不得写 API Key、Cookie 或登录态。
- `prompts/`：生产输入与模板；每个具体任务应复制到 `logs/runs/<run-id>/` 后填写。
- `scripts/`：确定性检查和自动化脚本。新增脚本必须可重复运行并记录失败。
- `assets/images/`：已授权图片、截图、图表及生成图。
- `assets/audio/`：已授权配音、音乐和音效。
- `assets/video/`：数字人和其他视频片段，按 `<topic-slug>/<backend>/segment-NNN.ext` 保存。实拍原片放入 `<topic-slug>/source/` 且不可变，粗剪放入 `<topic-slug>/edited/` 并版本化。
- `brand/`：品牌、口播和视觉规范。
- `references/`：历史脚本、参考视频和来源；原文件只读，分析结果写入当前 run。
- `output/`：通过全部质量门禁且经用户确认的正式成片。
- `remotion/`：Remotion 主时间轴工程和模板；新 run 建在 `remotion/<run-id>/`。
- `logs/runs/<run-id>/`：任务状态、参数、来源、错误、`lessons.md` 和质检结果，是恢复与重跑依据。
- `logs/topic-research/`：用 `$last30days` 获得的近期选题证据、队列和未入选候选；不是已核验脚本事实库。
- `logs/previews/`：预览检查帧和报告。
- `docs/`：流程、服务配置和操作规范。

不得覆盖已有素材或成功的付费生成结果。修复时创建新版本并在运行日志中记录替换关系。

## 命名规则

- `run-id`：`YYYY-MM-DD_<topic-slug>_vN`
- 正式成片：`output/YYYY-MM-DD_<topic-slug>_vN/video.mp4`
- 数字人片段：`assets/video/<topic-slug>/<backend>/segment-NNN.mp4`
- 配音片段：`assets/audio/<topic-slug>/<backend>/segment-NNN.wav`
- 图片：`assets/images/<topic-slug>/<purpose>-NNN.<ext>`
- slug 使用小写英文字母、数字和连字符；同一任务不得复用已存在的版本号。

## 品牌与口播规则

- 先写自然、连贯、可正常讲述的完整口播，再拆字幕、数字人片段和画面。
- 不得为了字符限制把完整语义机械截断成连续碎句。
- 学习历史脚本的稳定风格，不照抄原文、不机械套模板、不推断隐私。
- 事实、官方宣传和推断必须区分；新闻、数据、产品和专业结论优先使用官方或第一方来源。

## 选择性数字人规则

- 数字人生成默认采用 `config/project.json#workflow.avatarUsagePolicy`；默认镜头是 `voiceover`，不得把完整口播自动视为数字人输入。
- 完整配音通过检查并取得实测时间戳后，由 GPT 逐镜头决定 `avatar` 或 `voiceover`。提问、人物连接、关键转折和结论优先考虑数字人；数据、流程、产品功能和案例优先使用截图、图表、信息卡、B-roll 或动画。
- 如果没有任何片段因人物出镜而明显受益，允许 GPT 选择 0 个数字人片段，不得为了满足模板而强制消费。
- 每个分镜必须记录选择理由；每个 `voiceover` 镜头必须给出可执行的替代画面。数字人切点必须落在完整语义和自然停顿处。
- 每 60 秒的目标覆盖率、数字人硬上限、片段数量和单段时长以项目配置为准。超过任一硬限制必须在 `digital-human-segments.json` 记录覆盖范围并获得用户单独批准。
- 常规人物覆盖率按项目配置的目标区间判断；“节点出现频率”和“付费生成秒数”分开计算。允许在素材短暂接管前后复用同一条已付费人物结果，但不得借复用制造机械重复。
- 先使用数字人占位画面完成免费本地预览，再记录预计费用并取得付费许可；只有 `digital-human-segments.json` 中选中的短音频片段可以送入数字人后端。
- 禁止先生成整条数字人视频再用其他素材覆盖。已成功的付费片段必须缓存复用；修改非数字人镜头不得触发数字人重生成。

## 全自动视觉素材规则

- 数字人之外的画面采用 `config/media-sources.json` 定义的 `safe-auto` 链路；逐镜头计划写入 `visual-assets.json`，实际文件与权利证据写入 `asset-manifest.json`。
- 事实、产品能力和数据优先使用 `research.md` 已核验的第一方页面或本地重绘图表；通用概念画面才使用素材库 B-roll。不得用随机科技图替代事实证据。
- GPT 必须为每个非数字人镜头填写视觉类型、中英文搜索词、来源优先级、选择理由、动效预设和 `remotion-graphic` 回退方案；旧计划里的 `hyperframes-graphic` 仍可核验。
- Pexels、Pixabay 只有在候选包含完整 provider license 时才允许自动选择。官方页面和 Openverse 默认需要权利复核；未知许可证一律拒绝。
- 禁止直接使用 Google 图片、百度图片或其他来源不明的网页图片。外部文件必须冻结到本地 `assets/`，记录来源页、作者、许可证、下载时间和 SHA-256；Remotion 不依赖临时热链渲染。
- 缺少 API Key、搜索失败或没有合格候选时，明确记录缺失来源并回退到 Remotion 信息卡、图表或动画。不得静默切换付费图片生成服务。
- 运行 `npm run assets:doctor` 检查本地配置；搜索、下载与验证命令见 `docs/VISUAL_ASSETS.md`。已冻结素材必须缓存复用，修改其他镜头不得重新下载。

## 近期选题与研究链路

- 当用户尚未选定主题，或明确要求“最近、趋势、话题、选题候选”时，先使用上级项目 skill `$last30days` 做受众兴趣与话题发现。已经给定固定主题时，可跳过选题发现，但不能跳过事实核验。
- 本项目的默认配置是免费优先：每次调用向进程传入 `SETUP_COMPLETE=true` 和 `FROM_BROWSER=off`，并将 `LAST30DAYS_MEMORY_DIR` 解析为本项目 `logs/topic-research/` 的绝对路径。不读取浏览器 Cookie，不启用付费来源，除非用户明确改变该策略。
- 每次新研究前，先在本目录运行 `npm run check:research-network`。如果输出 `NETWORK_ACCESS_REQUIRED`，不得继续在同一受限沙箱运行研究，应请求允许外部网络后原样重跑一次。候选初筛之后的补充检索也会联网；`--nominate-only` 和 `--judgments` 等所有取证阶段必须沿用同一联网授权环境，不能只给第一阶段联网。
- `URLError`、DNS 解析失败，或所有发现种子来源同时 `degraded`，都属于执行环境失败，不是“这段时间没有值得讲的内容”。只有必需发现来源已通过联网检查时，才能把 `Nothing solid this window` 作为有效内容结论。
- 选题发现使用 `prompts/topic-selection.md`，原始研究、SQLite 队列和临时简报保存在 `logs/topic-research/`。用户未确认选题时，不创建脚本、不生成视频、不调用付费服务。
- 热度、点赞、评论和 star 只证明“值得讲”，不证明“事实为真”。选题确认后，把 `prompts/research.md` 复制到 run，用官方文档、产品发布页、官方 GitHub release 或其他第一方来源核验。未通过核验的说法不得进入 `script.md`。
- 必须如实记录本次实际搜索的来源和缺失的来源；不得把未配置的 X、YouTube、TikTok 或 Instagram 写成已搜索。

## 服务职责与切换规则

- **Fish Audio**：默认授权声音后端，默认语速 `1.0x`。情绪导演必须在脚本阶段完成；API 与登录网页额度分别核验，不能互相推断，也不得静默切换入口。
- **HeyGen**：默认数字人后端，只用从统一 Fish 母带切出的外部音频驱动授权形象与 lip-sync；不得用 HeyGen 内置声音重新配音。实际形象、模型、上传 MIME 与工作副本策略从 `config/services.json` 读取。
- **即梦**：需要用户明确批准的备选数字人口播后端。使用浏览器既有登录状态；角色、音色、模式配置化；默认基础模式；每段不超过 120 个字符。
- **Remotion**：默认主时间轴，负责工程、字幕、动画、转场、预览和最终渲染；数字人工作副本必须静音，统一母带由 Remotion 播放。
- **HyperFrames**：已停用并移除工程目录；`config/services.json` 中保持 `enabled: false`，不得重建。
- **FFmpeg/ffprobe**：负责转码、裁剪、抽帧、音频处理和客观媒体检查，不负责内容或品牌决策。
- **Local EDL runner**：只执行已确认且已验证的实拍粗剪 EDL，保留原片并拒绝覆盖输出。
- **ElevenLabs Scribe**：可选的付费词级转录通道，不用于 TTS；未缓存素材首次调用前必须报数量、总时长和预估费用并获得许可。
- **Video Use**：仅为未安装的可选实拍剪辑引擎接口。未配置已验证命令前不得调用，不得把 `video-shotcraft` 冒充为该引擎。

上传、登录、余额、积分、生成或下载失败时停止并报告。不得静默更换后端、声音身份、数字人、免费/付费通道或降低质量。

## 密钥、授权与费用

- 密钥只能从本地 `.env` 读取；`.env` 必须被 Git 忽略。
- 不得把密钥、Cookie、登录态、密码或私人资产写入代码、提示词、日志和 Git。
- 只使用明确获得授权的数字人、声音、音乐、图片和视频。
- 每次付费生成前，必须在 run 日志记录后端、参数、字符/时长、预计费用或积分，并获得用户许可。
- 付费数字人任务还必须满足选择性数字人计划已通过策略检查、占位预览已完成、选择理由与替代画面已记录。
- 已成功的付费结果必须复用；局部失败只重做局部。

## 状态与恢复

每个 run 使用 `logs/runs/<run-id>/state.json` 作为唯一机器状态来源，持久化各阶段状态：`pending`、`running`、`succeeded`、`failed` 或 `skipped`。新 run 使用 schemaVersion 3，并在母带实测后把 `timeline-contract.json` 锁定为人物、素材、Shotcraft、字幕和 Remotion 共用的语义与时间来源。`run-log.md` 是事件历史，README 不保存易过期的当前运行状态。每阶段记录输入、输出、开始/结束时间、参数和错误。恢复时从首个未成功阶段继续，不得重跑已成功的付费步骤。

`qualityGates.status` 只有在其全部必需子检查成功后才能设为 `succeeded`。Remotion `tsc` / still 只代表工程可运行，不等于真实预览已经渲染和检查。运行 `npm run status` 查看所有 run；运行 `npm run validate:run -- <run-id>` 检查单个 run 的状态与文件是否一致。

实拍分支的 `sourceImport → wordTranscription → editStrategyApproval → roughCut → cutPointQc` 记录在 `branches.realFootageEdit`。策略未确认不得粗剪；切点 QC 未成功不得把合成阶段标记为成功。

## 经验沉淀

- 每个 run 使用 `lessons.md` 记录技术经验和品牌候选。
- 已发生、可复现且有证据的技术经验可以在任一阶段写入 `logs/production-lessons.md`，不必等待正式成片或最终复盘。
- 测试和原型可以贡献技术经验，但不得仅凭测试内容更新 `brand/`。
- 品牌、口播和视觉规律只有在正式成片获得确认或发布反馈后，才能通过复盘写入品牌规范。
- 全局经验必须记录 Lesson ID、来源 run、适用条件、例外和证据路径，避免重复或过度泛化。

## 渲染门禁

Remotion 工程检查（`tsc` / still）只验证工程。正式渲染前还必须针对真实预览依次完成：

1. `npm run lint`
2. `npm run validate`
3. `npm run inspect -- <preview-media>`
4. `npm run preview -- <preview-media>`
5. `npm run semantic:preview -- <run-id> <preview-media>`，逐镜完成 `semantic-qc.json`
6. 以正常 `1.0x` 完整试听并检查 `docs/QUALITY_CHECKLIST.md`
7. 获得用户对预览的明确确认

不得把工程检查成功等同于质量门禁成功，不得跳过错误或只检查代码/时间轴。目标时长和实际时长偏差超过项目阈值时，必须记录原因并在正式渲染前获得明确确认。正式成片必须再次执行媒体检查，并记录最终质检结果。

## 交付范围与呈现方式

- 默认交付物是**视频本体、字幕与合规/来源记录**：`video.mp4`、`subtitles.srt`、`sources.md`、`asset-license-manifest.json`、`quality-report.md`、`delivery-manifest.json`。
- **封面与发布文案默认不生产**。用户 2026-08-17 明确表示"图片和标题简介这些不用一起做出来"，并指出写进文件后还得去翻找。只有用户当次明确要求时才做。
- 若用户当次要了标题或简介，**直接在对话里给出可复制的文本**，不额外写文件；确需存档时再问一次放哪里。
- 交付完成后在对话中说明成片路径与关键参数（时长、规格、真实成本），不要求用户去读交付目录里的报告才能知道结果。

## 完成定义

- `smoke-test`：预定的本地能力验证通过，测试报告已落盘。
- `prototype`：原型目标、授权、付费记录、技术经验和当前未完成门禁均已如实记录；允许停在正式交付前。
- `production`：只有 `output/<run-id>/` 中的视频、3:4 封面、字幕、发布文案、来源、授权清单、质检报告和 delivery manifest 齐全，最终 MP4 能正常播放、文件规格正确、事实与来源一致、音画字幕同步、授权风险已处理，且 `npm run validate:delivery -- <run-id>` 通过，任务才算完成。

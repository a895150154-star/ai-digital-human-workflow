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

## 默认制作触发与两阶段交付

- 用户说“制作视频”“给我做视频”或同义表达时，默认只授权进入 **Phase A 内容锁定**，不包含任何付费数字人生成。
- Phase A 的首个用户可见版本是 `content-lock-review` 1920×1080：除付费数字人口型外，分辨率、正式口播、配音、字幕、用户素材、网络素材、Remotion 动效、剪辑、低位持续 BGM 和必要 SFX 都必须到位。
- Phase A 通过技术、语义、素材和 1.0x 完播检查并获用户内容确认后，才进入 **Phase B 数字人决策**。必须向用户列明待对口型片段数、总秒数、预计费用或费用上限，并取得单独的付费许可。
- 用户批准数字人时，只生成已批准短片并替换占位；用户拒绝或选择不需要时，把所有占位替换为分镜中预先规划的替代画面。数字人决策未闭环不得正式渲染。
- Phase B 是快路径，不是第二轮完整制作。用户已经确认内容锁定版后，不要再 1.0x 完播那一版，不要重做全片语义，不要为换口型重做人物三态或抽帧读图。
- 正式成片默认只交付带 BGM 的 `final-delivery` 1920×1080。对口型之后**不要默认整片重渲**：换好人物片源后用 `npm run render:patch` 一次重渲并接回已通过门禁的 1080 预览；母带音频保持一条，不要在切点重拼声音。只有改了字幕、BGM、标题位置、非人物画面或接片失败时，才整片重渲。用户拒绝或不需要对口型、且预览画面无需改动时，直接把该 1080 预览复制为成片。无 BGM 版只有用户当次明确要求时才生成。

## 每次生产前必读

开工只读 `logs/active-checklist.md`。禁止把品牌三份和两份配置当课文通读。按阶段再打开对应文件：

- 写稿、改口播：`brand/script-style.md`
- 做画面、写 `visual-direction.json` 或 `Video.tsx`：`brand/visual-style.md`，默认 16:9 数字人口播再读 `.agents/skills/video-agent-remotion/SKILL.md`
- 付钱、查额度、改后端：`config/services.json`
- 需要某个默认数字或硬限制时，只读 `config/project.json` 里那一项

`brand/brand-guide.md` 是档案，不是开工课文。只有改长期人设、封面署名或商业披露时才去查。禁止通读 `logs/production-lessons.md`。只有当前步骤再次踩到同类故障时，才按 Lesson ID 或关键词去查那一条。

人物全屏、正常亮度、先测脸再放字、选择性出镜等规则以视觉规范和 Remotion skill 为准；具体文案、素材、人物秒数和构图仍需按当前 run 重新判断。

新 run 在母带和 `timeline-contract.json` 锁定后，先按 `prompts/visual-direction.json` 写一页 `visual-direction.json`：三面分层、主体接力、每镜一个配方来源。信息、数据、流程、金句、素材入场等镜头优先用 Talkcraft / Shotcraft 配方卡，不要为了省事默认 `remotion-native`。只读 Talkcraft `SKILL.md` 的工作方式摘要；点名时可扫 `taxonomy.md` 分类表里的卡名，禁止通读方法论文档、78 张卡正文或 gallery。每镜选定后再打开那一张卡和 TSX。计划一经写出，立刻写 Remotion 时间轴并继续搜图；`visual-direction:validate` 与搜图并行，须在交给用户的第一版 1080 前通过。它只拥有三面分层、主体接力、配方来源选择、选择性运镜/转场/SFX 和 QA 锚点；不拥有研究、文案、配音、时间戳、素材下载、数字人、字幕、主时间轴、渲染或交付。品牌规范、项目配置和锁定时间契约始终高于配方库默认值。

需要语义文字、数据、流程、交互或运镜动效时，只读当前镜头用到的 `config/shotcraft-style.json` 条目与对应卡，不要通读 `docs/SHOTCRAFT_WORKFLOW.md`。每镜从 `remotion-native`、`video-shotcraft`、`video-talkcraft` 中选一个主要配方来源；同一镜头不得叠两套主相机、环境或转场系统。`video-shotcraft` 与 `video-talkcraft` 都只提供镜头词汇和准确 Remotion 参考实现；Remotion 始终拥有主时间轴、口播、字幕、音乐、预览和最终渲染。不得重建 `hyperframes/`。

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

- 用户与 Agent 商讨、澄清、列提纲、撰写或修改视频文案时，默认先读取并执行 `brand/script-style.md`，不要等到正式生产阶段才套用。
- 除非用户当次明确覆盖，文案讨论和稿件必须同时满足四个默认结构目标：开头 3 秒建立吸引力；中段按因果、对比、步骤或问题链做结构化表达；专业概念在首次出现时紧跟一句小白能听懂的注释；固定片尾前留下一个由正文核心矛盾自然引出的讨论钩子。
- 3 秒钩子必须与正文真实价值一致，可以用具体变化、冲突、结果、问题或反差，不得使用虚假震惊、编造经历或悬而不答的标题党。
- 中段的“结构化”是让每个语义段只完成一个作用，不是机械套用“首先、其次、最后”或把所有题材都强塞进同一提纲。
- 小白注释必须简短、就地解释并立即回到主线；不得为了通俗删掉必要的专业信息，也不得把注释扩成脱离主线的课堂。
- 讨论钩子必须让观众有具体的判断对象或选择空间，不得只问“你怎么看”，也不得硬接点赞关注。
- 只有当缺失信息会导致编造用户亲历、根本改变用户立场，或带来事实与合规风险时，才在出第一版前澄清；其余写法默认按上述协议直接给出可讨论的第一版。
- 单条视频里的具体玩梗、素材排序和信息删减默认只是当次调整；未经用户明确确认为长期偏好，不得升格为全局文案规则。
- 先写自然、连贯、可正常讲述的完整口播，再拆字幕、数字人片段和画面。
- 不得为了字符限制把完整语义机械截断成连续碎句。
- 学习历史脚本的稳定风格，不照抄原文、不机械套模板、不推断隐私。
- 事实、官方宣传和推断必须区分；新闻、数据、产品和专业结论优先使用官方或第一方来源。
- 标题和简介不要自动加「画面中的“我”是 AI 数字人，非本人实时出镜」。上传勾平台原生 AI 声明即可。

## 选择性数字人规则

- 数字人生成默认采用 `config/project.json#workflow.avatarUsagePolicy`；默认镜头是 `voiceover`，不得把完整口播自动视为数字人输入。
- 完整配音通过检查并取得实测时间戳后，由 GPT 逐镜头决定 `avatar` 或 `voiceover`。提问、人物连接、关键转折和结论优先考虑数字人；数据、流程、产品功能和案例优先使用截图、图表、信息卡、B-roll 或动画。
- 如果没有任何片段因人物出镜而明显受益，允许 GPT 选择 0 个数字人片段，不得为了满足模板而强制消费。
- 每个分镜必须记录选择理由；每个 `voiceover` 镜头必须给出可执行的替代画面。数字人切点必须落在完整语义和自然停顿处。
- 每 60 秒的目标覆盖率、数字人硬上限、片段数量和单段时长以项目配置为准。硬上限是口播的 25%，即每 60 秒最多 15 秒。超过任一硬限制必须在 `digital-human-segments.json` 记录覆盖范围并获得用户单独批准。
- 常规人物覆盖率按项目配置的目标区间判断；“节点出现频率”和“付费生成秒数”分开计算。允许在素材短暂接管前后复用同一条已付费人物结果，但不得借复用制造机械重复。
- 先使用数字人占位画面完成免费本地预览，再记录预计费用并取得付费许可；只有 `digital-human-segments.json` 中选中的短音频片段可以送入数字人后端。
- 占位预览默认使用项目内已授权、但暂未对口型的动态数字人。每次必须先检查 `assets/video/` 与 `logs/previews/`，把候选、授权判断和最终来源写入 `digital-human-segments.json`。动态候选存在时禁止退化为静态头像；确实没有动态候选时才能用静态构图占位，并在交给用户前明确说明原因。
- 不对口型的动态占位必须预切为独立 4–8 秒、从 0 开始、静音 CFR30 工作片，并在预览中标注“动态占位｜暂未对口型”。不得让多个人物节点随机 seek 同一条长视频。
- 禁止先生成整条数字人视频再用其他素材覆盖。已成功的付费片段必须缓存复用；修改非数字人镜头不得触发数字人重生成。

## 全自动视觉素材规则

- 数字人之外的画面采用 `config/media-sources.json` 定义的 `safe-auto` 链路；逐镜头计划写入 `visual-assets.json`，实际文件与权利证据写入 `asset-manifest.json`。
- 用户在当前会话提供的每一份图片、视频、截图、链接或文档，必须当场冻结到 `assets/`，登记到 `source-inventory.json`，并明确标为 `must-use`、`preferred`、`reference-only` 或 `exclude`。`must-use` 必须落入时间轴；`preferred` 未使用必须写理由；后两类不得误插入成片。对话附件不会自动进项目目录。`source-inventory.json` 缺失、条目对不上、或 `localFrozenPath` 文件不存在时，必须回到用户贴这些附件的那一轮（当前消息或更早那条），把原文件保存到 `assets/`。这是取回当次已授权素材，不是翻旧聊天。禁止用 `/tmp` 或其他 run 的旧文件顶替，禁止用 computer-use 或截会话界面取图。只有落盘完成、数量对上之后，看图、引用、合成才只走 `localFrozenPath`；同一会话继续时也不要再翻已经存盘的附件。
- 事实、产品能力和数据优先使用 `research.md` 已核验的第一方页面或本地重绘图表；通用概念画面才使用素材库 B-roll。不得用随机科技图替代事实证据。
- GPT 必须为每个非数字人镜头填写镜头角色、素材必要级别、语义目标、至少两组有效搜索词、来源优先级、选择理由、动效预设和回退方案；旧计划里的 `hyperframes-graphic` 仍可核验。
- Pexels、Pixabay 只有在候选包含完整 provider license 时才允许自动选择。官方页面和 Openverse 默认需要权利复核；未知许可证一律拒绝。
- 禁止直接使用 Google 图片、百度图片或其他来源不明的网页图片。外部文件必须冻结到本地 `assets/`，记录来源页、作者、许可证、下载时间和 SHA-256；Remotion 不依赖临时热链渲染。口播正在评的公开 X / 微博 / Threads 原帖图可以抓来当证据，不要再用「未授权社媒原图」挡掉。
- 网络素材只用 `npm run assets:search` / `assets:fetch`。已落盘的用户底板和官方截图直接用；禁止为本 run 新写抓取/截图脚本，禁止翻聊天记录找已经在 `assets/` 里的文件。
- 在线候选必须看过再冻结，但按 `config/media-sources.json#inspection`：每镜最多看 2 张入围**缩略图**，完成语义相关度、动作匹配和重复度复核。禁止对网络候选 `view_image` 原图像素，禁止在第一版渲染前拼 contact sheet。用户当次未落盘附件可以看，看完立刻保存。`assets:review-sheet` 可选，不是开工步骤。语义分低于项目门槛的候选不得冻结。
- 母带和 `timeline-contract.json` 锁定后，立刻建 Remotion 时间轴并把已有素材放进槽位；搜图、下载与填槽同时进行。交给用户的第一版 1080 仍须齐活，但不得为了「先把图看完」而迟迟不写 `Video.tsx`。
- `fact-evidence` 和 `real-operation` 是必须使用真实材料的角色。缺少 API Key、搜索失败或没有合格候选时标记 `material-blocked`，继续更换查询、第一方来源或请用户补充；不得静默回退为 Remotion。只有概念、数据解释、流程解释和转场节奏镜头可以有理由地使用 Remotion 回退。
- 证据型观点视频按 `config/visual-balance.json#presets.evidence-led-commentary` 执行：真实材料覆盖至少 30%；每 60 秒至少 3 个素材节点、2 个不同素材文件；除已记录理由的数据/流程/转场外，连续纯 Remotion 不得超过 15 秒。软目标是人物 20%–30%、用户或官方证据 20%–30%、授权 B-roll/图片 15%–25%、Remotion 语义动效 25%–40%。低于硬门槛只能在用户明确批准的 override 后继续。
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

- **Fish Audio**：默认授权声音后端，默认语速 `1.0x`。情绪导演必须在脚本阶段完成；API 与登录网页额度分别核验，不能互相推断，也不得静默切换入口。配音转写只用 `npm run voice:transcribe -- --run <run-id>`。脚本给每段限时并心跳输出，超时杀掉后只重跑一次；还不成就按该段音频时长和口播稿自动写出字幕时间，继续后面的段、拼母带、做时间轴和渲染。连续两段都只能走回退时，其余段直接回退，避免整晚空转。禁止裸跑 `whisper-cli` 且不设超时，禁止转写失败后停下来等用户。只有配音 wav 缺失才停。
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

每个 run 使用 `logs/runs/<run-id>/state.json` 作为唯一机器状态来源，持久化各阶段状态：`pending`、`running`、`succeeded`、`failed` 或 `skipped`。新 run 使用 schemaVersion 4，同时建立 `production-brief.json`、`source-inventory.json` 与 `visual-direction.json`；历史 schemaVersion 2/3/4 run 保持兼容，不为满足新模板而改写。在母带实测后把 `timeline-contract.json` 锁定为人物、素材、视觉导演、Shotcraft、字幕和 Remotion 共用的语义与时间来源。`visual-direction.json` 绑定同一母带/正文哈希。计划写出后即可写时间轴和搜图；`npm run visual-direction:validate -- --run <run-id>` 须在第一版用户预览前通过。`run-log.md` 是事件历史，README 不保存易过期的当前运行状态。每阶段记录输入、输出、开始/结束时间、参数和错误。恢复时从首个未成功阶段继续，不得重跑已成功的付费步骤。

`qualityGates.status` 只有在其全部必需子检查成功后才能设为 `succeeded`。Remotion `tsc` / still 只代表工程可运行，不等于真实预览已经渲染和检查。运行 `npm run status` 查看所有 run；运行 `npm run validate:run -- <run-id>` 检查单个 run 的状态与文件是否一致。

实拍分支的 `sourceImport → wordTranscription → editStrategyApproval → roughCut → cutPointQc` 记录在 `branches.realFootageEdit`。策略未确认不得粗剪；切点 QC 未成功不得把合成阶段标记为成功。

## 经验沉淀

- 每个 run 使用 `lessons.md` 记录技术经验和品牌候选。
- 已发生、可复现且有证据的技术经验可以在任一阶段写入 `logs/production-lessons.md` 档案，不必等待正式成片或最终复盘。确认「每条片子都会再犯」后，再把一句硬约束补进 `logs/active-checklist.md`，不要把整段旧教训粘回开工必读。
- 测试和原型可以贡献技术经验，但不得仅凭测试内容更新 `brand/`。
- 品牌、口播和视觉规律只有在正式成片获得确认或发布反馈后，才能通过复盘写入品牌规范。
- 全局经验必须记录 Lesson ID、来源 run、适用条件、例外和证据路径，避免重复或过度泛化。

## 渲染门禁

Remotion 只使用两档同规格 1920×1080 / CRF 18：`content-lock-review` 是不对口型的用户预成片，`final-delivery` 是数字人决策后的正式成片。统一用 `npm run render:profile` 调用配置。新工程复制 `remotion/package-template.json`。内容锁定版必须带正式 BGM、选择性 SFX、完整素材和字幕，并使用 `npm run inspect -- <media> content-lock-review` 进行规格检查。

Remotion 工程检查（`tsc` / still）只验证工程。**Phase A 内容锁定版**必须针对真实预览依次完成：

1. `npm run lint`
2. `npm run validate`
3. `npm run inspect -- <preview-media> content-lock-review`
4. `npm run preview -- <preview-media> content-lock-review`
5. `npm run visual-direction:validate -- --run <run-id>`，确认视觉导演计划仍绑定当前母带与时间契约
6. `npm run semantic:preview -- <run-id> <preview-media>`，逐镜完成 `semantic-qc.json`，包括 `visualDirectionMatch`
7. 以正常 `1.0x` 完整试听并检查 `docs/QUALITY_CHECKLIST.md`
8. 获得用户对内容锁定版的明确确认，并单独记录数字人 `approved / declined / not-needed` 决策

**Phase B 只换口型、构图没变时**不要重跑上面 1–8。下载后的自动音轨质检通过就换片源，跑 `npm run render:patch`，再 `inspect` 接好的 1080，立刻把路径交给用户。不要抽帧读图核检嘴型。Phase A 的 `semantic-qc.json` 继续有效。改了字幕、BGM、标题位置或非人物画面时，才回到受影响的 Phase A 门禁。

容器尾长比锁定母带多出来不到 0.16 秒，不得阻断 `semantic:preview` 或 Phase B。不得把工程检查成功等同于质量门禁成功，不得跳过错误或只检查代码/时间轴。目标时长和实际时长偏差超过项目阈值时，必须记录原因并在正式渲染前获得明确确认。正式成片必须再次执行媒体检查，并记录最终质检结果。

## 交付范围与呈现方式

- 默认交付物是**视频本体、字幕与合规/来源记录**：`video.mp4`、`subtitles.srt`、`sources.md`、`asset-license-manifest.json`、`quality-report.md`、`delivery-manifest.json`。
- **封面与发布文案默认不生产**。用户 2026-08-17 明确表示"图片和标题简介这些不用一起做出来"，并指出写进文件后还得去翻找。只有用户当次明确要求时才做。
- 若用户当次要了标题或简介，**直接在对话里给出可复制的文本**，不额外写文件；确需存档时再问一次放哪里。
- 交付完成后在对话中说明成片路径与关键参数（时长、规格、真实成本），不要求用户去读交付目录里的报告才能知道结果。

## 完成定义

- `smoke-test`：预定的本地能力验证通过，测试报告已落盘。
- `prototype`：原型目标、授权、付费记录、技术经验和当前未完成门禁均已如实记录；允许停在正式交付前。
- `production`：只有 `output/<run-id>/` 中带 BGM 的 1080p 视频、字幕、来源、授权清单、质检报告和 delivery manifest 齐全，最终 MP4 能正常播放、文件规格正确、事实与来源一致、音画字幕同步、授权风险已处理，且 `npm run validate:delivery -- <run-id>` 通过，任务才算完成。封面、发布文案和无 BGM 版仅在用户当次明确要求时属于完成条件。

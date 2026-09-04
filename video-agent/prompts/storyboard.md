# 分镜表模板

分镜从已完成并通过朗读检查的连贯口播派生，不得反向破坏口播语义。
本表只做锁定时间轴前的语义分镜草案：先确定“这一段必须让观众看懂什么、需要什么证据、人物是否值得出现、不能误读成什么”。母带和 `timeline-contract.json` 锁定后，再由 `visual-direction.json` 决定三面分层、主体接力、配方、运镜、转场、SFX 与 QA 锚点；本表中的草案不得越级成为第二套视觉真相。

| 镜头 | 估算时间 | 对应口播 | 主要视觉任务 | 必须呈现的证据/概念 | 禁止误读 | 人物候选状态 | 非人物替代画面 | 素材需求/来源方向 | 时间轴锁定前检查点 |
|---:|---|---|---|---|---|---|---|---|---|
| 001 | estimated | 待填写 | 待填写 | 待填写 | 待填写 | `avatar-candidate` / `voiceover` | 待填写 | 待填写 | 待填写 |

## 选择性数字人决策

- 从 `config/project.json#workflow.avatarUsagePolicy` 读取硬限制，不在模板里另写一套数值。
- 默认呈现方式是 `voiceover`；只有建立人物连接明显优于替代画面时才选 `avatar`。
- 提问、个人判断、关键转折和结论优先考虑数字人；数据、流程、产品功能和案例优先使用截图、图表、信息卡、B-roll 或动画。
- 每个镜头必须记录选择理由；`voiceover` 镜头必须给出可执行的替代画面。
- 数字人切点必须位于完整语义和自然停顿处。真实配音尚未测量时只能写 `estimated`，不得把估算秒数提交付费生成。
- 先用数字人占位画面完成带完整素材、字幕、BGM 和 SFX 的内容锁定版；用户确认并单独批准费用后，才生成 `digital-human-segments.json` 中选中的付费片段。拒绝时使用每段预先记录的替代画面。
- 人物“付费片段数”和“可见出现次数”分别记录；素材短暂接管前后可以复用同一付费片段，但必须有语义理由。

## 视觉原则

- 默认 16:9 数字人口播在做画面时读取 `brand/visual-style.md` 与 `.agents/skills/video-agent-remotion/SKILL.md`，不要开工就通读。
- 截图、图表、图片和动画必须对应当前口播；每条新文案重新判断和检索素材，不因旧素材已授权就直接复用。
- 数字人出现时默认全屏、正常亮度、无灰蒙版；先测人物脸部和肩部包围盒，再划标题、字幕和互动素材安全区。
- 每个人物镜头必须写独立运镜目的，不统一套同一个推近曲线。
- 重要文字按手机端放大，不重要小字删除；同义大字和字幕不同时显示。
- 信息密集段按正常阅读顺序串行显示，同一时刻只保留一个主要视觉结论。
- 不得先生成整条数字人视频再用其他素材覆盖；被覆盖的时长仍然会产生数字人费用。
- 外部素材必须记录来源与授权。

## 交给视觉导演

- 本表通过后先生成正式母带和字幕，再锁定 `timeline-contract.json`；估算秒数不能直接进入付费人物、正式素材动画或转场实现。
- 视觉导演逐个锁定 scene 读取本表的主要视觉任务、证据需求和禁止误读，并写入 `visual-direction.json`。
- 每镜只能从 `remotion-native`、`video-shotcraft`、`video-talkcraft` 选择一个主要配方来源；具体选择不在本草案提前锁死。
- 字幕、人物安全区和主时间轴仍由项目契约与 Remotion 管理，Talkcraft 配方不得覆盖。

## 语义动效与 Shotcraft

- `visual-direction.json` 先按镜头语义选择主要配方来源，不得先挑炫技效果再倒推理由。
- 选择 `video-shotcraft` 的镜头再读取 `config/shotcraft-style.json`，并写入 `shotcraft-plan.json`：`visualDirectionShotId`、`semanticFamily`、`semanticRole`、`renderer`、`card`、`style`、选择理由、必须保留的运动原则和适配说明。
- 选择 `video-talkcraft` 的镜头只读该 slug 的配方卡和 TSX；只带入该镜头需要的机制，不复制其示例字幕、人物、皮肤、独立时间轴或渲染规则。不要通读配方索引。
- 普通人物、截图、B-roll 和简单品牌排版可用 `remotion-native`，无需为了使用卡库强行动效。
- Agent 可以在语义家族中自由选卡、调节文案、素材、颜色和构图，但不得破坏卡片“已知坑/命门”中的关键参数。
- 口播、字幕、音乐和最终混音始终由 Remotion 持有；数字人工作副本必须静音。
- 同一英雄动效默认全片只使用一次；相邻镜头不连续使用相同 style。

## 全自动素材字段

- 每个非数字人镜头必须同步写入 schema 2 `visual-assets.json`：`sceneRole`、`materialRequirement`、`semanticTarget`、至少两组 `queryVariants`、`sourcePriority`、`decisionReason`、`motionPreset`、`semanticReview` 和允许时的 `fallback`。
- 事实镜头的 `sourcePriority` 以 `official` 开头；概念 B-roll 才优先 `local-cache`、`pexels`、`pixabay`。
- `fact-evidence` 与 `real-operation` 不允许静默 fallback；缺素材写 `material-blocked`。数据/流程/概念/转场镜头允许使用有语义理由的 `remotion-graphic`。
- 网络搜索结果只是候选；只有下载到本地并写入 `asset-manifest.json` 后才可进入正式时间轴。
- 候选每镜最多看 2 张缩略图，并记录语义相关度、动作匹配和重复度；只看关键词或技术规格不得入片。不要看原图像素，不要在第一版渲染前拼对照表。
- 只有素材接管、步骤、关键数字或观点落点才规划 SFX；普通字幕与人物慢推保持安静，最终 Fish 母带锁定后重新校时。

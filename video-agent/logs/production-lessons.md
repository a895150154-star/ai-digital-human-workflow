# 永久生产经验

每次开始新视频前必须先读取本文件。技术经验不必等待正式成片或最终复盘：只要已经发生、可复现且有证据，即使来自测试或原型，也可以记录。测试内容不得仅凭一次运行写入品牌规范。

每条经验必须包含唯一 Lesson ID、来源 run、阶段、症状、根因、已验证修复、适用条件与例外、证据文件。不得记录真实密钥、Cookie、登录态或私人资产标识。

## PL-2026-08-04-001 — 参考视频时长比字符硬上限更早成为约束

- 来源 Run：`2026-08-04_ai-agent-vs-chatbot_v1`、`2026-08-04_ai-video-native-audio_v1`
- 阶段：数字人分段与即梦提交前校验
- 症状：文案虽远低于 120 字符，仍触发 9.3 秒参考视频的强制裁剪；第二次运行的较长分段出现 0 积分且生成按钮不可用。
- 根因：120 字符是平台配置硬上限，不代表当前角色参考视频、音色和语速能在 9.3 秒内完整说完。
- 已验证修复：按自然语义缩短分段，并逐段在页面校验能否生成；现有两次运行中成功分段约为 19–34 字符。
- 不得重复的失败策略：只按 120 字符上限切分，或接受会截断口播的强制裁剪。
- 适用条件与例外：仅适用于当前 9.3 秒参考角色、`我的音色`、基础模式和正常语速；角色、音色、模式或参考素材变化后必须重新校验，不能把 34 字写成全局硬上限。
- 证据文件：`logs/runs/2026-08-04_ai-agent-vs-chatbot_v1/digital-human-segments.json`、`logs/runs/2026-08-04_ai-agent-vs-chatbot_v1/run-log.md`、`logs/runs/2026-08-04_ai-video-native-audio_v1/run-log.md`

## PL-2026-08-04-002 — 0 积分和禁用按钮优先按时长问题排查

- 来源 Run：`2026-08-04_ai-video-native-audio_v1`
- 阶段：即梦计价与提交前校验
- 症状：原 6 段方案中 5 段显示 0 积分且按钮禁用。
- 根因：分段口播超过当前参考视频可容纳的实际语音时长，而不是免费生成。
- 已验证修复：重切为 8 段并逐段确认页面显示 4 积分、按钮可用后，才申请总计 32 积分的生成许可。
- 不得重复的失败策略：把 0 积分理解为免费额度，或在按钮禁用时继续尝试提交。
- 适用条件与例外：这是当前即梦页面行为的已验证排查优先级；平台 UI 变化后需要重新核验。
- 证据文件：`logs/runs/2026-08-04_ai-video-native-audio_v1/run-log.md`、`logs/runs/2026-08-04_ai-video-native-audio_v1/digital-human-segments.json`

## PL-2026-08-04-003 — 合成时按真实语音结束点裁切

- 来源 Run：`2026-08-04_ai-video-native-audio_v1`
- 阶段：媒体检查与 HyperFrames 合成
- 症状：每段文件均为约 9.3 秒，但实际讲话只到约 2.88–6.05 秒；按目标 60 秒平均分配片段产生明显静音尾巴。
- 根因：数字人文件容器时长包含口播后的静止或无声部分，不能代表有效语音时长。
- 已验证修复：使用音频波形和完整试听确定逐段语音结束点，保留约 0.1 秒换气后重排，原型时间轴由 60 秒调整为 38.2 秒，没有重新生成付费素材。
- 不得重复的失败策略：按文件总时长或目标总时长平均分配每段，而不检查真实声音。
- 适用条件与例外：适用于带尾部静音或定格的数字人素材；有意设计的结尾定格应单独记录为视觉时长，不与语音时长混淆。
- 证据文件：`logs/runs/2026-08-04_ai-video-native-audio_v1/media-qc.md`、`logs/runs/2026-08-04_ai-video-native-audio_v1/quality-gates.md`、`hyperframes/2026-08-04_ai-video-native-audio_v1/index.html`

## PL-2026-08-04-004 — 保留原始素材并用 CFR 工作副本合成

- 来源 Run：`2026-08-04_ai-agent-vs-chatbot_v1`
- 阶段：HyperFrames 合成
- 症状：原始数字人素材在渲染链路中出现 VFR 相关警告。
- 根因：源文件的时间基或帧率表现不适合确定性时间轴渲染。
- 已验证修复：保留 `assets/video/` 中原始付费结果，创建 `segment-NNN-cfr.mp4` 固定帧率工作副本供 HyperFrames 使用；预览随后通过完整解码和门禁检查。
- 不得重复的失败策略：直接覆盖原始付费素材，或忽略 VFR 警告继续正式渲染。
- 适用条件与例外：只在探测或渲染出现 VFR/时间基问题时转换；已经是稳定 CFR 的素材无需重复转码。
- 证据文件：`logs/runs/2026-08-04_ai-agent-vs-chatbot_v1/run-log.md`、`logs/runs/2026-08-04_ai-agent-vs-chatbot_v1/preview-qc.md`、`hyperframes/2026-08-04_ai-agent-vs-chatbot_v1/segment-001-cfr.mp4`

## PL-2026-08-09-005 — 付费数字人生成必须晚于免费占位预览定稿

- 来源 Run：`2026-08-08_ai-coding-costs_v1`
- 阶段：完整配音、数字人分段与 HyperFrames 合成
- 症状：视觉方向连续经历固定底板、画中画和全屏人物/素材接管三轮重构，人物出现位置与所需秒数随之变化。
- 根因：付费数字人若早于脚本时间边界、人物语义节点和本地构图定稿，后续任何调整都可能让已生成片段失效并触发重复付费。
- 已验证修复：先实测完整 Fish Audio，再由 GPT 选择关键人物片段，使用明确标注的旧 HeyGen 文件完成免费占位预览；三轮视觉重构均未调用 HeyGen，数字人计划由 21.92 秒收敛到 19.337279 秒，预计费用由约 0.3653 USD 降到约 0.3223 USD。
- 不得重复的失败策略：先生成整条或全部候选数字人片段，再用付费结果反推镜头和剪辑结构。
- 适用条件与例外：适用于按秒计费、由外部音频驱动的生成式数字人；已存在授权实拍、无需生成的人物素材或纯信息视频不需要这项付费门禁。
- 证据文件：`logs/runs/2026-08-08_ai-coding-costs_v1/digital-human-segments.json`、`logs/runs/2026-08-08_ai-coding-costs_v1/run-log.md`、`hyperframes/2026-08-08_ai-coding-costs_v1/index.html`

## PL-2026-08-09-006 — 人物锚点与素材接管应按语义切换，而不是常驻同一模板

- 来源 Run：`2026-08-08_ai-coding-costs_v1`
- 阶段：分镜与 HyperFrames 合成
- 症状：固定米白底板、统一卡片和常驻画中画被用户认为 AI 味重、死板；深浅素材与高反差卡片融合不足。
- 根因：把演示文稿或网页卡片语法当成全片永久布局，没有按“信任/态度、证据/机制、定义、数据、收尾”的不同叙事角色选择构图。
- 已验证修复：数字人只在披露、问题转折和结论三个语义节点全屏出现；同一人物片段只对外层 wrapper 做有限虚拟运镜；证据与机制由本地素材全屏接管；重点用直接压字、短色条和数据峰值。第三轮方向获得用户“改观挺满意”的反馈，并通过 HyperFrames 0.7.103 的运行、布局、动效和对比度检查。
- 不得重复的失败策略：为了统一而把人物、素材、文字与数据全部装进同尺寸卡片，或把素材永远压暗成低可见度背景。
- 适用条件与例外：适用于有充足合法 B-roll 的 16:9 解释型口播；持续屏幕教程、多人对谈或需要长期空间定位的节目可以保留语义明确的画中画或固定布局。
- 证据文件：`logs/runs/2026-08-08_ai-coding-costs_v1/storyboard.md`、`logs/runs/2026-08-08_ai-coding-costs_v1/preview-frames-report.md`、`hyperframes/2026-08-08_ai-coding-costs_v1/frame.md`、`hyperframes/component-kits/fullscreen-avatar-editorial-v1/`
- 限制：这是技术构图经验，不等于已确认品牌规范；正式数字人预览与发布反馈完成前，不得据此直接更新 `brand/`。

## PL-2026-08-09-007 — 局部数字人字幕边界必须从源音频时间换算到合成时间

- 来源 Run：`2026-08-08_ai-coding-costs_v1`
- 阶段：字幕、数字人分段与 HyperFrames 合成
- 症状：结论字幕从全局 65.68 秒出现，但对应语音在源旁白约 68.05 秒才开始；字幕提前 2.72 秒泄露结论，并与数据场底部边界争抢安全区。
- 根因：字幕时间表使用了压缩后的摘要边界，没有把源旁白时刻与合成音频偏移统一换算为全局时间。
- 已验证修复：先保留 65.68–68.40 秒的上下文字幕，再用 `源音频 68.05 秒 + 合成偏移 0.35 秒 = 全局 68.40 秒` 定位结论字幕；数据边界同时在结论前退场。HyperFrames 全量检查通过，65.80 与 68.50 秒关键帧复核确认语义顺序正确。
- 不得重复的失败策略：按段落摘要或视觉场景起点猜字幕边界，或只记录局部片段时间而不记录源时间与全局偏移。
- 适用条件与例外：适用于从完整旁白中切出局部数字人音频、再放回统一时间轴的合成；独立录制且从零开始的片段可以直接使用片段内时间，但仍需在合成层显式记录全局偏移。
- 证据文件：`logs/runs/2026-08-08_ai-coding-costs_v1/subtitles.md`、`logs/runs/2026-08-08_ai-coding-costs_v1/digital-human-segments.json`、`hyperframes/2026-08-08_ai-coding-costs_v1/index.html`、`hyperframes/2026-08-08_ai-coding-costs_v1/snapshots/final-audit/contact-sheet.jpg`

## PL-2026-08-09-008 — 素材“合法可用”不等于“适合当前文案”

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：视觉资产规划与 HyperFrames 合成
- 症状：首版本地素材都有授权记录，但账单、代码和开发者镜头沿用上一条视频，无法准确承接本片的检查返工、音频、剪辑、分镜规划和素材复利。
- 根因：资产流程只验证了授权和本地缓存，没有在每个口播语义节点重新做“画面承担什么动作”的相关性判断。
- 已验证修复：先把 171.760567 秒旁白拆为 29 个镜头意图，再重新检索、冻结和逐素材抽帧审核 10 条 Pexels 实拍；旧 run 素材只在旁白明确回顾旧测试时作为证据。22 个语义关键帧和 1.0x 完整播放通过。
- 不得重复的失败策略：仅因为素材已下载、已授权或上一条用过，就默认可以继续覆盖新文案。
- 适用条件与例外：适用于所有素材驱动的口播；品牌固定片尾、用户头像、明确引用的历史证据可以复用，但必须在分镜和 manifest 中写明复用理由。
- 证据文件：`logs/runs/2026-08-09_ai-video-update-compounding_v1/storyboard.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/visual-assets.json`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/asset-manifest.json`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/snapshots/recut-v2/contact-sheet-1.jpg`

## PL-2026-08-09-009 — 付费口型前的动态人物占位应冻结并预切为独立短片

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：HeyGen 付费门禁前的本地人物预览
- 症状：静态头像只能检查构图，不能验证人物动作与出现频率；把同一条 33.404 秒预览复制后从多个中间时间点随机 seek，在自动截图中出现过 35.5、80.5 与 169.5 秒偶发黑底。
- 根因：静态参考图与动态占位承担的验证目标不同；浏览器对多条长媒体的非关键帧随机定位也不够稳定。
- 已验证修复：使用用户账号中已有动态人物预览，明确标注“未对口型”，按 9 个语义节点预切为独立的从 0 秒开始 CFR 短片；5 个高风险时间点重新截图均正常，1.0x 完整播放无控制台错误。
- 不得重复的失败策略：用一张头像截图声称已经演示动态数字人，或让大量人物片段直接依赖同一长源文件的随机 seek。
- 适用条件与例外：适用于账号已有合法动态预览、且正式 lip-sync 尚未获准的 run；如果没有动态预览，只能诚实使用静态构图占位。正式 HeyGen 返回后仍需用真实片段替换并重新检查口型、停顿与同步。
- 证据文件：`logs/runs/2026-08-09_ai-video-update-compounding_v1/asset-manifest.json`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/index.html`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/snapshots/seek-stability/contact-sheet.jpg`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/run-log.md`

## PL-2026-08-09-010 — 信息密集规则段应串行化，并为人物预留独立文字安全区

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：HyperFrames 视觉精剪与 1.0x 审看
- 症状：96–134 秒同时叠加左右对照、分隔线、四条规则、截图内小字和底部字幕；片尾标题与字幕又按画布位置排版，压到动态人物的眼镜、脸部和肩部。
- 根因：按“把所有信息放进一帧”设计静态版面，没有按正常播放的注视顺序串行拆分，也没有在人物虚拟运镜后重新计算文字负空间。
- 已验证修复：规则改为四段“问题 → 箭头 → 可执行动作”逐条接力，隐藏同义字幕并用 waterfall/nudge 分拍进退；人物向左有限裁切，标题和必要字幕分别放入右上、右下安全区。12 个重点时间采样无布局错误，片尾 16/16 对比度通过，171.761 秒 1.0x 完播且控制台 0 errors。
- 不得重复的失败策略：把对照、规则清单、解释字幕和截图小字同时保留，或只按画布边缘摆字幕而不看人物在该时刻的真实包围盒。
- 适用条件与例外：适用于横版解释型口播和近景人物镜头；教程类需要长期保留界面标注时，可同时显示多个元素，但必须建立明确主次，并在手机观看距离验证字号和重叠。
- 证据文件：`hyperframes/2026-08-09_ai-video-update-compounding_v1/index.html`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/snapshots/recut-v3/`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/snapshots/motion-proof-v3/`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/run-log.md`

## PL-2026-08-09-011 — 每个数字人节点都要记录独立的运镜目的

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：动态人物占位、HyperFrames 合成与片尾设计
- 症状：同一人物素材多次出现时，如果所有节点都使用同一匀速推近，镜头会显得机械重复；遇到人物旁边需要插入图片或大字时，也无法主动创造负空间。
- 根因：把虚拟运镜当成统一后期滤镜，而不是分镜的一部分，没有先判断当前人物镜头承担的是建立连接、释放呼吸、强调观点、给素材让位还是收束结尾。
- 已验证修复：为每个数字人节点先写运镜目的，再选择克制的两阶段缓推、轻拉远、横移让位或结尾收束；只变换人物视频外层 wrapper，不增加 HeyGen 时长。HyperFrames Runtime/Layout/Motion 均为 0 error/0 warning，片尾 168.75、170.55、171.60 秒人工复核通过，浏览器控制台无 error/warn。
- 不得重复的失败策略：把所有人物片段统一设置为同一 `scale 1.02 → 1.08` 的线性推近，或为了“有动效”加入弹跳、强旋转和明显手持抖动。
- 适用条件与例外：适用于授权数字人或固定机位口播素材的虚拟运镜；真实摄影机已有明显运动时，应优先尊重源镜头，不再叠加第二套冲突运动。具体方向和幅度必须根据人物位置、负空间与语义逐镜头决定。
- 证据文件：`hyperframes/2026-08-09_ai-video-update-compounding_v1/index.html`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/frame.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/storyboard.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/run-log.md`
- 限制：这是可复用的技术工作流，不等于已确认品牌镜头语言；完整正式数字人预览与用户确认前不更新 `brand/`。

## PL-2026-08-09-012 — 同一服务的 API 余额与网页登录额度必须分别核验

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：Fish Audio 生成前的余额与付费门禁
- 症状：Fish API 返回 `credit=0`、`has_free_credit=false`，但用户登录网页同时明确显示可用的免费生成额度。
- 根因：把 API 账户接口的额度状态当成整个服务所有产品入口的统一余额，没有核验用户正在使用的网页登录产品面。
- 已验证修复：在不改变音色、模型和授权范围的前提下，按用户指出的登录网页免费入口生成；最终 S2.1 Pro 母带成功下载，实际现金费用 `0 USD`，并保存选择记录、完整转写和文件哈希。
- 不得重复的失败策略：只看 API `credit=0` 就宣称服务没有任何免费额度，或把网页“免费生成”反推为 API 也可免费调用。
- 适用条件与例外：适用于同一提供商存在 API、网页、订阅或活动额度等多个产品面时；每个入口都要独立记录可见额度、生成方式和实际扣费，网页状态变化后重新核验。
- 证据文件：`logs/runs/2026-08-09_ai-video-update-compounding_v1/run-log.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/audio-qc.md`、`assets/audio/ai-video-update-compounding/fish-audio/web-free/selection.json`

## PL-2026-08-09-013 — 外部音频数字人提交要验证 MIME、音频一致性和真实账单

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：HeyGen Avatar III 外部音频生成与成本核算
- 症状：WAV 以 `audio/wav` 上传返回 `400543 Content type not match`；按秒费率估算约 `0.743745 USD`，但 8 个任务完成后的真实钱包差额为 `0.82 USD`。
- 根因：上传接口按服务端接受的 MIME 校验；最终计费还可能受最小时长、舍入或服务端计费单位影响，不能把线性估算冒充实际费用。
- 已验证修复：改用 `audio/x-wav` 后 8 个任务全部成功；逐条比对输出音频与输入 Fish 片段，均为 `0 ms` lag、相关系数 `0.99981–0.99985`；完成后按钱包 `5.00 → 4.18 USD` 记录实际 `0.82 USD`，自动续充保持关闭。
- 不得重复的失败策略：在上传失败时反复创建视频任务、只凭文件扩展名猜 MIME、跳过外部音频一致性检查，或在任务完成后继续展示估算价格。
- 适用条件与例外：适用于使用本地 WAV 驱动的 HeyGen 外部音频数字人；接口和计费规则变化时以当前官方响应、任务记录与账单为准。上传阶段失败且未创建付费 job 时，应明确记录为未扣费失败。
- 证据文件：`scripts/heygen-external-audio.mjs`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/provider-jobs/heygen-submission.json`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/digital-human-segments.json`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/audio-qc.md`

## PL-2026-08-09-014 — 生成式视频原件与浏览器兼容工作副本要分离

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：HeyGen 结果接入 HyperFrames
- 症状：原 HeyGen MP4 可被 FFmpeg 完整解码，但 Studio 的媒体元数据解析对原容器和仅 remux 副本出现拒绝或等待不结束。
- 根因：源容器虽有效，但浏览器/Studio 解析链对编码参数、时间基或媒体轨组合的兼容性要求更严格；仅移除音轨不足以解决。
- 已验证修复：保留 `assets/video/` 中 8 个原始付费结果，另建 1280×720、30fps、yuv420p、video-only 的 H.264 工作副本供 HyperFrames 使用；统一 Fish 母带承担声音。随后 HyperFrames 检查和 23 个真实关键帧采样通过。
- 不得重复的失败策略：覆盖唯一的原始付费结果、把浏览器兼容转码当成原件，或同时播放片段内音频与全局母带造成重复声音。
- 适用条件与例外：只在本地合成链实测出现媒体兼容问题时创建工作副本；已经被目标浏览器稳定解析的 CFR 文件无需重复转码。工作副本必须可追溯到原件，最终渲染后仍要完成全文件解码与音画同步检查。
- 证据文件：`assets/video/ai-video-update-compounding/heygen/`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/assets/avatar/`、`logs/previews/2026-08-09_ai-video-update-compounding_v1/final-real-preview/`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/run-log.md`

## PL-2026-08-10-015 — Fish 情绪导演要用短段内指令并以转写拒绝异常候选

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：情绪口播脚本、Fish Audio 候选与母带质检
- 症状：只写段首情绪会让长段保持同一语气；长篇导演说明又可能被模型直接读出口，形成明显 AI 感或指令泄漏。
- 根因：情绪要求没有贴到具体语义落点，或控制文本长度超过了模型稳定理解范围。
- 已验证修复：在脚本阶段按自然语义写说话目的、语速、重音、停顿与转折；生成文本只使用 `[停一下]`、`[强调]` 和简短中文情绪变化。每个候选先完整转写，发现标签泄漏、异常停顿或错读立即拒绝，只重生问题段。最终 167.717324 秒母带完整解码与转写通过。
- 不得重复的失败策略：只在段首先写一个通用情绪标签，或把一整段导演说明直接交给 TTS 后仅凭波形验收。
- 适用条件与例外：适用于 Fish Audio S2.1 Pro 的中文导演式口播；模型版本变化后需重新试听。转写只能检查泄漏与错读，情绪自然度仍需 1.0x 人工完整试听。
- 证据文件：`logs/runs/2026-08-09_ai-video-update-compounding_v1/audio-qc.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/tts-segment-03a.json`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/video-retrospective.md`

## PL-2026-08-10-016 — 动效音效只绑定叙事落点，并在最终旁白锁定后重新校时

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：HyperFrames 动效、SFX 混音与最终 1.0x 审看
- 症状：如果每条字幕、人物慢推和连续素材运动都配音效，口播被持续提示音打断；如果在临时旁白上锁定时间，正式 Fish 母带替换后音效会错位。
- 根因：把“画面发生运动”误当成“需要声音”，并把音效时间绑定到尚未锁定的临时时间轴。
- 已验证修复：只在素材接管、章节转向、步骤落地、关键数字和观点锁定处使用短气流、轻点击、低音量 pop/ping、极弱 glitch 或衰减低频冲击；普通字幕和人物呼吸运镜保持安静。最终 Fish 母带锁定后重新计算 18 个 cue，并完成 1.0x 完播和正式导出。
- 不得重复的失败策略：为所有动画自动配 whoosh/click，或在正式旁白时长确定前把音效时间视为最终值。
- 适用条件与例外：适用于信息型口播；“音效绑定叙事落点、最终母带后校时”继续有效。关于持续 BGM 和更高 cue 密度，本项目已在 `PL-2026-08-11-022` 获得用户明确确认，后续技术解释型口播以新规则为准；其他题材仍按内容重新制定主次。
- 证据文件：`logs/runs/2026-08-09_ai-video-update-compounding_v1/sfx-cues.json`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/final-qc.md`、`hyperframes/2026-08-09_ai-video-update-compounding_v1/index.html`

## PL-2026-08-10-017 — 修改片尾称呼必须把声音、时间轴与视觉收尾作为一个原子变更

- 来源 Run：`2026-08-09_ai-video-update-compounding_v1`
- 阶段：片尾文案、音频、字幕、人物与头像动效联动
- 症状：只删屏幕上的“老许”，声音仍会说出旧称呼；只裁音频又会让字幕、数字人片段、总时长、头像和音效继续使用旧终点。
- 根因：片尾被拆成多个互不校验的轨道，没有把固定结束语视为一组共享时间边界的产物。
- 已验证修复：同时修改口播、Fish 母带、字幕、数字人末段、根时间轴、头像与 SFX 时间，并用中文转写确认不再包含“老/许”。头像不再切独立尾板，而是在持续人物画面中进入、推近并于终点前消失。
- 不得重复的失败策略：把片尾称呼当成纯视觉文字修改，或保留独立静态尾板来掩盖时间轴未同步。
- 适用条件与例外：适用于所有带固定片尾和多轨合成的 run；如果重新生成完整母带，仍需从新实测时长重新计算全部尾部边界。
- 证据文件：`logs/runs/2026-08-09_ai-video-update-compounding_v1/audio-qc.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/storyboard.md`、`logs/runs/2026-08-09_ai-video-update-compounding_v1/final-qc.md`

## PL-2026-08-10-018 — Remotion 复杂插片要以无声本地媒体回接 HyperFrames 主时间轴

- 来源 Run：`2026-08-10_shotcraft-bridge-smoke_v1`（smoke-test）
- 阶段：Shotcraft 卡片解析、Remotion 插片渲染与 HyperFrames 媒体回接
- 症状：Remotion 能成功渲染 1920×1080 插片，但 HyperFrames 首次检查拒绝 `../../assets/...` 路径，并把工程外媒体判定为缺失；若把配音和字幕一起烘焙到插片，还会让主时间轴失去统一音轨与可编辑字幕。
- 根因：Remotion 与 HyperFrames 是两个独立渲染运行时；可复用接口应是经过规格验证的本地媒体，而 HyperFrames 又要求运行时资产物化在单个工程根内，不能用 `../` 穿出工程。
- 已验证修复：用 Shotcraft 精确卡片与 demo 生成无声 H.264/yuv420p、1920×1080、30fps 插片；`shotcraft:verify` 校验 3.8 秒时长、视频流和无音轨；随后复制到 HyperFrames 工程的 `assets/shotcraft/`，使用根相对路径挂载。HyperFrames 0.7.104 在 0.4、1.9、3.4 秒完成媒体 seek、布局、动效与对比度检查，0 error、0 warning。
- 不得重复的失败策略：让 Remotion 接管完整口播时间轴、把字幕与音乐烘焙进每个插片、直接从 HyperFrames 工程用父目录路径引用项目总资产，或只凭卡名重写而不读准确 demo。
- 适用条件与例外：适用于复杂 3D、数据物理、逐帧 React 或需要保留 Shotcraft 精确调校的自包含镜头；普通字幕、简单文字、人物互动和连续转场继续用 HyperFrames 原生实现，无需增加插片层。
- 证据文件：`remotion/shotcraft-bridge/bridge-smoke-plan.json`、`remotion/shotcraft-bridge/src/shotcraft/typography/BlurSlide.tsx`、`hyperframes/shotcraft-bridge-smoke-test/index.html`、`hyperframes/shotcraft-bridge-smoke-test/snapshots/`
- 限制：这是桥接技术经验，不是品牌风格结论；Shotcraft 卡片选择仍需结合正式文案、真实素材与发布反馈逐 run 判断。

## PL-2026-08-11-019 — 人物镜头上的装饰头像必须按真实动画中点检查

- 来源 Run：`2026-08-10_kimi-k3-caught-up_v1`
- 阶段：AI 制作披露、片尾动效与语义抽帧质检
- 症状：片尾的小品牌头像按静态画布坐标落位时看似在安全区，但人物视频经过裁切和缓推后，小头像在动画中点实际压到人物下巴；自动布局检查仍为 0 issue。
- 根因：DOM 盒子没有发生几何越界，问题却是语义层的“装饰物遮脸”；仅看 CSS 坐标或布局碰撞无法替代对人物真实包围盒的动态抽帧检查。
- 已验证修复：保留失败渲染与语义报告，随后把小头像移到右侧负空间，重新渲染完整 108.5 秒视频，并放大复核片尾 entry/mid/exit 三帧。最终 39 个语义帧、完整解码与 HyperFrames 检查通过。
- 不得重复的失败策略：只凭布局工具通过就认定人物镜头无遮挡，或把头像、徽章、贴纸放在人物视频区域后不检查动画中点。
- 适用条件与例外：适用于全屏数字人、近景口播和会发生虚拟推拉/横移的人物镜头；纯背景人物或明确允许遮挡的风格化拼贴仍需在分镜合同中记录批准理由。
- 证据文件：`logs/runs/2026-08-10_kimi-k3-caught-up_v1/semantic-qc-v2-avatar-overlap-rejected.json`、`logs/runs/2026-08-10_kimi-k3-caught-up_v1/semantic-qc.json`、`logs/runs/2026-08-10_kimi-k3-caught-up_v1/preview-qc-v2.md`、`hyperframes/2026-08-10_kimi-k3-caught-up_v1/index.html`
- 限制：这是技术质检经验，不是品牌构图规范；在正式数字人素材和用户发布反馈完成前，不更新 `brand/`。

## PL-2026-08-11-020 — 可用的程序化回退不能替代真实素材获取

- 来源 Run：`2026-08-10_kimi-k3-caught-up_v1`
- 阶段：视觉资产规划、HyperFrames 合成与成片复盘
- 症状：13 个场景的 `selectedAssetCount` 为 0，8 个非人物镜头全部使用 HyperFrames 原生图形；官方仓库只用于核验数据，没有把官方页面、榜单原表、真实产品界面或授权操作录屏纳入成片。画面语义可控、风格统一，但用户观看后明确指出整条片基本是生成式交互，复杂素材和细节处理仍显不足。
- 根因：把 `hyperframes-graphic` 从“安全回退”误用成默认视觉来源；研究阶段完成了事实核验，素材阶段却没有把同一批第一方证据转成可用画面，也没有在 `selectedAssetCount=0` 时触发来源覆盖复核。
- 已验证修复：流程层已增加“来源覆盖门禁”：产品、模型、新闻和工具测评中的事实镜头，必须先尝试已核验第一方页面、真实产品界面、授权录屏或语义匹配的合法素材；只有概念解释、转场和无法安全取得素材的镜头才直接使用 HyperFrames。若所有非人物镜头仍为程序化回退，必须在预览前逐镜说明原因，不能把搜索未执行写成“没有合适素材”。该流程规则已经用户确认，画面质量收益需由下一条正式 run 继续验证。
- 不得重复的失败策略：因为程序化图形能快速通过布局和版权检查，就跳过素材搜索；用生图或抽象科技动画冒充产品事实；把研究链接只写进 `sources.md` 而不判断它是否应成为屏幕证据。
- 适用条件与例外：适用于产品、模型、软件、新闻和案例型口播。纯概念解释、隐私敏感主题、没有可授权画面的题材可以提高程序化图形占比，但必须记录来源缺失和回退理由。建议比例只是起点：人物约 25%–30%、真实/官方/授权素材约 30%–40%、程序化语义动效约 30%–40%，最终按文案和权利条件调整，不作为机械配额。
- 证据文件：`logs/runs/2026-08-10_kimi-k3-caught-up_v1/visual-assets.json`、`logs/runs/2026-08-10_kimi-k3-caught-up_v1/asset-manifest.json`、`logs/runs/2026-08-10_kimi-k3-caught-up_v1/research.md`、`logs/runs/2026-08-10_kimi-k3-caught-up_v1/video-retrospective.md`
- 限制：这是用户确认的生产流程修正，不是“外部素材越多越好”的品牌规范。真实素材仍要通过语义相关性、授权、清晰度和手机端可读性检查。

## PL-2026-08-11-021 — 完成度来自人物、素材、信息动效和声音的联动，而不是单一模板

- 来源 Run：`2026-08-11_deepseek-harness_v1`
- 阶段：Remotion 全时间轴合成、最终审片与用户反馈
- 症状：早期版本的人物被整体压暗、鲸鱼符号错误、旧素材复用较多，文字与背景关系单一；即使局部元素完整，整体仍显得像模板拼装。
- 根因：人物、证据、素材、文字/图表动效和声音分别设计，没有围绕同一个语义节拍协作；同时把“风格统一”误解成持续复用同一构图和资产。
- 已验证修复：人物只在开头/结尾建立连接；证据、5 段新语义 B-roll、黑鲸资产和流程/文字动效按段落交替接管；文字只加局部蒙版，背景素材保持可见和运动；每段使用不同但相关的 Shotcraft 交互语法。最终用户明确表示画面交互、网上素材、文字渲染和整体完成度均令人惊讶并希望复用。
- 不得重复的失败策略：用一个固定面板覆盖全片、让人物和素材长期灰暗、或把同一套素材与动画换字后重复使用。
- 适用条件与例外：适用于 60–180 秒 AI/技术解释型口播；持续屏幕教程、采访或纯情绪短片可采用不同结构，但仍需围绕语义节拍安排视觉主次。
- 证据文件：`logs/runs/2026-08-11_deepseek-harness_v1/storyboard.md`、`logs/runs/2026-08-11_deepseek-harness_v1/visual-assets.json`、`remotion/deepseek-harness-v1/src/chapters/01-main/MainChapter.tsx`、`remotion/deepseek-harness-v1/preview-stills/final-qc-lipsync/contact-sheet.jpg`

## PL-2026-08-11-022 — 信息型口播可以使用持续 BGM 与高密度语义 SFX，但必须保住旁白主次

- 来源 Run：`2026-08-11_deepseek-harness_v1`
- 阶段：Fish 正式母带、BGM/SFX 混音、最终质检与用户反馈
- 症状：既有默认过度强调“少配音效、不铺 BGM”，容易让信息视频在镜头转换处缺少推动感；反向增加声音时又有变成连续提示音的风险。
- 根因：把“克制”理解成数量少，而不是让每个声音有明确职责并控制与旁白的层级。
- 已验证修复：在 67.520 秒时间轴中持续铺设低位 House Vibez BGM，并用 14 个授权 SFX 文件建立 27 个语义 cue；impact、whoosh、shutter、UI、typing、gear、scan 和 bass 分别对应章节、证据、步骤与观点落点。最终 -16.3 LUFS、-2.6 dBTP，无长静音、无盖声，用户明确肯定音效和背景音乐。
- 不得重复的失败策略：为每个字幕或轻微运动自动加音效、让所有 cue 使用同一种 whoosh、BGM 与旁白同层，或在临时配音上锁死时间。
- 适用条件与例外：适用于节奏较快的技术/产品口播。27 cue/67.5 秒、BGM 约 9.5% 只是本片已验证起点，不是硬配额；严肃声明、强情绪独白或声学空间本身重要的内容可降低密度或不用 BGM。
- 证据文件：`logs/runs/2026-08-11_deepseek-harness_v1/audio-ledger.md`、`logs/runs/2026-08-11_deepseek-harness_v1/shotcraft-plan.json`、`output/final/2026-08-11_deepseek-harness_v1/质量检查报告.md`

## PL-2026-08-11-023 — 新素材要作为动态信息底层，而不是被压暗成装饰壁纸

- 来源 Run：`2026-08-11_deepseek-harness_v1`
- 阶段：素材重检索、文字/图表蒙版设计与最终审片
- 症状：仅用程序化背景会缺少真实细节；仅让素材全屏播放又会丢失口播中的结构和判断；把素材整体压暗则两边的价值都没有发挥。
- 根因：没有把素材、蒙版和信息动效定义为一组共同镜头：素材承担情境与运动，局部蒙版提供阅读区，文字/图表承担观点和结构。
- 已验证修复：每个语义段重新检索新素材，并在其上只做局部遮罩、标题、标签、图表或流程覆盖；素材仍保留可辨识主体、运动和环境细节。证据镜头使用真实截图，概念机制使用明确标注的流程图，避免 B-roll 冒充事实。
- 不得重复的失败策略：素材只在边角小窗、统一模糊压暗后当背景、或用随机科技画面替代证据。
- 适用条件与例外：适用于具有合法 B-roll 或第一方证据的解释型内容；当素材会误导、权利不明或确实不存在时，回退为清楚标注的本地图形，不为满足比例硬塞画面。
- 证据文件：`logs/runs/2026-08-11_deepseek-harness_v1/asset-manifest.json`、`logs/runs/2026-08-11_deepseek-harness_v1/asset-previews/all-assets.png`、`remotion/deepseek-harness-v1/src/chapters/01-main/MainChapter.tsx`

## PL-2026-08-11-024 — 模板默认品牌字段必须在渲染前与项目品牌指南核对

- 来源 Run：`2026-08-11_deepseek-harness_v1`
- 阶段：横竖封面生成与交付复核
- 症状：封面模板默认署名 `@` 被带入两张成品封面，与创作者身份 `野菜人` 不一致，用户明确指出错误。
- 根因：封面 skill 的默认品牌字段高于项目已有身份信息被直接采用，交付前只检查了布局与可读性，没有核对专有名词。
- 已验证修复：把 brief 的 `brand_name` 改为 `@野菜人`，重新渲染 16:9 与 3:4 封面并覆盖交付文件；同时将署名写入品牌指南。
- 不得重复的失败策略：把第三方模板、skill 示例或历史项目中的默认作者名、logo、账号名直接带入交付物。
- 适用条件与例外：适用于所有带品牌字段的封面、片头、片尾、水印和发布文案；如果用户本次明确提供新的频道名，以本次明确指令为准并同步品牌记录。
- 证据文件：`output/thumbnails/deepseek-harness/brief.json`、`output/final/2026-08-11_deepseek-harness_v1/B站横版封面-DeepSeek-Harness.png`、`output/final/2026-08-11_deepseek-harness_v1/抖音竖版封面-DeepSeek-Harness.png`

## PL-2026-08-13-025 — 断线续传不能覆盖付费任务的首次钱包基线

- 来源 Run：`2026-08-12_qwen-mm-plugins_v1`
- 阶段：HeyGen Avatar III 提交、断线续传与成本核算
- 症状：首次提交在 TLS 上传阶段中断，续传后四个任务都完成，但提交脚本每次恢复都会把 `walletBefore` 改成当前余额，导致按日志计算的费用只有 `0.13 USD`，与完整生成记录不符。
- 根因：恢复流程把“本次进程开始时余额”误当成“本批付费任务开始前余额”，破坏了跨进程账单基线。
- 已验证修复：`walletBefore` 只在 journal 尚无基线时写入；本次用首次只读余额 `<redacted> USD`、最终余额 `<redacted> USD` 和四个视频任务 ID 复核真实费用为 `0.42 USD`，低于批准的 `0.45 USD` 硬上限，自动充值保持关闭。
- 不得重复的失败策略：在续传时覆盖原始钱包快照，或只用最后一次进程启动前后的差值冒充整批实际成本。
- 适用条件与例外：适用于任何可恢复的分段付费生成；若提供商给出逐任务正式账单，应同时保存逐任务账单并以官方账单为最终依据。
- 证据文件：`scripts/heygen-external-audio.mjs`、`logs/runs/2026-08-12_qwen-mm-plugins_v1/provider-jobs/heygen-submission.json`、`logs/runs/2026-08-12_qwen-mm-plugins_v1/digital-human-segments.json`

## PL-2026-08-13-026 — FFmpeg 二进制质检输出不能被空值合并改回文本

- 来源 Run：`2026-08-12_qwen-mm-plugins_v1`
- 阶段：HeyGen 外部音频相关性验证
- 症状：相关性脚本要求 FFmpeg 输出原始二进制浮点数据，但通用子进程封装把 `encoding: null` 经 `?? "utf8"` 重新设为文本，随后无法按 `Buffer` 解析。
- 根因：JavaScript 的空值合并会同时匹配 `null` 和 `undefined`，而这里 `null` 恰好是 Node 子进程返回二进制 `Buffer` 的有效显式配置。
- 已验证修复：对子进程 `encoding === null` 单独保留 `null`，其余情况才默认 `utf8`；四段 HeyGen 原件完整解码通过，Fish 输入音频平均相关性为 `0.977757–0.992977`，时长差均不超过 `0.006667` 秒。
- 不得重复的失败策略：在需要原始字节的媒体分析命令上统一套用文本编码，或因一次解析异常直接跳过外部音频一致性检查。
- 适用条件与例外：适用于 FFmpeg 原始 PCM、相关性、波形、图像管线等二进制 stdout；只返回 JSON、日志或文本统计时仍应使用明确的 UTF-8 编码。
- 证据文件：`scripts/prepare-qwen-mm-avatar-clips.mjs`、`logs/runs/2026-08-12_qwen-mm-plugins_v1/digital-human-segments.json`、`assets/video/qwen-mm-plugins/heygen/`

## PL-2026-08-13-027 — 付费生成前用任务内最后一条真实媒体路径锁定 run

- 来源 Run：`2026-08-12_deepseek-v4-pro-grok-4-6_v1`
- 阶段：从 Codex 任务接续 Fish / HeyGen 正式生成。
- 症状：侧栏任务标题仍是旧 Qwen 主题，但用户最后确认的真实初稿已经是 DeepSeek V4 Pro / Grok 4.6 V3；按标题判断会把钱包额度用于错误视频。
- 根因：把任务标题当作当前工作对象，没有先读取任务内最后一个明确的 MP4 路径、run ID 和最近批准语句。
- 已验证修复：在任何不可逆或付费动作前，必须同时锁定“最后一条真实媒体绝对路径 + 从路径解析出的 run ID + 用户针对该媒体的批准范围”；本次回读源任务后更正 run，重新确认 0.65 美元硬上限并完成正确成片。
- 不得重复的失败策略：依据任务标题、聊天首条消息、相邻文件夹名称或自己的记忆猜测“这个视频”。
- 适用条件与例外：适用于侧栏任务可能复用、改题或跨 run 接续的所有付费媒体工作；若用户直接附上唯一视频文件，可用该文件路径作为权威标识，但仍需核对付费范围。
- 证据文件：`logs/runs/2026-08-12_deepseek-v4-pro-grok-4-6_v1/run-log.md`、`logs/runs/2026-08-12_deepseek-v4-pro-grok-4-6_v1/digital-human-segments.json`、`output/2026-08-12_deepseek-v4-pro-grok-4-6_v1/quality-report.md`

## PL-2026-08-13-028 — 完整渲染前必须一次性审完全部人物节点的避脸关键帧

- 来源 Run：`2026-08-12_deepseek-v4-pro-grok-4-6_v1`
- 阶段：数字人占位构图、人物安全区预检与 HyperFrames 完整预览前门禁。
- 症状：V1 首屏的“淘汰线”横穿人物口鼻；只修首屏并渲染 V2 后，才发现价格转折、Grok 转场和片尾信息卡仍侵入头部轮廓，最终又统一修改并渲染 V3。同一类构图缺陷被分批发现，造成多轮整片返工。
- 根因：把单个首屏截图当成人物构图验收，没有在第一次完整渲染前批量审查所有数字人出现节点；同时只按画布坐标放置信息层，没有把人物在当前裁切、推拉和横移下的真实面部包围盒定义为硬避让区。自动布局与对比度通过也无法发现这种语义遮挡。
- 已验证修复：先列出全部 6 个数字人节点，在各节点的 entry/mid/exit 或至少最拥挤时刻抽帧；把人物五官和头部轮廓设为硬避让区，将标题、刻度、卡片和片尾统一收进右侧信息栏；用一张人物节点 contact sheet 一次性审完同类问题后，才允许整片高质量渲染。V3 的 6 个节点复核均未再压脸。
- 强制门禁：任何包含人物的 run，在首次整片标准/高清渲染前必须产出“全部人物节点联系表”，逐节点确认 `avatarOcclusion`、字幕安全区和最拥挤动画时刻；任一节点失败时，先按组件类别批量修复所有同类镜头，再重新生成联系表。不得只修用户指出的一帧。
- 不得重复的失败策略：直接整片高清渲染后才看人物构图；只检查开头或场景中点；把 HyperFrames `Layout 0 issues` 当作无遮挡证明；发现一个遮脸镜头后只做局部补丁而不扫描同类组件。
- 适用条件与例外：适用于全屏数字人、实拍近景、人物占位和带虚拟运镜的人物镜头。纯背影、远景群众或经分镜明确批准的风格化遮挡可以例外，但必须记录遮挡意图；例外不覆盖眼睛、鼻口和身份识别区域。
- 证据文件：`hyperframes/2026-08-12_deepseek-v4-pro-grok-4-6_v1/renders/deepseek-v4-pro-grok-4-6-local-preview.mp4`、`hyperframes/2026-08-12_deepseek-v4-pro-grok-4-6_v1/renders/deepseek-v4-pro-grok-4-6-local-preview-v2.mp4`、`hyperframes/2026-08-12_deepseek-v4-pro-grok-4-6_v1/renders/deepseek-v4-pro-grok-4-6-local-preview-v3.mp4`、`hyperframes/2026-08-12_deepseek-v4-pro-grok-4-6_v1/snapshots/v3-avatar-contact-sheet.jpg`、`logs/runs/2026-08-12_deepseek-v4-pro-grok-4-6_v1/run-log.md`

## PL-2026-08-13-029 — 用低成本视觉预检发现布局问题，整片高清渲染只承担确认

- 来源 Run：`2026-08-12_deepseek-v4-pro-grok-4-6_v1`
- 阶段：HyperFrames 迭代、渲染与质检编排。
- 症状：147 秒、4417 帧的工程先后生成 V1、V2、V3；单次高清渲染实际约 3–5 分钟，但完整渲染、抽帧、音量检测、语义检查和状态留痕被多轮串行重复，用户体感接近等待一天。
- 根因：没有区分“发现问题”和“确认成片”两种运行成本：布局探索直接使用整片高清渲染，用户反馈后的修复又触发全套重复质检；项目留痕与非阻塞检查也被放在用户等待成片的前台路径。`blur` 使渲染器退回逐帧截图路径，进一步放大了重复整片渲染的成本，但不是主因。
- 已验证修复：采用三级反馈：① 静帧/联系表检查全部高风险节点；② 只渲染 15–30 秒草稿或受影响子合成验证运动；③ 前两级通过后才渲染一次整片高清预览。局部修复先做目标时间点 `check --at` 和局部快照，技术留痕、报告整理在可交付预览产生后执行，不阻塞用户看片。
- 强制门禁：首次整片标准/高清渲染前，必须已有全部人物节点联系表；存在新布局、字幕或信息卡组件时，必须先通过代表性短样片。用户反馈属于某一组件类别时，先全项目检索同类组件并一次性批改。未经用户确认的版式不得连续触发第二次整片高清渲染。
- 不得重复的失败策略：用整片高清输出做 CSS 调试；每改一处就重新渲染全片；在用户等待预览时优先生成非必要报告；同一轮同时重复运行等价的布局、语义和媒体检查。
- 适用条件与例外：适用于 60–180 秒的定制口播、含 B-roll/数字人/复杂动效的工程。短于 10 秒且渲染成本极低的动效可以直接整片草稿，但正式高清输出仍只在构图通过后执行；音频时长、编码或全局时间轴变更仍需完整检查。
- 证据文件：`hyperframes/2026-08-12_deepseek-v4-pro-grok-4-6_v1/renders/`、`hyperframes/2026-08-12_deepseek-v4-pro-grok-4-6_v1/snapshots/v3-avatar-contact-sheet.jpg`、`logs/previews/2026-08-12_deepseek-v4-pro-grok-4-6_v1-semantic/`、`logs/runs/2026-08-12_deepseek-v4-pro-grok-4-6_v1/run-log.md`

## PL-2026-08-15-030 — 图形场景切入数字人时，关系层必须显式让出人脸

- 来源 Run：`2026-08-14_glm-5-3-cybersecurity_v1`
- 阶段：Remotion 双用途场景、选择性数字人覆盖与发布前局部修订。
- 症状：02:13 的全图形画面使用中心节点和红绿曲线连接攻防卡片；同一场景在 02:19 切入 `avatar-05` 后，卡片仍在右侧安全区，但中心节点和两条曲线继续贯穿人物眼镜、鼻口和脸部。
- 根因：把“语义场景持续时间”误当成“所有图形层都应持续的时间”。数字人源文件本身干净，遮脸来自 Remotion 关系层没有读取人物时间窗；只检查卡片位置也遗漏了连接线的路径包围盒。
- 已验证修复：读取 `avatarTimings[4]`，在 `avatar-05` 可见期间隐藏 SVG 关系路径和中心节点，保留右侧攻防卡片；02:19 第 4170 帧复核确认五官无遮挡，未重做已付费 HeyGen 素材。
- 强制规则：凡同一组件跨越 `voiceover → avatar` 或 `avatar → voiceover` 状态，人物态必须为连接线、箭头、轨迹、节点、扫描线和装饰层单独定义显隐/避让策略。人脸硬避让区检查覆盖整条路径，不只覆盖文字与卡片盒子。
- 不得重复的失败策略：因为数字人素材本身干净就认定合成后不会遮脸；只移动卡片不检查连线；为修复本地图层重新生成付费数字人。
- 适用条件与例外：适用于全屏数字人、近景实拍和人物占位上的关系图、流程图与数据流。明确批准的风格化遮挡可以例外，但眼睛、鼻口和身份识别区域仍默认禁止遮挡。
- 证据文件：`remotion/glm-5-3-cybersecurity-v1/src/chapters/01-main/MainChapter.tsx`、`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0219-no-face-lines.png`、`assets/video/glm-5-3-cybersecurity/heygen/`、`logs/runs/2026-08-14_glm-5-3-cybersecurity_v1/digital-human-segments.json`
- 与既有经验的关系：补充 `PL-2026-08-13-028`。既有规则要求一次审完人物节点；本条进一步把“关系路径”定义为独立遮挡对象，并规定场景状态切换时的实现方式。

## PL-2026-08-15-031 — 连接线要止于容器边界，并始终位于内容卡下层

- 来源 Run：`2026-08-14_glm-5-3-cybersecurity_v1`
- 阶段：Remotion 信息图布局与 02:13 定点修订。
- 症状：攻防关系线延伸进入右侧卡片，穿过“寻找攻击入口”等正文；卡片位置和字号本身均未越界，普通布局检查无法发现线压字。
- 根因：把连接线当作前景装饰，使用长度/旋转直接穿入目标卡片，没有按目标容器边界计算终点，也没有建立“关系层低于内容层”的固定层级。
- 已验证修复：把直线改为 SVG 曲线路径，终点停在卡片左边界之前；SVG 使用低层级，卡片使用更高层级和高遮蔽度底色。02:13 第 3990 帧确认线与正文分离。
- 强制规则：流程线、箭头和关系曲线只能连接到卡片边框、端口或专门留出的锚点；不得以文字中心为终点。默认层级为背景/网格 < 关系线 < 节点 < 内容卡 < 字幕，除非分镜明确要求前景穿插。
- 不得重复的失败策略：用增加文字阴影掩盖线压字；只缩短一条线却保留错误层级；让半透明卡片无法遮住其下关系线。
- 适用条件与例外：适用于流程图、网络图、对比图、时间线和卡片连线。需要刻意“破框”的视觉可以例外，但文字阅读区仍必须保持干净。
- 证据文件：`remotion/glm-5-3-cybersecurity-v1/src/chapters/01-main/MainChapter.tsx`、`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0213.png`

## PL-2026-08-15-032 — 大面积空白只能用语义信息补足，不能用随机科技装饰填满

- 来源 Run：`2026-08-14_glm-5-3-cybersecurity_v1`
- 阶段：02:13 双用途画面与 02:31 模型评价画面的发布前定点修订。
- 症状：两个右重构图的左半区大面积空白，网格背景虽然统一，但信息画面显得未完成，视觉重心长期压在右侧。
- 根因：分镜只规划了标题与结论卡，没有给“为什么能得出这个结论”安排第二视觉层；把负空间当成自动成立的高级留白，忽略了横版手机观看时的占屏感和信息密度。
- 已验证修复：02:13 左侧加入“代码理解与推理”审计面板，用 SCAN / TRACE / DECIDE 解释共同能力；02:31 左侧加入“能力—意图—安全”三角评估图，补充评价框架。两者都复用本片字体、颜色和帧动画，没有引入无关素材。
- 强制规则：当单侧主要内容占画面不足约一半、另一侧没有人物/素材/后续动效用途时，必须判断留白是否承载语义。需要补位时优先使用因果图、流程、对比、代码面板、证据缩略图或结构示意；随机粒子、假终端和无关科技 B-roll 不能作为默认填充物。
- 不得重复的失败策略：为了“丰富”随便塞图标或库存科技素材；复制右侧卡片到左侧造成重复；只放更亮的网格和光效但不增加理解。
- 适用条件与例外：适用于技术解释、数据口播和程序化信息画面。明确用于停顿、情绪、悬念或人物入场的负空间可以保留，但必须在分镜中写明用途。
- 证据文件：`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0213.png`、`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0231.png`、`logs/runs/2026-08-14_glm-5-3-cybersecurity_v1/lessons.md`

## PL-2026-08-15-033 — 定点修复的最小检查单位是“受影响状态”，不是用户截图那一帧

- 来源 Run：`2026-08-14_glm-5-3-cybersecurity_v1`
- 阶段：用户按 02:13、02:31、02:19 连续给出精确时间码后的 Remotion 局部修订与高清重渲。
- 症状：第一次按用户要求只检查 02:13 和 02:31；02:13 所属 `DualUseScene` 修改通过静帧后完成一次 4,767 帧高清渲染，但同一组件稍后进入数字人态，新增曲线在 02:19 压脸，最终又多做一次完整高清渲染。
- 根因：正确限制了无关镜头的检查范围，却把“局部”错误地等同于“单一时间点”。代码改动作用于整个组件，而组件内部包含全图形态和数字人覆盖态；只验证用户截图时刻，没有枚举该改动触达的视觉状态。
- 已验证修复：第二次只定位 `avatar-05` 时间窗，在第 4170 帧验证人物态；修改通过后再进行一次最终完整渲染，其他无关镜头不重复视觉巡检。最终上传文件为 `video-upload-final.mp4`。
- 强制规则：用户给出准确时间码且确认其他地方无问题时，不得扩大为全片重新巡检；但修改前必须列出该组件受影响的状态（entry / settled / exit、voiceover / avatar、卡片出现前后等），每种状态各出一张低成本静帧。全部通过后只做一次完整最终渲染。
- 不得重复的失败策略：每改一处就整片高清渲染；反过来只看截图帧而忽略同一组件的其他状态；把项目留痕和无关报告放在用户等待最终成片的前台路径。
- 适用条件与例外：适用于用户已明确缩小范围的发布前修订。音频、总时长、全局字幕样式或根时间轴发生变化时，仍需扩大到相应的全局状态检查。
- 证据文件：`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0213.png`、`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0231.png`、`remotion/glm-5-3-cybersecurity-v1/preview-stills/revision-0219-no-face-lines.png`、`remotion/glm-5-3-cybersecurity-v1/notes.md`、`output/2026-08-14_glm-5-3-cybersecurity_v1/video-upload-final.mp4`
- 与既有经验的关系：补充 `PL-2026-08-13-029`。既有规则区分静帧、短样片和整片渲染；本条增加“用户明确限定范围”时的最小状态枚举和不扩大检查范围原则。

## PL-2026-08-15-034 — 画面延迟显示不会自动延迟 Remotion 媒体时间

- 来源 Run：`2026-08-15_grok-bot-digital-coworkers_v1`
- 阶段：Remotion 数字人合成、掉帧诊断与正式重渲。
- 症状：第二段数字人在 70.32 秒出现后只正常运动约 1.4 秒，随后长时间保持近似尾帧，被用户观感识别为掉帧卡顿；媒体规格检查和完整解码均没有报错。
- 根因：只用 opacity 把 `<Video>` 隐藏到场景第 167 帧，但媒体从父场景第 0 帧已开始播放；真正显示时 6.966667 秒源片已预播约 5.57 秒。
- 已验证修复：用从本地第 167 帧开始的子 `Sequence` 挂载人物媒体，让媒体时间与画面入场同时从 0 开始；所有人物统一换成 `OffthreadVideo` 逐帧解码，第三段退场也收紧到源片结束前。同一 6.96 秒区间的有效变化帧由 55 恢复到 203；修复成片为 CFR 30fps、5,286 帧，完整音画解码通过。
- 不得重复的失败策略：只用 opacity/visibility 控制延迟入场的媒体；因为 `ffprobe` 显示 CFR 且全文件能解码就宣称无卡顿；为本地时间轴错误重新消费付费数字人。
- 强制规则：任何在父场景第 0 帧之后才入场的视频，都必须同时定义视觉入场帧和媒体时间原点：优先用子 `Sequence` 在入场帧挂载；如果故意从源中段播放，显式使用并记录 `startFrom`。数字人节点还必须按入场/中点/退场抽帧，并用区间内连续帧变化检查识别长时间持帧。
- 适用条件与例外：适用于 Remotion 中的数字人、实拍、录屏和 B-roll。真实设计的尾帧停顿允许例外，但必须在分镜时间契约中明确标注，不能把意外持帧写成视觉留白。
- 证据文件：`remotion/grok-bot-digital-coworkers-v1/src/chapters/01-main/MainChapter.tsx`、`remotion/grok-bot-digital-coworkers-v1/out/handoff-smooth-v2-test.mp4`、`remotion/grok-bot-digital-coworkers-v1/final-qc/avatar-smooth-v2-contact.jpg`、`logs/runs/2026-08-15_grok-bot-digital-coworkers_v1/quality-report.md`、`output/2026-08-15_grok-bot-digital-coworkers_v1/video-smooth-v2.mp4`

## PL-2026-08-15-035 — 新任务只建 Remotion 主轴，不再把 HyperFrames 当合成层

- 来源 Run：项目级迁移（`video-agent` 配置与门禁，2026-08-15）
- 阶段：合成所有权、Shotcraft 交接、质量门禁
- 症状：Agent 仍按“HyperFrames 主时间轴 + Remotion 无声插片”开工，用 GSAP/HTML 近似 Vincent 卡，或为新产品片再建 `hyperframes/<run-id>/`。
- 根因：配置、模板和校验器把 HyperFrames 写成唯一合成层；Shotcraft 桥只接受插片回接，不接受 in-composition。
- 已验证修复：`config/project.json`、`config/services.json`、`config/shotcraft-style.json` 将主轴改为 Remotion；新模板使用 `remotionCheck` 与 `remotion-graphic`；桥接脚本接受 `remotion-native` / in-composition，并保留旧 HyperFrames 计划的核验路径。
- 强制规则：新 run 建 `remotion/<run-id>/`。口播、字幕、混音和终渲由 Remotion 持有。Shotcraft 复制准确 demo，不渲无声插片回接另一条时间轴。不得为新任务创建 HyperFrames 工程。
- 不得重复的失败策略：把 HyperFrames `check` 当成成片质检；让人物片自带声音；用 GSAP 近似 Shotcraft 卡；把 `video-shotcraft` 当成 Video Use。
- 适用条件与例外：适用于 2026-08-15 之后的新 run。已锁定的 HyperFrames 旧 run 仍按原契约核验，不改历史成片。
- 证据文件：`config/project.json`、`config/services.json`、`config/shotcraft-style.json`、`remotion/project-template.json`、`.agents/skills/video-agent-remotion/SKILL.md`、`docs/SHOTCRAFT_WORKFLOW.md`

## PL-2026-08-15-036 — SINGFLOW 采集必须强制 Flow Bear，且不得改 React DOM

- 来源 Run：`2026-08-15_singflow-promo_v1`
- 阶段：产品截图采集
- 症状：新开页默认 Paul；`el.remove()` 库数量徽章或改写麦克风 `<select>.innerHTML` 后，后续点击录唱触发 `removeChild` 运行时错误，录唱页变成 Vite overlay。
- 根因：头像是 React `useState("paul")`，不持久化。徽章和设备列表由 React 管理；外部删节点或替换子树会让虚拟 DOM 与真实 DOM 脱节。
- 已验证修复：每次 load 后点 `[data-current-avatar]` 直到 `flow-bear`。隐私遮挡只用 `visibility:hidden`。听感下拉不要改，避免触发分钟级人声预处理。Puppeteer 用系统 Chrome，不依赖沙箱里的 bundled browser。
- 不得重复的失败策略：假设刷新后仍是 Flow Bear；用 `remove()` / `innerHTML` 做脱敏；采集时切换到人声/伴奏。
- 适用条件与例外：适用于当前 SINGFLOW 数字人实验版本地页。产品若把头像写入 localStorage，可省略每次切换，但仍不得改 React 子树。
- 证据文件：`remotion/singflow-promo-v1/scripts/capture-singflow.mjs`、`remotion/singflow-promo-v1/scripts/capture-record-sing.mjs`、`logs/runs/2026-08-15_singflow-promo_v1/run-log.md`

## PL-2026-08-15-037 — 无旁白产品片仍必须接 Vincent SFX

- 来源 Run：`2026-08-15_singflow-promo_v1`
- 阶段：Remotion 混音
- 症状：50 秒预览有 AAC 轨但是数字静音（-91 dB）。用户指出 Vincent 卡自带音效。
- 根因：把「无旁白 / 不用 Fish」理解成整片无声。Shotcraft 模板在 `Main.tsx` 用声明式 `{from, src, volume}` 表把 Mixkit whoosh/impact/riser/sparkle 钉在动作拍上；镜头卡的「声音」节是必接项，不是可选项。
- 已验证修复：把 `video-shotcraft/template/public/audio/*.mp3` 拷进当前工程 `public/audio/`，按本片时间轴重映射后用 `<Sequence><Audio/></Sequence>` 播放。卡拉 OK 镜无已授权短音频时仍可静音填色，但运镜和落位必须有 SFX。
- 不得重复的失败策略：无旁白片不接 SFX；用手搓合成 pluck 代替电影系词汇；逐行/逐词机枪式 pop。
- 适用条件与例外：适用于 video-shotcraft 产品宣传片。口播片另有一条母带，SFX 仍钉动作，不替代口播。
- 证据文件：`remotion/singflow-promo-v1/src/sfx.ts`、`~/.codex/skills/video-shotcraft/template/src/aifl/Main.tsx`、`~/.codex/skills/video-shotcraft/references/sound-design.md`

## PL-2026-08-15-038 — 播放设置点外面会关；缓存听感仍可切，但要先播再开面板

- 来源 Run：`2026-08-15_singflow-promo_v1`
- 阶段：产品实拍
- 症状：先点 `.playback-settings-summary` 再点 ▶，`select[aria-label="切换声乐分离音轨"]` 立刻消失，采集脚本报找不到节点。
- 根因：`playbackSettingsOpen` 时文档捕获阶段监听 `pointerdown`，点击面板外（包括播放键）会 `setPlaybackSettingsOpen(false)`，select 是条件渲染。未写入 React state 的磁盘 stem 缓存，第一次切人声/伴奏仍会短暂 `正在分离…`，但会走 `prepareSeparatedAudio` 复用缓存。
- 已验证修复：词组循环先点 ▶，再打开播放设置，并在面板保持打开时点原曲 / 普通人声 / 纯伴奏。Hey Jude 演示曲 hash `18b4d62b…` 已缓存时可切三种听感。不要先开面板再点播放。
- 不得重复的失败策略：假设打开设置后点任何外部按钮面板仍在；把「正在分离」当成必须重录的失败，而不等缓存读完。
- 适用条件与例外：适用于当前 SINGFLOW 数字人实验版。无缓存时不要切听感，避免分钟级预处理。
- 证据文件：`remotion/singflow-promo-v1/scripts/record-live-promo.mjs`、`remotion/singflow-promo-v1/public/captures/cues.json`

## PL-2026-08-15-039 — 短 HeyGen 片段的 axcorrelate 均值会偏低，需用 Pearson 复核

- 来源 Run：`2026-08-15_qwen38-27b-local-opus_v1`
- 阶段：HeyGen 下载后的外部音频一致性检查
- 症状：4.226 秒片尾片段 `axcorrelate` 均值为 0.666，低于 0.7 门槛，但 16 kHz 单声道 Pearson 为 0.999，时长差小于 0.01 秒。
- 根因：`axcorrelate` 输出的是滑动相关序列，短句尾段静音会把均值拉低，不能单独当成“不是同一条 Fish 音频”。
- 已验证修复：`axcorrelate` 未过线时，再用 16 kHz 单声道 Pearson 复核；`r >= 0.95` 才接受，否则停住重做该段。未重新提交付费任务。
- 不得重复的失败策略：只因短片段 axcorrelate 偏低就整段重花 HeyGen；或把门槛降到无法发现真错音。
- 适用条件与例外：适用于 4–8 秒外部音频驱动的 Avatar III 片段。长于约 7 秒时 axcorrelate 仍可作为主检查。
- 证据文件：`scripts/prepare-remotion-avatar-clips.mjs`、`assets/audio/qwen38-27b-local-opus/heygen/segment-004.wav`、`assets/video/qwen38-27b-local-opus/heygen/segment-004.mp4`

## PL-2026-08-17-040 — 情绪起伏靠「段内多标签 + 分段语速差」，不是段首单标签

- 来源 Run：`2026-08-17_dsh-agent-skills_v1`
- 阶段：Fish 情绪口播脚本与母带重做
- 症状：首版母带按 `PL-2026-08-15-035` 之前的习惯做法（段首一个情绪标签 + 统一 1.0 语速）生成，用户看片后直接反馈"配音没有情感起伏波动"。
- 根因：把"写了情绪标签"当成"有情绪"。单个段首标签只能定基调，段内没有落点变化；全片统一语速让段与段之间没有反差，听感自然平。
- 已验证修复：每段贴语义落点放 2–4 个标签（如 `[cheerful] … [short pause] [excited] …`）、按段落性质设 0.96–1.05 的分段语速差、温度 0.82→0.90、用逗号与破折号显式塑造停连。15 段重做后用户听感问题解决。总时长由 197.121 秒增至 207.841 秒（+5.4%），因为停连本身占时间。
- 不得重复的失败策略：只在段首写一个通用情绪标签；全片统一语速；把"情绪不足"当成音色问题而去换 voice。
- 适用条件与例外：适用于 Fish S2.1 Pro 的中文解释型口播。排期时应为情绪版预留约 5% 的时长膨胀。严肃声明或需要严格控时的内容可保留较平语速。
- 证据文件：`logs/runs/2026-08-17_dsh-agent-skills_v1/fish-voice/segments-source.json`、`logs/runs/2026-08-17_dsh-agent-skills_v1/fish-voice/voice-direction.md`、`logs/runs/2026-08-17_dsh-agent-skills_v1/lessons.md`

## PL-2026-08-17-041 — 3 秒内的固定品牌语句必须用最简导演，高温度会触发填充音与吞字

- 来源 Run：`2026-08-17_dsh-agent-skills_v1`
- 阶段：Fish 片尾段生成与转写门禁
- 症状：片尾「我是野菜人，下期视频见。拜了个拜。」在 temperature 0.93 + 双标签下连续 3 次不合格：多读"那"字、吞成"拜拜"、错读成"包包有灵德"。
- 根因：短句缺少上下文约束，高温度与多标签的随机性占比被放大，模型容易补填充音或吞字。
- 已验证修复：回退为单标签 `[cheerful]` + 默认温度，一次通过，逐字符合品牌固定结束语。三次异常全部由逐段 whisper 转写门禁拦下，未进入母带。
- 不得重复的失败策略：给固定品牌短句叠加多个情绪标签或提高温度；只凭波形/时长验收短句而跳过转写。
- 适用条件与例外：适用于 3 秒以内的固定片头片尾语句。长段落仍应使用 `PL-2026-08-17-040` 的多标签方案。
- 证据文件：`logs/runs/2026-08-17_dsh-agent-skills_v1/fish-voice/qc/v2-segment-15.txt`、`logs/runs/2026-08-17_dsh-agent-skills_v1/run-log.md`

## PL-2026-08-17-042 — 常驻界面小字按「是否承担语义」取舍，AI 披露改为开场单次

- 来源 Run：`2026-08-17_dsh-agent-skills_v1`
- 阶段：Remotion 界面精简（用户反馈）
- 症状：用户看片后明确要求"左上角或者其他地方这种小字没有意义的去掉，让视频界面更加简洁"。当时全片常驻栏目名 Header、右上角常驻 AI 披露、人物画面上的占位角标。
- 根因：把合规披露与栏目装饰混为一类，全部做成常驻元素，形成持续的视觉噪声。
- 已验证修复：删除常驻 Header 标题、右上常驻披露与人物角标；AI 披露改为开场 0.2–6.3 秒单次出现后淡出（仍满足品牌"开场或前段清楚披露"）；来源/授权小字保留，因其承担事实出处与版权义务。仅保留顶部进度条。
- 不得重复的失败策略：为了"专业感"给全片挂常驻栏目条；也不得为了简洁删除来源标注或 AI 披露本身。
- 适用条件与例外：适用于本频道解释型口播。若平台或合作方要求全程可见披露，则改为低干扰位置常驻并在分镜记录原因。
- 证据文件：`remotion/2026-08-17_dsh-agent-skills_v1/src/chapters/01-main/MainChapter.tsx`、`remotion/2026-08-17_dsh-agent-skills_v1/preview-stills/v2audit/sheet-1.jpg`

## PL-2026-08-17-043 — Remotion 默认输出 yuvj420p，门禁前必须固化 `--color-space=bt709`

- 来源 Run：`2026-08-17_dsh-agent-skills_v1`
- 阶段：预览渲染与 `npm run inspect` 媒体门禁
- 症状：0.67 缩放的 720p 审看版被门禁拒（要求 1920×1080）；改渲全分辨率后仍被拒，报 `expected h264/yuv420p, got h264/yuvj420p`。
- 根因：门禁要求交付规格的预览媒体；Remotion 默认写出全范围 yuvj420p，与 `config/project.json` 的 `pixelFormat: yuv420p` 不符。
- 已验证修复：渲染命令加 `--color-space=bt709`，输出为 yuv420p / color_range=tv / bt709，inspect 与 preview 通过；该参数已写入工程 `package.json` 的全部 render 脚本。代价是多渲了一次全片（约 9 分钟）。
- 不得重复的失败策略：用缩放审看版去过 inspect/preview 门禁；新建 Remotion 工程时不写 `--color-space`，等门禁报错后再补渲。
- 适用条件与例外：适用于所有需要通过本项目媒体门禁的 Remotion 输出。仅供内部快速目检、不进门禁的低清巡检版可省略。
- 证据文件：`remotion/2026-08-17_dsh-agent-skills_v1/package.json`、`logs/runs/2026-08-17_dsh-agent-skills_v1/run-log.md`

## PL-2026-08-17-044 — 分段计划要一次写全三条路径，且付费硬上限需留 10% 余量

- 来源 Run：`2026-08-17_dsh-agent-skills_v1`
- 阶段：HeyGen 下载、工作副本准备与成本核算
- 症状：付费任务已全部生成后，`download` 因缺 `outputPath` 中断，`prepare-remotion-avatar-clips.mjs` 又因缺 `remotionPath` 中断。另外预估 0.6985 USD、实际扣费 0.75 USD，正好等于批准上限。
- 根因：`digital-human-segments.json` 创建时只写了 `audioPath`，两个下游脚本各自依赖不同字段；成本估算按线性秒数计算，未考虑服务端最小计费单位与舍入。
- 已验证修复：补写 `outputPath` 与 `remotionPath` 后两个脚本均通过；`walletBefore` 因"只在 journal 无基线时写入"的保护未被续跑覆盖（`PL-2026-08-13-025` 生效），最终以钱包差额 `<redacted>` → `<redacted>` 记为实际 0.75 USD。
- 不得重复的失败策略：分段计划只写音频路径；把线性估算当作账单；把硬上限设成恰好等于估算值。
- 适用条件与例外：适用于所有 HeyGen 外部音频分段生成。硬上限建议在估算基础上留 8%–10% 余量，实际成本一律以钱包前后差额为准。
- 证据文件：`logs/runs/2026-08-17_dsh-agent-skills_v1/digital-human-segments.json`、`logs/runs/2026-08-17_dsh-agent-skills_v1/provider-jobs/heygen-submission.json`

## PL-2026-08-17-045 — 片尾头像坐标相对人物包围盒，全屏近景下"画面中下部"即为脸

- 来源 Run：`2026-08-17_dsh-agent-skills_v1`
- 阶段：真实口型回接后的人物节点复核
- 症状：片尾用户头像按品牌规范的"画面中下部中央"落位，实际压在数字人嘴部；低清巡检的人物联系表因抽帧点落在头像显示窗口之外而未发现，单独复核片尾四态时才暴露。
- 根因：复现 `PL-2026-08-11-019`。品牌规范的位置描述是相对人物包围盒的，本片 signoff 运镜下人物居中偏左并推近，画布中下部正好是下巴与嘴。
- 已验证修复：头像移至右侧负空间（left 1570 / top 660），entry / settle / 推近 / exit 四态静帧复核均无遮挡，随后才执行最终整片渲染。
- 不得重复的失败策略：按画布坐标放置片尾头像；人物节点联系表的抽帧点不覆盖装饰元素的实际显示窗口。
- 适用条件与例外：适用于全屏近景人物片尾。抽帧计划必须显式包含装饰元素的入场、稳定、推近与退场时刻，而不是按等分时间取样。
- 证据文件：`remotion/2026-08-17_dsh-agent-skills_v1/preview-stills/outro-check.jpg`（问题）、`remotion/2026-08-17_dsh-agent-skills_v1/preview-stills/outro-fix-contact.jpg`（修复）

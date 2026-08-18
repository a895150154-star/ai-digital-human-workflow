# 服务与 API 配置

只配置实际采用的服务。真实密钥写入本地 `.env`，不得写入本文件、`config/`、提示词、日志或 Git。

本文件说明配置方法，不作为服务当前状态的权威来源。服务是否启用、角色和模式以 `config/services.json` 为准；账号余额和单次任务状态只写入对应 run。

| 服务 | 用途 | 配置 | 测试方式 | 付费/许可 | 启用前条件 |
|---|---|---|---|---|---|
| OpenAI/其他模型 | 可选：让本地脚本脱离 Codex 调用模型 | `OPENAI_API_KEY`、`MODEL_API_BASE_URL`、`MODEL_NAME` | 使用服务官方最小只读/低成本测试 | 依服务计费；调用前确认额度 | 仅在本地脚本确实需要时配置 |
| 即梦 | 备选数字人与声音 | 浏览器既有登录态；非敏感角色/音色写 `config/services.json` | 手动确认登录、角色、音色和积分 | 仅授权资产；切换和付费生成前许可 | 用户明确同意从默认链路切换，且登录、角色、音色、模式和余额均已核验 |
| Fish Audio | 默认授权声音 | `FISH_API_KEY`、`FISH_VOICE_ID`、`FISH_MODEL`；网页登录入口另行人工核验 | API 与登录网页分别确认额度；短候选转写后再生成母带 | 必须授权声音；生成前记录入口和实际费用/免费额度 | 情绪导演稿、授权音色和当前入口已确认 |
| HeyGen | 默认外部音频数字人和 lip-sync | `HEYGEN_API_KEY`、`HEYGEN_AVATAR_ID` | 验证账号与 avatar，不生成正式任务 | 必须授权 avatar；每次付费提交前明确同意 | 只接受外部授权音频、占位预览已确认且费用未超批准上限 |
| ElevenLabs Scribe | 可选的词级转录，不用于 TTS | `ELEVENLABS_API_KEY` | 仅对已授权的最短未缓存样本测试 | 付费；首次未缓存调用前必须记录数量、总时长和预估费用并获得许可 | `elevenLabsScribe.enabled=true`，模型已核验，且 run 中有付费许可记录 |
| Video Use | 可选对话式实拍剪辑引擎 | 仅在 `config/services.json` 配置已验证的命令 | 先执行只读版本/帮助检查 | 依具体引擎；启用前明确同意 | 新模板包未附引擎；包内 `video-shotcraft` 链接不能当作 Video Use 可执行程序 |
| 图片/视频生成 | 视觉素材 | `IMAGE_*`、`VIDEO_*` | 按所选服务官方文档 | 记录模型、参数、费用和授权 | 服务、模型、来源与授权均已确定 |
| 云存储 | 可选归档 | `CLOUD_STORAGE_API_KEY` | 最小权限读写测试 | 避免公开敏感素材 | 明确归档范围和访问权限 |
| Pexels | 免费图片和 B-roll 搜索 | `PEXELS_API_KEY` | `npm run assets:doctor` 后用测试 run 搜索 | Pexels License；保存作者和来源页 | `config/media-sources.json` 中启用，缺 Key 时明确跳过 |
| Pixabay | 免费图片和 B-roll 搜索 | `PIXABAY_API_KEY` | `npm run assets:doctor` 后用测试 run 搜索 | Pixabay Content License；保存作者和来源页 | 缓存结果，不进行系统性批量下载 |
| Openverse | 开放授权图片候选 | 可匿名；增强额度可用 `OPENVERSE_CLIENT_ID`、`OPENVERSE_CLIENT_SECRET` | 最小查询测试 | 许可证元数据必须逐项复核 | 默认不自动选择，只进入 review-required |
| 通用素材搜索预留 | 尚未接入的其他素材源 | `ASSET_SEARCH_API_KEY` | 仅在新增已验证适配器后测试 | 保存出处与授权 | 未接适配器时不得声称已启用 |
| 发布平台 | 可选发布 | `PUBLISH_PLATFORM_API_KEY` | 草稿/沙箱测试 | 发布属于外部状态变更，需明确许可 | 用户明确授权本次发布操作 |

## 配置步骤

1. 在服务官方控制台创建最小权限凭据。
2. 项目已建立受 Git 忽略的本地 `.env`；只在其中填写实际启用服务的真实值。
3. 在 `config/services.json` 填写不敏感的角色、音色、模式和启用状态。
4. 检查 `.gitignore` 确认 `.env` 被忽略。
5. 先做只读或最低成本测试；正式付费任务另行记录并获得许可。

视觉素材的来源顺序、自动选择边界和缓存策略以 `config/media-sources.json` 为准。API Key 缺失不会触发其他付费来源；系统会使用已配置来源或 Remotion 免费回退。

## 优先级与故障边界

- Fish Audio + HeyGen 是默认数字人链路，但每次外部生成和 HeyGen 付费提交仍需当前 run 的门禁与许可。
- 使用 Codex 完成研究、脚本和编排时，不要求另外填写 `OPENAI_API_KEY`。
- 即梦是需要用户明确同意切换的备选链路。
- 本地 `localEdlRunner` 只执行已确认、已通过验证的 EDL，不做内容判断；Video Use 未配置时不伪装成已安装。
- HeyGen API 已配置并选择该链路时，付费任务使用 API；不得静默切换 CLI、MCP 或浏览器。
- 任一服务认证、额度、参数或生成失败时停止并报告，不得自动改用其他身份、声音或后端。

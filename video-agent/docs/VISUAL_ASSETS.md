# 全自动视觉素材链路

本项目使用“安全全自动”模式扩充数字人之外的画面。Remotion 是唯一合成层；本链路只负责把分镜需求转换为可追溯的本地图片、B-roll 或 Remotion 回退画面。

## 工作顺序

1. 完成脚本、完整配音测时和 `storyboard.md`。
2. 把用户提供的每个附件当场冻结到 `assets/`，登记到 `source-inventory.json`，逐项标为 `must-use`、`preferred`、`reference-only` 或 `exclude`。对话附件不会自动进项目目录；清单缺失或 `localFrozenPath` 不存在时，必须回读用户贴附件的那一轮并原样保存。禁止用 `/tmp`、其他 run 的旧文件或截会话界面顶替。落盘完成后只引用 `localFrozenPath`，不要再翻已经存盘的附件。
3. GPT 为每个镜头决定 `sceneRole`、`materialRequirement`、语义目标、至少两组查询、官方证据截图、图片、B-roll 或 Remotion 图形，并填写 schema 2 `visual-assets.json`。
4. 运行素材搜索。脚本从启用且已配置的免费来源取得候选，技术评分只负责初筛，不直接决定入片。
5. 每镜最多看 2 张入围缩略图，写入语义相关度、动作匹配、重复度、复核人和理由。不要看原图像素，不要在第一版渲染前拼 contact sheet。`assets:review-sheet` 可选。
6. 运行素材冻结。只有通过语义和权利门禁的文件才下载到 `assets/`，并把 SHA-256、来源页、作者、许可证、下载时间和媒体规格写入 `asset-manifest.json`。
7. `fact-evidence` 与 `real-operation` 找不到安全素材时标记 `material-blocked`，不得静默用 Remotion 替代；其他角色的回退必须有语义理由。
8. 母带锁定后立刻写 Remotion 时间轴；搜到的本地路径填进槽位。交给用户的第一版 1080 仍须带完整 BGM/SFX/字幕和已冻结素材。
9. 用户确认完整预览后才能正式渲染；AI 图片生成等付费回退仍需单独许可。

## 来源覆盖门禁

`remotion-graphic` 是安全回退，不是默认素材源。产品、模型、软件、新闻和案例型视频在进入预览前必须完成一次来源覆盖复核：

1. 先把非人物镜头分为“事实证据”“真实操作”“概念解释”和“转场/节奏”四类。
2. 事实证据镜头优先使用 `research.md` 已核验的第一方页面、官方表格或本地重绘图表；真实操作镜头优先使用授权录屏或真实产品界面。
3. 概念解释可以使用语义匹配的合法 B-roll、图片或 Remotion 图形；生图素材只能承担氛围与概念，不得冒充产品事实或测评证据。
4. 转场和节奏镜头可以直接使用 Remotion 图形，不必为了凑素材引入无关画面。
5. 当事实或真实操作镜头没有合格真实素材时，不得直接进入预览。逐镜记录查询变体、搜索次数、缺失原因和权利状态，继续搜索或请求补充。
6. 复杂生成画面必须检查进入、中点和退出帧。小字、UI 结构、手部、材质、遮挡或语义细节不稳定时，优先替换为已核验截图/录屏或简化镜头，不用继续堆叠生成细节掩盖问题。

证据型观点视频读取 `config/visual-balance.json#presets.evidence-led-commentary`。软目标是人物 20%–30%、用户或官方证据 20%–30%、授权 B-roll/图片 15%–25%、Remotion 语义动效 25%–40%；硬门槛是：真实材料覆盖至少 30%，每 60 秒至少 3 个素材节点和 2 个不同素材文件，语义复核分至少 70，除有理由的数据/流程/转场外连续纯 Remotion 不超过 15 秒。硬门槛不通过只能由用户明确批准 override。

## 素材源

| 来源 | 自动搜索 | 自动选择 | 用途 | 限制 |
|---|---:|---:|---|---|
| 本地缓存 | 是 | 有完整清单时是 | 复用已经授权的图片和视频 | 必须有来源与权利记录 |
| 官方页面 | 由 Agent 浏览器采集 | 否 | 产品界面、发布信息、事实证据 | 必须来自 `research.md` 已核验第一方页面并复核使用依据 |
| Pexels | 是 | 是 | 通用照片和 B-roll | 需要 `PEXELS_API_KEY`；记录 Pexels License 与作者 |
| Pixabay | 是 | 是 | 通用照片和 B-roll | 需要 `PIXABAY_API_KEY`；记录 Pixabay Content License 与作者 |
| Openverse | 是 | 否 | 开放授权图片 | 返回的许可证元数据仍需逐项复核 |

Google 图片、百度图片和其他来源不明的网页图片不属于允许的素材源。口播正在评的公开 X / 微博 / Threads 原帖图可以抓来当证据。

## 配置与密钥

- 非敏感规则：`config/media-sources.json`
- 真实密钥：本地 `.env`
- 模板：`prompts/visual-assets.json`、`prompts/asset-manifest.json`
- 每个 run：`logs/runs/<run-id>/visual-assets.json`、`asset-manifest.json`

Pexels 和 Pixabay 未配置密钥时会被明确标记为跳过。普通概念镜头可使用有理由的 Remotion 回退；需要事实证据或真实操作的镜头必须保持 `material-blocked`，不把“缺少密钥”伪装成“没有素材”。

## 命令

```bash
npm run assets:doctor
npm run assets:search -- --run <run-id>
npm run assets:review-sheet -- --run <run-id>
npm run assets:fetch -- --run <run-id> --auto-select
npm run assets:validate -- --run <run-id>
```

- `assets:doctor` 只检查本地配置和密钥是否存在，不联网。
- `assets:search` 会联网搜索并更新候选、评分与选择结果。
- `assets:review-sheet` 可选，生成本地候选审查页。默认直接看入围缩略图并写回 `visual-assets.json`。
- `assets:fetch` 只下载已通过自动门禁或已明确复核的候选；默认不覆盖已有文件。
- `assets:validate` 检查场景、文件、来源、许可证和清单一致性。
- 给 `search` 或 `fetch` 加 `--dry-run` 可演练而不写入结果；`fetch --dry-run` 不下载文件。

## 每个镜头必须记录

- 实测开始和结束时间
- 口播内容与 `avatar/voiceover` 呈现方式
- 视觉类型和选择理由
- scene role、素材必要级别和语义目标
- 至少两组可执行查询及每次搜索结果
- 来源优先级
- 动效预设
- 允许时的 Remotion 回退方案或 `material-blocked` 状态
- 候选语义、动作和重复度复核
- 候选列表、最终素材和本地路径

## 自动选择边界

只有配置中 `automaticSelectionAllowed=true`、候选带完整 provider license、实际预览已检查且语义分达到门槛的素材可以自动冻结。官方页面和 Openverse 候选还需要权利复核。事实/操作镜头缺素材时阻断；未知许可证直接拒绝；不得通过改字段绕过。

素材成功冻结后应长期复用。改变字幕、动画或其他镜头不得重新下载相同文件；只有来源、素材选择或文件损坏时才重跑相应镜头。

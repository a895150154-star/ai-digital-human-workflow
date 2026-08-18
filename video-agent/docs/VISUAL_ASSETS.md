# 全自动视觉素材链路

本项目使用“安全全自动”模式扩充数字人之外的画面。Remotion 是唯一合成层；本链路只负责把分镜需求转换为可追溯的本地图片、B-roll 或 Remotion 回退画面。

## 工作顺序

1. 完成脚本、完整配音测时和 `storyboard.md`。
2. GPT 为每个镜头决定 `avatar`、官方证据截图、图片、B-roll 或 Remotion 图形，并填写 `visual-assets.json`。
3. 运行素材搜索。脚本从启用且已配置的免费来源取得候选、计算画幅/分辨率/来源/许可证评分，并自动选择符合门禁的候选。
4. 运行素材冻结。已选文件下载到项目 `assets/`，记录 SHA-256、原始页面、作者、许可证、下载时间和媒体规格到 `asset-manifest.json`。
5. 找不到安全素材时自动使用 `remotion-graphic`，不得临时抓取搜索引擎图片。
6. Remotion 从本地路径读取素材，写入画面层，渲染真实预览。
7. 用户确认完整预览后才能正式渲染；AI 图片生成等付费回退仍需单独许可。

## 来源覆盖门禁

`remotion-graphic` 是安全回退，不是默认素材源。产品、模型、软件、新闻和案例型视频在进入预览前必须完成一次来源覆盖复核：

1. 先把非人物镜头分为“事实证据”“真实操作”“概念解释”和“转场/节奏”四类。
2. 事实证据镜头优先使用 `research.md` 已核验的第一方页面、官方表格或本地重绘图表；真实操作镜头优先使用授权录屏或真实产品界面。
3. 概念解释可以使用语义匹配的合法 B-roll、图片或 Remotion 图形；生图素材只能承担氛围与概念，不得冒充产品事实或测评证据。
4. 转场和节奏镜头可以直接使用 Remotion 图形，不必为了凑素材引入无关画面。
5. 当 `selectedAssetCount=0` 且存在事实或真实操作镜头时，不得直接进入预览。逐镜记录搜索是否执行、缺失原因、权利状态和回退理由后再复核。
6. 复杂生成画面必须检查进入、中点和退出帧。小字、UI 结构、手部、材质、遮挡或语义细节不稳定时，优先替换为已核验截图/录屏或简化镜头，不用继续堆叠生成细节掩盖问题。

知识与产品测评类视频可以从“人物约 25%–30%、真实/官方/授权素材约 30%–40%、程序化语义动效约 30%–40%”开始规划。这只是构图起点，不是硬配额；最终比例由文案、素材权利和实际可读性决定。

## 素材源

| 来源 | 自动搜索 | 自动选择 | 用途 | 限制 |
|---|---:|---:|---|---|
| 本地缓存 | 是 | 有完整清单时是 | 复用已经授权的图片和视频 | 必须有来源与权利记录 |
| 官方页面 | 由 Agent 浏览器采集 | 否 | 产品界面、发布信息、事实证据 | 必须来自 `research.md` 已核验第一方页面并复核使用依据 |
| Pexels | 是 | 是 | 通用照片和 B-roll | 需要 `PEXELS_API_KEY`；记录 Pexels License 与作者 |
| Pixabay | 是 | 是 | 通用照片和 B-roll | 需要 `PIXABAY_API_KEY`；记录 Pixabay Content License 与作者 |
| Openverse | 是 | 否 | 开放授权图片 | 返回的许可证元数据仍需逐项复核 |

Google 图片、百度图片和其他来源不明的网页图片不属于允许的素材源。

## 配置与密钥

- 非敏感规则：`config/media-sources.json`
- 真实密钥：本地 `.env`
- 模板：`prompts/visual-assets.json`、`prompts/asset-manifest.json`
- 每个 run：`logs/runs/<run-id>/visual-assets.json`、`asset-manifest.json`

Pexels 和 Pixabay 未配置密钥时会被明确标记为跳过；系统继续使用已配置来源或 Remotion 免费回退，不把“缺少密钥”伪装成“没有素材”。

## 命令

```bash
npm run assets:doctor
npm run assets:search -- --run <run-id>
npm run assets:fetch -- --run <run-id> --auto-select
npm run assets:validate -- --run <run-id>
```

- `assets:doctor` 只检查本地配置和密钥是否存在，不联网。
- `assets:search` 会联网搜索并更新候选、评分与选择结果。
- `assets:fetch` 只下载已通过自动门禁或已明确复核的候选；默认不覆盖已有文件。
- `assets:validate` 检查场景、文件、来源、许可证和清单一致性。
- 给 `search` 或 `fetch` 加 `--dry-run` 可演练而不写入结果；`fetch --dry-run` 不下载文件。

## 每个镜头必须记录

- 实测开始和结束时间
- 口播内容与 `avatar/voiceover` 呈现方式
- 视觉类型和选择理由
- 中英文搜索词
- 来源优先级
- 动效预设
- Remotion 免费回退方案
- 候选列表、最终素材和本地路径

## 自动选择边界

只有配置中 `automaticSelectionAllowed=true` 且候选带完整 provider license 的素材可以自动选择。官方页面和 Openverse 候选未经复核不得下载；系统会保留这些候选并自动使用 Remotion 免费回退，不会逐张中断任务。未知许可证直接拒绝；不得通过改字段绕过。

素材成功冻结后应长期复用。改变字幕、动画或其他镜头不得重新下载相同文件；只有来源、素材选择或文件损坏时才重跑相应镜头。

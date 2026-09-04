# AI 视频自动生产 Agent

这是一个本地、可恢复、可审计的 AI 视频生产工程。它既支持数字人生成，也支持已授权的实拍口播粗剪，最终都进入同一套分镜、Remotion 合成、预览、质检、用户确认和正式渲染门禁。HyperFrames 工程目录已移除。

项目允许 `smoke-test`、`prototype` 和 `production` 三种运行类型。README 不保存容易过期的当前运行状态；以各 run 的 `state.json` 为准，并可通过 `npm run status` 汇总查看。真实密钥仍只保存在本地 `.env`。

## 在 Codex 中使用

- Codex 的项目指令入口是 `AGENTS.md`，打开或处理本目录时应自动加载。
- `README.md` 是面向人的项目说明，不承担隐藏指令或模型配置。
- 可复用工作流位于上级项目的 `.agents/skills/`，可显式调用 `$ai-video-agent-prompts`。
- 项目当前不需要 `.codex/config.toml`；只有以后确实需要项目级 sandbox、MCP、hook、模型或推理设置时再添加。
- 本项目不使用 `CLAUDE.md` 或 `CODEX.md`。这两个文件名都不是 Codex 默认的仓库指令入口。

## 架构与链路

- 默认数字人链路：**Fish Audio + HeyGen**。Fish Audio 生成带情绪导演的统一授权声音，HeyGen 仅使用从母带切出的外部音频驱动数字人和 lip-sync。
- 备选数字人链路：**即梦**。只有用户明确同意后才切换，使用浏览器既有登录态、基础模式和自然语义分段。
- 数字人默认采用**选择性出镜与两阶段授权**：先交付除付费口型外已经完整的 1080p 内容锁定版；用户另行批准后才生成真正需要露脸的短片段，拒绝且画面不用改时直接把该 1080 预览当作正式成片。
- 默认视觉交付为 **带 BGM 的 1920×1080 横版成片**。封面、发布文案和无 BGM 版只在用户当次要求时生成。
- 数字人之外采用**可审计素材层**：用户附件逐项登记，在线素材先多查询、再实际看图/播放、语义复核、冻结与授权登记；事实证据和真实操作缺素材时阻断，不静默用 Remotion 顶替。
- 合成链路：**Remotion 主时间轴 + video-shotcraft 镜头库 + FFmpeg**。Remotion 负责人物、素材、字幕、口播、音乐、预览和最终渲染；Shotcraft 只提供准确 demo，默认在主时间轴内实现；FFmpeg/ffprobe 负责转码、抽帧、音频处理和媒体检查。
- 实拍分支：**词级转录 + 策略确认 + 全时间轴 EDL + 本地 FFmpeg 粗剪 + 切点 QC**。详见 `docs/REAL_FOOTAGE_EDITING.md`。
- 近期选题链路：**last30days 话题发现 + 官方/第一方事实核验**。前者判断“大家正在关心什么”，后者判断“可以负责任地说什么”。

任何后端都不得在失败时静默切换。付费生成前必须记录参数与预计成本，并获得用户许可。

## 免费选题发现

项目已接入上级仓库的 `$last30days` skill。默认不读取浏览器 Cookie，不配置付费 API，先使用 Reddit、Hacker News、GitHub、Polymarket 和可用的网页核验。原始结果保存到 `logs/topic-research/`，不进入 Git。

每次新研究前会先运行：

```bash
npm run check:research-network
```

如果返回 `NETWORK_ACCESS_REQUIRED`，说明是 Codex 执行环境阻止了外部网络，不代表近期没有话题。获得联网权限后重跑相同研究命令，不改变时间窗口或编造替代候选。候选发现和候选评估后的补充检索都要在该联网环境中运行；只有最终整理阶段可以不联网。

在 Codex 中可以直接说：

```text
使用 $last30days 研究最近30天 AI 领域适合普通观众的话题，
按 creator 视角给出3个选题候选和选择理由。
只做选题，不写脚本，不生成视频。
```

这一步的热度数据只用于选题。用户确认候选后，才创建 run，把 `prompts/research.md` 复制进 run，逐条用官方文档、发布公告或官方 GitHub release 核验，然后才能写口播。

## 目录

```text
video-agent/
├── config/          # 非敏感项目与服务配置
├── prompts/         # Goal、口播、分镜、分段、字幕和复盘模板
├── scripts/         # 质量门禁、素材搜索/下载和确定性自动化
├── assets/
│   ├── images/      # 已授权图片、截图、图表
│   ├── audio/       # 已授权配音、音乐、音效
│   └── video/       # 数字人和其他视频片段
├── brand/           # 品牌、口播和视觉规范
├── references/      # 历史脚本、参考视频和来源
├── output/          # 用户确认后的正式成片
├── remotion/        # Remotion 主时间轴工程
├── logs/            # 永久经验、运行状态、错误和预览报告
│   └── topic-research/ # 近期话题发现原始结果（本地不入 Git）
└── docs/            # 工作流、服务配置和质检文档
```

详细读写、命名和清理规则见 `AGENTS.md`。

## 快速开始

1. 阅读 `brand/` 下三个已确认的默认规范；创作者经历和资质等仍标记“待填写”的信息不得编造。
2. 将本人有权使用的历史脚本与参考资料放入 `references/`，保留来源和授权信息。
3. 检查 `config/project.json` 与 `config/services.json` 的非敏感配置。
4. 如需 API，把 `.env.example` 复制为 `.env` 并仅在本地填写真实值。
5. 运行初始化检查并查看已有 run：

```bash
npm run check:init
npm run status
```

6. 如果还没有确定主题，先使用 `$last30days` 和 `prompts/topic-selection.md` 得到候选，等用户确认；固定主题可跳过这一步。
7. 开始视频时，先确定 `runType`：环境验证用 `smoke-test`，生产链路试验用 `prototype`，正式交付用 `production`。
8. 再确定 `sourceMode`：数字人生成用 `digital-human-generated`，已授权实拍原片用 `recorded-talking-head`。
9. 用初始化命令一次创建 schema 4 run；`--user-source-count` 填当前请求中用户提供的附件与链接总数，防止漏素材：

```bash
npm run run:create -- --run YYYY-MM-DD_<topic-slug>_vN --goal "本条视频目标" --target-seconds 120 --user-source-count 3
```

随后登记 `source-inventory.json`，再填 Goal、`production-brief.json`、`research.md`、`run-log.md` 和 `lessons.md`。实拍分支增加 `--source-mode recorded-talking-head` 并另外创建 `edit/`。
10. 实测母带后锁定 run 的 `timeline-contract.json`，后续人物、素材、Shotcraft 与 Remotion 共用这一份语义和时间来源。
11. 运行中可使用 `npm run validate:run -- <run-id>` 检查状态与实际文件是否一致。

## 全自动视觉素材

素材系统不替代 Remotion，而是为其画面层准备可追溯的本地媒体。默认只自动选择带明确 provider license 的 Pexels/Pixabay 候选；官方页面和 Openverse 需要复核，未知授权直接拒绝。

```bash
npm run assets:doctor
npm run assets:search -- --run <run-id>
npm run assets:review-sheet -- --run <run-id>
npm run assets:fetch -- --run <run-id> --auto-select
npm run assets:validate -- --run <run-id>
```

完整配置、状态和重跑规则见 `docs/VISUAL_ASSETS.md`。

## 语义动效桥接

`video-shotcraft` 是动效词汇库，不是主剪辑器。Agent 先按文案语义从 `config/shotcraft-style.json` 选择动效家族，再把准确 demo 复制进 `remotion/<run-id>/`，在 Remotion 主时间轴实现。`remotion/shotcraft-bridge/` 只用于核验历史插片计划。

```bash
npm run shotcraft:doctor
npm run shotcraft:validate -- --plan logs/runs/<run-id>/shotcraft-plan.json
npm run shotcraft:resolve -- --plan logs/runs/<run-id>/shotcraft-plan.json
npm run shotcraft:verify -- --plan logs/runs/<run-id>/shotcraft-plan.json
```

完整职责、自由度和重跑边界见 `docs/SHOTCRAFT_WORKFLOW.md`。

## 渲染门禁

Remotion 工程的 `tsc` / still 只验证工程。正式渲染前还必须针对真实预览严格按顺序运行：

```bash
npm run lint
npm run validate
npm run inspect -- path/to/content-lock-review.mp4 content-lock-review
npm run preview -- path/to/content-lock-review.mp4 content-lock-review
npm run semantic:preview -- <run-id> path/to/preview.mp4
```

逐镜完成 run 内的 `semantic-qc.json`，再以正常 `1.0x` 完整试听、完成 `docs/QUALITY_CHECKLIST.md`，并取得用户对预览的明确确认。正式发布包为：

```text
output/YYYY-MM-DD_<topic-slug>_vN/
├── video.mp4
├── subtitles.srt
├── sources.md
├── asset-license-manifest.json
├── quality-report.md
└── delivery-manifest.json
```

封面、发布文案和无 BGM 视频属于按需附加项，不会在用户未提出时拖慢首轮成片。

使用 `npm run validate:delivery -- <run-id>` 验证完整发布包。详细契约和门禁见 `docs/PUBLISHABLE_WORKFLOW.md`。

## 经验与正式交付

每个 run 的技术经验先写入该 run 的 `lessons.md`。只要经验已经发生、可复现并有证据，即使 run 是测试或原型，也可以写入 `logs/production-lessons.md`。品牌风格只在正式成片获得确认或发布反馈后更新。

`remotion/<run-id>/out/` 只是预览或候选渲染；只有通过全部门禁、获得用户确认并写入 `output/` 的 MP4 才是正式交付。

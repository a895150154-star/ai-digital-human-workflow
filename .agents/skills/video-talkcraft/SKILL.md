---
name: video-talkcraft
description: 为本项目 video-agent 的 Remotion 主链路提供视觉导演：把锁定时间轴转成三面分层、主体接力、镜头配方、选择性运镜/转场/SFX 和视觉质检计划。仅负责视觉设计与可复制的 Remotion 组件，不负责研究、文案、TTS、时间戳、素材下载、数字人生成、字幕、主时间轴、渲染或交付。
---

# video-talkcraft — video-agent 视觉导演层

本 skill 是 `video-agent` 主链路中的视觉导演组件，不是一条独立的视频生产线。

开工只读本页「工作方式」。禁止通读 `references/visual-director.md`、`taxonomy.md`、78 张配方卡或 gallery。先按模板写完 `visual-direction.json`，立刻去写 Remotion 时间轴；只对选中的 slug 再读对应卡和 TSX。

## 所有权与优先级

发生冲突时按以下顺序执行：

1. `video-agent/AGENTS.md`
2. `video-agent/brand/visual-style.md` 与当前 run 的用户要求
3. 当前需要的 `config/project.json` 字段、锁定的 `timeline-contract.json`、素材与数字人计划
4. 当前 run 的 `visual-direction.json`
5. 本 skill 的配方卡、demo 和模板实现

Remotion `video-agent/remotion/<run-id>/` 始终拥有主时间轴、旁白、字幕、BGM、SFX、预览和正式渲染。本 skill 不创建第二个工程，不生成 `delivery.mp4`，不改写项目的 1080 预览/成片与付费审批流程。

## 输入与唯一产物

开始视觉导演前必须已有：

- 锁定且绑定母带/正文哈希的 `timeline-contract.json`
- `brand/visual-style.md`
- 当前 `source-inventory.json`、研究证据、素材与数字人项目策略；若已有局部素材或人物计划，也必须尊重

视觉导演的唯一计划产物是：

`video-agent/logs/runs/<run-id>/visual-direction.json`

按 `video-agent/prompts/visual-direction.json` 填写，并运行：

```bash
cd video-agent
npm run visual-direction:validate -- --run <run-id>
```

## 工作方式

1. 按 `prompts/visual-direction.json` 直接写一页计划：视觉节奏、证据优先级、镜头边界。不要先通读方法论文档。
2. 每个镜头只设一个 `primaryVisualJob`，填写背景面、主体面、文字面和主体接力线；同一时刻主体组不超过三组，并保留一个空象限。
3. 每镜从 `remotion-native`、`video-shotcraft`、`video-talkcraft` 中选择一个主要配方来源。信息、数据、流程、金句、素材入场等镜头优先用配方卡；不要为了省事默认 `remotion-native`。不能在同一镜头叠两套相机、环境或转场系统。
4. 点名时可扫 [配方索引](references/taxonomy.md) 顶部的分类卡名表。每镜选定后再读 `references/cards/<slug>.md` 和 `template/cards/<slug>.tsx`，复制进当前 Remotion 工程并按品牌 token、真实素材和时间契约改写。不要通读索引后文或全部卡正文。
5. CameraRig、视差、Live/Defocus、Environment、长镜头和转场都按镜头需要选择；不得默认全装。可复用代码在 `template/motion-systems/`。
6. 人物是否全幅、半身、缩位、角标或退出，继续由项目的选择性数字人策略和品牌规范决定。`host-shrink-to-chip` 只是可选配方，不是人物通用规则。
7. SFX 只绑定叙事落点。没有语义必要可以为零；不设每分钟数量指标。选用库内采样时必须进入当前 run 的授权清单和来源记录。
8. 转场按语义和运动连续性选择；允许有意的干净硬切。不得为了“每镜都有转场”强行动效。
9. 字幕完全使用项目现有 Remotion 字幕层；本 skill 不提供或覆盖字幕组件、标点规则和字幕时间轴。

## 质检

- 人物镜头可用 `scripts/face_bbox.py` 测人脸范围，但最终安全区写回 `timeline-contract.json` / `visual-direction.json`。
- `scripts/motion_check.py` 默认只报告疑似静止段；仅当当前镜头计划明确要求持续运动时才加 `--strict` 作为硬门禁。
- `scripts/qa_extract.py` 可直接读取 `timeline-contract.json`，按 scene 抽 entry/settled/exit 和动效锚点帧。
- 有计划 SFX 时才运行 `scripts/sfx_check.py`；零 cue 且已记录理由时跳过。
- Talkcraft 检查是现有 `lint → validate → inspect → preview → semantic:preview → 1.0x` 门禁的补充，不能替代它们。

## 明确不做

- 不写或改口播正文，不做事实研究。
- 不生成 Fish 配音，不转录或另建时间戳真相。
- 不搜索、下载或授权素材；使用项目 `safe-auto` 素材链路。
- 不生成 HeyGen / 即梦数字人，不改变付费许可边界。
- 不强制 Apple 风格、无标点字幕、固定 SFX 密度、人物角标常驻、全片持续微动或每镜强制转场。
- 不直接运行独立 `npx remotion render`、响度交付或自定义输出目录。

## 资源路由

| 任务 | 资源 |
|---|---|
| 三面分层、主体接力、镜头预算、选择顺序 | `references/visual-director.md` |
| 浏览 78 张配方卡 | `references/taxonomy.md` → `references/cards/<slug>.md` |
| 复制 Remotion 卡片实现 | `template/cards/<slug>.tsx` |
| 选择性相机、视差、让位、环境、长镜头与转场 | `template/motion-systems/` |
| 预览配方效果 | `gallery/index.html` 或 `demos/<slug>/index.html` |
| 测人脸、抽质检帧、检测静止段与 SFX | `scripts/face_bbox.py`、`qa_extract.py`、`motion_check.py`、`sfx_check.py` |

保留根目录 `LICENSE`；本组件的许可边界不因接入本项目而改变。

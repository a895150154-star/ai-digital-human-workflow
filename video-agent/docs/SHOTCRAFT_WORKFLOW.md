# 视觉导演 × 配方库 × Remotion

本项目采用“一个视觉导演计划、一个 Remotion 主时间轴、多个可选配方库”结构：

```text
锁定的 timeline-contract.json
          ↓
video-talkcraft 视觉导演
三面分层 · 主体接力 · 配方来源 · 运镜/转场/SFX · QA 锚点
          ↓
visual-direction.json（全镜头连续覆盖）
          ↓
每镜三选一：Remotion native / video-shotcraft / video-talkcraft
          ↓
Remotion 主时间轴：人物、素材、字幕、母带、音乐、混音、预览、终渲
```

HyperFrames 已移除。新任务只建 `remotion/<run-id>/`。

## 所有权

| 职责 | 所有者 |
|---|---|
| 研究、脚本和事实边界 | video-agent 主链路 |
| 母带与实测时间 | Fish/实拍分支 → `timeline-contract.json` |
| 三面分层、主体接力、配方来源和 QA 锚点 | `video-talkcraft` → `visual-direction.json` |
| 素材搜索、权利和冻结 | `safe-auto` 素材链路 |
| 数字人选择与付费审批 | `avatarUsagePolicy` 与 Phase B |
| 语义卡库 | `video-shotcraft` 或 `video-talkcraft`，按镜头选择 |
| 主时间轴、字幕、混音、预览和交付 | Remotion |

项目 `brand/visual-style.md`、配置和锁定时间契约高于任何配方 demo 的皮肤与默认规则。

## 每个 run 的执行顺序

1. 完成口播或实拍粗剪，锁定统一母带和正文哈希。
2. 填写并锁定 `timeline-contract.json`，保证 scene 连续覆盖、语义意图、视觉主张、禁止误读和安全区完整。
3. 按 `prompts/visual-direction.json` 为全片填写：
   - 全片视觉主张与节奏；
   - 每镜的背景面、主体面、文字面；
   - `primaryVisualJob` 和 `subjectRelay`；
   - 同屏主体预算、空象限和人物/字幕安全区；
   - 一个主要 `motionSource`；
   - 配方、可选全局系统、转场、SFX 与 QA 锚点。
4. 运行：

   ```bash
   npm run visual-direction:validate -- --run <run-id>
   ```

5. 根据视觉导演计划生成数字人分段、素材计划和动效计划。
6. `motionSource=video-shotcraft` 的镜头写入 `shotcraft-plan.json`，并用 `visualDirectionShotId` 绑定视觉导演镜头：

   ```bash
   npm run shotcraft:validate -- --plan logs/runs/<run-id>/shotcraft-plan.json
   npm run shotcraft:resolve -- --plan logs/runs/<run-id>/shotcraft-plan.json
   ```

7. `motionSource=video-talkcraft` 的镜头按 `$video-talkcraft` 路由读取配方卡全文和对应 TSX，复制进当前 Remotion 工程；不复制独立字幕、时间戳、渲染或交付代码。
8. `motionSource=remotion-native` 的镜头直接使用项目品牌组件和普通 Remotion 序列。
9. 数字人使用静音 CFR 工作副本；统一母带只由 Remotion 播放。
10. 内容锁定版依次完成 `tsc/still → lint → validate → inspect → preview → visual-direction:validate → semantic:preview → 1.0x 完播 → 用户确认`。

## 配方选择规则

- 每个镜头只有一个主要配方来源。
- `video-shotcraft` 适合项目已验证的语义家族和卡片。
- `video-talkcraft` 适合证据巡游、主体让位、三面构图、长镜头、相机语言和其专有 78 卡。
- `remotion-native` 适合人物、截图、B-roll、简单文字和项目已有品牌组件。
- 只借一个局部机制时必须在 `adaptationNotes` 说明，主相机、主环境和主转场仍只能有一个总控。
- 配方的运动命门可以保留；示例文案、素材、色板、字幕和人物规则不得直接照搬。

## Talkcraft 被裁掉的职责

项目版本不使用它的：

- TTS 与字级时间戳管线；
- 素材搜索和授权规则；
- 独立字幕组件和无标点规则；
- 人物强制角标常驻；
- 固定 SFX 密度；
- 全片持续微动和每镜强制转场；
- 独立 Remotion 工程、直接渲染、响度处理与交付目录。

这些职责继续由现有主链路持有。

## 故障与重跑

- 视觉意图不合适：只改 `visual-direction.json` 和受影响的下游镜头。
- Shotcraft 选卡不合适：改视觉导演镜头与对应 `shotcraft-plan.json`。
- Talkcraft 卡不合适：换卡或退回 `remotion-native`，不改母带、人物和无关素材。
- 总预览接缝、字幕冲突或节奏问题：改 Remotion 主时间轴；人物片未变则不重做数字人。
- 母带或正文哈希变化：旧视觉导演、Shotcraft 计划和语义审片结果全部失效，重新从视觉导演阶段开始。

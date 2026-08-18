# Remotion × video-shotcraft

本项目采用“一个 Remotion 主时间轴、一个动效词汇库”：

```text
完整口播或产品分镜 + 锁定的 timeline-contract
          ↓
分镜语义角色
          ↓
Shotcraft 语义家族 → 卡片/样式 → 复制准确 demo 进 remotion/<run-id>
          ↓
Remotion 主时间轴：人物、素材、字幕、配音、音乐、混音、预览、终渲
```

HyperFrames 工程目录已移除。新任务只建 `remotion/<run-id>/`。

## 为什么 Remotion 持有主轴

口播、字幕和混音必须只有一份。把它们拆到 HyperFrames 再把 Remotion 当插片，已经证明会让 Agent 用 GSAP 近似 Vincent 卡，而不是复制调校过的 demo。

Shotcraft 仍然只提供镜头词汇和准确 React 实现。它不是 Video Use，也不拥有母带。

## 每个 run 的执行顺序

1. 完成口播或产品分镜。口播片先锁定 Fish 母带与词级/段级时间戳。
2. 将母带与正文 SHA-256、scene 覆盖、语义意图、视觉主张、禁止误读、人物框和字幕安全区写入 `timeline-contract.json`，`engine` 为 `remotion`。
3. 分镜先标 `semanticRole`，再读 `config/shotcraft-style.json` 选 `semanticFamily`。
4. 在家族候选卡中选主卡与 style。越过精选集必须写 `curatedOverrideReason`。
5. 采用 Shotcraft 语法的镜头写入 `shotcraft-plan.json`，绑定 timeline contract 与 catalog revision。
6. 运行：

   ```bash
   npm run shotcraft:validate -- --plan logs/runs/<run-id>/shotcraft-plan.json
   npm run shotcraft:resolve -- --plan logs/runs/<run-id>/shotcraft-plan.json
   ```

   Agent 必须读配方全文和准确 demo，不能只凭卡名重写。
7. 把准确 demo、所需 fixture 和 `PageCam` 复制到 `remotion/<run-id>/`，用 `remotion-native` 或 `remotion-shotcraft` 在主时间轴实现。默认 in-composition，不再渲无声插片回接另一条时间轴。
8. 数字人使用静音 CFR 工作副本；Remotion 只播放统一母带。
9. 全片执行 `tsc` / still → 预览 MP4 → `lint → validate → inspect → preview → semantic:preview → 1.0x 完播 → 用户确认 → 正式渲染`。

## Agent 的自由度

- 可在同一语义家族内换卡。
- 可换文案、图片、数据、品牌 tokens、构图与局部节奏。
- 不可改变语义因果、卡片命门、确定性渲染、母带所有权、素材授权、字幕安全区和预览确认门禁。

## 故障与重跑

- 选卡不合适：只改 `shotcraft-plan.json` 和受影响镜头。
- 单镜实现失败：只改对应 Sequence / Composition。
- 总预览接缝、字幕冲突或节奏问题：改主时间轴；人物片未变则不重做数字人。
- `video-shotcraft` 不可用：报告缺失并停用该镜头计划，不得冒充 Video Use。

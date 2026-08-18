# 制作记录（v9 局部增强）

- 2026-08-15：仅增强 0–180 帧（0–6 秒），后续时间线、素材和声音不改。
- Shotcraft card：`blur-slide`；按准确 demo 的 `opacity + translateY + blur` 同一 outCubic 进度改写为中文语义块。
- Camera purpose：`make-space`；人物向右小幅让位后在第 180 帧恢复原构图，不遮挡脸部和嘴部。
- Hook SFX：`transition-soft` f4 / `swoosh-quick` f35 / `click-camera` f123，均低音量混入；来源为 video-shotcraft 的 Mixkit SFX Free License 资产。
- Local preview render：`out/singflow-let-it-be-hook-v9-6s-1080p.mp4`（1920×1080、30fps、180 帧）。

- Workflow strength：Quick（仅本次 0–6 秒增强；原完整时间线仍为 Standard）
- Framework：Remotion full-timeline override，用户明确指定
- Theme：studio-white
- FPS：30
- Master size：1920×1080
- Preview target：480×270（render scale 0.25）
- Clone voice：Fish Audio 网页中原来保存的“优化版的音色”；未上传新参考音频，现金费用 0 USD。
- Avatar：HeyGen Avatar III，已授权数字人“野菜人 -- 4”；仅生成开头可见 6.6 秒与完整结尾 8.698792 秒。
- Audio handoff：数字人视频全部转为静音 CFR30 工作副本，Remotion 只播放统一 Fish WAV，避免重复音轨和旧开头轰隆声。
- Hook：第一帧直接显示清晰数字人；6.5 秒处用约 0.07 秒快速切换到产品录屏。
- Ending：体验邀请与“我是野菜人，下期视频见，拜了个拜”合并为一条连续数字人口播。
- Follow pattern：词组、组合、75%、100% 与多句均为 `原唱 → 间隔 → 我跟唱`，无交叉重叠。
- PIP：痛点、词组说明、速度、多句和产品收尾保留 300×210 讲解小窗，固定在右下方歌词栏上方；拆分 MVP 段不露脸。
- Full-timeline frames：6275
- Full-timeline duration：209.167 秒
- Rendered preview：`out/singflow-let-it-be-preview-v6-480p-qc.mp4`
- Actual cost：Fish 0 USD + HeyGen 0.27 USD；低于 0.35 USD 批准上限，自动充值保持关闭。
- Status：v9 的 6 秒 1080p 局部审看版已输出；尚未重新渲染或覆盖完整成片。

## v10 前六秒 HeyGen 对口型与完整合并

- Workflow strength：Standard（现有 209 秒发布级时间线的局部替换与完整高清重渲染）。
- New avatar range：第 0–179 帧，只覆盖 0–6.000 秒；HeyGen Avatar III 使用当前原始人声，实际费用 0.10 USD。
- Boundary：第 178–180 帧从数字人两帧短叠化到原有屏幕演示；边界样片逐帧检查通过，无跳脸、黑帧或停嘴。
- Full render：`out/singflow-let-it-be-final-v10-lipsync-1080p.mp4`。
- Media：1920×1080、30fps、H.264、6,275 帧；视频轨 209.166667 秒，AAC 48kHz 双声道，容器 209.216 秒。
- QC：完整音视频解码成功；与 v8 完整音轨的 FFmpeg axcorrelate 均值 0.928582；-18.16 LUFS integrated、-1.18 dBTP。
- SHA-256：`44375942d81227c12f4bf5adf2a839f088ed0ce860458175eb88cdfa688f2990`。

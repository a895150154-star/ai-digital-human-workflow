# 从 HyperFrames 迁到 Remotion 的已验证经验

历史 Lesson 仍在 `video-agent/logs/production-lessons.md`。这里只保留对新 Remotion 主轴仍然有效的操作规则。

## 媒体

- 付费数字人原片不可变。另存 30fps、yuv420p、无音轨工作副本给 Remotion。
- Remotion 只播统一 Fish 母带。人物片带声 = 双音轨或旧轰隆声。
- 延迟挂载的人物片必须从可见帧才 `OffthreadVideo`，避免隐藏期先走帧。

## 构图与语义

- 先测脸和肩，再放标题、字幕、PIP。工程 layout 通过 ≠ 没遮脸。
- 每个出镜镜头写独立运镜目的，不要整片同一条缓推。
- 同义大字和底栏字幕不要同时出现。
- 事实镜头必须先尝试第一方页面、产品界面或授权录屏；程序化信息卡只是回退。

## 动效

- Shotcraft：读卡全文 + 准确 demo。命门参数只升不降。
- 一种英雄手法全片一次。关键信息落定后 hold。
- 有 BGM 时动效钉拍；终渲出带 BGM / 无 BGM 两版。

## 门禁

- `tsc` / still 通过不是预览通过。
- 改了字幕、BGM、非人物画面或构图后，旧 `semantic-qc.json` 作废。只换口型片源时，Phase A 语义报告继续有效。
- 时长偏差超过配置阈值必须单独确认。容器尾长超出母带不到 0.16 秒不算内容偏差。

# 素材目录规则

- `images/`：图片、截图、图表和信息卡源文件。
- `audio/`：配音、音乐和音效。
- `video/`：数字人和其他视频片段。实拍口播按 `video/<topic-slug>/source/` 保存不可变原片，按 `video/<topic-slug>/edited/` 保存通过 EDL 生成的版本化粗剪；两者不得覆盖。
- 自动素材图片保存到 `images/<topic-slug>/broll/`，自动素材视频保存到 `video/<topic-slug>/broll/`。对应来源、作者、许可证和 SHA-256 记录在 run 的 `asset-manifest.json`。

每个外部素材必须能追溯来源、权利人、授权范围和下载日期。生成素材记录服务、模型、参数、任务 ID、费用及对应 run。不得覆盖成功的付费结果；修复时创建新版本并记录替换关系。

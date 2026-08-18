# 即梦数字人操作规范

## 定位

即梦是默认数字人口播后端。使用浏览器中的既有登录状态；登录态、Cookie 和密码不得写入 `.env`、配置、提示词或日志。

## 生成前

1. 读取 `config/services.json`，确认角色、音色、模式均已由用户填写并授权。
2. 默认使用基础模式。
3. 读取 `storyboard.md` 和 `config/project.json#workflow.avatarUsagePolicy`，只接收 GPT 选择为 `avatar` 且通过硬限制的片段。
4. 从实测配音时间戳按自然语义切分，每段不超过 120 字符；不得把完整口播默认送入即梦。
5. 保存为 run 内的 `digital-human-segments.json`。
6. 对每段记录：编号、角色用途、选择理由、文本、字符数、实测起止时间、角色、音色、模式、预计积分和预计时长。
7. 本地占位预览完成且用户明确许可付费操作前不得提交。

## 生成与下载

- 按编号逐段提交并记录任务状态。
- 下载到 `assets/video/<topic-slug>/jimeng/segment-NNN.mp4`。
- 保存平台任务 ID、非敏感参数和结果路径；不记录登录态。
- 成功片段不得重复提交或覆盖。

## 检查

- 声音是否清楚、自然、一致。
- 动作和口型是否正常。
- 开头/结尾是否被截断。
- 停顿是否符合语义。
- 相邻片段衔接是否自然。

## 异常处理

上传失败、登录失效、积分不足、生成失败、下载失败或结果异常时，记录错误并停止。不得静默切换 HeyGen、其他数字人或其他声音服务。修复后只重跑失败片段。

## 日志字段

`runId`、`segmentId`、`characterCount`、`characterAsset`、`voice`、`mode`、`estimatedCredits`、`estimatedDuration`、`userApprovalAt`、`taskId`、`status`、`outputPath`、`error`。

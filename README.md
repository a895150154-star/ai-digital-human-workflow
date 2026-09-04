# AI 数字人视频工作流（脱敏公开版）

这是本地 `video-agent` 生产工程的 GitHub 脱敏副本：保留可复用脚本、配置模板、文档、提示词和 Remotion 模板，不包含 API 密钥、账号 ID、克隆音色、数字人成片、个人照片、运行日志和已渲染视频。

本仓库于 2026-09-04 按当前本地工程刷新。本地生产目录本身不会被提交。

## 使用前

1. 进入 `video-agent/`
2. 复制 `.env.example` 为 `.env`，只在本地填写自己的密钥：
   - `HEYGEN_API_KEY` / `HEYGEN_AVATAR_ID`
   - `FISH_API_KEY` / `FISH_VOICE_ID`
   - 可选：`PEXELS_API_KEY`、`PIXABAY_API_KEY`、`ELEVENLABS_API_KEY`
3. 在 `video-agent/config/services.json` 填入自己的 HeyGen 形象名和 Fish / HeyGen ID（不要把真实值提交回 Git）
4. 在 `video-agent/brand/` 与 `video-agent/config/project.json` 替换 `YOUR_CREATOR_NAME`、`YOUR_HANDLE` 等占位字段
5. 运行 `npm run check:init`

说明见 `video-agent/README.md` 和 `video-agent/docs/API_SETUP.md`。

## 公开范围

已纳入：

- `video-agent/` 的通用脚本、配置模板、文档、品牌模板、提示词和 Remotion 工程模板
- 视频生产相关 skills：选题、口播、视觉导演、实拍粗剪、封面

未纳入：

- 本地 `.env` 和任何真实 API Key
- Fish / HeyGen 账号、音色 ID、形象 ID
- 成片、预览、数字人缓存、配音母带、个人照片
- 单次 run 的日志、一次性交付脚本和 Remotion 成片工程

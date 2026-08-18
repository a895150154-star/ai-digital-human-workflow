# AI 数字人视频工作流（脱敏公开版）

这是本地生产工程的 GitHub 脱敏副本：保留脚本、配置模板、文档和 Remotion 源码，不包含 API 密钥、账号 ID、克隆音色、数字人成片和个人照片。

## 使用前

1. 进入 `video-agent/`
2. 复制 `.env.example` 为 `.env`，只在本地填写自己的密钥：
   - `HEYGEN_API_KEY` / `HEYGEN_AVATAR_ID`
   - `FISH_API_KEY` / `FISH_VOICE_ID`
   - 可选：`PEXELS_API_KEY`、`PIXABAY_API_KEY`、`ELEVENLABS_API_KEY`
3. 在 `config/services.json` 填入自己的 HeyGen 形象名和 Fish / HeyGen ID（不要把真实值提交回 Git）
4. 运行 `npm run check:init`

说明见 `video-agent/README.md` 和 `video-agent/docs/API_SETUP.md`。

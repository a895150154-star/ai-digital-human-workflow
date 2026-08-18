# 本地环境检查

检查日期：2026-08-04（America/New_York）

| 工具 | 检测结果 | 用途 | 验证命令 |
|---|---|---|---|
| Node.js | `v24.15.0`，`/usr/local/bin/node` | 运行质量门禁和未来本地视频工程 | `node --version` |
| npm | `11.12.1`，`/usr/local/bin/npm` | 运行项目脚本和管理本地依赖 | `npm --version` |
| Python | `3.9.6`，`/usr/bin/python3` | 可选自动化、数据和媒体辅助脚本 | `python3 --version` |
| FFmpeg | `8.1.1`，`/opt/homebrew/bin/ffmpeg` | 转码、裁剪、抽帧、音频处理 | `ffmpeg -version` |
| ffprobe | `8.1.1`，`/opt/homebrew/bin/ffprobe` | 检查媒体流、时长和规格 | `ffprobe -version` |
| Git | `2.50.1 (Apple Git-155)`，`/usr/bin/git` | 版本控制与变更追踪 | `git --version` |
| Remotion | `4.0.484`，已作为默认主时间轴 | 新 run 的工程、预览和渲染 | 见 `remotion/` |

## HyperFrames 插件状态（历史记录）

2026-08-15：`video-agent/hyperframes/` 工程目录已删除。下文是 2026-08-04 的安装与冒烟记录，不再表示当前合成路径。

已于 2026-08-04 安装官方推荐插件：

```text
HyperFrames by HeyGen
hyperframes@openai-curated-remote
```

插件技能已在 Codex 中加载，当前正式成片已使用 HyperFrames CLI `0.7.103` 完成检查与渲染；Node.js、FFmpeg、ffprobe 与 Chrome 均可用。npm 的系统默认 Registry 当前指向腾讯旧镜像；为避免修改用户的全局 npm 配置，本项目验证时通过命令行参数临时使用官方 npm Registry。

同日已使用本地生成的 H.264/AAC 素材完成无付费服务基础验证：创建隔离工程、导入素材、导入本地 SRT、运行完整 `hyperframes check`、启动 Studio 预览，并成功渲染 4 秒 1920×1080、30 fps、含 AAC 音频的 MP4。该验证工程后来随 `hyperframes/` 目录一并删除。

`whisper-cpp`、Kokoro TTS、MusicGen 和 Docker 未安装，但它们只用于可选的本地转写、备用 TTS、备用音乐或容器能力，不阻塞默认的 Fish Audio + HeyGen + Remotion 链路。

## 当前准备状态

- `npm run lint` 与 `npm run validate` 不依赖第三方 npm 包。
- `npm run inspect -- <media>` 使用本机 ffprobe。
- `npm run preview -- <media>` 使用本机 ffmpeg 抽取检查帧。
- 服务当前启用状态、角色、音色和模式以 `config/services.json` 为准；每次账号余额、许可和生成结果只记录在对应 run，本文档不重复维护易过期状态。
- 当前合成、预览和渲染以 Remotion 为准。
- 2026-08-09：`scripts/visual-assets.mjs` 的本地 doctor、评分、路径保护、图形回退和 run 清单校验已通过；Openverse 可使用匿名搜索候选。
- Pexels 与 Pixabay 适配器已就绪，但本地尚未配置 `PEXELS_API_KEY`、`PIXABAY_API_KEY`。缺少密钥时会明确跳过对应 provider，不影响 Remotion 免费回退，也不会静默使用付费素材源。

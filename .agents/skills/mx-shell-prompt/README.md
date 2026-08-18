# MX Shell Prompt — 脚本转结构化视频提示词

把一段脚本（故事、口播稿、场景描述，甚至一句粗略想法）**自动拆成板块**，每个板块产出一条完整的电影级视频提示词。主战场是结构化分镜类工具：**Seedance 2.0 / Kling / 即梦**。

## 在 Codex 中安装

- 项目级：使用 `$skill-installer` 从 `ttfake92-lab/skills` 安装到仓库的 `.agents/skills/mx-shell-prompt/`。
- 用户级：安装到 `~/.agents/skills/mx-shell-prompt/`，供本机所有 Codex 项目使用。

当前副本已经位于项目级 `.agents/skills/`，无需再次安装。

## 支持的 Agent

本 Skill 遵循 [Agent Skills](https://agentskills.io/) 标准格式。Codex 的标准位置如下；其他 Agent 应使用各自文档规定的目录：

| Agent | 安装位置 |
|-------|---------|
| Codex 用户级 | `~/.agents/skills/` |
| Codex 项目级 | `.agents/skills/` |
| 其他兼容 Agent | 按该 Agent 的 Skill 目录规范安装 |

## 使用方式

安装后直接对话即可。触发方式：

- 粘贴一整段脚本 / 故事 / 口播稿，说「转成视频提示词」
- 描述一个视频想法
- 说「帮我写一个视频提示词」「拆分镜」
- 提到 Seedance、Kling、即梦 等关键词

## 核心理念

1. **一个板块 = 一次生成单元**：脚本先按场景/故事节拍/情绪转折自动切成板块，每个板块独立成片。
2. **每个板块由三根支柱构成**：
   - **谁在哪** — 基础设定（角色）+ 道具 + 场景 + 声音
   - **什么感觉** — 氛围与画质（风格 + 摄影机 + 色彩 + 画幅）
   - **发生什么** — 画面内容（自动判断分镜 or 长镜头，含景别 + 构图 + 运镜 + 动作）

## 包含内容

| 文件 | 用途 |
|------|------|
| `SKILL.md` | Skill 定义与工作流程 |
| `references/template.md` | 提示词结构模板 |
| `references/cinematic-vocabulary.md` | 摄影机、镜头、色彩、灯光速查 |
| `references/shot-catalog.md` | 景别、构图、运镜速查表 |
| `references/example-cyber-atom.md` | 完整示例：赛博原子风格 |

## 许可

MIT

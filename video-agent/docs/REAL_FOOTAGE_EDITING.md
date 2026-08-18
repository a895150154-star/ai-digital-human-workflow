# 实拍口播粗剪分支

该分支把已授权的真人录制原片收紧为可用于 Remotion 后期的粗剪，不取代原有数字人生成链路。当 `sourceMode` 为 `recorded-talking-head` 时启用；默认的 `digital-human-generated` 仍按原流程执行。

## 文件布局

```text
assets/video/<topic-slug>/source/       # 已授权、不可变的原片
assets/video/<topic-slug>/edited/       # 粗剪版本，禁止覆盖
logs/runs/<run-id>/edit/
├── source-manifest.json             # ffprobe 结果、哈希和授权记录
├── transcript.words.json            # 规范化词级转录
├── takes-packed.md                  # 按短语打包的阅读版
├── edit-strategy.md                 # 4–8 句策略与确认记录
├── edit-plan.json                   # 覆盖完整源时间轴的 EDL
└── cut-qc.md                        # 切点和 1.0x 试听结果
```

`prompts/source-manifest.json`、`prompts/edit-plan.json`、`prompts/edit-strategy.md` 和 `prompts/cut-qc.md` 是模板，开始 run 时复制到 `edit/` 后填写。

## 规范化词级转录

不论上游来自用户、本地工具或获许可的 ElevenLabs Scribe，落盘后都转为：

```json
{
  "schemaVersion": 1,
  "sourceHash": "sha256:...",
  "language": "zh-CN",
  "words": [
    {
      "id": "w-000001",
      "text": "你好",
      "startSec": 0.32,
      "endSec": 0.68,
      "speaker": "speaker-1",
      "kind": "word",
      "confidence": 0.98
    }
  ]
}
```

保留源语言和原话，不翻译、润色或音译。源哈希未变时复用转录。Scribe 是付费转录通道，不是本项目的声音生成通道。

## 操作顺序

1. 把原片放入 `source/`，计算 SHA-256 并用 `ffprobe` 生成源清单。
2. 查找同一源哈希的词级转录。无缓存时，付费转录前必须先获得许可。
3. 产出策略，将用户的确认时间和范围写入 run 状态。
4. 生成 EDL，并确认源时间轴每一秒都归类为 `keep` 或 `delete`。
5. 验证 EDL：

   ```bash
   npm run validate:edit-plan -- logs/runs/<run-id>/edit/edit-plan.json
   ```

6. 用本地 FFmpeg 执行已确认的 EDL：

   ```bash
   npm run rough-cut -- \
     logs/runs/<run-id>/edit/edit-plan.json \
     assets/video/<topic-slug>/edited/rough-cut-v1.mp4
   ```

7. 每个切点检查前后约 1.5 秒，查画面、波形和音画同步；再以 1.0x 完整观看。
8. 将通过的粗剪作为 Remotion 人物视频与原声音频的同一来源，之后进入字幕、信息图形、预览和正式渲染门禁。

## 引擎边界

项目内置的 `localEdlRunner` 只读取 EDL 并用 FFmpeg 合成，不代替 AI 的内容判断。新模板包提到了 Video Use，但没有提供可执行代码或可验证的安装源；其所列 `video-shotcraft` 是产品促销镜头配方工具，不是这个实拍粗剪引擎。因此：

- `videoUse.enabled` 默认为 `false`。
- 只有在 `command` 已配置、只读测试通过并获得明确许可后才能调用。
- 不得安装名称相似的项目或静默切换引擎。

## 恢复与重跑

- 源文件未变：不重转录。
- 改取舍：从 EDL 验证开始重跑。
- 改切点：生成新的 `edit-plan-vN.json` 和 `rough-cut-vN.mp4`，不覆盖旧文件。
- 仅修改字幕或图形：从 Remotion 工程继续，复用粗剪。

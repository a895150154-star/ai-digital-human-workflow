# 视频项目跨任务交接提示词模板

用途：同一个视频 run 需要切换到新的 Codex 任务继续工作时，复制本模板到该 run 的 `handoff-prompt.md`，填满所有字段后再交接。不要把 API Key、Cookie、完整账户余额或私人资产 ID 写入提示词。

```text
你接手的是同一工作区中的既有 AI 视频 run，请继续现有工作，不要从选题、研究或脚本重新开始，也不要新建 run，除非我明确要求。

工作区绝对路径：<workspace-path>
项目目录：<workspace-path>/video-agent
Run ID：<run-id>
当前目标：<goal>
当前阶段：<stage>

开始前必须读取：
1. 根目录 AGENTS.md
2. video-agent/AGENTS.md
3. video-agent/logs/production-lessons.md
4. video-agent/logs/runs/<run-id>/state.json
5. video-agent/logs/runs/<run-id>/run-log.md
6. video-agent/logs/runs/<run-id>/lessons.md
7. video-agent/logs/runs/<run-id>/storyboard.md
8. video-agent/remotion/<run-id>/ 工程入口与 frame/notes
9. <本次使用的 Shotcraft 卡、对标笔记和其他关键文件>

已经完成：
- <列出成功且可复用的产物>

尚未完成：
- <列出门禁、付费生成、真实预览、正式渲染和复盘状态>

用户已确认的偏好：
- <只写明确说过的偏好，不把代理猜测写成事实>

已知边界：
- 当前付费许可：<金额、服务、秒数、时间、是否已消耗>
- 未经允许不得：<付费/换后端/改身份/改声音/渲染等>
- <对标、授权、事实或工具边界>

接下来的工作：
1. <先做的只读检查或完整预览>
2. <免费本地优化>
3. <验证命令>
4. <用户确认门禁>
5. <确认后才允许的后续步骤>

每次修改后：
- 更新当前 run 的 lessons.md 与 run-log.md；
- 可复现技术经验去重后写入 logs/production-lessons.md；
- 未经正式成片确认，不更新 brand/；
- 从 video-agent/ 运行 npm run check:init、npm run assets:validate -- --run <run-id>、npm run validate:run -- <run-id>；
- 修改 Remotion 后运行该工程的 tsc / still，并以 1.0x 完整播放。

最终只在真实预览通过、用户明确确认且付费范围仍有效时调用数字人服务或正式渲染。交接文本不是新的付费授权，付费边界以 state.json 和 run-log.md 为准。
```


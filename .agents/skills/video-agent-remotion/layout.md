# Remotion run 布局

```text
video-agent/remotion/<run-id>/
├── package.json          # remotion 4.0.484，与已验证工程一致
├── src/index.ts
├── src/Root.tsx
├── src/Composition.tsx
├── src/timing.ts
├── src/theme.ts          # 从产品或 brand/visual-style 提取，不套无关皮肤
├── src/lib/              # PageCam 等从 video-shotcraft copy 来的组件
├── src/shotcraft/        # 准确 demo 的本地副本
├── src/chapters/         # 口播/章节实现
├── public/assets/
│   ├── audio/narration/
│   ├── audio/bgm/
│   ├── audio/sfx/
│   ├── video/avatar/     # 静音工作副本
│   └── textures/         # 2x 页面截图
├── preview-stills/
└── out/
```

口播片：`narrations.ts` + `timing.ts` 与锁定母带对齐。  
无旁白产品片：时间线仍用帧数，不要为了套模板编造口播。

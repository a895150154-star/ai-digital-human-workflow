# Production notes

- Full timeline is Remotion-only by explicit user request.
- Prototype uses muted, user-authorized avatar clips as non-lip-synced placeholders.
- The revised opening starts on avatar-03 for about 3.5 seconds, then uses a clean paper flash before the Dario/Musk comparison and official xAI page. Together with the two existing mid-video avatar beats, the digital-human presence is about 14% of the timeline.
- All avatar overlays are placed outside the conservative face-and-shoulder exclusion rectangle.
- Official xAI page capture is used as evidence; product UI shown elsewhere is conceptual rather than a counterfeit screenshot.
- BGM and SFX are inherited from previously licensed Mixkit assets in this repository.
- Low-res render first: scale 0.33, CRF 34, concurrency 2.
- User approval was already recorded, and the high-quality render completed.
- The original delivery exposed a delayed-media timing bug in the handoff avatar: the hidden video advanced for 167 frames before becoming visible. The repaired composition mounts that clip at its actual entry frame and uses `OffthreadVideo` for all avatar plates.
- Repaired full render: `../../output/2026-08-15_grok-bot-digital-coworkers_v1/video-smooth-v2.mp4` (1920×1080, CFR 30fps, 5,286 frames, 176.256s).
- Checked stills/contact sheet: `preview-stills/handoff-smooth-v2-mid.png`, `final-qc/handoff-smooth-v2-contact.jpg`, `final-qc/avatar-smooth-v2-contact.jpg`.

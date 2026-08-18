---
name: ai-video-agent-prompts
description: Initialize a local AI video production agent or run an end-to-end AI digital-human video workflow from a topic through research, script, storyboard, authorized avatar/voice generation, visual assembly, rendering, and quality checks. Use when the user asks to 搭建 AI 视频项目、初始化视频 Agent、制作完整 AI 数字人视频、从主题生成可发布 MP4、配置数字人生产流程，或调用 ai-video-agent-prompts 工作流。
---

# AI Video Agent Prompts

Turn the upstream prompt collection into an executable, repo-scoped workflow. Select one of the two modes below and read only the referenced files required for that mode.

## Choose a mode

### Initialize a video-agent project

Use this mode when the user wants to create or prepare a reusable local AI video production project.

1. Read `references/initialize-video-agent.md` completely.
2. Inspect the target directory, existing `AGENTS.md`, available tools, and existing user files before editing.
3. For Codex projects, use `AGENTS.md` as the durable instruction entry point and `README.md` as human-facing documentation. Do not create `CLAUDE.md` or `CODEX.md`; translate any such upstream instruction into `AGENTS.md` unless the user explicitly requests cross-agent compatibility.
4. Create the requested project rules, folders, configuration templates, brand templates, workflow documents, logs, and quality gates.
5. During initialization, do not generate media, invoke paid services, submit generation jobs, or write real credentials.
6. Preserve existing files and adapt the proposed structure when the target is not empty.
7. Report created files, detected and missing tools, unfilled brand information, unconfigured services, and the next step for producing the first video.

### Produce a complete AI video

Use this mode when the user wants a finished video rather than only a script, prompt, or plan.

1. Read `references/video-agent-generic.md` and `references/workflow.md` completely.
2. Inspect the project's rules, brand materials, historical scripts, configured services, available assets, and prior production lessons.
3. Resolve the input mode before content production. For generated digital-human media, continue this workflow. For authorized recorded talking-head footage, invoke `$real-footage-editing` first and treat its approved rough cut as the composition input; do not force recorded footage through avatar generation.
4. Resolve the topic, audience, platform, duration, aspect ratio, language, and any hard constraints from the request and local context. Ask only for information that cannot be safely inferred.
5. If the topic is unresolved or the user asks for recent trends or candidate topics, run `npm run check:research-network` from `video-agent/`, then invoke `$last30days` before creating the production run. Use the project's free-first process profile, save its artifacts to `video-agent/logs/topic-research/`, and treat engagement as topic-discovery evidence only. If the network check reports `NETWORK_ACCESS_REQUIRED`, obtain approval for external-network execution and rerun the identical research command. Keep the nominate and post-judgment evidence-enrichment legs in that same network-authorized context; never turn DNS failure or all-seed-source degradation in any evidence-fetching leg into a no-trend conclusion. If the user asked only for candidates, stop and wait for their selection.
6. Research the selected topic and verify every time-sensitive or factual script claim with current official or first-party sources. Record discovery evidence separately from verified facts in the run's `research.md`.
7. Write a natural spoken script first for generated delivery; for recorded footage, preserve the source language and use the approved transcript/EDL rather than rewriting spoken words after recording. Then derive subtitles, storyboard, and visual requirements without breaking meaning into mechanical fragments.
8. Use only authorized avatars, voices, music, images, footage, and other assets. Clearly disclose that the presenter is an AI avatar where appropriate.
9. Record backend, parameters, estimated cost, and expected duration before any paid generation or uncached paid transcription. Obtain user approval before a new paid service, login flow, additional authorization, or material spend.
10. Save every intermediate artifact so failed stages can be repaired or rerun without repeating successful paid work.
11. For generated-avatar runs, follow `video-agent/config/project.json#workflow.avatarUsagePolicy`: measure the approved full narration first, let the model choose only the semantically valuable on-camera moments, record a reason for every choice and an executable alternative visual for every voiceover scene, then build a local placeholder preview. Zero avatar segments is a valid decision when no moment materially benefits from an on-camera presenter. Do not submit full-length avatar generation unless the recorded policy override and user approval explicitly allow it.
12. For non-avatar scenes, follow `video-agent/docs/VISUAL_ASSETS.md`: populate the run's `visual-assets.json`, search configured free-first providers, allow automatic selection only for candidates with approved provider-license metadata, freeze selected media locally, and record it in `asset-manifest.json`. Reject unknown-license web images and use a `remotion-graphic` fallback when no safe candidate exists. Never invoke a paid image/video generator as a silent fallback. New composition work belongs in `remotion/<run-id>/`; do not create a new HyperFrames project.
13. Assemble and render a real preview, inspect the rendered media, repair localized failures, and rerender until the checks pass. Do not declare success from code or timeline inspection alone.
14. Deliver the final MP4, script or source transcript, subtitles, editable project, source and licensing notes, quality-check summary, and publish-ready title, description, and copy.

## Workflow safeguards

- Read `references/workflow.md` whenever deciding stage order, inputs, outputs, checkpoints, or rerun boundaries.
- In this repository, run `$last30days` with process-only `SETUP_COMPLETE=true`, `FROM_BROWSER=off`, and `LAST30DAYS_MEMORY_DIR` resolved to the absolute `video-agent/logs/topic-research` path. Do not enable cookie access or paid providers without explicit user approval.
- Keep secrets only in a local ignored `.env`; never place them in prompts, code, logs, or version control.
- Stop and explain the blocker when authorization, login, service balance, or required tooling is unavailable. Do not silently switch identity, voice, generation backend, or paid provider.
- Prefer local or non-paid validation before spending credits. Reuse successful media and regenerate only defective segments.
- Run `npm run assets:doctor` before the first visual search in a run. Missing provider keys must be reported as skipped sources, not interpreted as an empty search result.
- Validate playback, duration, dimensions, audio, lip sync, subtitles, safe areas, factual claims, black frames, silence, missing assets, and copyright or authorization risk.
- This skill supplies workflow instructions and prompt references; it does not include third-party accounts, API keys, licensed identities, voices, or media.

## References

- `references/initialize-video-agent.md`: upstream project-initialization prompt; read only for initialization or when repairing the production-project foundation.
- `references/video-agent-generic.md`: upstream autonomous video-production prompt; read for complete-video tasks.
- `references/workflow.md`: upstream stage map and operational checkpoints; read for complete-video tasks and workflow decisions.

Adapted for Codex from upstream `ttfake92-lab/ai-video-agent-prompts`, commit `fc553bb1a6f18ccf4715d0fc8b29cd0b6b5409be` (MIT). The local initialization references intentionally replace Claude-specific entry points with `AGENTS.md` and `README.md`.

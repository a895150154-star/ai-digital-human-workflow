#!/usr/bin/env node

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const runId = "2026-08-10_kimi-k3-caught-up_v1";
const runDir = path.join(root, "logs", "runs", runId);
const audioRoot = path.join(root, "assets", "audio", "kimi-k3-caught-up", "fish-audio");
const masterRelative = "assets/audio/kimi-k3-caught-up/fish-audio/full-narration-s2.1pro-web-free-final.wav";
const masterPath = path.join(root, masterRelative);
const hyperframesMasterRelative = `hyperframes/${runId}/assets/audio/narration-final.wav`;
const hyperframesMasterPath = path.join(root, hyperframesMasterRelative);
const masterDurationSeconds = 109.750458;
const gapSeconds = 0.28;

const segments = [
  { id: "01", start: 0, duration: 11.960375 },
  { id: "02", start: 12.240375, duration: 27.351938 },
  { id: "03", start: 39.872313, duration: 29.239938 },
  { id: "04", start: 69.392251, duration: 18.912021 },
  { id: "05", start: 88.584272, duration: 21.166188 },
];

const cues = [
  [0, 3.96, "Kimi K3 一发布，最抢眼的是 2.8 万亿参数。"],
  [3.96, 8.4, "这个数字确实大，但参数多，不等于模型就更好用。"],
  [8.4, 11.96, "我更关心一件事：它能不能把复杂任务真的做完？"],
  [12.240375, 14.000375, "有几个结果挺直观。"],
  [14.480375, 16.160375, "在网页生成测试里，"],
  [16.160375, 18.160375, "给它一张页面参考图，"],
  [18.360375, 20.360375, "它可以生成能打开的网页。"],
  [20.600375, 22.440375, "做一家五口的旅行计划，"],
  [22.680375, 25.760375, "中途再加预算、老人和孩子这些限制，"],
  [25.760375, 27.040375, "它还能接着改，"],
  [27.040375, 28.360375, "不用全部重来。"],
  [28.800375, 30.880375, "月之暗面公布的测试里，"],
  [30.880375, 34.160375, "K3 在 SWE-Marathon 上是 42 分，"],
  [34.320375, 36.080375, "对比模型是 35 分；"],
  [36.240375, 39.560375, "检索类的 BrowseComp 也拿到了 91.2 分。"],
  [39.872313, 43.232313, "这说明 K3 的进步已经落到实际工作里了。"],
  [43.232313, 46.912313, "网页生成、长链路执行和信息检索，"],
  [46.912313, 50.112313, "它不只是会回答，开始能交付结果了。"],
  [50.112313, 53.672313, "不过，现在就说国产 AI 已经全面反超，"],
  [53.672313, 54.992313, "我觉得还早。"],
  [54.992313, 56.752313, "同一份官方报告里，"],
  [56.752313, 60.592313, "K3 在部分复杂推理和知识测试上仍然落后。"],
  [60.592313, 64.672313, "碰到人名、日期、论文、法规这些不能错的信息，"],
  [64.672313, 69.112313, "也应该人工复核。做得快，和做得准，还是两件事。"],
  [69.392251, 70.792251, "所以我的判断是："],
  [70.792251, 73.112251, "K3 确实追上来了一大截，"],
  [73.112251, 74.252251, "而且追上的，"],
  [74.252251, 76.952251, "恰好是很多人每天会用到的能力。"],
  [76.952251, 81.232251, "但从进入第一梯队，到全面领先，中间还有距离。"],
  [81.232251, 82.712251, "先别急着站队，"],
  [82.712251, 84.752251, "拿你自己的真实任务去测。"],
  [84.752251, 86.312251, "能不能稳定交付，"],
  [86.312251, 88.304251, "比榜单多一两分更重要。"],
  [88.584272, 91.904272, "最后说明一下：这条视频里出镜的不是我本人。"],
  [91.904272, 94.544272, "数字人、配音，还有动画和剪辑，"],
  [94.544272, 97.344272, "都是 AI 按照这套工作流做出来的。"],
  [97.344272, 99.584272, "这一版没有人工逐帧精修，"],
  [99.584272, 101.384272, "我先把它原样放出来。"],
  [101.384272, 102.824272, "你可以点个关注，"],
  [102.824272, 104.464272, "看看我一轮轮改下去，"],
  [104.464272, 107.024272, "AI 自动剪辑最后能做到什么程度。"],
  [107.024272, 109.750458, "我是野菜人，下期视频见。拜了个拜。"],
].map(([startSeconds, endSeconds, text], index) => ({
  id: `c${String(index + 1).padStart(2, "0")}`,
  startSeconds,
  endSeconds,
  text,
}));

const sceneTimes = {
  "scene-hook-scale": [0, 8.4],
  "scene-question": [8.4, 12.240375],
  "scene-web-build": [12.240375, 20.600375],
  "scene-constraints": [20.600375, 28.800375],
  "scene-benchmarks": [28.800375, 39.872313],
  "scene-delivery": [39.872313, 50.112313],
  "scene-caveat-avatar": [50.112313, 54.992313],
  "scene-risk-check": [54.992313, 69.392251],
  "scene-judgment-avatar": [69.392251, 76.952251],
  "scene-distance": [76.952251, 84.752251],
  "scene-own-task-outro": [84.752251, 88.584272],
  "scene-ai-disclosure": [88.584272, 107.024272],
  "scene-signoff": [107.024272, 109.750458],
};

const shotSceneMap = {
  "shot-hook-parameter-depth": "scene-hook-scale",
  "shot-web-build": "scene-web-build",
  "shot-constraint-reroute": "scene-constraints",
  "shot-benchmark-comparison": "scene-benchmarks",
  "shot-risk-slow-push": "scene-risk-check",
  "shot-outro-demote": "scene-own-task-outro",
};

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function srtTime(seconds) {
  const ms = Math.round(seconds * 1000);
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

const masterSha256 = sha256(masterPath);
const scriptPath = path.join(runDir, "script.md");
const scriptSha256 = sha256(scriptPath);

fs.mkdirSync(path.dirname(hyperframesMasterPath), { recursive: true });
fs.copyFileSync(masterPath, hyperframesMasterPath);

const transcript = {
  schemaVersion: 1,
  runId,
  source: "Fish Audio S2.1 Pro signed-in web free generation",
  model: "whisper.cpp ggml-tiny.bin",
  language: "zh",
  masterMedia: {
    path: masterRelative,
    sha256: masterSha256,
    durationSeconds: masterDurationSeconds,
    sampleRate: 48000,
    channels: 1,
  },
  segmentAssembly: { gapSeconds, segments },
  cues,
  qc: {
    status: "passed-content-gate",
    method: "Five source segments were transcribed locally; intended copy was aligned to the recognized phrase boundaries.",
    confirms: [
      "No inline emotion tag was spoken.",
      "The AI-production disclosure is present.",
      "The fixed signoff is present and does not contain 老许.",
    ],
    limitation: "Tiny-model character substitutions are retained only as ASR diagnostics; captions use the approved script wording at the measured phrase boundaries.",
  },
};
writeJson(path.join(audioRoot, "web-free", "final-transcript-whisper-tiny.json"), transcript);

const srt = cues.map((cue, index) => `${index + 1}\n${srtTime(cue.startSeconds)} --> ${srtTime(cue.endSeconds)}\n${cue.text}\n`).join("\n");
fs.writeFileSync(path.join(runDir, "subtitles.srt"), srt);
fs.writeFileSync(path.join(runDir, "subtitles.md"), `# 字幕时间表\n\n正式 Fish 母带：${masterDurationSeconds.toFixed(6)} 秒。字幕依据本地 Whisper phrase boundaries 对齐，并使用批准文案纠正识别字形。\n\n${cues.map((cue) => `- ${cue.startSeconds.toFixed(3)}–${cue.endSeconds.toFixed(3)}：${cue.text}`).join("\n")}\n`);

writeJson(path.join(audioRoot, "web-free", "selection.json"), {
  schemaVersion: 1,
  runId,
  provider: "Fish Audio signed-in web",
  model: "Fish Audio S2.1 Pro",
  cashCostUsd: 0,
  voice: "YOUR_FISH_VOICE_NAME",
  selectedCandidates: segments.map((segment) => ({
    id: `segment-${segment.id}`,
    source: `assets/audio/kimi-k3-caught-up/fish-audio/web-free/candidates/segment-${segment.id}-a.mp3`,
    normalized: `assets/audio/kimi-k3-caught-up/fish-audio/segments-final/segment-${segment.id}.wav`,
    globalStartSeconds: segment.start,
    durationSeconds: segment.duration,
  })),
  assembly: {
    gapSeconds,
    masterPath: masterRelative,
    masterSha256,
    durationSeconds: masterDurationSeconds,
    loudness: { integratedLufs: -16, truePeakDbtp: -2 },
  },
});

writeJson(path.join(runDir, "tts-master.json"), {
  schemaVersion: 2,
  runId,
  method: "signed-in-web-free-segmented",
  provider: "Fish Audio",
  model: "Fish Audio S2.1 Pro",
  voice: "YOUR_FISH_VOICE_NAME",
  speed: 1,
  cashCostUsd: 0,
  requestFiles: segments.map((segment) => `logs/runs/${runId}/fish-final/segment-${segment.id}.json`),
  selectionPath: "assets/audio/kimi-k3-caught-up/fish-audio/web-free/selection.json",
  transcriptPath: "assets/audio/kimi-k3-caught-up/fish-audio/web-free/final-transcript-whisper-tiny.json",
  master: {
    path: masterRelative,
    hyperframesPath: hyperframesMasterRelative,
    sha256: masterSha256,
    durationSeconds: masterDurationSeconds,
    sampleRate: 48000,
    channels: 1,
    integratedLufs: -16,
    truePeakDbtp: -2,
  },
});

const timelinePath = path.join(runDir, "timeline-contract.json");
const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
timeline.status = "locked";
timeline.timeline.durationSeconds = masterDurationSeconds;
timeline.masterMedia = {
  path: hyperframesMasterRelative,
  sourcePath: masterRelative,
  sha256: masterSha256,
  durationSeconds: masterDurationSeconds,
};
timeline.transcript = {
  path: `logs/runs/${runId}/script.md`,
  timingPath: "assets/audio/kimi-k3-caught-up/fish-audio/web-free/final-transcript-whisper-tiny.json",
  sha256: scriptSha256,
};
for (const scene of timeline.scenes) {
  const times = sceneTimes[scene.id];
  if (!times) throw new Error(`Missing formal timing for ${scene.id}`);
  [scene.startSeconds, scene.endSeconds] = times;
}
writeJson(timelinePath, timeline);

const shotcraftPath = path.join(runDir, "shotcraft-plan.json");
const shotcraft = JSON.parse(fs.readFileSync(shotcraftPath, "utf8"));
shotcraft.status = "ready-formal-fish-master";
shotcraft.fullTimelineDurationSeconds = masterDurationSeconds;
shotcraft.masterMediaSha256 = masterSha256;
shotcraft.transcriptSha256 = scriptSha256;
for (const shot of shotcraft.shots) {
  const sceneId = shotSceneMap[shot.id] ?? shot.timelineSceneId;
  const times = sceneTimes[sceneId];
  if (!times) throw new Error(`Missing scene mapping for Shotcraft shot ${shot.id}`);
  shot.timelineSceneId = sceneId;
  [shot.startSeconds, shot.endSeconds] = times;
}
writeJson(shotcraftPath, shotcraft);

const avatarSegments = [
  {
    id: "segment-final-001",
    role: "hook",
    scriptText: "Kimi K3 一发布，最抢眼的是 2.8 万亿参数。",
    decisionReason: "开场完整第一句由人物建立连接；末尾补极短静音满足 4 秒最小时长，不截断下一句。",
    startSeconds: 0,
    endSeconds: 4.04,
    durationSeconds: 4.04,
    contentDurationSeconds: 3.96,
  },
  {
    id: "segment-final-002",
    role: "honest-caveat",
    scriptText: "不过，现在就说国产 AI 已经全面反超，我觉得还早。",
    decisionReason: "立场纠偏由人物承担，随后审校画面接管证据。",
    startSeconds: 50.112313,
    endSeconds: 54.992313,
    durationSeconds: 4.88,
    contentDurationSeconds: 4.88,
  },
  {
    id: "segment-final-003",
    role: "key-judgment",
    scriptText: "所以我的判断是：K3 确实追上来了一大截，而且追上的，恰好是很多人每天会用到的能力。",
    decisionReason: "核心判断回到人物，能力标签在右侧负空间提供限定。",
    startSeconds: 69.392251,
    endSeconds: 76.952251,
    durationSeconds: 7.56,
    contentDurationSeconds: 7.56,
  },
  {
    id: "segment-final-004",
    role: "trust-disclosure",
    scriptText: "最后说明一下：这条视频里出镜的不是我本人。",
    decisionReason: "关键真实性披露必须由人物正面承担；末尾补静音满足 4 秒最小时长。",
    startSeconds: 88.584272,
    endSeconds: 92.584272,
    durationSeconds: 4,
    contentDurationSeconds: 3.32,
  },
  {
    id: "segment-final-005",
    role: "conclusion-signoff",
    scriptText: "看看我一轮轮改下去，AI 自动剪辑最后能做到什么程度。我是野菜人，下期视频见。拜了个拜。",
    decisionReason: "关注引导和固定签名连续落在人物画面，头像在同一镜头收束。",
    startSeconds: 102.824272,
    endSeconds: 109.750458,
    durationSeconds: 6.926186,
    contentDurationSeconds: 6.926186,
  },
].map((segment) => ({
  ...segment,
  audioPath: `assets/audio/kimi-k3-caught-up/heygen/${segment.id}.wav`,
  status: "audio-ready-approved-for-generation",
  outputPath: `assets/video/kimi-k3-caught-up/heygen/${segment.id}.mp4`,
}));

const selectedAvatarSeconds = avatarSegments.reduce((sum, segment) => sum + segment.durationSeconds, 0);
const estimatedCostUsd = Number((selectedAvatarSeconds / 60).toFixed(4));
writeJson(path.join(runDir, "digital-human-segments.json"), {
  schemaVersion: 2,
  runId,
  sourceScript: `logs/runs/${runId}/script.md`,
  backend: "fish-audio+heygen",
  avatarId: process.env.HEYGEN_AVATAR_ID || "",
  avatarDisplayName: process.env.HEYGEN_AVATAR_NAME || "YOUR_HEYGEN_AVATAR_NAME",
  avatarUsagePolicyRef: "config/project.json#workflow.avatarUsagePolicy",
  voiceSource: "Unified Fish Audio S2.1 Pro signed-in-web-free master at 1.0x",
  engine: "avatar-iii",
  uploadMimeType: "audio/x-wav",
  selection: {
    status: "ready",
    measuredAudioSeconds: masterDurationSeconds,
    selectedAvatarSeconds,
    coverageRatio: Number((selectedAvatarSeconds / masterDurationSeconds).toFixed(4)),
    segmentCount: avatarSegments.length,
    visibleAppearanceCount: avatarSegments.length,
    targetCoverageRatioMin: 0.22,
    targetCoverageRatioMax: 0.3,
    estimatedCost: {
      currency: "USD",
      amount: estimatedCostUsd,
      approvalCapRequested: 0.6,
      rateBasis: `${selectedAvatarSeconds.toFixed(6)} seconds at 1 USD/minute; Fish web cash cost is 0 USD.`,
    },
    policyStatus: "pass",
    policyOverrideApproval: null,
    localPlaceholderPreview: {
      status: "succeeded",
      path: "output/previews/2026-08-10_kimi-k3-caught-up_v1/kimi-k3-pre-heygen-preview-v2.mp4",
      reviewedAt: "2026-08-11",
      note: "User explicitly requested the final Fish + HeyGen version after reviewing the local placeholder preview.",
    },
  },
  paidGenerationApproval: {
    status: "approved",
    estimatedCost: `HeyGen ${estimatedCostUsd.toFixed(4)} USD; Fish web 0 USD; hard cap 0.60 USD`,
    approvedAt: "2026-08-11",
    approvalScope: "Use the existing HeyGen wallet, Avatar III avatar 野菜人 -- 4, external Fish audio only, auto-reload disabled.",
  },
  segments: avatarSegments,
});

const statePath = path.join(runDir, "state.json");
const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
state.stages.masterMedia = {
  status: "succeeded",
  inputs: segments.map((segment) => `logs/runs/${runId}/fish-final/segment-${segment.id}.json`),
  outputs: [masterRelative, hyperframesMasterRelative, "assets/audio/kimi-k3-caught-up/fish-audio/web-free/final-transcript-whisper-tiny.json"],
  path: hyperframesMasterRelative,
  sha256: masterSha256,
  durationSeconds: masterDurationSeconds,
  note: "Fish Audio S2.1 Pro signed-in web free generation; five selected candidates, local ASR content gate, 48 kHz mono, -16.0 LUFS / -2.0 dBTP, cash cost 0 USD.",
  error: null,
};
state.stages.storyboard.inputs = [`${masterDurationSeconds.toFixed(6)}s formal Fish master`, "script.md"];
state.stages.storyboard.outputs = [`logs/runs/${runId}/storyboard.md`, `logs/runs/${runId}/subtitles.md`, `logs/runs/${runId}/subtitles.srt`];
state.stages.timelineContract.inputs = ["storyboard.md", "subtitles.srt", "formal Fish master"];
state.stages.avatarSegments = {
  status: "succeeded",
  inputs: [`${masterDurationSeconds.toFixed(6)}s formal Fish master`, "project avatar policy", "user HeyGen approval"],
  outputs: [`logs/runs/${runId}/digital-human-segments.json`, "assets/audio/kimi-k3-caught-up/heygen/segment-final-001.wav", "assets/audio/kimi-k3-caught-up/heygen/segment-final-005.wav"],
  note: `${selectedAvatarSeconds.toFixed(6)} paid-generation seconds / ${(selectedAvatarSeconds / masterDurationSeconds * 100).toFixed(2)}% coverage across five complete semantic appearances; estimated HeyGen cost ${estimatedCostUsd.toFixed(4)} USD under the approved 0.60 USD cap.`,
  error: null,
};
state.stages.mediaGeneration = {
  status: "running",
  inputs: [masterRelative, `logs/runs/${runId}/digital-human-segments.json`, "user approval for HeyGen wallet spend"],
  outputs: [masterRelative, "assets/audio/kimi-k3-caught-up/fish-audio/web-free/selection.json"],
  note: "Formal Fish generation and ASR gate succeeded at 0 USD. Five external-audio HeyGen Avatar III clips are approved and ready to submit; wallet auto-reload must remain disabled.",
  error: null,
};
for (const stageName of ["composition", "qualityGates", "semanticReview"]) {
  state.stages[stageName].status = "pending";
  state.stages[stageName].note = "Formal Fish/HeyGen media replacement requires a fresh composition and full objective/semantic QC pass.";
  state.stages[stageName].error = null;
}
state.stages.previewApproval = {
  status: "pending",
  inputs: ["formal Fish/HeyGen preview after replacement"],
  outputs: [],
  priorAuthorization: {
    approvedAt: "2026-08-11",
    approvalScope: "User reviewed the local placeholder preview and explicitly requested the final cloned-voice, SFX and HeyGen version without further approval prompts.",
  },
  note: "Will be promoted after the fresh formal-media quality and semantic gates pass.",
  error: null,
};
state.generationPlan = {
  digitalHumanBackend: "fish-audio+heygen",
  voiceBackend: "fish-audio-s2.1-pro-authorized-signed-in-web-free-complete",
  avatarUsagePolicyRef: "config/project.json#workflow.avatarUsagePolicy",
  avatarSelectionStatus: "ready",
  paidGenerationApproval: {
    status: "approved-by-user",
    estimatedCost: `Fish web 0 USD + HeyGen ${estimatedCostUsd.toFixed(4)} USD; hard cap 0.60 USD`,
    approvedAt: "2026-08-11",
    approvalScope: "HeyGen Avatar III 野菜人 -- 4, external Fish WAV only, no built-in voice, no auto-reload.",
  },
};
writeJson(statePath, state);

console.log(JSON.stringify({
  runId,
  masterRelative,
  masterSha256,
  masterDurationSeconds,
  cueCount: cues.length,
  selectedAvatarSeconds,
  estimatedCostUsd,
}, null, 2));

#!/usr/bin/env node

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const runId = "2026-08-12_qwen-mm-plugins_v1";
const runDir = path.join(root, "logs", "runs", runId);
const audioRoot = path.join(root, "assets", "audio", "qwen-mm-plugins", "fish-audio");
const segmentRoot = path.join(audioRoot, "segments-final");
const masterRelative = "assets/audio/qwen-mm-plugins/fish-audio/full-narration-s2.1pro-web-free-final.wav";
const masterPath = path.join(root, masterRelative);
const hyperframesMasterRelative = `hyperframes/${runId}/assets/audio/narration-final.wav`;
const hyperframesMasterPath = path.join(root, hyperframesMasterRelative);
const gapSeconds = 0.28;

const segments = [
  { id: "01", start: 0, duration: 14.08 },
  { id: "02", start: 14.36, duration: 16.404917 },
  { id: "03", start: 31.044917, duration: 15.908583 },
  { id: "04", start: 47.2335, duration: 15.908583 },
  { id: "05", start: 63.422083, duration: 16.222042 },
  { id: "06", start: 79.924125, duration: 13.009 },
];
const masterDurationSeconds = 92.933125;

const cues = [
  [0, 3.28, "DeepSeek、GLM，你们的眼角膜到了！"],
  [3.28, 5.56, "为什么现在这么多人喜欢用它们？"],
  [5.56, 8.4, "原因很简单：价格便宜，能力强。"],
  [8.4, 11.92, "但它们一直有个很明显的短板：只能处理文字。"],
  [11.92, 14.08, "图片看不了，视频也读不懂。"],
  [14.36, 17.76, "以前想用低价 Token，就得接受它们没有多模态；"],
  [17.76, 20.96, "想让 AI 看图、看视频，又得换其他模型。"],
  [20.96, 23, "现在，千问开源了一个项目，"],
  [23, 26.56, "叫 Qwen-MM-Plugins，正好补上了这块短板。"],
  [26.56, 31.044917, "它不是新模型，而是一套可以安装到 Agent 里的多模态插件。"],
  [31.044917, 33.744917, "DeepSeek、GLM 继续负责推理和写作，"],
  [33.744917, 38.084917, "Qwen-MM-Plugins 负责读取图片、理解视频和处理文档。"],
  [38.084917, 41.324917, "说白了，大脑不用换，给它装上一双眼睛。"],
  [41.324917, 44.884917, "比如扔进去一张图片，插件可以先识别画面和文字，"],
  [44.884917, 47.2335, "再让 DeepSeek 接着分析。"],
  [47.2335, 50.5535, "换成视频，它还能听懂声音、识别画面，"],
  [50.5535, 53.5535, "帮你找到某件事发生在几分几秒。"],
  [53.5535, 58.5535, "严格来说，DeepSeek 和 GLM 的模型本体并没有变成多模态。"],
  [58.5535, 63.422083, "但从使用体验上看，它们终于可以处理以前看不见的东西了。"],
  [63.422083, 68.962083, "以后不用再在“价格便宜”和“支持多模态”之间二选一。"],
  [68.962083, 71.962083, "大部分任务照样使用便宜的文本 Token。"],
  [71.962083, 76.002083, "碰到图片或者视频，再调用千问的多模态能力。"],
  [76.002083, 79.644125, "一个便宜好用的大脑，再给它配上一双眼睛。"],
  [79.924125, 83.324125, "以后发图片和视频，终于不用你站在旁边，"],
  [83.324125, 85.324125, "给 AI 做“看图说话”了。"],
  [85.324125, 87.604125, "谁想要这个项目的 GitHub 地址，"],
  [87.604125, 90.164125, "留句“眼角膜”，我把链接分享给你。"],
  [90.164125, 92.933125, "我是野菜人，下期视频见，拜拜。"],
].map(([startSeconds, endSeconds, text], index) => ({
  id: `c${String(index + 1).padStart(2, "0")}`,
  startSeconds,
  endSeconds,
  text,
}));

const sceneTimes = {
  "scene-01-hook": [0, 8.4],
  "scene-02-blindspot": [8.4, 20.96],
  "scene-03-official": [20.96, 31.044917],
  "scene-04-role-split": [31.044917, 41.324917],
  "scene-05-image-example": [41.324917, 47.2335],
  "scene-06-video-example": [47.2335, 53.5535],
  "scene-07-caveat": [53.5535, 63.422083],
  "scene-08-cost-choice": [63.422083, 76.002083],
  "scene-09-metaphor": [76.002083, 85.324125],
  "scene-10-cta": [85.324125, 92.933125],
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

fs.mkdirSync(audioRoot, { recursive: true });
const silencePath = path.join(audioRoot, "gap-280ms.wav");
execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", String(gapSeconds), "-c:a", "pcm_s16le", silencePath]);

const concatPath = path.join(audioRoot, "concat-formal.txt");
const concatLines = [];
for (const [index, segment] of segments.entries()) {
  concatLines.push(`file '${path.join(segmentRoot, `segment-${segment.id}.wav`).replaceAll("'", "'\\''")}'`);
  if (index < segments.length - 1) concatLines.push(`file '${silencePath.replaceAll("'", "'\\''")}'`);
}
fs.writeFileSync(concatPath, `${concatLines.join("\n")}\n`);
const rawMasterPath = path.join(audioRoot, "full-narration-raw.wav");
execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", concatPath, "-c:a", "pcm_s16le", rawMasterPath]);
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", rawMasterPath, "-af", "loudnorm=I=-16:TP=-2:LRA=7", "-ar", "48000", "-ac", "1", masterPath]);

fs.mkdirSync(path.dirname(hyperframesMasterPath), { recursive: true });
fs.copyFileSync(masterPath, hyperframesMasterPath);

const measuredDuration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1", masterPath], { encoding: "utf8" }).trim());
if (Math.abs(measuredDuration - masterDurationSeconds) > 0.08) throw new Error(`Formal master duration mismatch: ${measuredDuration}`);

const masterSha256 = sha256(masterPath);
const scriptPath = path.join(runDir, "script.md");
const scriptSha256 = sha256(scriptPath);

const transcript = {
  schemaVersion: 1,
  runId,
  source: "Fish Audio S2.1 Pro signed-in web free generation",
  model: "whisper.cpp ggml-tiny.bin",
  language: "zh",
  masterMedia: { path: masterRelative, sha256: masterSha256, durationSeconds: measuredDuration, sampleRate: 48000, channels: 1 },
  segmentAssembly: { gapSeconds, segments },
  cues,
  qc: {
    status: "passed-content-gate",
    method: "Twelve source candidates were checked; six complete candidates were selected by phrase coverage, duration, silence and pacing.",
    confirms: ["All six approved script segments reach their intended final phrase.", "No inline tag was spoken.", "Fixed 野菜人 signoff is present."],
    limitation: "Tiny-model character substitutions are diagnostics only; captions retain the user-approved wording at measured phrase boundaries."
  }
};
writeJson(path.join(audioRoot, "web-free", "final-transcript-whisper-tiny.json"), transcript);

const srt = cues.map((cue, index) => `${index + 1}\n${srtTime(cue.startSeconds)} --> ${srtTime(cue.endSeconds)}\n${cue.text}\n`).join("\n");
fs.writeFileSync(path.join(runDir, "subtitles.srt"), srt);
fs.writeFileSync(path.join(runDir, "subtitles.md"), `# 字幕时间表\n\n- 正式 Fish Audio S2.1 Pro 免费网页母带：${measuredDuration.toFixed(6)} 秒。\n- 6 段精选母带，段间 0.28 秒自然呼吸。\n- 字幕依据本地 Whisper 语义边界对齐，并使用用户锁定文案纠正识别字形。\n- 普通字幕位于画面底部安全区；语义大字出现时保持视觉降级。\n\n${cues.map((cue) => `- ${cue.startSeconds.toFixed(3)}–${cue.endSeconds.toFixed(3)}：${cue.text}`).join("\n")}\n`);

writeJson(path.join(runDir, "tts-master.json"), {
  schemaVersion: 2,
  runId,
  method: "signed-in-web-free-segmented",
  provider: "Fish Audio",
  model: "Fish Audio S2.1 Pro",
  voice: "YOUR_FISH_VOICE_NAME",
  speed: 1,
  cashCostUsd: 0,
  selectionPath: `logs/runs/${runId}/fish-web-selection.json`,
  transcriptPath: "assets/audio/qwen-mm-plugins/fish-audio/web-free/final-transcript-whisper-tiny.json",
  master: { path: masterRelative, hyperframesPath: hyperframesMasterRelative, sha256: masterSha256, durationSeconds: measuredDuration, sampleRate: 48000, channels: 1, integratedLufs: -16, truePeakDbtp: -2 }
});

const timelinePath = path.join(runDir, "timeline-contract.json");
const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
timeline.status = "locked";
timeline.lockScope = "formal Fish Audio S2.1 Pro signed-in-web-free master";
timeline.timeline.durationSeconds = measuredDuration;
timeline.masterMedia = { path: masterRelative, hyperframesPath: hyperframesMasterRelative, sha256: masterSha256, durationSeconds: measuredDuration };
timeline.transcript = { path: `logs/runs/${runId}/script.md`, timingPath: "assets/audio/qwen-mm-plugins/fish-audio/web-free/final-transcript-whisper-tiny.json", sha256: scriptSha256 };
for (const scene of timeline.scenes) {
  const times = sceneTimes[scene.id];
  if (!times) throw new Error(`Missing formal timing for ${scene.id}`);
  [scene.startSeconds, scene.endSeconds] = times;
  if (scene.avatar?.visible && scene.id === "scene-01-hook") scene.avatar.visibleRange = [0, 5.56];
  if (scene.avatar?.visible && scene.id === "scene-07-caveat") scene.avatar.visibleRange = [53.5535, 58.5535];
  if (scene.avatar?.visible && scene.id === "scene-09-metaphor") scene.avatar.visibleRange = [79.924125, 85.324125];
  if (scene.avatar?.visible && scene.id === "scene-10-cta") scene.avatar.visibleRange = [85.324125, measuredDuration];
}
writeJson(timelinePath, timeline);

const avatarPath = path.join(runDir, "digital-human-segments.json");
const avatar = JSON.parse(fs.readFileSync(avatarPath, "utf8"));
const avatarTimes = [[0, 5.56], [53.5535, 58.5535], [79.924125, 85.324125], [85.324125, measuredDuration]];
for (const [index, segment] of avatar.segments.entries()) {
  [segment.startSeconds, segment.endSeconds] = avatarTimes[index];
  segment.durationSeconds = Number((segment.endSeconds - segment.startSeconds).toFixed(6));
  segment.audioPath = `assets/audio/qwen-mm-plugins/heygen/${segment.id}.wav`;
  segment.status = "formal-audio-ready";
}
avatar.selection.measuredAudioSeconds = measuredDuration;
avatar.selection.selectedAvatarSeconds = Number(avatar.segments.reduce((sum, item) => sum + item.durationSeconds, 0).toFixed(6));
avatar.selection.coverageRatio = Number((avatar.selection.selectedAvatarSeconds / measuredDuration).toFixed(4));
avatar.selection.estimatedCost.amount = Number((avatar.selection.selectedAvatarSeconds / 60).toFixed(3));
avatar.selection.estimatedCost.rateBasis = `${avatar.selection.selectedAvatarSeconds} seconds at the verified HeyGen Avatar III rate of 1 USD/minute; wallet checked locally with auto-reload disabled.`;
avatar.voiceSource = `Unified Fish Audio S2.1 Pro signed-in-web-free master at 1.0x (${masterSha256})`;
avatar.paidGenerationApproval = {
  status: "approved",
  estimatedCost: `HeyGen approximately ${(avatar.selection.selectedAvatarSeconds / 60).toFixed(3)} USD; Fish Audio web 0 USD; hard cap 0.45 USD`,
  approvedAt: new Date().toISOString(),
  approvalScope: "User granted HeyGen generation permission and requested the previous Fish Audio free-web voice path. Use Avatar III 野菜人 -- 4, external Fish audio only, no auto-reload."
};
writeJson(avatarPath, avatar);

fs.mkdirSync(path.join(root, "assets", "audio", "qwen-mm-plugins", "heygen"), { recursive: true });
for (const segment of avatar.segments) {
  execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", String(segment.startSeconds), "-i", masterPath, "-t", String(segment.durationSeconds), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", path.join(root, segment.audioPath)]);
}

const statePath = path.join(runDir, "state.json");
const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
state.updatedAt = new Date().toISOString();
state.duration.targetSeconds = measuredDuration;
state.duration.actualSeconds = measuredDuration;
state.generationPlan.avatarSelectionStatus = "formal-audio-ready";
state.generationPlan.paidGenerationApproval = { status: "approved", estimatedCost: `HeyGen ${(avatar.selection.selectedAvatarSeconds / 60).toFixed(3)} USD; hard cap 0.45 USD; Fish Audio web 0 USD`, approvedAt: avatar.paidGenerationApproval.approvedAt, approvalScope: avatar.paidGenerationApproval.approvalScope };
state.stages.masterMedia = { status: "succeeded", inputs: ["script.md", "Fish Audio signed-in free web"], outputs: [masterRelative, "subtitles.srt", "tts-master.json"], path: masterRelative, sha256: masterSha256, durationSeconds: measuredDuration, error: null };
state.stages.timelineContract.status = "succeeded";
state.stages.avatarSegments.status = "running";
state.stages.avatarSegments.inputs = ["digital-human-segments.json", masterRelative, "user paid-generation approval"];
state.stages.avatarSegments.outputs = avatar.segments.map((segment) => segment.audioPath);
state.stages.mediaGeneration.status = "running";
state.stages.composition.status = "running";
state.stages.qualityGates.status = "pending";
state.stages.qualityGates.checks = { hyperframesCheck: "pending", previewRendered: "pending", projectLint: "pending", projectValidate: "pending", mediaInspect: "pending", previewFrames: "pending", manualPlaybackAt1x: "pending" };
state.stages.semanticReview.status = "pending";
state.stages.previewApproval = { status: "succeeded", inputs: ["local placeholder preview"], outputs: ["user authorization to continue formal generation"], approvedAt: avatar.paidGenerationApproval.approvedAt, approvalScope: "User asked to complete the final video end to end using the authorized HeyGen account and prior Fish free-web path.", error: null };
writeJson(statePath, state);

console.log(JSON.stringify({ runId, masterRelative, durationSeconds: measuredDuration, sha256: masterSha256, avatarSeconds: avatar.selection.selectedAvatarSeconds, estimatedHeyGenUsd: avatar.selection.estimatedCost.amount }, null, 2));

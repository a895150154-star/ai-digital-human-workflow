#!/usr/bin/env node

import {createHash} from "node:crypto";
import {copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {spawnSync} from "node:child_process";

const projectRoot = process.cwd();
const runIndex = process.argv.indexOf("--run");
const runId = runIndex >= 0 ? process.argv[runIndex + 1] : null;
if (!runId) throw new Error("Usage: node scripts/prepare-glm-5-3-avatar-clips.mjs --run <run-id>");

const runDir = `logs/runs/${runId}`;
const planPath = `${runDir}/digital-human-segments.json`;
const journalPath = `${runDir}/provider-jobs/heygen-submission.json`;
const projectPath = "remotion/glm-5-3-cybersecurity-v1";

const absolute = (filePath) => resolve(projectRoot, filePath);
const readJson = (filePath) => JSON.parse(readFileSync(absolute(filePath), "utf8"));
const writeJson = (filePath, value) => {
  mkdirSync(dirname(absolute(filePath)), {recursive: true});
  writeFileSync(absolute(filePath), `${JSON.stringify(value, null, 2)}\n`);
};
const sha256 = (filePath) => createHash("sha256").update(readFileSync(absolute(filePath))).digest("hex");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    encoding: options.encoding === null ? null : "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString("utf8") : result.stderr;
    throw new Error(`${command} failed: ${stderr || result.error?.message || "unknown error"}`);
  }
  return result;
}

function probe(filePath) {
  return JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", absolute(filePath)]).stdout);
}

function fullDecode(filePath) {
  run("ffmpeg", ["-v", "error", "-i", absolute(filePath), "-map", "0:v:0", "-f", "null", "-"]);
}

function audioCorrelation(videoPath, referencePath) {
  const filter = [
    "[0:a:0]aresample=48000,aformat=sample_fmts=flt:channel_layouts=mono[a0]",
    "[1:a:0]aresample=48000,aformat=sample_fmts=flt:channel_layouts=mono[a1]",
    "[a0][a1]axcorrelate=size=1024:algo=fast[corr]",
  ].join(";");
  const result = run("ffmpeg", [
    "-v", "error", "-i", absolute(videoPath), "-i", absolute(referencePath),
    "-filter_complex", filter, "-map", "[corr]", "-f", "f32le", "-acodec", "pcm_f32le", "pipe:1",
  ], {encoding: null});
  const bytes = result.stdout;
  if (!Buffer.isBuffer(bytes) || bytes.length < 4096) throw new Error(`No correlation stream for ${videoPath}`);
  let sum = 0;
  let absoluteSum = 0;
  let valid = 0;
  for (let offset = 0; offset + 4 <= bytes.length; offset += 4) {
    const value = bytes.readFloatLE(offset);
    if (!Number.isFinite(value)) continue;
    sum += value;
    absoluteSum += Math.abs(value);
    valid += 1;
  }
  if (!valid) throw new Error(`Correlation stream contained no finite samples for ${videoPath}`);
  return {
    method: "FFmpeg axcorrelate size=1024 algo=fast",
    sampleCount: valid,
    mean: Number((sum / valid).toFixed(6)),
    meanAbsolute: Number((absoluteSum / valid).toFixed(6)),
  };
}

const plan = readJson(planPath);
const journal = readJson(journalPath);
if (plan.paidGenerationApproval?.status !== "approved") throw new Error("Paid generation approval is missing.");
if (journal.status !== "all-segments-downloaded") throw new Error(`Expected downloaded journal, got ${journal.status}`);
if (journal.walletAfter?.autoReloadEnabled !== false) throw new Error("Auto reload must remain disabled.");
if (Number(journal.actualHeygenCostUsd) > Number(plan.selection.estimatedCost.approvalCapRequested) + 0.0001) {
  throw new Error("Actual HeyGen cost exceeded the approved hard cap.");
}

const reports = [];
for (const [index, segment] of plan.segments.entries()) {
  if (!existsSync(absolute(segment.outputPath)) || statSync(absolute(segment.outputPath)).size === 0) {
    throw new Error(`Missing HeyGen original: ${segment.outputPath}`);
  }
  const originalProbe = probe(segment.outputPath);
  const video = originalProbe.streams.find((stream) => stream.codec_type === "video");
  const audio = originalProbe.streams.find((stream) => stream.codec_type === "audio");
  if (!video || !audio) throw new Error(`${segment.outputPath} must contain video and audio`);
  fullDecode(segment.outputPath);

  const originalDuration = Number(originalProbe.format.duration);
  const referenceDuration = Number(probe(segment.audioPath).format.duration);
  const durationDelta = Math.abs(originalDuration - referenceDuration);
  if (durationDelta > 0.4) throw new Error(`${segment.id} duration delta ${durationDelta.toFixed(3)}s exceeds 0.400s`);
  const correlation = audioCorrelation(segment.outputPath, segment.audioPath);
  if (correlation.mean < 0.7 || correlation.meanAbsolute < 0.75) {
    throw new Error(`${segment.id} audio correlation failed: ${JSON.stringify(correlation)}`);
  }

  const workingPath = `${dirname(segment.outputPath)}/working/${segment.id}-cfr-silent.mp4`;
  mkdirSync(dirname(absolute(workingPath)), {recursive: true});
  run("ffmpeg", [
    "-y", "-v", "error", "-i", absolute(segment.outputPath), "-map", "0:v:0", "-an",
    "-vf", "fps=30,tpad=stop_mode=clone:stop_duration=1,format=yuv420p", "-t", String(segment.durationSeconds),
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-g", "30", "-keyint_min", "30",
    "-sc_threshold", "0", "-movflags", "+faststart", absolute(workingPath),
  ]);
  fullDecode(workingPath);

  const compositionPath = `${projectPath}/public/assets/video/avatar-${String(index + 1).padStart(2, "0")}.mp4`;
  mkdirSync(dirname(absolute(compositionPath)), {recursive: true});
  copyFileSync(absolute(workingPath), absolute(compositionPath));

  segment.status = "generated-downloaded-qc-passed";
  segment.workingCopyPath = workingPath;
  segment.compositionPath = compositionPath;
  segment.qc = {
    originalFullDecode: "succeeded",
    originalDurationSeconds: Number(originalDuration.toFixed(6)),
    referenceDurationSeconds: Number(referenceDuration.toFixed(6)),
    durationDeltaSeconds: Number(durationDelta.toFixed(6)),
    audioCorrelation: correlation,
    workingCopyFullDecode: "succeeded",
    workingCopyProfile: "silent CFR H.264 yuv420p 30fps, GOP30",
    originalSha256: sha256(segment.outputPath),
    workingCopySha256: sha256(workingPath),
  };
  reports.push({id: segment.id, ...segment.qc});
}

plan.selection.actualCost = {
  currency: "USD",
  amount: Number(journal.actualHeygenCostUsd),
  walletBefore: Number(journal.walletBefore.remainingBalance),
  walletAfter: Number(journal.walletAfter.remainingBalance),
  autoReloadEnabled: false,
  fishCashCost: 0,
};
plan.selection.providerQc = {
  originalsFullDecode: "succeeded",
  durationMatchAll: true,
  externalAudioMatchAll: true,
  audioCorrelationMethod: "FFmpeg axcorrelate against each exact Fish WAV input",
  minimumMeanCorrelation: Math.min(...reports.map((report) => report.audioCorrelation.mean)),
  minimumMeanAbsoluteCorrelation: Math.min(...reports.map((report) => report.audioCorrelation.meanAbsolute)),
  workingCopies: "silent CFR H.264 yuv420p 30fps, GOP30",
};
writeJson(planPath, plan);

journal.status = "all-segments-downloaded-qc-passed";
journal.qc = {...plan.selection.providerQc, segments: reports};
journal.qcCompletedAt = new Date().toISOString();
writeJson(journalPath, journal);

console.log(JSON.stringify({runId, status: journal.status, actualHeygenCostUsd: journal.actualHeygenCostUsd, reports}, null, 2));

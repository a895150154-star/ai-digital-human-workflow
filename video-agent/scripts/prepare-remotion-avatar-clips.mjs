#!/usr/bin/env node

import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

const projectRoot = process.cwd();
const runIndex = process.argv.indexOf('--run');
const runId = runIndex >= 0 ? process.argv[runIndex + 1] : null;
if (!runId) throw new Error('Usage: node scripts/prepare-remotion-avatar-clips.mjs --run <run-id>');

const runDir = `logs/runs/${runId}`;
const planPath = `${runDir}/digital-human-segments.json`;
const journalPath = `${runDir}/provider-jobs/heygen-submission.json`;
const statePath = `${runDir}/state.json`;
const absolute = (filePath) => resolve(projectRoot, filePath);
const readJson = (filePath) => JSON.parse(readFileSync(absolute(filePath), 'utf8'));
const writeJson = (filePath, value) => {
  mkdirSync(dirname(absolute(filePath)), {recursive: true});
  writeFileSync(absolute(filePath), `${JSON.stringify(value, null, 2)}\n`);
};
const sha256 = (filePath) => createHash('sha256').update(readFileSync(absolute(filePath))).digest('hex');

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    encoding: options.encoding === null ? null : 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString('utf8') : result.stderr;
    throw new Error(`${command} failed: ${stderr || result.error?.message || 'unknown error'}`);
  }
  return result;
}

function probe(filePath) {
  return JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', absolute(filePath)]).stdout);
}

function durationSeconds(filePath) {
  return Number(probe(filePath).format.duration);
}

function fullDecode(filePath) {
  run('ffmpeg', ['-v', 'error', '-i', absolute(filePath), '-map', '0:v:0', '-f', 'null', '-']);
}

function audioCorrelation(videoPath, referencePath) {
  const filter = [
    '[0:a:0]aresample=48000,aformat=sample_fmts=flt:channel_layouts=mono[a0]',
    '[1:a:0]aresample=48000,aformat=sample_fmts=flt:channel_layouts=mono[a1]',
    '[a0][a1]axcorrelate=size=1024:algo=fast[corr]',
  ].join(';');
  const result = run('ffmpeg', [
    '-v', 'error',
    '-i', absolute(videoPath),
    '-i', absolute(referencePath),
    '-filter_complex', filter,
    '-map', '[corr]',
    '-f', 'f32le',
    '-acodec', 'pcm_f32le',
    'pipe:1',
  ], {encoding: null});
  const bytes = result.stdout;
  if (!Buffer.isBuffer(bytes) || bytes.length < 4096) throw new Error(`No usable correlation stream for ${videoPath}`);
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
    method: 'FFmpeg axcorrelate size=1024 algo=fast',
    sampleCount: valid,
    mean: Number((sum / valid).toFixed(6)),
    meanAbsolute: Number((absoluteSum / valid).toFixed(6)),
  };
}

function audioPearson(videoPath, referencePath) {
  const filter = [
    '[0:a:0]aresample=16000,aformat=sample_fmts=flt:channel_layouts=mono[a0]',
    '[1:a:0]aresample=16000,aformat=sample_fmts=flt:channel_layouts=mono[a1]',
    '[a0][a1]amerge=inputs=2[out]',
  ].join(';');
  const result = run('ffmpeg', [
    '-v', 'error',
    '-i', absolute(videoPath),
    '-i', absolute(referencePath),
    '-filter_complex', filter,
    '-map', '[out]',
    '-f', 'f32le',
    '-acodec', 'pcm_f32le',
    'pipe:1',
  ], {encoding: null});
  const bytes = result.stdout;
  if (!Buffer.isBuffer(bytes) || bytes.length < 32) throw new Error(`No usable Pearson stream for ${videoPath}`);
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumXY = 0;
  for (let offset = 0; offset + 8 <= bytes.length; offset += 8) {
    const x = bytes.readFloatLE(offset);
    const y = bytes.readFloatLE(offset + 4);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    n += 1;
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumYY += y * y;
    sumXY += x * y;
  }
  if (n < 1600) throw new Error(`Pearson stream too short for ${videoPath}`);
  const num = n * sumXY - sumX * sumY;
  const den = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
  return {
    method: 'Pearson on 16 kHz mono PCM',
    sampleCount: n,
    r: Number((den ? num / den : 0).toFixed(6)),
  };
}

const plan = readJson(planPath);
const journal = readJson(journalPath);
const state = readJson(statePath);
if (plan.paidGenerationApproval?.status !== 'approved') throw new Error('Paid generation approval is missing.');
if (journal.status !== 'all-segments-downloaded') throw new Error(`Unexpected HeyGen journal status: ${journal.status}`);
if (journal.walletAfter?.autoReloadEnabled !== false) throw new Error('HeyGen auto reload must remain disabled.');
if (Number(journal.actualHeygenCostUsd) > Number(plan.selection.estimatedCost.approvalCapRequested) + 0.0001) {
  if (journal.costCapStatus !== 'exceeded' || Number(journal.costCapExceededByUsd) <= 0) {
    throw new Error('Actual HeyGen cost exceeded the approved cap without an audited provider billing variance.');
  }
  console.warn(`Continuing local QC only: HeyGen already charged ${journal.actualHeygenCostUsd} USD, exceeding the cap by ${journal.costCapExceededByUsd} USD. No further provider generation will occur.`);
}

const reports = [];
const paidSegments = plan.segments.filter((segment) => (
  segment.status !== 'reused-from-cache' && Number(segment.billableSeconds) > 0
));
if (paidSegments.length === 0) throw new Error('No paid HeyGen segments to prepare.');
for (const segment of paidSegments) {
  if (!existsSync(absolute(segment.outputPath)) || statSync(absolute(segment.outputPath)).size === 0) throw new Error(`Missing ${segment.outputPath}`);
  if (!existsSync(absolute(segment.audioPath))) throw new Error(`Missing ${segment.audioPath}`);
  if (!segment.remotionPath) throw new Error(`${segment.id} requires remotionPath`);

  const originalProbe = probe(segment.outputPath);
  const video = originalProbe.streams.find((stream) => stream.codec_type === 'video');
  const audio = originalProbe.streams.find((stream) => stream.codec_type === 'audio');
  if (!video || !audio) throw new Error(`${segment.outputPath} requires video and audio streams`);
  fullDecode(segment.outputPath);

  const originalDuration = Number(originalProbe.format.duration);
  const referenceDuration = durationSeconds(segment.audioPath);
  const durationDelta = Math.abs(originalDuration - referenceDuration);
  if (durationDelta > 0.4) throw new Error(`${segment.id} duration delta ${durationDelta.toFixed(3)}s exceeds 0.4s`);
  const correlation = audioCorrelation(segment.outputPath, segment.audioPath);
  if (correlation.mean < 0.7 || correlation.meanAbsolute < 0.75) {
    const pearson = audioPearson(segment.outputPath, segment.audioPath);
    correlation.pearsonFallback = pearson;
    if (pearson.r < 0.95) {
      throw new Error(`${segment.id} audio mismatch: axcorrelate mean=${correlation.mean}, pearson=${pearson.r}`);
    }
  }

  const workingPath = `${dirname(segment.outputPath)}/working/${segment.id}-cfr-silent.mp4`;
  mkdirSync(dirname(absolute(workingPath)), {recursive: true});
  run('ffmpeg', [
    '-y', '-v', 'error',
    '-i', absolute(segment.outputPath),
    '-map', '0:v:0', '-an',
    '-vf', 'fps=30,tpad=stop_mode=clone:stop_duration=1,format=yuv420p',
    '-t', String(segment.durationSeconds),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
    '-g', '30', '-keyint_min', '30', '-sc_threshold', '0',
    '-movflags', '+faststart',
    absolute(workingPath),
  ]);
  fullDecode(workingPath);
  const workingProbe = probe(workingPath);
  const workingVideo = workingProbe.streams.find((stream) => stream.codec_type === 'video');
  const workingAudio = workingProbe.streams.find((stream) => stream.codec_type === 'audio');
  const [fpsN, fpsD] = String(workingVideo?.avg_frame_rate || '0/1').split('/').map(Number);
  if (workingVideo?.codec_name !== 'h264' || workingVideo?.pix_fmt !== 'yuv420p' || Math.abs(fpsN / fpsD - 30) > 0.001 || workingAudio) {
    throw new Error(`${workingPath} is not silent CFR30 H.264/yuv420p`);
  }
  mkdirSync(dirname(absolute(segment.remotionPath)), {recursive: true});
  copyFileSync(absolute(workingPath), absolute(segment.remotionPath));

  segment.status = 'generated-downloaded-qc-passed';
  segment.workingCopyPath = workingPath;
  segment.qc = {
    originalFullDecode: 'succeeded',
    originalDurationSeconds: Number(originalDuration.toFixed(6)),
    referenceDurationSeconds: Number(referenceDuration.toFixed(6)),
    durationDeltaSeconds: Number(durationDelta.toFixed(6)),
    audioCorrelation: correlation,
    workingCopyFullDecode: 'succeeded',
    workingCopyProfile: 'silent CFR H.264 yuv420p 30fps, GOP30',
    originalSha256: sha256(segment.outputPath),
    workingCopySha256: sha256(workingPath),
    remotionCopySha256: sha256(segment.remotionPath),
  };
  if (segment.qc.workingCopySha256 !== segment.qc.remotionCopySha256) throw new Error(`${segment.id} Remotion copy hash mismatch`);
  reports.push({id: segment.id, ...segment.qc});
}

plan.selection.actualCost = {
  currency: 'USD',
  amount: Number(journal.actualHeygenCostUsd),
  walletBefore: Number(journal.walletBefore.remainingBalance),
  walletAfter: Number(journal.walletAfter.remainingBalance),
  autoReloadEnabled: false,
  fishCashCostUsd: 0,
};
plan.selection.providerQc = {
  originalsFullDecode: 'succeeded',
  durationMatchAll: true,
  externalAudioMatchAll: true,
  audioCorrelationMethod: 'FFmpeg axcorrelate against each exact Fish WAV input',
  minimumMeanCorrelation: Math.min(...reports.map((report) => report.audioCorrelation.mean)),
  minimumMeanAbsoluteCorrelation: Math.min(...reports.map((report) => report.audioCorrelation.meanAbsolute)),
  workingCopies: 'silent CFR H.264 yuv420p 30fps, GOP30',
};
writeJson(planPath, plan);

journal.status = 'all-segments-downloaded-qc-passed';
journal.qc = {...plan.selection.providerQc, segments: reports};
journal.qcCompletedAt = new Date().toISOString();
writeJson(journalPath, journal);

state.updatedAt = new Date().toISOString();
state.generationPlan.avatarSelectionStatus = plan.selection.status;
state.generationPlan.paidGenerationApproval.actualCost = `Fish 0 USD + HeyGen ${journal.actualHeygenCostUsd} USD`;
state.generationPlan.paidGenerationApproval.walletAfterUsd = Number(journal.walletAfter.remainingBalance);
state.generationPlan.paidGenerationApproval.autoReloadEnabled = false;
state.stages.avatarSegments = {
  status: 'succeeded',
  inputs: [planPath, ...paidSegments.map((segment) => segment.audioPath)],
  outputs: paidSegments.flatMap((segment) => [segment.outputPath, segment.workingCopyPath, segment.remotionPath]),
  note: `${paidSegments.length} selective HeyGen clips passed full decode, duration and Fish-audio correlation checks; actual cost ${journal.actualHeygenCostUsd} USD. Reused signoff was not regenerated.`,
  error: null,
};
state.stages.mediaGeneration = {
  status: 'succeeded',
  inputs: [state.stages.masterMedia.path, planPath, 'explicit user approval'],
  outputs: [journalPath, ...paidSegments.flatMap((segment) => [segment.outputPath, segment.workingCopyPath])],
  note: `Fish cash cost 0 USD; HeyGen actual cost ${journal.actualHeygenCostUsd} USD; auto reload disabled.`,
  error: null,
};
writeJson(statePath, state);

console.log(JSON.stringify({runId, status: journal.status, actualHeygenCostUsd: journal.actualHeygenCostUsd, reports}, null, 2));

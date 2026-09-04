#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const args = process.argv.slice(2);
const valueAfter = (flag) => {
  const index = args.indexOf(flag);
  return index === -1 ? null : args[index + 1];
};

const runId = valueAfter('--run');
const selectionArg = valueAfter('--selection') ?? 'selection.json';
if (!runId || !/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId)) {
  throw new Error('Usage: node scripts/fish-assemble-run.mjs --run <run-id> [--selection <relative-json>]');
}

const projectRoot = process.cwd();
const runDir = path.join(projectRoot, 'logs', 'runs', runId);
const voiceDir = path.join(runDir, 'fish-voice');
const selectionPath = path.resolve(voiceDir, selectionArg);
if (!(selectionPath === voiceDir || selectionPath.startsWith(`${voiceDir}${path.sep}`))) {
  throw new Error('Refusing Fish selection outside the run fish-voice directory');
}
const selectionDir = path.dirname(selectionPath);
const selection = JSON.parse(fs.readFileSync(selectionPath, 'utf8'));
if (selection.runId !== runId) throw new Error(`selection runId mismatch: ${selection.runId}`);
if (!Array.isArray(selection.segments) || selection.segments.length === 0) throw new Error('selection has no segments');

const allowedAudioRoot = path.resolve(projectRoot, 'assets', 'audio');
const resolveAudioPath = (relativePath) => {
  const absolutePath = path.resolve(projectRoot, relativePath);
  if (!(absolutePath === allowedAudioRoot || absolutePath.startsWith(`${allowedAudioRoot}${path.sep}`))) {
    throw new Error(`Refusing audio path outside assets/audio: ${relativePath}`);
  }
  return absolutePath;
};

const run = (command, commandArgs, options = {}) => {
  const result = spawnSync(command, commandArgs, {cwd: projectRoot, encoding: 'utf8', ...options});
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '');
    process.stderr.write(result.stderr ?? '');
    throw new Error(`${command} failed with status ${result.status}`);
  }
  return result.stdout?.trim() ?? '';
};

const probeDuration = (filePath) => Number(run('ffprobe', [
  '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath,
]));
const sha256 = (filePath) => crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
const concatQuote = (filePath) => `file '${filePath.replaceAll("'", "'\\''")}'`;

const workDir = path.join(selectionDir, 'assembly');
const normalizedDir = path.join(workDir, 'normalized');
const gapsDir = path.join(workDir, 'gaps');
fs.mkdirSync(normalizedDir, {recursive: true});
fs.mkdirSync(gapsDir, {recursive: true});

const concatEntries = [];
const timeline = [];
let cursor = 0;

for (const item of selection.segments) {
  if (!Number.isInteger(item.segment)) throw new Error('segment ids must be integers');
  const nn = String(item.segment).padStart(2, '0');
  const sourcePath = resolveAudioPath(item.source);
  if (!fs.existsSync(sourcePath)) throw new Error(`Missing selected audio: ${item.source}`);

  const normalizedPath = path.join(normalizedDir, `segment-${nn}.wav`);
  run('ffmpeg', [
    '-y', '-v', 'error', '-i', sourcePath,
    '-ac', '1', '-ar', '44100', '-c:a', 'pcm_s16le', normalizedPath,
  ]);
  const durationSeconds = probeDuration(normalizedPath);
  const from = cursor;
  const to = from + durationSeconds;
  const gapAfterSeconds = Number(item.gapAfterSeconds ?? 0);
  timeline.push({
    segment: item.segment,
    source: item.source,
    selectedSha256: sha256(sourcePath),
    fromSeconds: Number(from.toFixed(6)),
    toSeconds: Number(to.toFixed(6)),
    durationSeconds: Number(durationSeconds.toFixed(6)),
    gapAfterSeconds,
    ...(item.qcNote ? {qcNote: item.qcNote} : {}),
  });
  concatEntries.push(concatQuote(normalizedPath));
  cursor = to;

  if (gapAfterSeconds > 0) {
    const gapPath = path.join(gapsDir, `gap-${nn}.wav`);
    run('ffmpeg', [
      '-y', '-v', 'error', '-f', 'lavfi',
      '-i', 'anullsrc=channel_layout=mono:sample_rate=44100',
      '-t', String(gapAfterSeconds), '-c:a', 'pcm_s16le', gapPath,
    ]);
    concatEntries.push(concatQuote(gapPath));
    cursor += probeDuration(gapPath);
  }
}

const concatListPath = path.join(workDir, 'concat.txt');
fs.writeFileSync(concatListPath, `${concatEntries.join('\n')}\n`);

const preMasterPath = path.join(selectionDir, 'master-44100.wav');
run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', concatListPath, '-c:a', 'pcm_s16le', preMasterPath]);

const masterPath = path.join(selectionDir, 'master-final.wav');
const loudness = selection.targetLoudness ?? {};
const integratedLufs = Number(loudness.integratedLufs ?? -16.5);
const truePeakDb = Number(loudness.truePeakDb ?? -1.5);
const loudnessRangeLu = Number(loudness.loudnessRangeLu ?? 10);
run('ffmpeg', [
  '-y', '-v', 'error', '-i', preMasterPath,
  '-af', `loudnorm=I=${integratedLufs}:TP=${truePeakDb}:LRA=${loudnessRangeLu}`,
  '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', masterPath,
]);

const assetMasterPath = resolveAudioPath(selection.outputPath);
fs.mkdirSync(path.dirname(assetMasterPath), {recursive: true});
fs.copyFileSync(masterPath, assetMasterPath);

const durationSeconds = probeDuration(masterPath);
const metadata = {
  runId,
  assembledAt: new Date().toISOString(),
  selectionPath: path.relative(projectRoot, selectionPath),
  masterPath: path.relative(projectRoot, masterPath),
  assetMasterPath: path.relative(projectRoot, assetMasterPath),
  sampleRateHz: 48000,
  channels: 1,
  codec: 'pcm_s16le',
  durationSeconds: Number(durationSeconds.toFixed(6)),
  sha256: sha256(masterPath),
  cashCostUsd: 0,
  timeline,
};
fs.writeFileSync(path.join(selectionDir, 'master-metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(metadata, null, 2)}\n`);

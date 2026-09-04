#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const args = process.argv.slice(2);
const valueAfter = (flag) => {
  const index = args.indexOf(flag);
  return index === -1 ? null : args[index + 1];
};

const runId = valueAfter('--run');
const sourceArg = valueAfter('--source') ?? 'segments-source.json';
const shouldGenerate = args.includes('--generate');
const force = args.includes('--force');
const only = valueAfter('--only')
  ?.split(',')
  .map((value) => Number(value.trim()))
  .filter(Number.isInteger) ?? null;

if (!runId || !/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId)) {
  throw new Error('Usage: node scripts/fish-generate-run.mjs --run <run-id> [--source <relative-json>] [--generate] [--only 1,2] [--force]');
}

const projectRoot = process.cwd();
const runDir = path.join(projectRoot, 'logs', 'runs', runId);
const voiceDir = path.join(runDir, 'fish-voice');
const sourcePath = path.resolve(voiceDir, sourceArg);
if (!(sourcePath === voiceDir || sourcePath.startsWith(`${voiceDir}${path.sep}`))) {
  throw new Error('Refusing Fish segment source outside the run fish-voice directory');
}
const artifactDir = path.dirname(sourcePath);
const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
if (source.runId !== runId) throw new Error(`segments-source runId mismatch: ${source.runId}`);
if (!Array.isArray(source.segments) || source.segments.length === 0) throw new Error('segments-source has no segments');

const outputDir = path.resolve(projectRoot, source.outputDir);
const allowedAudioRoot = path.resolve(projectRoot, 'assets', 'audio');
if (!(outputDir === allowedAudioRoot || outputDir.startsWith(`${allowedAudioRoot}${path.sep}`))) {
  throw new Error('Refusing outputDir outside assets/audio');
}

fs.mkdirSync(artifactDir, {recursive: true});
if (shouldGenerate) fs.mkdirSync(outputDir, {recursive: true});

for (const item of source.segments) {
  if (!Number.isInteger(item.segment) || typeof item.text !== 'string' || item.text.length === 0) {
    throw new Error('Every segment needs an integer segment id and non-empty text');
  }
  if (only && !only.includes(item.segment)) continue;

  const nn = String(item.segment).padStart(2, '0');
  const metadataPath = path.join(artifactDir, `segment-${nn}.json`);
  const requestPath = path.join(artifactDir, `segment-${nn}-request.json`);
  const request = {
    text: item.text,
    ...(item.temperature ? {temperature: item.temperature} : {}),
    ...(item.top_p ? {top_p: item.top_p} : {}),
    ...(item.speed ? {prosody: {speed: item.speed, volume: 0, normalize_loudness: true}} : {}),
  };

  fs.writeFileSync(metadataPath, `${JSON.stringify(item, null, 2)}\n`);
  fs.writeFileSync(requestPath, `${JSON.stringify(request, null, 2)}\n`);

  if (!shouldGenerate) continue;

  const wavPath = path.join(outputDir, `segment-${nn}.wav`);
  if (fs.existsSync(wavPath) && !force) {
    process.stdout.write(`[segment ${nn}] cached; skipped\n`);
    continue;
  }

  process.stdout.write(`[segment ${nn}] generating with ${source.model ?? 'configured Fish model'}...\n`);
  const result = spawnSync('node', ['scripts/fish-tts-run.mjs', path.relative(projectRoot, requestPath), path.relative(projectRoot, wavPath)], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '');
    process.stderr.write(result.stderr ?? '');
    throw new Error(`Fish segment ${nn} failed`);
  }

  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wavPath], {encoding: 'utf8'});
  if (probe.status !== 0) throw new Error(`ffprobe failed for segment ${nn}`);
  process.stdout.write(`[segment ${nn}] done, duration=${probe.stdout.trim()}s\n`);
}

console.log(shouldGenerate ? 'FISH_SEGMENTS_DONE' : 'FISH_REQUESTS_PREPARED_NO_NETWORK');

#!/usr/bin/env node
// Batch-generate Fish TTS segments for 2026-08-17_dsh-agent-skills_v1.
// Reads fish-voice/segments-source.json, materializes per-segment metadata and
// request files, calls scripts/fish-tts-run.mjs per segment, and reports durations.

import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const projectRoot = process.cwd();
const runId = '2026-08-17_dsh-agent-skills_v1';
const runDir = path.join('logs/runs', runId);
const sourcePath = path.join(runDir, 'fish-voice/segments-source.json');
const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const outputDir = source.outputDir;
fs.mkdirSync(path.join(projectRoot, outputDir), {recursive: true});

const only = process.argv.includes('--only')
  ? process.argv[process.argv.indexOf('--only') + 1].split(',').map(Number)
  : null;

for (const item of source.segments) {
  if (only && !only.includes(item.segment)) continue;
  const nn = String(item.segment).padStart(2, '0');
  const metaPath = path.join(runDir, `fish-voice/segment-${nn}.json`);
  fs.writeFileSync(metaPath, `${JSON.stringify(item, null, 2)}\n`);

  const requestPath = path.join(runDir, `fish-voice/segment-${nn}-request.json`);
  const request = {
    text: item.text,
    ...(item.temperature ? {temperature: item.temperature} : {}),
    ...(item.speed ? {prosody: {speed: item.speed, volume: 0, normalize_loudness: true}} : {}),
  };
  fs.writeFileSync(requestPath, `${JSON.stringify(request, null, 2)}\n`);

  const wavPath = path.join(outputDir, `segment-${nn}.wav`);
  process.stdout.write(`[segment ${nn}] generating...\n`);
  const result = spawnSync('node', ['scripts/fish-tts-run.mjs', requestPath, wavPath], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    console.error(result.stdout, result.stderr);
    throw new Error(`segment ${nn} failed`);
  }
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(projectRoot, wavPath)], {encoding: 'utf8'});
  process.stdout.write(`[segment ${nn}] done, duration=${probe.stdout.trim()}s\n`);
}
console.log('ALL_SEGMENTS_DONE');

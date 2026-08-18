#!/usr/bin/env node

import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

const projectRoot = process.cwd();
const renderPath = 'remotion/singflow-let-it-be-v1/out/singflow-let-it-be-preview-v6-480p-qc.mp4';
const hookPath = 'assets/audio/singflow-let-it-be/fish-audio/hook-final-v6.wav';
const outroPath = 'assets/audio/singflow-let-it-be/fish-audio/outro-final-v6.wav';
const outroStartSeconds = 6058 / 30;

function run(command, args, binary = false) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    encoding: binary ? null : 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString('utf8') : result.stderr;
    throw new Error(`${command} failed: ${stderr || result.error?.message || 'unknown error'}`);
  }
  return result;
}

const absolute = (path) => resolve(projectRoot, path);

function extractMono(path, startSeconds, durationSeconds) {
  const args = ['-v', 'error'];
  if (startSeconds > 0) args.push('-ss', String(startSeconds));
  args.push('-t', String(durationSeconds), '-i', absolute(path), '-map', '0:a:0', '-ac', '1', '-ar', '1000', '-f', 'f32le', 'pipe:1');
  const bytes = run('ffmpeg', args, true).stdout;
  const samples = new Float32Array(bytes.length / 4);
  for (let index = 0; index < samples.length; index += 1) samples[index] = bytes.readFloatLE(index * 4);
  return samples;
}

function segmentCorrelation(referencePath, startSeconds, durationSeconds) {
  const rendered = extractMono(renderPath, startSeconds, durationSeconds);
  const reference = extractMono(referencePath, 0, durationSeconds);
  let best = {correlation: -1, lagSamples: 0, sampleCount: 0};
  for (let lag = -250; lag <= 250; lag += 1) {
    const renderedStart = Math.max(0, lag);
    const referenceStart = Math.max(0, -lag);
    const count = Math.min(rendered.length - renderedStart, reference.length - referenceStart);
    let dot = 0;
    let renderedPower = 0;
    let referencePower = 0;
    for (let index = 0; index < count; index += 1) {
      const a = rendered[renderedStart + index];
      const b = reference[referenceStart + index];
      dot += a * b;
      renderedPower += a * a;
      referencePower += b * b;
    }
    const correlation = dot / Math.sqrt(renderedPower * referencePower);
    if (correlation > best.correlation) best = {correlation, lagSamples: lag, sampleCount: count};
  }
  return {
    sampleRate: 1000,
    sampleCount: best.sampleCount,
    bestLagMilliseconds: best.lagSamples,
    correlation: Number(best.correlation.toFixed(6)),
  };
}

run('ffmpeg', ['-v', 'error', '-i', absolute(renderPath), '-f', 'null', '-']);
const probe = JSON.parse(run('ffprobe', [
  '-v', 'error', '-count_frames', '-show_entries',
  'format=duration,size:stream=index,codec_type,codec_name,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames,sample_rate,channels',
  '-of', 'json', absolute(renderPath),
]).stdout);

const hookCorrelation = segmentCorrelation(hookPath, 0, 16.352667);
const outroCorrelation = segmentCorrelation(outroPath, outroStartSeconds, 8.698792);
if (hookCorrelation.correlation < 0.75 || outroCorrelation.correlation < 0.75 || Math.abs(hookCorrelation.bestLagMilliseconds) > 100 || Math.abs(outroCorrelation.bestLagMilliseconds) > 100) {
  throw new Error(`Final render does not preserve the two Fish masters: ${JSON.stringify({hookCorrelation, outroCorrelation})}`);
}

console.log(JSON.stringify({
  renderPath,
  fullDecode: 'succeeded',
  probe,
  cloneAudioChecks: {
    method: 'Cosine correlation after FFmpeg mono 1 kHz extraction, searching ±250 ms for AAC delay',
    hookCorrelation,
    outroCorrelation,
  },
}, null, 2));

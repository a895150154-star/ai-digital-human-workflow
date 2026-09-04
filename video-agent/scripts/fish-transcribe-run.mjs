#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';

const args = process.argv.slice(2);
const valueAfter = (flag) => {
  const index = args.indexOf(flag);
  return index === -1 ? null : args[index + 1];
};

const projectRoot = process.cwd();

const segmentTimeoutMs = (durationSeconds, config) => {
  const duration = Number.isFinite(durationSeconds) ? Math.max(0, durationSeconds) : 0;
  return Math.max(
    Number(config.segmentTimeoutMsMin),
    Math.ceil(duration * Number(config.segmentTimeoutMsPerAudioSecond)) + 30_000
  );
};

const killChild = (child) => {
  if (!child?.pid) return;
  try {
    child.kill('SIGKILL');
  } catch {
    // already gone
  }
};

const runTimed = (command, commandArgs, {cwd, timeoutMs, heartbeatMs, label}) => new Promise((resolve) => {
  const child = spawn(command, commandArgs, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  let timedOut = false;
  const started = Date.now();
  const heartbeat = setInterval(() => {
    const elapsed = Math.round((Date.now() - started) / 1000);
    const limit = Math.round(timeoutMs / 1000);
    process.stdout.write(`[${label}] still running (${elapsed}s / timeout ${limit}s)\n`);
  }, heartbeatMs);
  const timer = setTimeout(() => {
    timedOut = true;
    killChild(child);
  }, timeoutMs);
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  const finish = (code, signal) => {
    clearTimeout(timer);
    clearInterval(heartbeat);
    resolve({
      code,
      signal,
      stdout,
      stderr,
      timedOut,
      elapsedMs: Date.now() - started,
    });
  };
  child.on('error', (error) => {
    clearTimeout(timer);
    clearInterval(heartbeat);
    resolve({
      code: null,
      signal: null,
      stdout,
      stderr: `${stderr}${error.message}`,
      timedOut: false,
      elapsedMs: Date.now() - started,
      error,
    });
  });
  child.on('close', finish);
});

const probeDurationSeconds = (inputPath) => {
  const result = spawnSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    inputPath,
  ], {encoding: 'utf8'});
  const duration = Number.parseFloat(String(result.stdout ?? '').trim());
  return Number.isFinite(duration) && duration > 0 ? duration : 30;
};

const clearPartialOutputs = (outputBase) => {
  for (const ext of ['.json', '.txt']) {
    const filePath = `${outputBase}${ext}`;
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
};

const loadWhisperConfig = () => {
  const services = JSON.parse(fs.readFileSync(path.join(projectRoot, 'config', 'services.json'), 'utf8'));
  const config = services.localWhisper;
  if (!config || config.allowSilentHang !== false) {
    throw new Error('config/services.json#localWhisper must forbid silent hangs');
  }
  const minTimeout = Number(config.segmentTimeoutMsMin);
  const perSecond = Number(config.segmentTimeoutMsPerAudioSecond);
  const maxRetries = Number(config.maxRetries);
  const heartbeatMs = Number(config.heartbeatMs);
  if (!Number.isInteger(minTimeout) || minTimeout < 60_000) {
    throw new Error('localWhisper.segmentTimeoutMsMin must be an integer of at least 60000');
  }
  if (!Number.isInteger(perSecond) || perSecond < 1000) {
    throw new Error('localWhisper.segmentTimeoutMsPerAudioSecond must be an integer of at least 1000');
  }
  if (!Number.isInteger(maxRetries) || maxRetries < 1) {
    throw new Error('localWhisper.maxRetries must be an integer of at least 1');
  }
  if (!Number.isInteger(heartbeatMs) || heartbeatMs < 5000) {
    throw new Error('localWhisper.heartbeatMs must be an integer of at least 5000');
  }
  if (config.unattendedContinue !== true) {
    throw new Error('localWhisper.unattendedContinue must stay true');
  }
  if (config.onExhaustedRetries !== 'duration-weighted-script-fallback') {
    throw new Error('localWhisper.onExhaustedRetries must be duration-weighted-script-fallback');
  }
  const skipAfter = Number(config.consecutiveExhaustedBeforeSkipRemaining);
  if (!Number.isInteger(skipAfter) || skipAfter < 1) {
    throw new Error('localWhisper.consecutiveExhaustedBeforeSkipRemaining must be an integer of at least 1');
  }
  return config;
};

const formatTimestamp = (ms) => {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3_600_000);
  const minutes = Math.floor((clamped % 3_600_000) / 60_000);
  const seconds = Math.floor((clamped % 60_000) / 1000);
  const millis = clamped % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
};

const spokenText = (item) => {
  const raw = item?.displayText || item?.text || '';
  return String(raw).replace(/\[[^\]]+\]\s*/g, '').replace(/\s+/g, ' ').trim();
};

const tokenizeSpoken = (text) => {
  const units = String(text).match(/\p{Script=Han}|[A-Za-z0-9.]+|[^\s]/gu) ?? [];
  return units.length ? units : [String(text || '…')];
};

const writeDurationFallback = ({item, durationSeconds, outputBase, reason}) => {
  const text = spokenText(item);
  const units = tokenizeSpoken(text);
  const durationMs = Math.max(1, Math.round(Number(durationSeconds) * 1000));
  const weights = units.map((unit) => Math.max(1, [...unit].length));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = 0;
  const tokens = units.map((unit, index) => {
    const span = index === units.length - 1
      ? Math.max(1, durationMs - cursor)
      : Math.max(40, Math.round((durationMs * weights[index]) / total));
    const from = cursor;
    const to = Math.min(durationMs, cursor + span);
    cursor = to;
    return {
      text: unit,
      timestamps: {from: formatTimestamp(from), to: formatTimestamp(to)},
      offsets: {from, to},
      id: 0,
      p: 1,
      t_dtw: -1,
    };
  });
  if (tokens.length && tokens[tokens.length - 1].offsets.to !== durationMs) {
    tokens[tokens.length - 1].offsets.to = durationMs;
    tokens[tokens.length - 1].timestamps.to = formatTimestamp(durationMs);
  }
  const payload = {
    systeminfo: 'DURATION_WEIGHTED_SCRIPT_FALLBACK',
    fallback: {
      used: true,
      reason,
      source: 'segment-display-text-and-wav-duration',
    },
    result: {language: 'zh'},
    transcription: [{
      timestamps: {from: formatTimestamp(0), to: formatTimestamp(durationMs)},
      offsets: {from: 0, to: durationMs},
      text,
      tokens,
    }],
  };
  fs.writeFileSync(`${outputBase}.json`, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(`${outputBase}.txt`, `${text}\n`, 'utf8');
  return {text, tokenCount: tokens.length, durationMs};
};

const runSelfTest = async () => {
  const config = {
    segmentTimeoutMsMin: 180000,
    segmentTimeoutMsPerAudioSecond: 8000,
  };
  const shortTimeout = segmentTimeoutMs(10, config);
  if (shortTimeout !== 180000) throw new Error(`expected 180000 ms floor, got ${shortTimeout}`);
  const longTimeout = segmentTimeoutMs(60, config);
  if (longTimeout !== 510000) throw new Error(`expected 510000 ms for 60s audio, got ${longTimeout}`);

  const hung = await runTimed(process.execPath, ['-e', 'setTimeout(() => {}, 10000)'], {
    cwd: projectRoot,
    timeoutMs: 400,
    heartbeatMs: 10_000,
    label: 'self-test-hang',
  });
  if (!hung.timedOut) throw new Error('expected timeout kill for hung child');

  const ok = await runTimed(process.execPath, ['-e', 'process.stdout.write("ok\\n")'], {
    cwd: projectRoot,
    timeoutMs: 5000,
    heartbeatMs: 10_000,
    label: 'self-test-ok',
  });
  if (ok.timedOut || ok.code !== 0 || !ok.stdout.includes('ok')) {
    throw new Error('expected a short child process to finish');
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fish-transcribe-fallback-'));
  const outputBase = path.join(tmpDir, 'segment-01');
  const fallback = writeDurationFallback({
    item: {displayText: 'OpenAI 采购 Mac。'},
    durationSeconds: 2,
    outputBase,
    reason: 'self-test',
  });
  const written = JSON.parse(fs.readFileSync(`${outputBase}.json`, 'utf8'));
  const lastTo = written.transcription[0].tokens.at(-1).offsets.to;
  if (fallback.durationMs !== 2000 || lastTo !== 2000 || written.fallback?.used !== true) {
    throw new Error('expected duration-weighted fallback to cover the full audio');
  }
  fs.rmSync(tmpDir, {recursive: true, force: true});
  process.stdout.write('FISH_TRANSCRIBE_SELF_TEST_OK\n');
};

const transcribeSegments = async () => {
  const runId = valueAfter('--run');
  const sourceArg = valueAfter('--source') ?? 'segments-source.json';
  const force = args.includes('--force');
  const only = valueAfter('--only')
    ?.split(',')
    .map((value) => Number(value.trim()))
    .filter(Number.isInteger) ?? null;
  if (!runId || !/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId)) {
    throw new Error('Usage: node scripts/fish-transcribe-run.mjs --run <run-id> [--source <relative-json>] [--only 1,2] [--force]');
  }

  const config = loadWhisperConfig();
  const voiceDir = path.join(projectRoot, 'logs', 'runs', runId, 'fish-voice');
  const sourcePath = path.resolve(voiceDir, sourceArg);
  if (!(sourcePath === voiceDir || sourcePath.startsWith(`${voiceDir}${path.sep}`))) {
    throw new Error('Refusing Fish segment source outside the run fish-voice directory');
  }

  const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  if (source.runId !== runId || !Array.isArray(source.segments) || source.segments.length === 0) {
    throw new Error('Fish segment source identity or segments are invalid');
  }

  const binaryCandidates = [
    process.env.WHISPER_CPP_PATH,
    '/opt/homebrew/opt/whisper-cpp/bin/whisper-cli',
    '/opt/homebrew/bin/whisper-cli',
    '/usr/local/bin/whisper-cli',
  ].filter(Boolean);
  const whisper = binaryCandidates.find((candidate) => fs.existsSync(candidate));
  const modelCandidates = [
    process.env.WHISPER_CPP_MODEL,
    path.join(os.homedir(), '.cache', 'hyperframes', 'whisper', 'models', 'ggml-small.bin'),
  ].filter(Boolean);
  const model = modelCandidates.find((candidate) => fs.existsSync(candidate));
  const whisperReady = Boolean(whisper && model);
  if (!whisperReady) {
    process.stderr.write('Whisper binary or model missing; using duration-weighted script fallback for all segments\n');
  }

  const audioDir = path.resolve(projectRoot, source.outputDir);
  const allowedAudioRoot = path.resolve(projectRoot, 'assets', 'audio');
  if (!(audioDir === allowedAudioRoot || audioDir.startsWith(`${allowedAudioRoot}${path.sep}`))) {
    throw new Error('Refusing Fish audio input outside assets/audio');
  }

  const qcDir = path.join(path.dirname(sourcePath), 'qc');
  fs.mkdirSync(qcDir, {recursive: true});
  const maxAttempts = Number(config.maxRetries) + 1;
  const skipAfter = Number(config.consecutiveExhaustedBeforeSkipRemaining);
  const fallbackSegments = [];
  const whisperSegments = [];
  let consecutiveExhausted = whisperReady ? 0 : skipAfter;
  let skipRemainingAsr = !whisperReady;

  const applyFallback = (item, nn, durationSeconds, outputBase, reason) => {
    clearPartialOutputs(outputBase);
    const fallback = writeDurationFallback({item, durationSeconds, outputBase, reason});
    fallbackSegments.push({segment: item.segment, reason});
    consecutiveExhausted += 1;
    if (consecutiveExhausted >= skipAfter) skipRemainingAsr = true;
    process.stdout.write(`[segment ${nn}] fallback ${reason}; ${fallback.tokenCount} tokens over ${fallback.durationMs}ms; continuing\n`);
  };

  for (const item of source.segments) {
    if (only && !only.includes(item.segment)) continue;
    const nn = String(item.segment).padStart(2, '0');
    const inputPath = path.join(audioDir, `segment-${nn}.wav`);
    const outputBase = path.join(qcDir, `segment-${nn}`);
    const jsonPath = `${outputBase}.json`;
    const textPath = `${outputBase}.txt`;
    if (!fs.existsSync(inputPath)) throw new Error(`Missing Fish audio segment: ${inputPath}`);
    if (fs.existsSync(jsonPath) && fs.existsSync(textPath) && !force) {
      process.stdout.write(`[segment ${nn}] transcript cached; skipped\n`);
      continue;
    }

    const durationSeconds = probeDurationSeconds(inputPath);
    if (skipRemainingAsr) {
      applyFallback(item, nn, durationSeconds, outputBase, whisperReady ? 'whisper-unavailable-unattended' : 'whisper-missing');
      continue;
    }

    const timeoutMs = segmentTimeoutMs(durationSeconds, config);
    let lastError = null;
    let succeeded = false;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      clearPartialOutputs(outputBase);
      process.stdout.write(
        `[segment ${nn}] transcribing (${durationSeconds.toFixed(1)}s audio, timeout ${Math.round(timeoutMs / 1000)}s, attempt ${attempt}/${maxAttempts})\n`
      );
      const result = await runTimed(whisper, [
        '--model', model,
        '--language', 'zh',
        '--no-gpu',
        '--output-json-full',
        '--output-file', outputBase,
        '--suppress-nst',
        inputPath,
      ], {
        cwd: projectRoot,
        timeoutMs,
        heartbeatMs: Number(config.heartbeatMs),
        label: `segment ${nn}`,
      });

      if (result.timedOut) {
        lastError = `timed-out-after-${Math.round(result.elapsedMs / 1000)}s`;
        process.stderr.write(`[segment ${nn}] ${lastError}; killing and ${attempt < maxAttempts ? 'retrying once' : 'falling back'}\n`);
        clearPartialOutputs(outputBase);
        continue;
      }
      if (result.error || result.code !== 0 || !fs.existsSync(jsonPath)) {
        if (result.stderr) process.stderr.write(result.stderr);
        lastError = 'whisper-failed';
        clearPartialOutputs(outputBase);
        continue;
      }

      const transcript = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      const text = (transcript.transcription ?? []).map((entry) => entry.text ?? '').join('').trim();
      fs.writeFileSync(textPath, `${text}\n`, 'utf8');
      process.stdout.write(`[segment ${nn}] ${text}\n`);
      whisperSegments.push(item.segment);
      consecutiveExhausted = 0;
      succeeded = true;
      break;
    }

    if (!succeeded) {
      applyFallback(item, nn, durationSeconds, outputBase, lastError ?? 'whisper-failed');
    }
  }

  const statusPath = path.join(qcDir, 'transcribe-status.json');
  fs.writeFileSync(`${statusPath}`, `${JSON.stringify({
    status: fallbackSegments.length ? 'completed-with-fallback' : 'completed',
    unattendedContinue: true,
    whisperSegments,
    fallbackSegments,
  }, null, 2)}\n`, 'utf8');
  const fallbackIds = fallbackSegments.map((entry) => String(entry.segment).padStart(2, '0')).join(',') || 'none';
  console.log(`FISH_TRANSCRIBE_FALLBACK_SEGMENTS=${fallbackIds}`);
  console.log('FISH_SEGMENT_TRANSCRIPTS_DONE');
};

if (args.includes('--self-test')) {
  await runSelfTest();
} else {
  await transcribeSegments();
}

#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const runIndex = process.argv.indexOf('--run');
const runId = runIndex >= 0 ? process.argv[runIndex + 1] : null;
if (!runId) throw new Error('Usage: node scripts/align-captions-whisper.mjs --run <run-id>');

const runDir = path.join(projectRoot, 'logs', 'runs', runId);
const remotionCaptions = path.join(projectRoot, 'remotion', runId, 'src', 'captions.json');
const source = JSON.parse(fs.readFileSync(path.join(runDir, 'fish-voice', 'segments-source.json'), 'utf8'));
const metadata = JSON.parse(fs.readFileSync(path.join(runDir, 'fish-voice', 'master-metadata.json'), 'utf8'));

const hanOnly = (text) => [...String(text)].filter((char) => /\p{Script=Han}/u.test(char)).join('');

const toDisplay = (text) => String(text)
  .replace(/\[[^\]]+\]\s*/g, '')
  .replace(/艾特\s*Agents\s*点\s*M\s*D/gi, '@AGENTS.md')
  .replace(/Agents\s*点\s*M\s*D/gi, 'AGENTS.md')
  .replace(/Claude\s*点\s*M\s*D/gi, 'CLAUDE.md')
  .replace(/点\s*Agents\s*斜杠\s*Skills/gi, '.agents/skills')
  .replace(/\s+/g, ' ')
  .trim();

const splitCaptionText = (text) => {
  const sentences = text.match(/[^。！？；]+[。！？；]?/g) ?? [text];
  const chunks = [];
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    if ([...trimmed].length <= 24) {
      chunks.push(trimmed);
      continue;
    }
    const clauses = trimmed.match(/[^，：]+[，：]?/g) ?? [trimmed];
    let current = '';
    for (const clause of clauses) {
      const next = `${current}${clause}`;
      if (current && [...next].length > 26) {
        chunks.push(current.trim());
        current = clause;
      } else {
        current = next;
      }
    }
    if (current.trim()) chunks.push(current.trim());
  }
  const normalized = [];
  for (const chunk of chunks.filter(Boolean)) {
    const leadingClose = chunk.match(/^([”’」』】）》]+)(.*)$/);
    if (leadingClose && normalized.length) {
      normalized[normalized.length - 1] += leadingClose[1];
      if (leadingClose[2].trim()) normalized.push(leadingClose[2].trim());
    } else {
      normalized.push(chunk);
    }
  }
  return normalized;
};

const loadTokens = (segmentNumber, offsetSeconds) => {
  const nn = String(segmentNumber).padStart(2, '0');
  const qc = JSON.parse(fs.readFileSync(path.join(runDir, 'fish-voice', 'qc', `segment-${nn}.json`), 'utf8'));
  const tokens = [];
  for (const utterance of qc.transcription ?? []) {
    for (const token of utterance.tokens ?? []) {
      const text = String(token.text ?? '');
      if (!text || text.startsWith('[')) continue;
      const from = offsetSeconds + Number(token.offsets.from) / 1000;
      const to = offsetSeconds + Number(token.offsets.to) / 1000;
      if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) continue;
      tokens.push({text, from, to, han: hanOnly(text)});
    }
  }
  return tokens;
};

const alignSegment = (chunks, tokens, fromSeconds, toSeconds) => {
  const stream = [];
  for (const token of tokens) {
    if (token.han) {
      for (const ch of token.han) stream.push({ch, from: token.from, to: token.to});
    }
  }
  let cursor = 0;
  const aligned = chunks.map((text, index) => {
    const needed = hanOnly(text);
    let start = null;
    let end = null;
    let matched = 0;
    for (const ch of needed) {
      let found = -1;
      const limit = Math.min(stream.length, cursor + 10);
      for (let i = cursor; i < limit; i += 1) {
        if (stream[i].ch === ch) {
          found = i;
          break;
        }
      }
      if (found < 0) continue;
      if (start == null) start = stream[found].from;
      end = stream[found].to;
      cursor = found + 1;
      matched += 1;
    }
    return {text, start, end, matched, needed: needed.length, index};
  });

  const fallbackWeight = (text) => Math.max(1, hanOnly(text).length + (text.match(/[A-Za-z0-9.]/g) ?? []).length * 0.45);
  const firstSpeech = tokens[0]?.from ?? fromSeconds;
  const lastSpeech = tokens.at(-1)?.to ?? toSeconds;
  let usedFallback = false;
  if (aligned.some((row) => row.start == null || row.end == null || row.needed > 0 && row.matched / row.needed < 0.45)) {
    usedFallback = true;
    const weights = chunks.map(fallbackWeight);
    const total = weights.reduce((sum, value) => sum + value, 0);
    let t = firstSpeech;
    aligned.forEach((row, index) => {
      const end = index === aligned.length - 1 ? lastSpeech : t + (lastSpeech - firstSpeech) * weights[index] / total;
      row.start = t;
      row.end = end;
      t = end;
    });
  } else {
    for (let i = 0; i < aligned.length; i += 1) {
      if (aligned[i].start == null) aligned[i].start = i === 0 ? firstSpeech : aligned[i - 1].end;
      if (aligned[i].end == null) aligned[i].end = i === aligned.length - 1 ? lastSpeech : aligned[i + 1].start ?? lastSpeech;
    }
  }

  aligned[0].start = Math.max(fromSeconds, Math.min(aligned[0].start, firstSpeech + 0.12));
  aligned[aligned.length - 1].end = Math.min(toSeconds, Math.max(aligned[aligned.length - 1].end, lastSpeech));
  for (let i = 1; i < aligned.length; i += 1) {
    if (aligned[i].start < aligned[i - 1].end) {
      const mid = (aligned[i].start + aligned[i - 1].end) / 2;
      aligned[i - 1].end = mid;
      aligned[i].start = mid;
    }
    if (aligned[i].end <= aligned[i].start) aligned[i].end = Math.min(toSeconds, aligned[i].start + 0.35);
  }
  aligned[aligned.length - 1].end = Math.max(aligned[aligned.length - 1].end, aligned[aligned.length - 1].start + 0.35);
  aligned[aligned.length - 1].end = Math.min(toSeconds, aligned[aligned.length - 1].end);
  return {aligned, usedFallback};
};

const captions = [];
const reports = [];
for (const item of source.segments) {
  const timing = metadata.timeline.find((row) => row.segment === item.segment);
  if (!timing) throw new Error(`Missing master timing for segment ${item.segment}`);
  // Keep pronunciation-only TTS spellings (for example “五点一” or spaced
  // letter names) out of the on-screen captions when a locked display string
  // is available. Whisper tokens still own the timing.
  const chunks = splitCaptionText(toDisplay(item.displayText ?? item.text));
  const tokens = loadTokens(item.segment, timing.fromSeconds);
  const {aligned, usedFallback} = alignSegment(chunks, tokens, timing.fromSeconds, timing.toSeconds);
  for (const row of aligned) {
    captions.push({
      id: `cap-${String(captions.length + 1).padStart(3, '0')}`,
      segment: item.segment,
      startSeconds: Number(row.start.toFixed(6)),
      endSeconds: Number(row.end.toFixed(6)),
      text: row.text,
    });
  }
  reports.push({
    segment: item.segment,
    chunks: chunks.length,
    tokens: tokens.length,
    usedFallback,
    first: aligned[0],
    last: aligned.at(-1),
  });
}

const hash = (filePath) => crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
const payload = {
  schemaVersion: 1,
  runId,
  durationSeconds: metadata.durationSeconds,
  timingSource: 'whisper-small-cpu-tokens-on-fish-segments',
  masterPath: metadata.assetMasterPath,
  masterSha256: metadata.sha256,
  scriptPath: `logs/runs/${runId}/script.md`,
  scriptSha256: hash(path.join(runDir, 'script.md')),
  captionCount: captions.length,
  captions,
};

const writeJson = (filePath, value) => {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
};
writeJson(path.join(runDir, 'captions.json'), payload);
writeJson(remotionCaptions, payload);

const srtTime = (seconds) => {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const rem = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rem).padStart(3, '0')}`;
};
fs.writeFileSync(path.join(runDir, 'subtitles.srt'), captions.map((cue, index) => `${index + 1}\n${srtTime(cue.startSeconds)} --> ${srtTime(cue.endSeconds)}\n${cue.text}\n`).join('\n'));
fs.writeFileSync(path.join(runDir, 'subtitles.md'), `# 字幕\n\n- 母带：\`${metadata.assetMasterPath}\`\n- 实测时长：${metadata.durationSeconds.toFixed(3)} 秒\n- 字幕数量：${captions.length}\n- 时间来源：各段 Fish 实测边界 + 本地 Whisper small 词级时间；文字按锁定口播还原标准文件名拼写。\n- 不再按段内字数均分，避免字幕拖在下一句上。\n\n| 起点 | 终点 | 字幕 |\n|---:|---:|---|\n${captions.map((cue) => `| ${cue.startSeconds.toFixed(3)} | ${cue.endSeconds.toFixed(3)} | ${cue.text} |`).join('\n')}\n`);

console.log(JSON.stringify({
  runId,
  captionCount: captions.length,
  durationSeconds: metadata.durationSeconds,
  reports: reports.map((row) => ({
    segment: row.segment,
    chunks: row.chunks,
    tokens: row.tokens,
    usedFallback: row.usedFallback,
    first: `${row.first.start.toFixed(3)} ${row.first.text}`,
    last: `${row.last.end.toFixed(3)} ${row.last.text}`,
  })),
}, null, 2));

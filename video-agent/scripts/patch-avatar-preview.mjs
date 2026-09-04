#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);

function valueFor(name, fallback = null) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

function valuesFor(name) {
  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1]) values.push(args[index + 1]);
  }
  return values;
}

function has(name) {
  return args.includes(name);
}

function die(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { encoding: "utf8", ...options });
  if (result.error) die(result.error.message);
  if (result.status !== 0) die(result.stderr?.trim() || result.stdout?.trim() || `${command} failed`);
  return result.stdout;
}

function probeMedia(mediaPath) {
  const raw = run("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-show_entries", "stream=codec_type,nb_frames,avg_frame_rate,r_frame_rate",
    "-of", "json",
    mediaPath
  ]);
  const data = JSON.parse(raw);
  const video = (data.streams || []).find((stream) => stream.codec_type === "video");
  if (!video) die(`no video stream: ${relative(projectRoot, mediaPath)}`);
  const rateText = video.avg_frame_rate && video.avg_frame_rate !== "0/0" ? video.avg_frame_rate : video.r_frame_rate;
  const [numerator, denominator] = String(rateText || "30/1").split("/").map(Number);
  const fps = denominator ? numerator / denominator : 30;
  const duration = Number(data.format?.duration);
  const frames = Number(video.nb_frames);
  return {
    duration,
    fps,
    frames: Number.isFinite(frames) && frames > 0 ? frames : Math.round(duration * fps)
  };
}

function toFrame(seconds, fps) {
  return Math.round(Number(seconds) * fps);
}

function parseRange(text) {
  const match = String(text).match(/^(-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)(?::([A-Za-z0-9._-]+))?$/);
  if (!match) die(`invalid --range ${text}; use start-end[:id] in seconds`);
  const startSeconds = Number(match[1]);
  const endSeconds = Number(match[2]);
  if (!(endSeconds > startSeconds)) die(`invalid --range ${text}; end must be greater than start`);
  return { id: match[3] || `range-${startSeconds}-${endSeconds}`, startSeconds, endSeconds };
}

function loadSegmentRanges(runId) {
  const segmentsPath = join(projectRoot, "logs", "runs", runId, "digital-human-segments.json");
  if (!existsSync(segmentsPath)) die(`missing ${relative(projectRoot, segmentsPath)}`);
  const plan = JSON.parse(readFileSync(segmentsPath, "utf8"));
  return (plan.segments || [])
    .filter((segment) => Number(segment.endSeconds) > Number(segment.startSeconds))
    .map((segment) => ({
      id: segment.id,
      startSeconds: Number(segment.startSeconds),
      endSeconds: Number(segment.endSeconds)
    }));
}

function mergePieces(ranges, durationSeconds, fps) {
  const sorted = [...ranges].sort((left, right) => left.startSeconds - right.startSeconds);
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index].startSeconds < sorted[index - 1].endSeconds - 0.001) {
      die(`overlapping avatar ranges: ${sorted[index - 1].id} and ${sorted[index].id}`);
    }
  }
  const pieces = [];
  let cursor = 0;
  for (const range of sorted) {
    if (range.startSeconds > cursor + 1 / fps) {
      pieces.push({ type: "keep", startSeconds: cursor, endSeconds: range.startSeconds });
    }
    pieces.push({ type: "patch", ...range });
    cursor = range.endSeconds;
  }
  if (cursor < durationSeconds - 1 / fps) {
    pieces.push({ type: "keep", startSeconds: cursor, endSeconds: durationSeconds });
  }
  return pieces;
}

const runId = valueFor("--run");
const projectArg = valueFor("--project");
const composition = valueFor("--composition");
const baseArg = valueFor("--base");
const outputArg = valueFor("--output");
const profileArg = valueFor("--profile", "final-delivery");

if (!runId || !projectArg || !composition || !baseArg || !outputArg) {
  die("use: npm run render:patch -- --run <run-id> --project remotion/<run-id> --composition <id> --base <approved-1080.mp4> --output <patched.mp4> [--range start-end:id]");
}

const projectPath = resolve(projectRoot, projectArg);
if (!projectPath.startsWith(`${resolve(projectRoot, "remotion")}${sep}`) && projectPath !== resolve(projectRoot, "remotion")) {
  die("--project must be inside video-agent/remotion/");
}

const basePath = isAbsolute(baseArg) ? baseArg : resolve(projectRoot, baseArg);
const outputPath = isAbsolute(outputArg) ? outputArg : resolve(projectRoot, outputArg);
if (!existsSync(basePath)) die(`base preview not found: ${relative(projectRoot, basePath)}`);
if (existsSync(outputPath)) die(`refusing to overwrite ${relative(projectRoot, outputPath)}`);
if (!outputPath.startsWith(`${projectRoot}${sep}`)) die("--output must stay inside video-agent/");

const extraRanges = valuesFor("--range").map(parseRange);
const ranges = [...loadSegmentRanges(runId), ...extraRanges];
if (ranges.length === 0) die("no avatar ranges to patch");

const baseInfo = probeMedia(basePath);
const fps = 30;
if (Math.abs(baseInfo.fps - fps) > 0.01) die(`base preview must be 30fps, got ${baseInfo.fps}`);

const pieces = mergePieces(ranges, baseInfo.duration, fps);
const patchPieces = pieces.filter((piece) => piece.type === "patch");
const patchDir = join(projectRoot, "logs", "previews", runId, "patches");
mkdirSync(patchDir, { recursive: true });
mkdirSync(dirname(outputPath), { recursive: true });

console.log(`patch ${patchPieces.length} avatar ranges into ${relative(projectRoot, basePath)}`);
if (has("--print-only")) {
  for (const piece of patchPieces) {
    const startFrame = toFrame(piece.startSeconds, fps);
    const endFrame = Math.max(startFrame, toFrame(piece.endSeconds, fps) - 1);
    console.log(`${piece.id} ${piece.startSeconds}-${piece.endSeconds}s frames=${startFrame}-${endFrame}`);
  }
  process.exit(0);
}

const patchPaths = [];
for (const piece of patchPieces) {
  const startFrame = toFrame(piece.startSeconds, fps);
  const endFrame = Math.max(startFrame, toFrame(piece.endSeconds, fps) - 1);
  const patchPath = join(patchDir, `${piece.id}.mp4`);
  if (existsSync(patchPath)) {
    console.log(`reuse ${relative(projectRoot, patchPath)}`);
  } else {
    console.log(`render ${piece.id} frames=${startFrame}-${endFrame}`);
    const result = spawnSync(process.execPath, [
      join(projectRoot, "scripts", "render-remotion-profile.mjs"),
      "--project", relative(projectRoot, projectPath),
      "--composition", composition,
      "--profile", profileArg,
      "--frames", `${startFrame}-${endFrame}`,
      "--output", relative(projectRoot, patchPath)
    ], { cwd: projectRoot, stdio: "inherit" });
    if (result.error) die(result.error.message);
    if (result.status !== 0) die(`render failed for ${piece.id}`);
  }
  const patchInfo = probeMedia(patchPath);
  const expectedFrames = endFrame - startFrame + 1;
  if (Math.abs(patchInfo.frames - expectedFrames) > 1) {
    die(`${piece.id} rendered ${patchInfo.frames} frames, expected ${expectedFrames}`);
  }
  patchPaths.push(patchPath);
}

const ffmpegArgs = ["-y", "-hide_banner", "-loglevel", "error", "-i", basePath];
for (const patchPath of patchPaths) ffmpegArgs.push("-i", patchPath);

const filters = [];
const concatLabels = [];
let patchIndex = 0;
pieces.forEach((piece, index) => {
  const label = `v${index}`;
  if (piece.type === "keep") {
    const startFrame = toFrame(piece.startSeconds, fps);
    const endFrame = toFrame(piece.endSeconds, fps);
    filters.push(`[0:v]trim=start_frame=${startFrame}:end_frame=${endFrame},setpts=PTS-STARTPTS[${label}]`);
  } else {
    filters.push(`[${patchIndex + 1}:v]setpts=PTS-STARTPTS[${label}]`);
    patchIndex += 1;
  }
  concatLabels.push(`[${label}]`);
});
filters.push(`${concatLabels.join("")}concat=n=${pieces.length}:v=1:a=0[v]`);

ffmpegArgs.push(
  "-filter_complex",
  filters.join(";"),
  "-map",
  "[v]",
  "-map",
  "0:a",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-crf",
  "18",
  "-preset",
  "veryfast",
  "-r",
  "30",
  "-c:a",
  "copy",
  "-shortest",
  "-movflags",
  "+faststart",
  outputPath
);

console.log(`stitch ${pieces.length} pieces -> ${relative(projectRoot, outputPath)}`);
run("ffmpeg", ffmpegArgs);
const outputInfo = probeMedia(outputPath);
console.log(`patched ${relative(projectRoot, outputPath)} duration=${outputInfo.duration.toFixed(3)}s frames=${outputInfo.frames}`);
writeFileSync(join(patchDir, "patch-manifest.json"), `${JSON.stringify({
  runId,
  base: relative(projectRoot, basePath),
  output: relative(projectRoot, outputPath),
  ranges: patchPieces,
  pieces
}, null, 2)}\n`);

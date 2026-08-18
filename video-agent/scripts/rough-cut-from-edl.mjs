#!/usr/bin/env node

import { existsSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadAndValidateEditPlan } from "./edit-plan-lib.mjs";

const cliProjectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function projectPath(projectRoot, value) {
  return isAbsolute(value) ? resolve(value) : resolve(projectRoot, value);
}

function requireInsideProject(projectRoot, path, label) {
  if (path !== projectRoot && !path.startsWith(`${projectRoot}${sep}`)) {
    throw new Error(`${label} must be inside ${projectRoot}`);
  }
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", ...options });
  if (result.error) throw new Error(`${command} unavailable: ${result.error.message}`);
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `${command} failed with status ${result.status}`);
  return result.stdout || "";
}

export function runRoughCut({ projectRoot, planArg, outputArg }) {
  const root = resolve(projectRoot);
  if (!planArg || !outputArg) throw new Error("usage: npm run rough-cut -- <edit-plan.json> <new-output.mp4>");

  const planPath = projectPath(root, planArg);
  const outputPath = projectPath(root, outputArg);
  requireInsideProject(root, planPath, "edit plan");
  requireInsideProject(root, outputPath, "output");
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite existing output: ${outputPath}`);

  const { plan, keepIntervals, outputDurationSec } = loadAndValidateEditPlan(planPath);
  const sourcePath = projectPath(root, plan.source.path);
  requireInsideProject(root, sourcePath, "source");
  if (!existsSync(sourcePath)) throw new Error(`source not found: ${sourcePath}`);
  if (sourcePath === outputPath) throw new Error("output must not replace the source file");

  const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type:format=duration", "-of", "json", sourcePath]));
  const streamTypes = new Set((probe.streams || []).map((stream) => stream.codec_type));
  if (!streamTypes.has("video") || !streamTypes.has("audio")) throw new Error("source must contain both video and audio streams");
  const probedDuration = Number(probe.format?.duration || 0);
  if (Math.abs(probedDuration - Number(plan.source.durationSec)) > 0.1) {
    throw new Error(`source duration changed: plan=${plan.source.durationSec}s, file=${probedDuration.toFixed(3)}s`);
  }

  const fadeSec = Number(plan.settings.audioFadeMs) / 1000;
  const filters = [];
  const concatInputs = [];
  keepIntervals.forEach((interval, index) => {
    const start = Number(interval.sourceStartSec).toFixed(6);
    const end = Number(interval.sourceEndSec).toFixed(6);
    const duration = Number(interval.sourceEndSec) - Number(interval.sourceStartSec);
    const localFade = Math.min(fadeSec, duration / 2);
    const fadeOutStart = Math.max(0, duration - localFade);
    filters.push(`[0:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS[v${index}]`);
    filters.push(
      `[0:a]atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS,` +
        `afade=t=in:st=0:d=${localFade.toFixed(6)},` +
        `afade=t=out:st=${fadeOutStart.toFixed(6)}:d=${localFade.toFixed(6)}[a${index}]`
    );
    concatInputs.push(`[v${index}][a${index}]`);
  });
  filters.push(`${concatInputs.join("")}concat=n=${keepIntervals.length}:v=1:a=1[outv][outa]`);

  mkdirSync(dirname(outputPath), { recursive: true });
  const ffmpeg = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      sourcePath,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[outv]",
      "-map",
      "[outa]",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-n",
      outputPath
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
  );
  if (ffmpeg.error) throw new Error(`ffmpeg unavailable: ${ffmpeg.error.message}`);
  if (ffmpeg.status !== 0) throw new Error(ffmpeg.stderr?.trim() || "ffmpeg rough cut failed");

  const rendered = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "format=duration,size", "-of", "json", outputPath]));
  const actualDuration = Number(rendered.format?.duration || 0);
  if (!(actualDuration > 0)) throw new Error("rough cut output has zero duration");
  if (Math.abs(actualDuration - outputDurationSec) > 0.15) {
    throw new Error(`rough cut duration mismatch: expected ${outputDurationSec.toFixed(3)}s, got ${actualDuration.toFixed(3)}s`);
  }

  return {
    source: plan.source.path,
    output: outputArg,
    keepSegments: keepIntervals.length,
    expectedDurationSec: Number(outputDurationSec.toFixed(3)),
    actualDurationSec: Number(actualDuration.toFixed(3)),
    sourcePreserved: true
  };
}

const invokedAsCli = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedAsCli) {
  try {
    const result = runRoughCut({ projectRoot: cliProjectRoot, planArg: process.argv[2], outputArg: process.argv[3] });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}

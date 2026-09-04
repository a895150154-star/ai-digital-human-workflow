#!/usr/bin/env node

import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);

function flag(name) {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return null;
  const value = argv[index + 1];
  return value && !value.startsWith("--") ? value : true;
}

function replaceRunId(value, runId) {
  if (typeof value === "string") return value.replaceAll("YYYY-MM-DD_<topic-slug>_vN", runId).replaceAll("<run-id>", runId);
  if (Array.isArray(value)) return value.map((item) => replaceRunId(item, runId));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceRunId(item, runId)]));
  return value;
}

function readJson(relativePath, runId) {
  return replaceRunId(JSON.parse(readFileSync(join(projectRoot, relativePath), "utf8")), runId);
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function main() {
  const runId = flag("run");
  const goal = flag("goal");
  const sourceMode = flag("source-mode") || "digital-human-generated";
  const dryRun = flag("dry-run") === true;
  const project = JSON.parse(readFileSync(join(projectRoot, "config", "project.json"), "utf8"));
  const targetSeconds = Number(flag("target-seconds") || project.defaults?.durationSeconds || 120);
  const expectedUserProvidedCount = Number(flag("user-source-count") || 0);
  if (typeof runId !== "string" || !/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId)) throw new Error("--run must match YYYY-MM-DD_<topic-slug>_vN");
  if (typeof goal !== "string" || goal.trim().length === 0) throw new Error("--goal is required");
  if (!project.inputModes?.allowed?.includes(sourceMode)) throw new Error(`unsupported --source-mode ${sourceMode}`);
  if (!(targetSeconds > 0)) throw new Error("--target-seconds must be positive");
  if (!Number.isInteger(expectedUserProvidedCount) || expectedUserProvidedCount < 0) throw new Error("--user-source-count must be a non-negative integer");

  const runDirectory = join(projectRoot, "logs", "runs", runId);
  if (existsSync(runDirectory)) throw new Error(`run already exists: logs/runs/${runId}`);
  const now = new Date().toISOString();
  const jsonTemplates = [
    ["prompts/run-state.json", "state.json"],
    ["prompts/production-brief.json", "production-brief.json"],
    ["prompts/source-inventory.json", "source-inventory.json"],
    ["prompts/digital-human-segments.json", "digital-human-segments.json"],
    ["prompts/visual-assets.json", "visual-assets.json"],
    ["prompts/asset-manifest.json", "asset-manifest.json"],
    ["prompts/visual-direction.json", "visual-direction.json"],
    ["prompts/shotcraft-plan.json", "shotcraft-plan.json"],
    ["prompts/timeline-contract.json", "timeline-contract.json"]
  ];
  const markdownTemplates = [
    ["prompts/goal-analysis.md", "goal-analysis.md"],
    ["prompts/research.md", "research.md"],
    ["prompts/script.md", "script.md"],
    ["prompts/storyboard.md", "storyboard.md"],
    ["prompts/subtitles.md", "subtitles.md"],
    ["prompts/run-lessons.md", "lessons.md"],
    ["logs/run-log-template.md", "run-log.md"]
  ];
  if (dryRun) {
    console.log(JSON.stringify({runId, goal, sourceMode, targetSeconds, expectedUserProvidedCount, files: [...jsonTemplates, ...markdownTemplates].map(([, name]) => name)}, null, 2));
    return;
  }

  mkdirSync(runDirectory, {recursive: false});
  for (const [source, destination] of jsonTemplates) {
    const value = readJson(source, runId);
    if (destination === "state.json") {
      value.runId = runId;
      value.goal = goal;
      value.sourceMode = sourceMode;
      value.createdAt = now;
      value.updatedAt = now;
      value.duration.targetSeconds = targetSeconds;
      if (sourceMode === "recorded-talking-head") {
        value.branches.realFootageEdit.enabled = true;
        for (const stage of Object.values(value.branches.realFootageEdit.stages)) stage.status = "pending";
      }
    }
    if (destination === "production-brief.json") {
      value.runId = runId;
      value.createdAt = now;
      value.sourceRequest = goal;
    }
    if (destination === "source-inventory.json") {
      value.runId = runId;
      value.createdAt = now;
      value.updatedAt = now;
      value.sourceCapture.expectedUserProvidedCount = expectedUserProvidedCount;
      value.sourceCapture.complete = expectedUserProvidedCount === 0;
    }
    if ("runId" in value) value.runId = runId;
    writeJson(join(runDirectory, destination), value);
  }
  for (const [source, destination] of markdownTemplates) {
    const contents = readFileSync(join(projectRoot, source), "utf8")
      .replaceAll("YYYY-MM-DD_<topic-slug>_vN", runId)
      .replaceAll("<run-id>", runId);
    writeFileSync(join(runDirectory, destination), contents, "utf8");
  }
  console.log(`run created: logs/runs/${runId}`);
  if (expectedUserProvidedCount > 0) {
    console.log(`next: if the ${expectedUserProvidedCount} user attachment(s) are not already in assets/, re-read the user turn that provided them, freeze the originals to assets/, register them in source-inventory.json, then run npm run validate:run -- ${runId}`);
  } else {
    console.log(`next: no user-provided attachments expected; continue production, then run npm run validate:run -- ${runId}`);
  }
}

try {
  main();
} catch (error) {
  console.error(`create-run error: ${error.message}`);
  process.exitCode = 1;
}

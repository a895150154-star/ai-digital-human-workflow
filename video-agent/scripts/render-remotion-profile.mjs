#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);

function valueFor(name, fallback = null) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

function has(name) {
  return args.includes(name);
}

function die(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const projectArg = valueFor("--project");
const composition = valueFor("--composition");
const requestedProfileArg = valueFor("--profile", "content-lock-review");
const legacyProfileAliases = {"direction-review": "content-lock-review"};
const profileArg = legacyProfileAliases[requestedProfileArg] || requestedProfileArg;
const entryArg = valueFor("--entry", "src/index.ts");
const outputArg = valueFor("--output");
const propsArg = valueFor("--props");
const framesArg = valueFor("--frames");

if (!projectArg || !composition) {
  die("use: npm run render:profile -- --project remotion/<run-id> --composition <id> [--profile content-lock-review|final-delivery]");
}

const projectPath = resolve(projectRoot, projectArg);
const remotionRoot = resolve(projectRoot, "remotion");
if (projectPath !== remotionRoot && !projectPath.startsWith(`${remotionRoot}${sep}`)) die("--project must be inside video-agent/remotion/");
if (!existsSync(projectPath)) die(`Remotion project not found: ${relative(projectRoot, projectPath)}`);

const config = JSON.parse(readFileSync(join(projectRoot, "config/project.json"), "utf8"));
const profiles = Object.values(config.workflow?.previewProfiles || {});
const profile = profiles.find((item) => item.id === profileArg);
if (!profile) die(`unknown preview profile: ${profileArg}`);

const entryPath = isAbsolute(entryArg) ? entryArg : resolve(projectPath, entryArg);
if (!existsSync(entryPath)) die(`Remotion entry not found: ${entryPath}`);

const runId = basename(projectPath);
const defaultPreviewNames = {
  "content-lock-review": "content-lock-review-1080p.mp4"
};
const defaultOutputPath = profile.id === "final-delivery"
  ? resolve(projectRoot, "output", runId, "video.mp4")
  : resolve(projectRoot, "logs", "previews", runId, defaultPreviewNames[profile.id] || `${profile.id}.mp4`);
const outputPath = outputArg
  ? (isAbsolute(outputArg) ? outputArg : resolve(projectRoot, outputArg))
  : defaultOutputPath;
if (outputPath !== projectRoot && !outputPath.startsWith(`${projectRoot}${sep}`)) {
  die("--output must stay inside video-agent/");
}

const localBinary = join(projectPath, "node_modules", ".bin", "remotion");
if (!existsSync(localBinary)) die(`Remotion binary not found in ${relative(projectRoot, projectPath)}; run npm install in that project first`);

const commandArgs = [
  "render",
  entryPath,
  composition,
  outputPath,
  "--codec=h264",
  "--color-space=bt709",
  "--pixel-format=yuv420p",
  `--crf=${profile.crf}`,
  `--scale=${profile.scale}`,
  `--concurrency=${profile.concurrency}`,
  "--timeout=240000",
  "--log=error",
  "--quiet"
];
if (propsArg) commandArgs.push(`--props=${propsArg}`);
if (framesArg) commandArgs.push(`--frames=${framesArg}`);

const display = [localBinary, ...commandArgs].map((part) => JSON.stringify(part)).join(" ");
if (requestedProfileArg !== profileArg) console.log(`legacy profile alias: ${requestedProfileArg} -> ${profileArg}`);
console.log(`profile=${profile.id} ${profile.width}x${profile.height} crf=${profile.crf} externalBgmPolicy=${profile.externalBgmPolicy}`);
console.log(display);
if (has("--print-only")) process.exit(0);
if (existsSync(outputPath)) {
  die(`refusing to overwrite existing media: ${relative(projectRoot, outputPath)}; choose a new --output path`);
}
mkdirSync(dirname(outputPath), { recursive: true });

const result = spawnSync(localBinary, commandArgs, { cwd: projectPath, stdio: "inherit" });
if (result.error) die(result.error.message);
process.exit(result.status ?? 1);

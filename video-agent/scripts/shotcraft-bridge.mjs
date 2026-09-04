#!/usr/bin/env node

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const configPath = join(projectRoot, "config", "shotcraft-style.json");
const bridgeRoot = join(projectRoot, "remotion", "shotcraft-bridge");
const args = process.argv.slice(2);
const command = args[0] || "doctor";

function fail(message) {
  throw new Error(message);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`${path} is not valid JSON: ${error.message}`);
  }
}

function sha256File(path) {
  const hash = createHash("sha256");
  const descriptor = openSync(path, "r");
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    let bytesRead = 0;
    do {
      bytesRead = readSync(descriptor, buffer, 0, buffer.length, null);
      if (bytesRead > 0) hash.update(buffer.subarray(0, bytesRead));
    } while (bytesRead > 0);
  } finally {
    closeSync(descriptor);
  }
  return hash.digest("hex");
}

function isSha256(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function parseFrameRate(value) {
  if (typeof value !== "string") return Number(value);
  const [numerator, denominator = "1"] = value.split("/").map(Number);
  return denominator ? numerator / denominator : 0;
}

function isNormalizedRect(value) {
  return Array.isArray(value)
    && value.length === 4
    && value.every((number) => Number.isFinite(Number(number)))
    && Number(value[0]) >= 0
    && Number(value[1]) >= 0
    && Number(value[2]) > 0
    && Number(value[3]) > 0
    && Number(value[0]) + Number(value[2]) <= 1.0001
    && Number(value[1]) + Number(value[3]) <= 1.0001;
}

function rectanglesOverlap(a, b) {
  if (!isNormalizedRect(a) || !isNormalizedRect(b)) return false;
  return Number(a[0]) < Number(b[0]) + Number(b[2])
    && Number(a[0]) + Number(a[2]) > Number(b[0])
    && Number(a[1]) < Number(b[1]) + Number(b[3])
    && Number(a[1]) + Number(a[3]) > Number(b[1]);
}

function option(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}

function safeProjectPath(value, label) {
  if (!value || typeof value !== "string") fail(`${label} is required`);
  const absolute = resolve(projectRoot, value);
  if (absolute !== projectRoot && !absolute.startsWith(`${projectRoot}${sep}`)) {
    fail(`${label} must stay inside ${projectRoot}`);
  }
  return absolute;
}

function expandHome(value) {
  return value?.startsWith("~/") ? join(homedir(), value.slice(2)) : value;
}

function locateSkill(config) {
  const candidates = [
    process.env[config.library.homeEnv],
    expandHome(config.library.defaultCodexSkillPath),
    join(process.env.CODEX_HOME || join(homedir(), ".codex"), "skills", config.library.skillName)
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(join(candidate, "SKILL.md")));
  if (!found) {
    fail(`video-shotcraft not found; set ${config.library.homeEnv} or install it as a Codex skill`);
  }
  return resolve(found);
}

function loadCatalog() {
  const config = readJson(configPath);
  const skillRoot = locateSkill(config);
  const catalogPath = join(skillRoot, config.library.catalog);
  if (!existsSync(catalogPath)) fail(`video-shotcraft catalog not found: ${catalogPath}`);
  const catalog = readJson(catalogPath);
  return { config, skillRoot, catalog, catalogPath };
}

function walkTsx(directory) {
  if (!existsSync(directory)) return [];
  const stats = statSync(directory);
  if (stats.isFile()) return extname(directory) === ".tsx" ? [directory] : [];
  return readdirSync(directory).flatMap((name) => walkTsx(join(directory, name)));
}

function demoFilesForCard(skillRoot, card) {
  const recipePath = join(skillRoot, card.source);
  const text = readFileSync(recipePath, "utf8");
  const refs = [...text.matchAll(/demos\/[A-Za-z0-9_./-]+/g)].map((match) => match[0].replace(/[.)]+$/, ""));
  const resolved = new Set();
  for (const ref of refs) {
    const absolute = join(skillRoot, ref);
    for (const file of walkTsx(absolute)) resolved.add(file);
  }
  if (resolved.size === 0) {
    const demosRoot = join(skillRoot, "demos");
    for (const file of walkTsx(demosRoot)) {
      if (file.toLowerCase().includes(card.name.toLowerCase())) resolved.add(file);
    }
  }
  return [...resolved].sort();
}

function validatePlan(plan, context, { requireRendered = false } = {}) {
  const errors = [];
  const warnings = [];
  const { config, catalog } = context;
  const cardMap = new Map(catalog.cards.map((card) => [card.name, card]));
  const familyMap = new Map(config.semanticFamilies.map((family) => [family.id, family]));
  const allowedRenderers = new Set(["hyperframes-native", "remotion-native", "remotion-shotcraft"]);
  const seenIds = new Set();
  const heroCardCounts = new Map();
  let previousEnd = -1;
  let consecutiveRemotion = 0;
  let remotionDuration = 0;
  let totalCoveredDuration = 0;

  if (plan.schemaVersion !== 2) errors.push("schemaVersion must be 2");
  if (plan.configRef !== "config/shotcraft-style.json") errors.push("configRef must reference config/shotcraft-style.json");
  if (plan.timingSource !== "measured-master-audio") errors.push("timingSource must be measured-master-audio");
  if (!(Number(plan.fullTimelineDurationSeconds) > 0)) errors.push("fullTimelineDurationSeconds must be positive");
  if (!isSha256(plan.masterMediaSha256)) errors.push("masterMediaSha256 must be a SHA-256 hash");
  if (!isSha256(plan.transcriptSha256)) errors.push("transcriptSha256 must be a SHA-256 hash");
  if (plan.catalogRevision !== catalog.revision) errors.push(`catalogRevision must match installed catalog ${catalog.revision}`);

  let timelineContract = null;
  let timelineSceneMap = new Map();
  let visualDirectionMap = new Map();
  if (!plan.timelineContractRef) errors.push("timelineContractRef is required");
  else {
    const contractPath = safeProjectPath(plan.timelineContractRef, "timelineContractRef");
    if (!existsSync(contractPath)) errors.push(`timeline contract is missing: ${relative(projectRoot, contractPath)}`);
    else {
      timelineContract = readJson(contractPath);
      timelineSceneMap = new Map((timelineContract.scenes || []).map((scene) => [scene.id, scene]));
      if (timelineContract.schemaVersion !== 1 || timelineContract.status !== "locked") errors.push("timeline contract must be schemaVersion 1 and locked");
      if (timelineContract.runId !== plan.runId) errors.push("timeline contract runId must match the Shotcraft plan");
      if (Math.abs(Number(timelineContract.timeline?.durationSeconds) - Number(plan.fullTimelineDurationSeconds)) > 0.001) {
        errors.push("fullTimelineDurationSeconds must match the timeline contract");
      }
      if (timelineContract.masterMedia?.sha256 !== plan.masterMediaSha256) errors.push("masterMediaSha256 must match the timeline contract");
      if (timelineContract.transcript?.sha256 !== plan.transcriptSha256) errors.push("transcriptSha256 must match the timeline contract");
      for (const [label, media] of [["master media", timelineContract.masterMedia], ["transcript", timelineContract.transcript]]) {
        if (!media?.path) {
          errors.push(`${label} path is required by the timeline contract`);
          continue;
        }
        const absolute = safeProjectPath(media.path, `${label} path`);
        if (!existsSync(absolute)) errors.push(`${label} is missing: ${media.path}`);
        else if (isSha256(media.sha256) && sha256File(absolute) !== media.sha256) errors.push(`${label} hash no longer matches the locked timeline contract`);
      }
    }
  }
  if (plan.visualDirectionRef) {
    const visualDirectionPath = safeProjectPath(plan.visualDirectionRef, "visualDirectionRef");
    if (!existsSync(visualDirectionPath)) errors.push(`visual direction is missing: ${relative(projectRoot, visualDirectionPath)}`);
    else {
      const visualDirection = readJson(visualDirectionPath);
      visualDirectionMap = new Map((visualDirection.shots || []).map((shot) => [shot.id, shot]));
      if (visualDirection.schemaVersion !== 1 || visualDirection.status !== "ready") errors.push("visual direction must be schemaVersion 1 and ready");
      if (visualDirection.runId !== plan.runId) errors.push("visual direction runId must match the Shotcraft plan");
      if (visualDirection.timelineContractRef !== plan.timelineContractRef) errors.push("visual direction and Shotcraft must reference the same timeline contract");
      if (visualDirection.masterMediaSha256 !== plan.masterMediaSha256 || visualDirection.transcriptSha256 !== plan.transcriptSha256) {
        errors.push("visual direction and Shotcraft must use the same locked media hashes");
      }
    }
  }
  const remotionMaster = timelineContract?.engine === "remotion"
    || timelineContract?.ownership?.masterTimeline === "remotion"
    || (!timelineContract && context.config.ownership?.masterTimeline === "remotion");
  if (!Array.isArray(plan.shots)) errors.push("shots must be an array");
  const shots = Array.isArray(plan.shots) ? [...plan.shots].sort((a, b) => Number(a.startSeconds) - Number(b.startSeconds)) : [];

  for (const shot of shots) {
    const prefix = shot.id || "unnamed-shot";
    if (!/^shot-[a-z0-9-]+$/.test(prefix)) errors.push(`${prefix}: id must match shot-<slug>`);
    if (seenIds.has(prefix)) errors.push(`${prefix}: duplicate id`);
    seenIds.add(prefix);
    const start = Number(shot.startSeconds);
    const end = Number(shot.endSeconds);
    if (!(start >= 0 && end > start)) errors.push(`${prefix}: invalid startSeconds/endSeconds`);
    if (end > Number(plan.fullTimelineDurationSeconds) + 0.001) errors.push(`${prefix}: exceeds the locked master timeline`);
    if (start < previousEnd - 0.001) errors.push(`${prefix}: Shotcraft inserts overlap or are not ordered`);
    previousEnd = Math.max(previousEnd, end);
    const duration = Math.max(0, end - start);
    totalCoveredDuration += duration;

    const timelineScene = timelineSceneMap.get(shot.timelineSceneId);
    if (!timelineScene) errors.push(`${prefix}: timelineSceneId must reference a locked timeline scene`);
    else {
      if (start < Number(timelineScene.startSeconds) - 0.001 || end > Number(timelineScene.endSeconds) + 0.001) {
        errors.push(`${prefix}: timing must stay inside ${shot.timelineSceneId}`);
      }
      if (shot.spokenText !== timelineScene.spokenText) errors.push(`${prefix}: spokenText must match the timeline contract exactly`);
      if (shot.visualClaim !== timelineScene.visualClaim) errors.push(`${prefix}: visualClaim must match the timeline contract exactly`);
      if (shot.forbiddenMisread !== timelineScene.forbiddenMisread) errors.push(`${prefix}: forbiddenMisread must match the timeline contract exactly`);
    }
    if (plan.visualDirectionRef) {
      const directedShot = visualDirectionMap.get(shot.visualDirectionShotId);
      if (!directedShot) errors.push(`${prefix}: visualDirectionShotId must reference visual-direction.json`);
      else {
        if (directedShot.timelineSceneId !== shot.timelineSceneId) errors.push(`${prefix}: visual direction and Shotcraft timelineSceneId must match`);
        if (directedShot.motionSource !== "video-shotcraft") errors.push(`${prefix}: visual direction motionSource must be video-shotcraft`);
        if (directedShot.recipe?.card !== shot.card) errors.push(`${prefix}: visual direction recipe.card must match Shotcraft card`);
        if (start < Number(directedShot.startSeconds) - 0.001 || end > Number(directedShot.endSeconds) + 0.001) {
          errors.push(`${prefix}: Shotcraft timing must stay inside its visual direction shot`);
        }
      }
    }
    for (const field of ["spokenText", "visualClaim", "forbiddenMisread"]) {
      if (!shot[field] || typeof shot[field] !== "string") errors.push(`${prefix}: ${field} is required`);
    }

    const family = familyMap.get(shot.semanticFamily);
    if (!family) errors.push(`${prefix}: unknown semanticFamily ${shot.semanticFamily}`);
    if (!shot.semanticRole) errors.push(`${prefix}: semanticRole is required`);
    if (!allowedRenderers.has(shot.renderer)) errors.push(`${prefix}: invalid renderer ${shot.renderer}`);
    const card = cardMap.get(shot.card);
    if (!card) errors.push(`${prefix}: unknown card ${shot.card}`);
    const styleKeys = new Set(card?.styles?.map((style) => style.key) || []);
    if (card && !styleKeys.has(shot.style)) errors.push(`${prefix}: style ${shot.style} is not part of card ${shot.card}`);
    if (family && card && !family.cards.includes(shot.card)) {
      if (!shot.curatedOverrideReason) errors.push(`${prefix}: card ${shot.card} is outside ${family.id}; curatedOverrideReason is required`);
      else warnings.push(`${prefix}: curated card override accepted`);
    }
    for (const field of ["selectionReason", "preservedPrinciple", "adaptationNotes"]) {
      if (!shot[field] || typeof shot[field] !== "string") errors.push(`${prefix}: ${field} is required`);
    }
    if (typeof shot.isHero !== "boolean") errors.push(`${prefix}: isHero must be boolean`);
    if (shot.isHero) heroCardCounts.set(shot.card, (heroCardCounts.get(shot.card) || 0) + 1);

    const safeLayout = shot.safeLayout || {};
    if (!isNormalizedRect(safeLayout.captionSafeZone)) errors.push(`${prefix}: safeLayout.captionSafeZone must be a normalized [x,y,w,h] rectangle`);
    if (!isNormalizedRect(safeLayout.occupiedRegion)) errors.push(`${prefix}: safeLayout.occupiedRegion must be a normalized [x,y,w,h] rectangle`);
    if (safeLayout.avatarFaceBBox !== null && !isNormalizedRect(safeLayout.avatarFaceBBox)) {
      errors.push(`${prefix}: safeLayout.avatarFaceBBox must be null or a normalized rectangle`);
    }
    const layoutOverlap = rectanglesOverlap(safeLayout.captionSafeZone, safeLayout.occupiedRegion)
      || rectanglesOverlap(safeLayout.avatarFaceBBox, safeLayout.occupiedRegion);
    if (layoutOverlap && !safeLayout.approvedOverlapReason) errors.push(`${prefix}: occupiedRegion overlaps the caption or avatar safety region`);
    if (layoutOverlap && safeLayout.approvedOverlapReason) warnings.push(`${prefix}: approved safe-layout overlap recorded`);

    const handleFrames = Number(shot.transition?.handleFrames);
    if (!shot.transition?.entryIntent || !shot.transition?.exitIntent) errors.push(`${prefix}: transition entryIntent and exitIntent are required`);
    if (!(Number.isInteger(handleFrames) && handleFrames >= Number(config.handoff.minimumTransitionHandleFrames))) {
      errors.push(`${prefix}: transition.handleFrames must be at least ${config.handoff.minimumTransitionHandleFrames}`);
    }

    if (shot.renderer === "remotion-shotcraft" || shot.renderer === "remotion-native") {
      remotionDuration += duration;
      consecutiveRemotion += 1;
      if (!remotionMaster && consecutiveRemotion > config.styleEnvelope.maxConsecutiveRemotionInserts) {
        errors.push(`${prefix}: too many consecutive Remotion inserts`);
      }
      const expectedOwner = remotionMaster ? "remotion" : "hyperframes";
      if (shot.handoff?.audioOwner !== expectedOwner || shot.handoff?.captionOwner !== expectedOwner) {
        errors.push(`${prefix}: ${expectedOwner} must own audio and captions`);
      }
      if (shot.handoff?.hyperframesTrack !== config.handoff.hyperframesTrack) errors.push(`${prefix}: Shotcraft shot must keep track ${config.handoff.hyperframesTrack}`);
      if (shot.handoff?.containsBakedCaptions !== false) errors.push(`${prefix}: Shotcraft shots must not contain baked captions`);
      const inComposition = remotionMaster && (shot.handoff?.status === "in-composition" || shot.handoff?.status === "planned" || shot.renderer === "remotion-native");
      if (inComposition) {
        if (requireRendered && !["in-composition", "planned"].includes(shot.handoff?.status)) {
          errors.push(`${prefix}: Remotion-master verify requires handoff.status=in-composition`);
        }
      } else {
        if (requireRendered && shot.handoff?.status !== "rendered") errors.push(`${prefix}: verify requires handoff.status=rendered`);
        const outputPath = shot.handoff?.outputPath;
        if (!outputPath) errors.push(`${prefix}: Remotion insert requires handoff.outputPath`);
        else {
          const absoluteOutput = safeProjectPath(outputPath, `${prefix} outputPath`);
          const normalized = relative(projectRoot, absoluteOutput).split(sep).join("/");
          const allowedOutput = normalized.startsWith("assets/video/") && normalized.includes("/shotcraft/")
            || normalized.startsWith(`remotion/${plan.runId}/`);
          if (!allowedOutput) errors.push(`${prefix}: outputPath must be under assets/video/<topic>/shotcraft/ or remotion/${plan.runId}/`);
          if (![".mp4", ".webm", ".tsx"].includes(extname(absoluteOutput).toLowerCase())) {
            errors.push(`${prefix}: unsupported insert container`);
          }
          if (requireRendered && shot.handoff?.status === "rendered" && !existsSync(absoluteOutput)) {
            errors.push(`${prefix}: rendered output is missing: ${normalized}`);
          }
        }
        if (requireRendered && shot.handoff?.status === "rendered") {
          const materializedPath = shot.handoff?.materializedPath;
          if (!materializedPath) errors.push(`${prefix}: rendered insert requires handoff.materializedPath`);
          else {
            const absoluteMaterialized = safeProjectPath(materializedPath, `${prefix} materializedPath`);
            const normalizedMaterialized = relative(projectRoot, absoluteMaterialized).split(sep).join("/");
            const expectedPrefixes = [`hyperframes/${plan.runId}/assets/shotcraft/`, `remotion/${plan.runId}/public/`];
            if (!expectedPrefixes.some((prefixPath) => normalizedMaterialized.startsWith(prefixPath))) {
              errors.push(`${prefix}: materializedPath must be under a HyperFrames or Remotion public copy`);
            }
            if (extname(absoluteMaterialized).toLowerCase() !== extname(shot.handoff.outputPath || "").toLowerCase()) {
              errors.push(`${prefix}: materialized insert container must match the rendered source`);
            }
            if (!existsSync(absoluteMaterialized)) errors.push(`${prefix}: materialized insert is missing: ${normalizedMaterialized}`);
          }
          if (!isSha256(shot.handoff?.outputSha256) || !isSha256(shot.handoff?.materializedSha256)) {
            errors.push(`${prefix}: rendered insert requires source and materialized SHA-256 hashes`);
          }
        }
      }
    } else {
      consecutiveRemotion = 0;
      if (shot.handoff?.outputPath) warnings.push(`${prefix}: native shot ignores handoff.outputPath`);
    }
  }

  for (const [card, count] of heroCardCounts) {
    if (count > config.diversityRules.sameCardAsHeroMaxPerVideo) errors.push(`${card}: hero card used ${count} times`);
  }
  const timelineSpan = Number(plan.fullTimelineDurationSeconds) || 0;
  if (!remotionMaster && timelineSpan > 0 && remotionDuration / timelineSpan > config.styleEnvelope.remotionInsertCoverageRatioMax + 0.0001) {
    errors.push(`Remotion insert coverage ${(remotionDuration / timelineSpan).toFixed(3)} exceeds ${config.styleEnvelope.remotionInsertCoverageRatioMax}`);
  }
  return { errors, warnings, stats: { shotCount: shots.length, remotionDuration, totalCoveredDuration, timelineSpan } };
}

function verifyMedia(plan, context) {
  const reports = [];
  for (const shot of plan.shots || []) {
    if (shot.renderer !== "remotion-shotcraft" || shot.handoff?.status !== "rendered") continue;
    const absolute = safeProjectPath(shot.handoff.outputPath, `${shot.id} outputPath`);
    const materialized = safeProjectPath(shot.handoff.materializedPath, `${shot.id} materializedPath`);
    const result = spawnSync("ffprobe", [
      "-v", "error",
      "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,pix_fmt",
      "-of", "json",
      absolute
    ], { encoding: "utf8" });
    if (result.status !== 0) fail(`${shot.id}: ffprobe failed: ${(result.stderr || result.stdout).trim()}`);
    const probe = JSON.parse(result.stdout);
    const video = probe.streams?.find((stream) => stream.codec_type === "video");
    const audio = probe.streams?.find((stream) => stream.codec_type === "audio");
    if (!video) fail(`${shot.id}: no video stream`);
    if (audio) fail(`${shot.id}: rendered insert contains audio; the master timeline must own audio`);
    if (video.width !== context.config.canvas.width || video.height !== context.config.canvas.height) {
      fail(`${shot.id}: expected ${context.config.canvas.width}x${context.config.canvas.height}, got ${video.width}x${video.height}`);
    }
    const frameRate = parseFrameRate(video.avg_frame_rate);
    if (Math.abs(frameRate - context.config.canvas.fps) > 0.001) fail(`${shot.id}: expected ${context.config.canvas.fps}fps, got ${video.avg_frame_rate}`);
    const extension = extname(absolute).toLowerCase();
    const expectedCodec = extension === ".webm" ? context.config.handoff.transparentOverlayCodec : context.config.handoff.defaultVideoCodec;
    const expectedPixelFormat = extension === ".webm" ? null : context.config.handoff.defaultPixelFormat;
    if (video.codec_name !== expectedCodec) fail(`${shot.id}: expected ${expectedCodec}, got ${video.codec_name}`);
    if (expectedPixelFormat && video.pix_fmt !== expectedPixelFormat) fail(`${shot.id}: expected ${expectedPixelFormat}, got ${video.pix_fmt}`);
    const duration = Number(probe.format?.duration);
    const expected = Number(shot.endSeconds) - Number(shot.startSeconds);
    if (Math.abs(duration - expected) > 1 / context.config.canvas.fps + 0.02) fail(`${shot.id}: media duration ${duration}s differs from planned ${expected}s`);
    const outputSha256 = sha256File(absolute);
    const materializedSha256 = sha256File(materialized);
    if (outputSha256 !== shot.handoff.outputSha256) fail(`${shot.id}: outputSha256 does not match the rendered insert`);
    if (materializedSha256 !== shot.handoff.materializedSha256) fail(`${shot.id}: materializedSha256 does not match the HyperFrames copy`);
    if (outputSha256 !== materializedSha256) fail(`${shot.id}: HyperFrames copy is stale or differs from the rendered insert`);
    reports.push({
      id: shot.id,
      path: relative(projectRoot, absolute),
      materializedPath: relative(projectRoot, materialized),
      sha256: outputSha256,
      duration,
      codec: video.codec_name,
      pixelFormat: video.pix_fmt,
      frameRate: video.avg_frame_rate
    });
  }
  return reports;
}

function doctor() {
  const context = loadCatalog();
  const remotionBin = join(bridgeRoot, "node_modules", ".bin", "remotion");
  const report = {
    ok: context.catalog.stats?.cardCount >= context.config.library.minimumCardCount,
    skillRoot: context.skillRoot,
    catalogRevision: context.catalog.revision,
    cardCount: context.catalog.stats?.cardCount,
    styleCount: context.catalog.stats?.styleCount,
    remotionBridge: bridgeRoot,
    remotionDependenciesInstalled: existsSync(remotionBin),
    masterTimeline: context.config.ownership.masterTimeline
  };
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

function loadPlanFromArgs() {
  const planArg = option("--plan") || args[1];
  const planPath = safeProjectPath(planArg, "--plan");
  return { planPath, plan: readJson(planPath) };
}

if (command === "doctor") {
  doctor();
} else if (["validate", "resolve", "verify"].includes(command)) {
  const context = loadCatalog();
  const { planPath, plan } = loadPlanFromArgs();
  const result = validatePlan(plan, context, { requireRendered: command === "verify" });
  if (result.warnings.length) result.warnings.forEach((warning) => console.warn(`WARN: ${warning}`));
  if (result.errors.length) fail(result.errors.join("\n"));
  if (command === "validate") {
    console.log(`Shotcraft plan valid: ${result.stats.shotCount} shots; ${result.stats.remotionDuration.toFixed(3)}s rendered by Remotion`);
  } else if (command === "resolve") {
    const cardMap = new Map(context.catalog.cards.map((card) => [card.name, card]));
    const resolvedShots = (plan.shots || []).map((shot) => {
      const card = cardMap.get(shot.card);
      return {
        ...shot,
        recipe: card.source,
        demoSources: demoFilesForCard(context.skillRoot, card).map((path) => relative(context.skillRoot, path).split(sep).join("/")),
        galleryPreview: card.styles.find((style) => style.key === shot.style)?.media?.url || null,
        remotionShot: ["remotion-native", "remotion-shotcraft"].includes(shot.renderer) && shot.handoff?.status !== "rendered" ? {
          id: shot.id,
          timelineSceneId: shot.timelineSceneId,
          componentPath: shot.handoff?.outputPath || `remotion/${plan.runId}/src/shots/${shot.id}.tsx`,
          start: shot.startSeconds,
          duration: Number(shot.endSeconds) - Number(shot.startSeconds),
          spokenText: shot.spokenText,
          visualClaim: shot.visualClaim,
          forbiddenMisread: shot.forbiddenMisread,
          safeLayout: shot.safeLayout,
          transition: shot.transition
        } : null,
        hyperframesClip: shot.renderer === "remotion-shotcraft" && shot.handoff?.status === "rendered" ? {
          id: shot.id,
          timelineSceneId: shot.timelineSceneId,
          sourcePath: shot.handoff.materializedPath || shot.handoff.outputPath,
          src: `assets/shotcraft/${basename(shot.handoff.materializedPath || shot.handoff.outputPath)}`,
          start: shot.startSeconds,
          duration: Number(shot.endSeconds) - Number(shot.startSeconds),
          track: context.config.handoff.hyperframesTrack,
          spokenText: shot.spokenText,
          visualClaim: shot.visualClaim,
          forbiddenMisread: shot.forbiddenMisread,
          safeLayout: shot.safeLayout,
          transition: shot.transition,
          sha256: shot.handoff.materializedSha256,
          muted: true,
          playsinline: true
        } : null
      };
    });
    const outputPath = safeProjectPath(option("--out") || join(dirname(relative(projectRoot, planPath)), "shotcraft-resolved.json"), "--out");
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, `${JSON.stringify({
      schemaVersion: 2,
      runId: plan.runId,
      catalogRevision: context.catalog.revision,
      library: {
        skillName: context.config.library.skillName,
        catalog: context.config.library.catalog
      },
      timelineContractRef: plan.timelineContractRef,
      fullTimelineDurationSeconds: plan.fullTimelineDurationSeconds,
      masterMediaSha256: plan.masterMediaSha256,
      transcriptSha256: plan.transcriptSha256,
      ownership: context.config.ownership,
      shots: resolvedShots
    }, null, 2)}\n`);
    console.log(`Resolved ${resolvedShots.length} shots to ${relative(projectRoot, outputPath)}`);
  } else {
    const reports = verifyMedia(plan, context);
    console.log(JSON.stringify({ ok: true, renderedInsertCount: reports.length, media: reports }, null, 2));
  }
} else {
  fail("usage: shotcraft-bridge.mjs doctor | validate --plan <path> | resolve --plan <path> [--out <path>] | verify --plan <path>");
}

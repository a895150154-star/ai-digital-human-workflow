#!/usr/bin/env node

import {existsSync, readFileSync, statSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workspaceRoot = resolve(projectRoot, "..");
const [command = "validate", ...argv] = process.argv.slice(2);

function flag(name) {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return null;
  const value = argv[index + 1];
  return value && !value.startsWith("--") ? value : true;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function isFile(path) {
  return existsSync(path) && statSync(path).isFile();
}

function isSha256(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0 && value !== "待填写";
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

function sameRect(a, b) {
  return isNormalizedRect(a) && isNormalizedRect(b)
    && a.every((value, index) => Math.abs(Number(value) - Number(b[index])) <= 0.0001);
}

function validate(runId) {
  if (!/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId || "")) {
    throw new Error("--run must match YYYY-MM-DD_<topic-slug>_vN");
  }
  const directory = join(projectRoot, "logs", "runs", runId);
  const planPath = join(directory, "visual-direction.json");
  const statePath = join(directory, "state.json");
  const contractPath = join(directory, "timeline-contract.json");
  for (const path of [planPath, statePath, contractPath]) if (!isFile(path)) throw new Error(`missing ${path}`);

  const plan = readJson(planPath);
  const state = readJson(statePath);
  const contract = readJson(contractPath);
  const errors = [];
  const stage = state.stages?.visualDirection;
  const downstreamNames = ["avatarSegments", "visualAssets", "motionDesign", "mediaGeneration", "composition", "qualityGates", "semanticReview", "contentLockPreview", "contentLockApproval", "avatarDecision", "finalRender", "deliveryPackaging"];
  const downstreamStarted = downstreamNames.some((name) => ["running", "succeeded"].includes(state.stages?.[name]?.status));
  const validateReady = plan.status === "ready" || stage?.status === "succeeded" || downstreamStarted;

  if (plan.schemaVersion !== 1 || plan.runId !== runId) errors.push("visual direction identity is invalid");
  if (plan.timelineContractRef !== `logs/runs/${runId}/timeline-contract.json`) errors.push("timelineContractRef must point to the current run");
  if (plan.skillName !== "video-talkcraft") errors.push("skillName must be video-talkcraft");
  if (plan.brandVisualStyleRef !== "brand/visual-style.md") errors.push("brandVisualStyleRef must use the project brand style");
  if (plan.shotcraftConfigRef !== "config/shotcraft-style.json") errors.push("shotcraftConfigRef must use the project motion config");
  for (const [key, expected] of Object.entries({masterTimeline: "remotion", narration: "remotion", captions: "remotion", musicAndMix: "remotion", previewAndFinalRender: "remotion", visualDirection: "video-talkcraft"})) {
    if (plan.ownership?.[key] !== expected) errors.push(`ownership.${key} must be ${expected}`);
  }
  if (!Array.isArray(plan.shots)) errors.push("shots must be an array");
  if (!validateReady && plan.status !== "pending-timeline-contract" && plan.status !== "draft") errors.push("unfinished visual direction must be pending-timeline-contract or draft");

  if (validateReady) {
    if (downstreamStarted && stage?.status !== "succeeded") errors.push("visualDirection stage must succeed before downstream production starts");
    if (plan.status !== "ready") errors.push("visual-direction.json must be ready before downstream production starts");
    if (contract.status !== "locked") errors.push("timeline contract must be locked before visual direction is ready");
    if (!isSha256(plan.masterMediaSha256) || plan.masterMediaSha256 !== contract.masterMedia?.sha256) errors.push("masterMediaSha256 must match the locked timeline contract");
    if (!isSha256(plan.transcriptSha256) || plan.transcriptSha256 !== contract.transcript?.sha256) errors.push("transcriptSha256 must match the locked timeline contract");
    for (const field of ["visualThesis", "rhythm"]) if (!isText(plan.globalDirection?.[field])) errors.push(`globalDirection.${field} is required`);
    if (plan.globalDirection?.recipePolicy !== "one-primary-source-per-shot") errors.push("globalDirection.recipePolicy must keep one primary recipe source per shot");
    if (plan.globalDirection?.captionPolicy !== "project-owned") errors.push("captions must remain project-owned");
  }

  if (errors.length === 0 && validateReady) {
    const allowedSources = new Set(["remotion-native", "video-shotcraft", "video-talkcraft"]);
    const allowedSystems = new Set(["camera", "parallax", "life-defocus", "environment", "long-take"]);
    const allowedQuadrants = new Set(["top-left", "top-right", "bottom-left", "bottom-right"]);
    const allowedTransitions = new Set(["cut", "none", "match-cut", "motion-bridge", "fade", "shape-wipe"]);
    const requiredFields = ["id", "timelineSceneId", "startSeconds", "endSeconds", "primaryVisualJob", "subjectRelay", "planes", "subjectGroupBudget", "emptyQuadrant", "safeLayout", "motionSource", "recipe", "globalSystems", "transition", "sfx", "qaAnchors", "selectionReason"];
    const sceneMap = new Map((contract.scenes || []).map((scene) => [scene.id, scene]));
    const seenShotIds = new Set();
    const coveredScenes = new Set();
    const shots = [...plan.shots].sort((a, b) => Number(a.startSeconds) - Number(b.startSeconds));
    const tolerance = Number(contract.timeline?.coverageToleranceSeconds || 0.08);
    let previousEnd = 0;

    if (shots.length === 0) errors.push("ready visual direction requires at least one shot");
    for (const shot of shots) {
      const label = shot.id || "unknown-shot";
      for (const field of requiredFields) if (!(field in shot)) errors.push(`${label} missing ${field}`);
      if (!/^shot-[a-z0-9-]+$/.test(label)) errors.push(`${label} has an invalid id`);
      if (seenShotIds.has(label)) errors.push(`${label} is duplicated`);
      seenShotIds.add(label);
      const start = Number(shot.startSeconds);
      const end = Number(shot.endSeconds);
      if (!(start >= 0 && end > start)) errors.push(`${label} has invalid timing`);
      if (Math.abs(start - previousEnd) > tolerance) errors.push(`${label} leaves a timeline gap or overlap larger than ${tolerance}s`);
      previousEnd = end;

      const scene = sceneMap.get(shot.timelineSceneId);
      if (!scene) errors.push(`${label} references an unknown timeline scene`);
      else {
        coveredScenes.add(scene.id);
        if (start < Number(scene.startSeconds) - tolerance || end > Number(scene.endSeconds) + tolerance) errors.push(`${label} timing must stay inside ${scene.id}`);
        if (!sameRect(shot.safeLayout?.captionSafeZone, scene.captionSafeZone)) errors.push(`${label} captionSafeZone must match ${scene.id}`);
        if (scene.avatar?.visible === true && !sameRect(shot.safeLayout?.avatarFaceBBox, scene.avatar.faceBBox)) errors.push(`${label} avatarFaceBBox must match the visible avatar in ${scene.id}`);
        if (scene.avatar?.visible === false && shot.safeLayout?.avatarFaceBBox !== null) errors.push(`${label} hidden avatar must use avatarFaceBBox=null`);
      }

      if (!isText(shot.primaryVisualJob) || !isText(shot.selectionReason)) errors.push(`${label} requires primaryVisualJob and selectionReason`);
      for (const field of ["from", "trigger", "to"]) if (!isText(shot.subjectRelay?.[field])) errors.push(`${label} subjectRelay.${field} is required`);
      for (const planeName of ["background", "subject", "text"]) {
        const plane = shot.planes?.[planeName];
        if (!isText(plane?.purpose) || !Array.isArray(plane?.elements) || !isText(plane?.motion)) errors.push(`${label} planes.${planeName} is incomplete`);
      }
      const maxConcurrent = Number(shot.subjectGroupBudget?.maxConcurrent);
      const plannedPeak = Number(shot.subjectGroupBudget?.plannedPeak);
      if (!(Number.isInteger(maxConcurrent) && maxConcurrent > 0 && maxConcurrent <= 3)) errors.push(`${label} maxConcurrent must be 1–3`);
      if (!(Number.isInteger(plannedPeak) && plannedPeak >= 1 && plannedPeak <= maxConcurrent)) errors.push(`${label} plannedPeak must fit maxConcurrent`);
      if (!allowedQuadrants.has(shot.emptyQuadrant)) errors.push(`${label} requires one valid emptyQuadrant`);
      if (!isNormalizedRect(shot.safeLayout?.captionSafeZone) || !isNormalizedRect(shot.safeLayout?.occupiedRegion)) errors.push(`${label} safe layout rectangles are invalid`);
      const overlap = rectanglesOverlap(shot.safeLayout?.captionSafeZone, shot.safeLayout?.occupiedRegion)
        || rectanglesOverlap(shot.safeLayout?.avatarFaceBBox, shot.safeLayout?.occupiedRegion);
      if (overlap && !isText(shot.safeLayout?.approvedOverlapReason)) errors.push(`${label} occupiedRegion overlaps a safety region without an approved reason`);

      if (!allowedSources.has(shot.motionSource)) errors.push(`${label} has invalid motionSource`);
      if (shot.recipe?.source !== shot.motionSource) errors.push(`${label} recipe.source must match motionSource`);
      if (shot.motionSource === "remotion-native") {
        if (shot.recipe?.card !== null) errors.push(`${label} remotion-native recipe.card must be null`);
      } else if (!isText(shot.recipe?.card)) errors.push(`${label} selected motion source requires a card`);
      if (shot.motionSource === "video-talkcraft" && isText(shot.recipe?.card)) {
        const card = shot.recipe.card;
        const expectedReference = `references/cards/${card}.md`;
        const expectedTemplate = `template/cards/${card}.tsx`;
        if (shot.recipe.reference !== expectedReference || shot.recipe.template !== expectedTemplate) errors.push(`${label} Talkcraft paths must match card ${card}`);
        const skillRoot = join(workspaceRoot, ".agents", "skills", "video-talkcraft");
        if (!isFile(join(skillRoot, expectedReference)) || !isFile(join(skillRoot, expectedTemplate))) errors.push(`${label} Talkcraft card ${card} is missing`);
      }
      if (!isText(shot.recipe?.preservedPrinciple) || !isText(shot.recipe?.adaptationNotes)) errors.push(`${label} recipe requires preservedPrinciple and adaptationNotes`);
      if (!Array.isArray(shot.globalSystems) || new Set(shot.globalSystems).size !== shot.globalSystems.length || shot.globalSystems.some((name) => !allowedSystems.has(name))) errors.push(`${label} globalSystems contains an invalid or duplicated system`);

      if (!allowedTransitions.has(shot.transition?.mode) || !isText(shot.transition?.reason)) errors.push(`${label} transition is incomplete`);
      const handleFrames = Number(shot.transition?.handleFrames);
      if (["cut", "none"].includes(shot.transition?.mode)) {
        if (!(Number.isInteger(handleFrames) && handleFrames >= 0)) errors.push(`${label} cut/none transition handleFrames must be >= 0`);
      } else if (!(Number.isInteger(handleFrames) && handleFrames >= 3)) errors.push(`${label} animated transition requires at least 3 handle frames`);

      if (!new Set(["none", "selective"]).has(shot.sfx?.mode) || !Array.isArray(shot.sfx?.cues)) errors.push(`${label} sfx plan is invalid`);
      if (shot.sfx?.mode === "none" && !isText(shot.sfx?.zeroCueReason)) errors.push(`${label} zero SFX requires a reason`);
      for (const cue of shot.sfx?.cues || []) {
        const time = Number(cue.timeSeconds);
        const volume = Number(cue.volume);
        if (!(time >= start && time <= end) || !isText(cue.purpose) || !isText(cue.assetRef) || !(volume > 0 && volume <= 0.35)) errors.push(`${label} has an invalid SFX cue`);
      }
      if (!Array.isArray(shot.qaAnchors) || shot.qaAnchors.length < 3) errors.push(`${label} requires entry/settled/exit QA anchors`);
      const anchorTypes = new Set((shot.qaAnchors || []).map((anchor) => anchor.type));
      for (const type of ["entry", "settled", "exit"]) if (!anchorTypes.has(type)) errors.push(`${label} is missing ${type} QA anchor`);
      for (const anchor of shot.qaAnchors || []) {
        const time = Number(anchor.timeSeconds);
        if (!(time >= start && time <= end) || !isText(anchor.label)) errors.push(`${label} has an invalid QA anchor`);
      }
    }
    if (Math.abs(previousEnd - Number(contract.timeline?.durationSeconds)) > tolerance) errors.push("visual direction shots do not cover the locked duration");
    for (const sceneId of sceneMap.keys()) if (!coveredScenes.has(sceneId)) errors.push(`visual direction does not cover ${sceneId}`);
  }

  if (errors.length > 0) throw new Error(errors.join("; "));
  console.log(`visual direction validation passed: ${runId}${validateReady ? " (ready)" : " (draft)"}`);
}

if (command !== "validate" || typeof flag("run") !== "string") {
  console.error("usage: visual-direction.mjs validate --run <run-id>");
  process.exitCode = 2;
} else {
  try {
    validate(flag("run"));
  } catch (error) {
    console.error(`visual direction error: ${error.message}`);
    process.exitCode = 1;
  }
}

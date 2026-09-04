#!/usr/bin/env node

import {existsSync, readFileSync, statSync} from "node:fs";
import {dirname, join, resolve, sep} from "node:path";
import {fileURLToPath} from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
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

function runDirectory(runId) {
  if (!/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId || "")) throw new Error("run id must match YYYY-MM-DD_<topic-slug>_vN");
  return join(projectRoot, "logs", "runs", runId);
}

function projectPath(relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0) return null;
  const absolute = resolve(projectRoot, relativePath);
  return absolute === projectRoot || absolute.startsWith(`${projectRoot}${sep}`) ? absolute : null;
}

function projectFileExists(relativePath) {
  const absolute = projectPath(relativePath);
  return Boolean(absolute && existsSync(absolute) && statSync(absolute).isFile());
}

function validateInventory(runId, inventory, requireReady) {
  const errors = [];
  const balance = readJson(join(projectRoot, "config", "visual-balance.json"));
  const dispositions = new Set(balance.attachmentPolicy?.allowedDispositions || []);
  const origins = new Set(["user-provided", "agent-researched", "local-reuse", "generated"]);
  const processingStatuses = new Set(["pending", "ready", "used", "skipped", "unresolved"]);
  if (inventory.schemaVersion !== 1 || inventory.runId !== runId || !Array.isArray(inventory.items)) errors.push("source-inventory identity or items are invalid");
  for (const item of inventory.items || []) {
    for (const field of inventory.requiredItemFields || []) if (!(field in item)) errors.push(`${item.id || "unknown"} missing source inventory field ${field}`);
    if (!item.id || !item.sourceKind || !item.originalRef) errors.push(`${item.id || "unknown"} requires id, sourceKind, and originalRef`);
    if (!origins.has(item.origin)) errors.push(`${item.id || "unknown"} has invalid origin ${item.origin}`);
    if (!dispositions.has(item.disposition)) errors.push(`${item.id || "unknown"} has invalid disposition ${item.disposition}`);
    if (!processingStatuses.has(item.processingStatus)) errors.push(`${item.id || "unknown"} has invalid processingStatus ${item.processingStatus}`);
    if (!Array.isArray(item.usageSceneIds)) errors.push(`${item.id || "unknown"} usageSceneIds must be an array`);
    if (item.localFrozenPath && !projectFileExists(item.localFrozenPath)) errors.push(`${item.id || "unknown"} localFrozenPath is missing`);
    if (!requireReady) continue;
    if (item.disposition === "must-use") {
      if (item.processingStatus !== "used" || !item.localFrozenPath || item.usageSceneIds.length === 0) errors.push(`${item.id} is must-use but is not frozen and used on the timeline`);
    }
    if (item.disposition === "preferred" && item.processingStatus === "skipped" && !item.decisionReason) errors.push(`${item.id} preferred skip requires a reason`);
    if (["reference-only", "exclude"].includes(item.disposition) && item.usageSceneIds.length > 0) errors.push(`${item.id} is ${item.disposition} but appears on the timeline`);
    if (["pending", "unresolved"].includes(item.processingStatus)) errors.push(`${item.id} source disposition remains unresolved`);
  }
  const computed = {
    itemCount: (inventory.items || []).length,
    dispositionedCount: (inventory.items || []).filter((item) => dispositions.has(item.disposition)).length,
    usedCount: (inventory.items || []).filter((item) => item.processingStatus === "used").length,
    skippedCount: (inventory.items || []).filter((item) => item.processingStatus === "skipped").length,
    unresolvedCount: (inventory.items || []).filter((item) => ["pending", "unresolved"].includes(item.processingStatus)).length,
    userProvidedCount: (inventory.items || []).filter((item) => item.origin === "user-provided").length,
    dispositionedUserProvidedCount: (inventory.items || []).filter((item) => item.origin === "user-provided" && dispositions.has(item.disposition)).length
  };
  for (const [key, value] of Object.entries(computed)) if (Number(inventory.summary?.[key]) !== value) errors.push(`source-inventory summary.${key} must equal ${value}`);
  if (requireReady) {
    if (inventory.status !== "ready") errors.push("source-inventory must be ready before content lock");
    const expected = Number(inventory.sourceCapture?.expectedUserProvidedCount);
    if (!Number.isInteger(expected) || expected < 0) errors.push("sourceCapture.expectedUserProvidedCount must be a non-negative integer");
    if (Number(inventory.sourceCapture?.registeredUserProvidedCount) !== computed.userProvidedCount) errors.push("sourceCapture.registeredUserProvidedCount must match user-provided inventory items");
    if (expected !== computed.userProvidedCount || inventory.sourceCapture?.complete !== true) errors.push("every user-provided attachment and link must be registered before content lock");
  }
  return errors;
}

function validateBrief(runId, brief, requireLocked, requireVisualDirection) {
  const errors = [];
  if (brief.schemaVersion !== 1 || brief.runId !== runId) errors.push("production-brief identity is invalid");
  const expectedInventory = `logs/runs/${runId}/source-inventory.json`;
  const expectedVisuals = `logs/runs/${runId}/visual-assets.json`;
  if (brief.visuals?.sourceInventoryRef !== expectedInventory || brief.visuals?.visualAssetsRef !== expectedVisuals) errors.push("production-brief visual references must point to the current run");
  if (requireVisualDirection && brief.visuals?.visualDirectionRef !== `logs/runs/${runId}/visual-direction.json`) errors.push("production-brief visualDirectionRef must point to the current run");
  if (!requireLocked) return errors;
  if (brief.status !== "locked" || !brief.lockedAt) errors.push("production-brief must be locked before content-lock preview");
  for (const [label, item] of [["script", brief.content?.script], ["captions", brief.content?.captions], ["narration", brief.audio?.narration], ["bgm", brief.audio?.bgm]]) {
    if (item?.required !== true || item?.status !== "succeeded" || !projectFileExists(item?.path)) errors.push(`production-brief ${label} must be a succeeded local asset`);
  }
  if (brief.audio?.bgm?.mixReviewed !== true) errors.push("content-lock BGM mix must be reviewed");
  const sfx = brief.audio?.sfx || {};
  if (sfx.mode !== "selective-required" || sfx.status !== "succeeded") errors.push("selective SFX design must be resolved before content lock");
  if (Number(sfx.cueCount) > 0 && (!Array.isArray(sfx.paths) || sfx.paths.length === 0 || sfx.paths.some((path) => !projectFileExists(path)))) errors.push("planned SFX cues require local audio assets");
  if (Number(sfx.cueCount) === 0 && !sfx.zeroCueReason) errors.push("zero SFX cues require a semantic reason");
  for (const field of ["userAssetsResolved", "webAssetsResolved", "semanticAssetReviewResolved", "avatarPlaceholderResolved"]) if (brief.visuals?.[field] !== true) errors.push(`production-brief visuals.${field} must be true`);
  if (requireVisualDirection && brief.visuals?.visualDirectionResolved !== true) errors.push("production-brief visuals.visualDirectionResolved must be true");
  if (brief.delivery?.withBgmRequired !== true || brief.delivery?.noBgmVariant !== "only-on-explicit-request") errors.push("delivery must default to a with-BGM final only");
  if (!Array.isArray(brief.unresolvedItems) || brief.unresolvedItems.length > 0) errors.push("production-brief cannot lock with unresolvedItems");
  return errors;
}

function validateRun(runId) {
  const directory = runDirectory(runId);
  const state = readJson(join(directory, "state.json"));
  if (state.schemaVersion !== 4) throw new Error(`run ${runId} is schemaVersion ${state.schemaVersion}; production contract validation applies to schemaVersion 4`);
  const brief = readJson(join(directory, "production-brief.json"));
  const inventory = readJson(join(directory, "source-inventory.json"));
  const contentLockStarted = ["running", "succeeded"].includes(state.stages?.contentLockPreview?.status)
    || state.stages?.contentLockApproval?.status === "succeeded"
    || ["running", "succeeded"].includes(state.stages?.finalRender?.status);
  const errors = [
    ...validateBrief(runId, brief, contentLockStarted, Boolean(state.stages?.visualDirection)),
    ...validateInventory(runId, inventory, contentLockStarted)
  ];
  if (contentLockStarted) {
    const visualPlan = readJson(join(directory, "visual-assets.json"));
    if (visualPlan.schemaVersion !== 2 || visualPlan.status !== "ready" || !["passed", "override-approved"].includes(visualPlan.balanceReview?.status)) errors.push("schemaVersion 2 visual assets and visual balance must be ready before content lock");
    if (state.stages?.visualDirection && state.stages.visualDirection.status !== "succeeded") errors.push("visual direction must succeed before content lock");
  }
  if (state.stages?.contentLockPreview?.status === "succeeded") {
    if (state.stages.contentLockPreview.profile !== "content-lock-review" || !projectFileExists(state.stages.contentLockPreview.previewMedia)) errors.push("contentLockPreview succeeded without a content-lock-review file");
    if (state.generationPlan?.contentLockReview?.profile !== "content-lock-review") errors.push("generationPlan must use content-lock-review");
    if (state.generationPlan?.contentLockReview?.status !== "succeeded" || state.generationPlan?.contentLockReview?.path !== state.stages.contentLockPreview.previewMedia) errors.push("generationPlan content lock preview must match the succeeded stage output");
  }
  if (state.stages?.contentLockApproval?.status === "succeeded") {
    if (state.stages?.contentLockPreview?.status !== "succeeded") errors.push("content lock cannot be approved before the content-lock preview succeeds");
    if (state.stages?.qualityGates?.status !== "succeeded" || state.stages?.semanticReview?.status !== "succeeded") errors.push("content lock cannot be approved before technical and semantic review");
    if (!state.stages.contentLockApproval.approvedAt || !state.stages.contentLockApproval.approvalScope) errors.push("content lock approval requires approvedAt and approvalScope");
  }
  const finalStarted = ["running", "succeeded"].includes(state.stages?.finalRender?.status);
  if (finalStarted) {
    const decision = state.stages?.avatarDecision || {};
    if (decision.status !== "succeeded" || !["approved", "declined", "not-needed"].includes(decision.decision) || !decision.decidedAt || !decision.decisionScope) errors.push("final render requires a resolved avatar decision");
    const generationDecision = state.generationPlan?.avatarDecision || {};
    if (generationDecision.status !== decision.status || generationDecision.decision !== decision.decision || generationDecision.placeholderResolution !== decision.placeholderResolution) errors.push("generationPlan avatar decision must match the stage decision");
    const avatarPlan = readJson(join(directory, "digital-human-segments.json"));
    if (avatarPlan.avatarDecision?.status !== decision.status || avatarPlan.avatarDecision?.decision !== decision.decision || avatarPlan.avatarDecision?.placeholderResolution !== decision.placeholderResolution) errors.push("digital-human-segments avatar decision must match state.json");
    if (decision.decision === "approved") {
      if (!Array.isArray(avatarPlan.segments) || avatarPlan.segments.length === 0) errors.push("approved avatar decision requires at least one selected segment");
      if (avatarPlan.paidGenerationApproval?.status !== "approved" || !avatarPlan.paidGenerationApproval?.approvedAt || !avatarPlan.paidGenerationApproval?.approvalScope) errors.push("approved avatar decision requires explicit paid-generation approval");
      if (state.stages?.mediaGeneration?.status !== "succeeded" || decision.placeholderResolution !== "replaced-with-lipsync") errors.push("approved avatar decision requires successful lip-sync replacement");
    }
    if (decision.decision === "declined") {
      if (decision.placeholderResolution !== "replaced-with-alternative-visuals") errors.push("declined avatar decision requires all placeholders to be replaced with alternative visuals");
      if ((avatarPlan.segments || []).some((segment) => !segment.alternativeVisual)) errors.push("declined avatar decision requires an alternative visual for every placeholder segment");
      if (state.stages?.mediaGeneration?.status !== "skipped") errors.push("declined avatar decision must skip paid media generation");
    }
    if (decision.decision === "not-needed") {
      if (decision.placeholderResolution !== "not-applicable") errors.push("not-needed avatar decision requires placeholderResolution=not-applicable");
      if ((avatarPlan.segments || []).length !== 0 || state.stages?.mediaGeneration?.status !== "skipped") errors.push("not-needed avatar decision requires zero avatar segments and skipped paid generation");
    }
    if (state.stages.finalRender.outputVariant !== "with-bgm") errors.push("default final render must use outputVariant=with-bgm");
  }
  if (errors.length > 0) throw new Error(errors.join("; "));
  console.log(`production contract validation passed: ${runId}`);
}

if (command !== "validate" || typeof flag("run") !== "string") {
  console.error("usage: production-contract.mjs validate --run <run-id>");
  process.exitCode = 2;
} else {
  try {
    validateRun(flag("run"));
  } catch (error) {
    console.error(`production contract error: ${error.message}`);
    process.exitCode = 1;
  }
}

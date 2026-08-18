import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const deletionReasons = new Set(["filler", "false-start", "repeat", "mistake", "dead-air", "guide-excluded"]);

function finiteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateEditPlanData(plan) {
  const errors = [];
  const duration = finiteNumber(plan?.source?.durationSec);
  const threshold = finiteNumber(plan?.settings?.autoDeleteConfidenceThreshold);
  const fadeMs = finiteNumber(plan?.settings?.audioFadeMs);
  const intervals = Array.isArray(plan?.intervals) ? plan.intervals : [];

  if (plan?.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (typeof plan?.source?.path !== "string" || !plan.source.path) errors.push("source.path is required");
  if (!(duration > 0)) errors.push("source.durationSec must be positive");
  if (typeof plan?.source?.sha256 !== "string" || !plan.source.sha256) errors.push("source.sha256 is required");
  if (!plan?.strategyApproval?.approvedAt || !plan?.strategyApproval?.approvalScope) {
    errors.push("strategyApproval requires approvedAt and approvalScope");
  }
  if (threshold !== 0.85) errors.push("autoDeleteConfidenceThreshold must remain 0.85");
  if (!(fadeMs >= 20 && fadeMs <= 50)) errors.push("audioFadeMs must be between 20 and 50");
  if (plan?.settings?.allowSpeedChange !== false) errors.push("allowSpeedChange must be false");
  if (plan?.settings?.maxAutomaticRepairRounds !== 3) errors.push("maxAutomaticRepairRounds must be 3");
  if (intervals.length === 0) errors.push("intervals must classify the complete source timeline");

  let previousEnd = 0;
  intervals.forEach((interval, index) => {
    const label = interval?.id || `interval[${index}]`;
    const start = finiteNumber(interval?.sourceStartSec);
    const end = finiteNumber(interval?.sourceEndSec);
    const confidence = finiteNumber(interval?.confidence);
    const marginMs = finiteNumber(interval?.boundaries?.marginMs);

    if (typeof interval?.id !== "string" || !interval.id) errors.push(`${label}: id is required`);
    if (!(start !== null && end !== null && end > start)) errors.push(`${label}: sourceStartSec/sourceEndSec must form a positive interval`);
    if (start !== null && Math.abs(start - previousEnd) > 0.002) {
      errors.push(`${label}: timeline gap/overlap after ${previousEnd.toFixed(3)}s`);
    }
    if (start !== null && end !== null) previousEnd = end;
    if (!new Set(["keep", "delete"]).has(interval?.action)) errors.push(`${label}: action must be keep or delete`);
    if (!(confidence !== null && confidence >= 0 && confidence <= 1)) errors.push(`${label}: confidence must be between 0 and 1`);
    if (typeof interval?.needsReview !== "boolean") errors.push(`${label}: needsReview must be boolean`);
    if (!(marginMs !== null && marginMs >= 30 && marginMs <= 200)) errors.push(`${label}: boundaries.marginMs must be 30–200`);
    if (!interval?.boundaries?.startWordId || !interval?.boundaries?.endWordId) {
      errors.push(`${label}: boundaries.startWordId and endWordId are required`);
    }

    if (interval?.action === "delete") {
      if (!deletionReasons.has(interval?.reason)) errors.push(`${label}: invalid delete reason`);
      if (confidence !== null && threshold !== null && confidence < threshold) errors.push(`${label}: confidence below ${threshold} cannot be auto-deleted`);
      if (interval?.needsReview !== false) errors.push(`${label}: deleted intervals cannot remain needsReview`);
    } else if (interval?.reason !== null && interval?.reason !== undefined) {
      errors.push(`${label}: keep intervals must use reason: null`);
    }
  });

  if (duration > 0 && Math.abs(previousEnd - duration) > 0.02) {
    errors.push(`timeline must end at source.durationSec (${duration.toFixed(3)}s), got ${previousEnd.toFixed(3)}s`);
  }

  const keepIntervals = intervals.filter((interval) => interval?.action === "keep");
  if (keepIntervals.length === 0) errors.push("at least one keep interval is required");
  const outputDurationSec = keepIntervals.reduce((sum, interval) => sum + Number(interval.sourceEndSec) - Number(interval.sourceStartSec), 0);

  return { errors, keepIntervals, outputDurationSec };
}

export function loadAndValidateEditPlan(planPath) {
  const absolutePath = resolve(planPath);
  let plan;
  try {
    plan = JSON.parse(readFileSync(absolutePath, "utf8"));
  } catch (error) {
    throw new Error(`cannot read edit plan ${absolutePath}: ${error.message}`);
  }
  const validation = validateEditPlanData(plan);
  if (validation.errors.length > 0) {
    throw new Error(`invalid edit plan:\n- ${validation.errors.join("\n- ")}`);
  }
  return { absolutePath, plan, ...validation };
}

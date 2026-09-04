#!/usr/bin/env node

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadAndValidateEditPlan } from "./edit-plan-lib.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const command = process.argv[2];
const targetArg = process.argv[3];
const secondTargetArg = process.argv[4];

const requiredDirectories = [
  "config",
  "prompts",
  "scripts",
  "assets/images",
  "assets/audio",
  "assets/video",
  "brand",
  "references",
  "output",
  "remotion",
  "logs",
  "logs/topic-research",
  "docs"
];

const requiredFiles = [
  "AGENTS.md",
  "README.md",
  ".env.example",
  ".gitignore",
  "package.json",
  "config/project.json",
  "config/services.json",
  "config/media-sources.json",
  "config/visual-balance.json",
  "config/shotcraft-style.json",
  "brand/brand-guide.md",
  "brand/script-style.md",
  "brand/visual-style.md",
  "docs/WORKFLOW.md",
  "docs/API_SETUP.md",
  "docs/JIMENG.md",
  "docs/HEYGEN.md",
  "docs/QUALITY_CHECKLIST.md",
  "docs/REAL_FOOTAGE_EDITING.md",
  "docs/VISUAL_ASSETS.md",
  "docs/SHOTCRAFT_WORKFLOW.md",
  "docs/ENVIRONMENT.md",
  "logs/production-lessons.md",
  "logs/active-checklist.md",
  "logs/topic-research/README.md",
  "logs/run-log-template.md",
  "scripts/check-last30days-network.mjs",
  "scripts/create-run.mjs",
  "scripts/edit-plan-lib.mjs",
  "scripts/rough-cut-from-edl.mjs",
  "scripts/visual-assets.mjs",
  "scripts/production-contract.mjs",
  "scripts/shotcraft-bridge.mjs",
  "scripts/visual-direction.mjs",
  "scripts/render-remotion-profile.mjs",
  "scripts/patch-avatar-preview.mjs",
  "scripts/fish-transcribe-run.mjs",
  "prompts/goal-analysis.md",
  "prompts/topic-selection.md",
  "prompts/research.md",
  "prompts/script.md",
  "prompts/storyboard.md",
  "prompts/digital-human-segments.json",
  "prompts/visual-assets.json",
  "prompts/production-brief.json",
  "prompts/source-inventory.json",
  "prompts/shotcraft-plan.json",
  "prompts/visual-direction.json",
  "prompts/timeline-contract.json",
  "prompts/semantic-qc.json",
  "prompts/delivery-manifest.json",
  "prompts/asset-manifest.json",
  "prompts/subtitles.md",
  "prompts/video-retrospective.md",
  "prompts/run-lessons.md",
  "prompts/run-state.json",
  "prompts/source-manifest.json",
  "prompts/edit-plan.json",
  "prompts/edit-strategy.md",
  "prompts/cut-qc.md",
  "docs/PUBLISHABLE_WORKFLOW.md",
  "references/README.md",
  "assets/README.md",
  "remotion/README.md",
  "remotion/project-template.json",
  "remotion/package-template.json"
];

const FULL_RES_RENDER_POLICY_START = "2026-08-31";

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

function remotionRunDateFromName(name) {
  return /^(\d{4}-\d{2}-\d{2})/.exec(name)?.[1] || "";
}

function runDateOnOrAfter(runId, state, isoDate) {
  const created = typeof state?.createdAt === "string" ? state.createdAt.slice(0, 10) : "";
  const fromId = remotionRunDateFromName(runId);
  const date = created || fromId;
  return Boolean(date && date >= isoDate);
}

function remotionScriptIsForbidden(name, command) {
  const text = `${name} ${command}`;
  if (/render:structure|structure-540|structure-draft|540p|720p/i.test(text)) return true;
  if (/--scale\s*=\s*0\./i.test(text)) return true;
  const crf = /--crf\s*=\s*(\d+)/i.exec(text);
  return Boolean(crf && Number(crf[1]) > 18);
}

function collectForbiddenRemotionRenderScripts(packageJson) {
  const scripts = packageJson?.scripts && typeof packageJson.scripts === "object" ? packageJson.scripts : {};
  return Object.entries(scripts)
    .filter(([name, command]) => remotionScriptIsForbidden(name, command))
    .map(([name]) => name);
}

function assertRemotionPackageScriptsAreFullRes(label, packageJson) {
  const forbidden = collectForbiddenRemotionRenderScripts(packageJson);
  if (forbidden.length) fail(`${label} still has downscale or low-quality render scripts: ${forbidden.join(", ")}`);
}

function assertCurrentRemotionProjectsHaveFullResScripts() {
  const remotionRoot = join(projectRoot, "remotion");
  if (!existsSync(remotionRoot)) return;
  for (const name of readdirSync(remotionRoot)) {
    const date = remotionRunDateFromName(name);
    if (!date || date < FULL_RES_RENDER_POLICY_START) continue;
    const relativePath = `remotion/${name}/package.json`;
    const absolutePath = join(projectRoot, relativePath);
    if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) continue;
    const packageJson = readJson(relativePath);
    if (packageJson) assertRemotionPackageScriptsAreFullRes(relativePath, packageJson);
  }
}

function readJson(relativePath) {
  const absolutePath = join(projectRoot, relativePath);
  try {
    return JSON.parse(readFileSync(absolutePath, "utf8"));
  } catch (error) {
    fail(`${relativePath} is not valid JSON: ${error.message}`);
    return null;
  }
}

function sha256File(absolutePath) {
  const hash = createHash("sha256");
  const descriptor = openSync(absolutePath, "r");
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

function walk(directory) {
  const entries = [];
  for (const name of readdirSync(directory)) {
    if ([".git", "node_modules", "output"].includes(name)) continue;
    const absolutePath = join(directory, name);
    const stats = statSync(absolutePath);
    if (stats.isDirectory()) entries.push(...walk(absolutePath));
    else entries.push(absolutePath);
  }
  return entries;
}

function lint() {
  const textExtensions = new Set([".md", ".html", ".json", ".jsonl", ".mjs", ".js", ".txt", ".yaml", ".yml", ".srt", ".vtt"]);
  const secretPatterns = [
    /\bsk-[A-Za-z0-9_-]{20,}\b/g,
    /\b(?:HEYGEN|FISH|OPENAI|IMAGE|VIDEO|ELEVENLABS|PEXELS|PIXABAY|OPENVERSE)_[A-Z0-9_]*(?:KEY|SECRET)\s*[=:]\s*["']?[A-Za-z0-9_-]{16,}/g,
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g
  ];
  let checked = 0;
  for (const absolutePath of walk(projectRoot)) {
    const relativePath = relative(projectRoot, absolutePath);
    if (relativePath === ".env.example" || !textExtensions.has(extname(absolutePath))) continue;
    const content = readFileSync(absolutePath, "utf8");
    checked += 1;
    for (const pattern of secretPatterns) {
      pattern.lastIndex = 0;
      if (pattern.test(content)) fail(`possible secret in ${relativePath}`);
    }
    if (content.includes("\r\n")) fail(`CRLF line endings in ${relativePath}`);
  }
  if (!process.exitCode) console.log(`lint passed: ${checked} text files checked; no embedded secrets detected`);
}

function validate() {
  for (const directory of requiredDirectories) {
    const absolutePath = join(projectRoot, directory);
    if (!existsSync(absolutePath) || !statSync(absolutePath).isDirectory()) fail(`missing directory: ${directory}`);
  }
  for (const file of requiredFiles) {
    const absolutePath = join(projectRoot, file);
    if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) fail(`missing file: ${file}`);
  }

  const project = readJson("config/project.json");
  const services = readJson("config/services.json");
  const mediaSources = readJson("config/media-sources.json");
  const visualBalance = readJson("config/visual-balance.json");
  const shotcraftStyle = readJson("config/shotcraft-style.json");
  const digitalHumanTemplate = readJson("prompts/digital-human-segments.json");
  const visualAssetsTemplate = readJson("prompts/visual-assets.json");
  const productionBriefTemplate = readJson("prompts/production-brief.json");
  const sourceInventoryTemplate = readJson("prompts/source-inventory.json");
  const shotcraftPlanTemplate = readJson("prompts/shotcraft-plan.json");
  const visualDirectionTemplate = readJson("prompts/visual-direction.json");
  const timelineContractTemplate = readJson("prompts/timeline-contract.json");
  const semanticQcTemplate = readJson("prompts/semantic-qc.json");
  const deliveryManifestTemplate = readJson("prompts/delivery-manifest.json");
  const assetManifestTemplate = readJson("prompts/asset-manifest.json");
  const sourceManifestTemplate = readJson("prompts/source-manifest.json");
  const editPlanTemplate = readJson("prompts/edit-plan.json");
  const runStateTemplate = readJson("prompts/run-state.json");

  if (project) {
    const expectedGates = ["lint", "validate", "inspect", "preview", "semantic-qc", "manual-playback"];
    const expectedRunTypes = ["smoke-test", "prototype", "production"];
    if (project.schemaVersion !== 4) fail("config/project.json schemaVersion must be 4");
    if (JSON.stringify(project.workflow?.qualityGates) !== JSON.stringify(expectedGates)) {
      fail("quality gates must remain lint -> validate -> inspect -> preview -> semantic-qc -> manual-playback");
    }
    if (JSON.stringify(project.runTypes?.allowed) !== JSON.stringify(expectedRunTypes)) fail("run types must be smoke-test, prototype, production");
    if (project.runTypes?.default !== "production") fail("default run type must be production");
    if (project.runTypes?.technicalLessonsFromTestsAllowed !== true) fail("tests and prototypes must be allowed to contribute verified technical lessons");
    if (project.runTypes?.brandUpdatesRequireConfirmedProduction !== true) fail("brand updates must require confirmed production evidence");
    if (JSON.stringify(project.inputModes?.allowed) !== JSON.stringify(["digital-human-generated", "recorded-talking-head"])) {
      fail("input modes must be digital-human-generated and recorded-talking-head");
    }
    if (project.inputModes?.default !== "digital-human-generated") fail("default input mode must remain digital-human-generated");
    if (project.inputModes?.recordedTalkingHeadSkill !== "real-footage-editing") fail("recorded talking-head mode must route to real-footage-editing");
    if (project.contentResearch?.recentDiscoverySkill !== "last30days") fail("recent topic discovery must route to last30days");
    if (project.contentResearch?.saveDir !== "logs/topic-research") fail("last30days artifacts must stay in logs/topic-research");
    if (project.contentResearch?.defaultWindowDays !== 30) fail("recent topic discovery default window must be 30 days");
    if (project.contentResearch?.defaultRegister !== "creator") fail("recent topic discovery default register must be creator");
    if (project.contentResearch?.freeFirst !== true) fail("recent topic discovery must default to free-first mode");
    if (project.contentResearch?.setupCompleteProcessFlag !== true) fail("free-first last30days setup must be process-scoped");
    if (project.contentResearch?.browserCookiesDefault !== false) fail("browser cookies must remain disabled by default for recent topic discovery");
    if (project.contentResearch?.requireTopicApprovalBeforeScript !== true) fail("topic approval must be required before scriptwriting");
    if (project.contentResearch?.requireFirstPartyVerificationBeforeScript !== true) fail("first-party verification must be required before scriptwriting");
    if (project.workflow?.defaultDigitalHumanBackend !== "fish-audio+heygen") fail("default backend must be fish-audio+heygen");
    if (project.workflow?.fallbackDigitalHumanBackend !== "jimeng") fail("fallback backend must be jimeng");
    if (project.workflow?.fallbackRequiresExplicitApproval !== true) fail("fallback must require explicit approval");
    const startupReads = project.workflow?.startupReads;
    if (JSON.stringify(startupReads?.required) !== JSON.stringify(["logs/active-checklist.md"])) {
      fail("startup must require only the active checklist");
    }
    if (JSON.stringify(startupReads?.scriptStage) !== JSON.stringify(["brand/script-style.md"])) {
      fail("script stage must read only brand/script-style.md");
    }
    if (JSON.stringify(startupReads?.visualStage) !== JSON.stringify(["brand/visual-style.md"])) {
      fail("visual stage must read only brand/visual-style.md");
    }
    if (JSON.stringify(startupReads?.paidServiceStage) !== JSON.stringify(["config/services.json"])) {
      fail("paid service stage must read only config/services.json");
    }
    if (startupReads?.forbidFullBrandGuideAtStartup !== true || startupReads?.forbidFullConfigReadAtStartup !== true) {
      fail("startup must not require a full brand-guide or config read");
    }
    const backgroundPlates = project.workflow?.backgroundPlates;
    if (backgroundPlates?.defaultFamily !== "horse-pattern" || backgroundPlates?.defaultPlateId !== "horse-pattern-brown-gold-001") {
      fail("background plates must default to the single horse-pattern image");
    }
    if (backgroundPlates?.requireUseInEachRun !== true) {
      fail("each run must use the default horse-pattern plate at least once");
    }
    const productionContract = project.workflow?.productionContract;
    if (productionContract?.template !== "prompts/production-brief.json" || productionContract?.sourceInventoryTemplate !== "prompts/source-inventory.json") {
      fail("project workflow must reference the production brief and source inventory templates");
    }
    if (productionContract?.defaultTriggerMeaning !== "phase-a-content-lock-only" || productionContract?.paidAvatarRequiresSeparateApproval !== true || productionContract?.firstUserFacingPreviewMustBeContentComplete !== true) {
      fail("default video requests must stop at a content-complete Phase A until paid avatar approval");
    }
    const twoStage = project.workflow?.twoStageProduction;
    if (twoStage?.phaseA?.paidAvatarAllowed !== false || twoStage?.phaseB?.finalRenderRequiresResolvedAvatarDecision !== true) {
      fail("two-stage production must forbid paid avatars in Phase A and resolve the avatar decision before final render");
    }
    if (
      twoStage?.phaseB?.lipsyncOnlyFastPath !== true
      || twoStage?.phaseB?.skipRerunApprovedContentLockPlayback !== true
      || twoStage?.phaseB?.skipFullSemanticReplayIfOnlyAvatarSourceChanged !== true
      || twoStage?.phaseB?.threeStateCheckOnlyWhenLayoutChanged !== true
      || twoStage?.phaseB?.patchCommand !== "render:patch"
      || Number(twoStage?.phaseB?.previewContainerDurationToleranceSeconds) !== 0.16
    ) {
      fail("Phase B must keep the lipsync-only fast path: one patch command, no replay of approved playback/semantic/three-state, 0.16s container tail tolerance");
    }
    if (project.workflow?.visualAssetsConfig !== "config/media-sources.json" || project.workflow?.visualBalanceConfig !== "config/visual-balance.json" || project.workflow?.visualAssetsDefaultMode !== "safe-auto") {
      fail("project workflow must use the safe-auto visual assets configuration");
    }
    const visualDirection = project.workflow?.visualDirection;
    if (visualDirection?.enabled !== true || visualDirection?.skillName !== "video-talkcraft" || visualDirection?.template !== "prompts/visual-direction.json") {
      fail("project workflow must enable the video-talkcraft visual director");
    }
    if (visualDirection?.requiredAfterTimelineLock !== true || visualDirection?.requiredBeforeFirstUserPreview !== true) {
      fail("visual direction must be planned after the locked timeline and validated before the first user preview");
    }
    if (visualDirection?.requiredBeforeAvatarAssetsMotionAndComposition !== false) {
      fail("visual direction must not block Video.tsx or asset search after the plan exists");
    }
    if (visualDirection?.readPolicy !== "selected-cards-only") {
      fail("visual direction must read only selected recipe cards, not the full catalog");
    }
    if (visualDirection?.recipePreference !== "prefer-cards") {
      fail("visual direction must prefer recipe cards for most shots");
    }
    if (visualDirection?.brandVisualStyleOverridesSkillDefaults !== true || visualDirection?.projectPoliciesOverrideSkillDefaults !== true || visualDirection?.onePrimaryRecipeSourcePerShot !== true) {
      fail("visual direction must preserve project precedence and one primary recipe source per shot");
    }
    if (JSON.stringify(visualDirection?.recipeSources) !== JSON.stringify(["remotion-native", "video-shotcraft", "video-talkcraft"])) {
      fail("visual direction recipe sources are invalid");
    }
    if (project.workflow?.semanticMotion?.enabled !== true || project.workflow?.semanticMotion?.config !== "config/shotcraft-style.json") {
      fail("project workflow must enable the Shotcraft semantic motion configuration");
    }
    if (project.workflow?.semanticMotion?.masterTimeline !== "remotion" || project.workflow?.semanticMotion?.shotRenderer !== "remotion") {
      fail("semantic motion must keep Remotion as master timeline and shot renderer");
    }
    if (project.workflow?.semanticMotion?.legacyArchive !== "removed") {
      fail("HyperFrames archive must stay marked removed; do not recreate hyperframes/");
    }
    for (const requiredFlag of ["requireMeasuredAudioTiming", "requireResolvedRecipeEvidence", "requireUnifiedMasterAudio"]) {
      if (project.workflow?.semanticMotion?.[requiredFlag] !== true) fail(`semantic motion ${requiredFlag} must remain enabled`);
    }
    if (project.workflow?.semanticMotion?.requireSilentInsertHandoff !== false) {
      fail("silent HyperFrames insert handoff must stay disabled for Remotion-master runs");
    }
    const timelineContract = project.workflow?.timelineContract;
    if (timelineContract?.template !== "prompts/timeline-contract.json" || timelineContract?.sourceOfTruthAfterAudioLock !== true) {
      fail("timeline contract must become the source of truth after measured master media is locked");
    }
    for (const requiredFlag of ["requireMasterMediaSha256", "requireTranscriptSha256", "requireContinuousSceneCoverage", "requireSemanticIntent", "requireForbiddenMisread", "requireAvatarAndCaptionSafeZones"]) {
      if (timelineContract?.[requiredFlag] !== true) fail(`timeline contract ${requiredFlag} must remain enabled`);
    }
    const semanticReview = project.workflow?.semanticReview;
    if (semanticReview?.template !== "prompts/semantic-qc.json" || semanticReview?.samplePolicy !== "entry-mid-exit-per-scene") {
      fail("semantic review must use the per-scene entry/mid/exit policy");
    }
    for (const requiredFlag of ["requirePreviewSha256", "requireAvatarOcclusionCheck", "requireCaptionSafeAreaCheck", "requireBakedTextOcrForRemotion", "requireTransitionContinuityCheck"]) {
      if (semanticReview?.[requiredFlag] !== true) fail(`semantic review ${requiredFlag} must remain enabled`);
    }
    const delivery = project.workflow?.publishableDelivery;
    const requiredDeliveryArtifacts = ["video.mp4", "subtitles.srt", "sources.md", "asset-license-manifest.json", "quality-report.md", "delivery-manifest.json"];
    if (delivery?.outputDirectory !== "output/<run-id>" || delivery?.finalVideo !== "output/<run-id>/video.mp4") fail("publishable delivery paths are invalid");
    if (JSON.stringify(delivery?.requiredArtifacts) !== JSON.stringify(requiredDeliveryArtifacts)) fail("publishable delivery artifact list is invalid");
    if (delivery?.media?.width !== 1920 || delivery?.media?.height !== 1080 || delivery?.media?.frameRate !== 30 || delivery?.media?.videoCodec !== "h264" || delivery?.media?.pixelFormat !== "yuv420p" || delivery?.media?.audioCodec !== "aac" || delivery?.media?.audioSampleRate !== 48000) {
      fail("publishable delivery media profile must be 1920x1080, 30fps, H.264/yuv420p with AAC 48kHz audio");
    }
    const previewProfiles = project.workflow?.previewProfiles;
    if (previewProfiles?.structureDraft) fail("structure-draft is retired; do not keep a downscaled preview profile");
    const expectedPreviewProfiles = {
      contentLockReview: { id: "content-lock-review", width: 1920, height: 1080, scale: 1, crf: 18, qualityGateEligible: true, externalBgmPolicy: "required" },
      finalDelivery: { id: "final-delivery", width: 1920, height: 1080, scale: 1, crf: 18, qualityGateEligible: true, externalBgmPolicy: "required" }
    };
    for (const [name, expected] of Object.entries(expectedPreviewProfiles)) {
      const profile = previewProfiles?.[name];
      if (!profile) {
        fail(`missing Remotion preview profile: ${name}`);
        continue;
      }
      for (const [field, value] of Object.entries(expected)) {
        if (Math.abs(Number(value) - Number(profile[field])) < 0.000001 && typeof value === "number") continue;
        if (profile[field] !== value) fail(`preview profile ${name}.${field} must be ${value}`);
      }
      if (profile.frameRate !== 30 || !Number.isInteger(profile.concurrency) || profile.concurrency < 1) {
        fail(`preview profile ${name} must use 30fps and positive integer concurrency`);
      }
      if (!profile.purpose) fail(`preview profile ${name} requires a purpose`);
      if (Number(profile.scale) < 1 || Number(profile.height) < 1080) {
        fail(`preview profile ${name} must stay at full 1920x1080; downscaled drafts are forbidden`);
      }
    }
    if (previewProfiles?.contentLockReview?.userDirectionApprovalEligible !== true || previewProfiles?.contentLockReview?.userContentApprovalEligible !== true || previewProfiles?.contentLockReview?.requiresFullAudioPackage !== true || previewProfiles?.contentLockReview?.requiresResolvedAssets !== true) {
      fail("content-lock-review must be the content-complete user approval profile");
    }
    if (JSON.stringify(previewProfiles?.finalDelivery?.defaultOutputVariants) !== JSON.stringify(["with-bgm"])) fail("final delivery must default to the with-BGM variant only");
    const avatarPolicy = project.workflow?.avatarUsagePolicy;
    if (avatarPolicy?.strategy !== "selective") fail("avatar usage strategy must be selective");
    if (avatarPolicy?.decisionMode !== "gpt-with-hard-limits") fail("avatar decisions must use gpt-with-hard-limits");
    if (avatarPolicy?.defaultSceneMode !== "voiceover") fail("avatar usage must default to voiceover");
    if (avatarPolicy?.allowZeroAvatarSegments !== true) fail("avatar policy must allow GPT to select zero avatar segments");
    if (!(Number(avatarPolicy?.targetCoverageRatio) > 0 && Number(avatarPolicy?.targetCoverageRatio) <= 0.5)) {
      fail("avatar target coverage ratio must be within (0, 0.5]");
    }
    if (!(Number(avatarPolicy?.targetCoverageRatioMin) >= 0 && Number(avatarPolicy?.targetCoverageRatioMin) <= Number(avatarPolicy?.targetCoverageRatio))) {
      fail("avatar target coverage minimum must be within [0, target]");
    }
    if (!(Number(avatarPolicy?.targetCoverageRatioMax) >= Number(avatarPolicy?.targetCoverageRatio) && Number(avatarPolicy?.targetCoverageRatioMax) <= 0.25)) {
      fail("avatar target coverage maximum must be within [target, 0.25]");
    }
    if (avatarPolicy?.hardMaxCoverageRatio !== 0.25) fail("avatar hard coverage cap must be 0.25");
    if (avatarPolicy?.maxAvatarSecondsPer60 !== 15) fail("avatar hard limit must be 15 seconds per 60 seconds");
    if (Number(avatarPolicy?.targetCoverageRatio) > Number(avatarPolicy?.maxAvatarSecondsPer60) / 60 + 0.0001) {
      fail("avatar target coverage cannot exceed the hard seconds limit");
    }
    if (Number(avatarPolicy?.targetCoverageRatioMax) > Number(avatarPolicy?.hardMaxCoverageRatio) + 0.0001) {
      fail("avatar target coverage maximum cannot exceed the 20% hard cap");
    }
    if (!(Number.isInteger(avatarPolicy?.maxAvatarSegmentsPer60) && avatarPolicy.maxAvatarSegmentsPer60 >= 1 && avatarPolicy.maxAvatarSegmentsPer60 <= 5)) {
      fail("avatar segment limit must be an integer within 1–5 per 60 seconds");
    }
    if (!(Number.isInteger(avatarPolicy?.maxVisibleAppearancesPer60) && avatarPolicy.maxVisibleAppearancesPer60 >= avatarPolicy.maxAvatarSegmentsPer60 && avatarPolicy.maxVisibleAppearancesPer60 <= 8)) {
      fail("avatar visible appearance limit must be an integer between the paid segment limit and 8 per 60 seconds");
    }
    if (avatarPolicy?.allowPaidSegmentReuseAroundMaterialInterruption !== true) fail("avatar policy must allow deliberate paid-segment reuse around a material interruption");
    if (!(Number(avatarPolicy?.minSegmentSeconds) > 0 && Number(avatarPolicy?.maxSegmentSeconds) >= Number(avatarPolicy?.minSegmentSeconds))) {
      fail("avatar segment duration bounds are invalid");
    }
    if (!Array.isArray(avatarPolicy?.preferredRoles) || avatarPolicy.preferredRoles.length === 0) fail("avatar policy must list preferred roles");
    for (const requiredFlag of [
      "requireMeasuredAudio",
      "requireDecisionReason",
      "requireAlternativeVisualForVoiceover",
      "requireLocalPlaceholderPreview",
      "requireUserApprovalBeforePaidGeneration"
    ]) {
      if (avatarPolicy?.[requiredFlag] !== true) fail(`avatar policy ${requiredFlag} must remain enabled`);
    }
    const placeholderPolicy = avatarPolicy?.placeholderPolicy;
    const expectedPlaceholderModes = ["dynamic-authorized-non-lipsync", "dynamic-cached-lipsync", "static-layout-only", "none"];
    if (placeholderPolicy?.preferredMode !== "dynamic-authorized-non-lipsync") fail("dynamic non-lipsync video must be the preferred avatar placeholder mode");
    if (JSON.stringify(placeholderPolicy?.allowedModes) !== JSON.stringify(expectedPlaceholderModes)) fail("avatar placeholder modes are invalid");
    for (const requiredFlag of ["requireDynamicSourceAudit", "requireDynamicWhenAuthorizedCacheAvailable", "requireIndependentSilentCfrClips", "staticFallbackRequiresReason"]) {
      if (placeholderPolicy?.[requiredFlag] !== true) fail(`avatar placeholder policy ${requiredFlag} must remain enabled`);
    }
    if (placeholderPolicy?.dynamicClipDurationSeconds?.min !== 4 || placeholderPolicy?.dynamicClipDurationSeconds?.max !== 8) {
      fail("dynamic avatar placeholders must use independent 4–8 second clips");
    }
    if (!String(placeholderPolicy?.nonLipSyncDisclosure || "").includes("未对口型")) {
      fail("dynamic non-lipsync placeholders require a visible disclosure");
    }
    if (project.workflow?.requireUserPreviewApprovalBeforeFinalRender !== true) fail("preview approval must be required");
    if (project.workflow?.requireResolvedAvatarDecisionBeforeFinalRender !== true) fail("avatar decision must resolve before final render");
    if (project.workflow?.runStateSourceOfTruth !== "logs/runs/<run-id>/state.json") fail("state.json must remain the run state source of truth");
    if (!(Number(project.workflow?.durationDeviationApprovalThresholdSeconds) > 0)) fail("duration deviation approval threshold must be positive");
    if (project.workflow?.technicalLessonsMayBePromotedBeforeRetrospective !== true) fail("verified technical lessons must be promotable before retrospective");
    if (project.workflow?.recordedTalkingHeadRequiresStrategyApproval !== true) fail("recorded talking-head editing must require strategy approval");
  }

  if (mediaSources) {
    if (mediaSources.schemaVersion !== 2) fail("config/media-sources.json schemaVersion must be 2");
    if (mediaSources.mode !== "safe-auto" || mediaSources.freeFirst !== true) fail("visual media must default to safe-auto and free-first");
    if (mediaSources.allowArbitraryWebImages !== false) fail("arbitrary web images must remain blocked");
    if (mediaSources.requireLocalFreeze !== true || mediaSources.requireSourcePage !== true || mediaSources.requireLicenseMetadata !== true) {
      fail("visual media must require local freeze, source page, and license metadata");
    }
    if (mediaSources.unknownLicensePolicy !== "reject") fail("unknown visual media licenses must be rejected");
    if (mediaSources.reviewRequiredBehavior !== "tiered-by-scene-role") fail("visual fallback must be tiered by scene role");
    if (mediaSources.selection?.mode !== "semantic-review-with-guardrails") fail("visual asset selection must require semantic review with guardrails");
    if (mediaSources.selection?.requireVisualInspectionBeforeFreeze !== true) fail("visual candidates must be inspected before freeze");
    if (mediaSources.inspection?.mode !== "thumbnail" || mediaSources.inspection?.maxInspectedCandidatesPerScene !== 2 || mediaSources.inspection?.forbidOriginalPixelView !== true || mediaSources.inspection?.forbidContactSheetBeforeFirstRender !== true || mediaSources.inspection?.forbidCustomCaptureScripts !== true || mediaSources.inspection?.reviewSheet !== "optional") {
      fail("visual inspection must stay thumbnail-only: 2 candidates per scene, no original-pixel reads, no pre-render contact sheets, no custom capture scripts");
    }
    if (mediaSources.search?.maxCandidatesPerProvider !== 2 || mediaSources.search?.maxTotalCandidatesPerScene !== 4) {
      fail("visual search must stay capped at 2 candidates per provider and 4 per scene");
    }
    if (!(Number(mediaSources.selection?.minimumSemanticReviewScore) >= 0 && Number(mediaSources.selection?.minimumSemanticReviewScore) <= 100)) fail("visual semantic review score must be 0–100");
    if (!(Number(mediaSources.selection?.minimumScore) >= 0 && Number(mediaSources.selection?.minimumScore) <= 100)) fail("visual asset minimum score must be 0–100");
    const providerIds = (mediaSources.providers || []).map((provider) => provider.id);
    for (const providerId of ["local-cache", "official", "pexels", "pixabay", "openverse"]) {
      if (!providerIds.includes(providerId)) fail(`missing visual provider: ${providerId}`);
    }
    for (const providerId of ["pexels", "pixabay"]) {
      const provider = mediaSources.providers?.find((item) => item.id === providerId);
      if (provider?.automaticSelectionAllowed !== true || !provider.apiKeyEnv || !provider.license || !provider.licenseUrl) {
        fail(`${providerId} must define an auto-selectable provider license and API key env`);
      }
    }
    for (const providerId of ["official", "openverse"]) {
      if (mediaSources.providers?.find((item) => item.id === providerId)?.automaticSelectionAllowed !== false) {
        fail(`${providerId} must require rights review before automatic selection`);
      }
    }
    if (mediaSources.fallbacks?.find((item) => item.id === "remotion-graphic")?.automatic !== true) {
      fail("Remotion graphic fallback must remain automatic and free");
    }
    if (mediaSources.fallbacks?.find((item) => item.id === "hyperframes-graphic")?.automatic !== true) {
      fail("legacy HyperFrames graphic fallback must remain available for old plans");
    }
    if (mediaSources.cache?.allowOverwrite !== false || mediaSources.cache?.sha256 !== true) fail("visual cache must refuse overwrite and record sha256");
  }

  if (visualBalance) {
    if (visualBalance.schemaVersion !== 1 || visualBalance.defaultPreset !== "evidence-led-commentary") fail("visual balance must define the evidence-led-commentary default preset");
    const preset = visualBalance.presets?.[visualBalance.defaultPreset];
    if (!preset) fail("visual balance default preset is missing");
    if (!(Number(preset?.hardMinimums?.realMaterialCoverageRatio) > 0 && Number(preset?.hardMinimums?.realMaterialCoverageRatio) <= 0.6)) fail("real material coverage hard minimum is invalid");
    if (!(Number(preset?.hardMinimums?.materialNodesPer60Seconds) >= 1)) fail("material node minimum must be positive");
    if (!(Number(preset?.maximums?.continuousRemotionSeconds) > 0)) fail("maximum continuous Remotion duration must be positive");
    for (const disposition of ["must-use", "preferred", "reference-only", "exclude"]) {
      if (!visualBalance.attachmentPolicy?.allowedDispositions?.includes(disposition)) fail(`visual balance attachment policy missing ${disposition}`);
    }
  }

  if (shotcraftStyle) {
    if (shotcraftStyle.schemaVersion !== 2) fail("config/shotcraft-style.json schemaVersion must be 2");
    if (shotcraftStyle.ownership?.masterTimeline !== "remotion") fail("Shotcraft style config must keep Remotion as master timeline");
    if (shotcraftStyle.ownership?.complexInsertRenderer !== "remotion" || shotcraftStyle.ownership?.finalRender !== "remotion") {
      fail("Shotcraft style config must use Remotion for complex shots and final render");
    }
    if (shotcraftStyle.ownership?.narration !== "remotion" || shotcraftStyle.ownership?.captions !== "remotion" || shotcraftStyle.ownership?.musicAndMix !== "remotion") {
      fail("Remotion must own narration, captions, and music/mix");
    }
    if (!Array.isArray(shotcraftStyle.semanticFamilies) || shotcraftStyle.semanticFamilies.length < 4) fail("Shotcraft style config must define reusable semantic families");
    if (shotcraftStyle.visualDirector?.skillName !== "video-talkcraft" || shotcraftStyle.visualDirector?.requiredBeforeRecipeResolution !== true || shotcraftStyle.visualDirector?.onePrimaryRecipeSourcePerShot !== true) {
      fail("Shotcraft style config must route recipe selection through video-talkcraft visual direction");
    }
    const recipeLibraryIds = (shotcraftStyle.recipeLibraries || []).map((item) => item.id);
    if (JSON.stringify(recipeLibraryIds) !== JSON.stringify(["remotion-native", "video-shotcraft", "video-talkcraft"])) fail("motion recipe libraries are invalid");
    if (!(Number(shotcraftStyle.styleEnvelope?.remotionInsertCoverageRatioMax) > 0 && Number(shotcraftStyle.styleEnvelope?.remotionInsertCoverageRatioMax) <= 1)) {
      fail("Remotion shot coverage cap must be within (0, 1]");
    }
    if (shotcraftStyle.handoff?.requireNoBakedCaptions !== true || shotcraftStyle.handoff?.hyperframesTrack !== "shotcraftInserts") {
      fail("Shotcraft handoff must forbid baked captions and keep the legacy insert track name");
    }
    for (const requiredFlag of ["requireSourceSha256", "requireMaterializedSha256", "requireMatchingHashes", "requireNoBakedCaptions", "requireTimelineContractBinding"]) {
      if (shotcraftStyle.handoff?.[requiredFlag] !== true) fail(`Shotcraft handoff ${requiredFlag} must remain enabled`);
    }
    if (!(Number.isInteger(shotcraftStyle.handoff?.minimumTransitionHandleFrames) && shotcraftStyle.handoff.minimumTransitionHandleFrames >= 2)) {
      fail("Shotcraft handoff must reserve at least two transition handle frames");
    }
  }

  if (shotcraftPlanTemplate) {
    if (shotcraftPlanTemplate.schemaVersion !== 2) fail("prompts/shotcraft-plan.json schemaVersion must be 2");
    if (shotcraftPlanTemplate.status !== "pending-timeline-contract" || shotcraftPlanTemplate.timingSource !== "measured-master-audio") {
      fail("Shotcraft plan template must wait for the locked measured-audio timeline contract");
    }
    if (!Array.isArray(shotcraftPlanTemplate.shots) || shotcraftPlanTemplate.shots.length !== 0) fail("Shotcraft plan template shots must start empty");
    if (shotcraftPlanTemplate.visualDirectionRef !== "logs/runs/YYYY-MM-DD_<topic-slug>_vN/visual-direction.json") fail("Shotcraft plan template must bind visual-direction.json");
    for (const field of ["id", "timelineSceneId", "visualDirectionShotId", "startSeconds", "endSeconds", "spokenText", "visualClaim", "forbiddenMisread", "semanticFamily", "semanticRole", "renderer", "card", "style", "isHero", "selectionReason", "preservedPrinciple", "adaptationNotes", "safeLayout", "transition", "handoff"]) {
      if (!shotcraftPlanTemplate.requiredShotFields?.includes(field)) fail(`Shotcraft plan template must document shot field: ${field}`);
    }
  }

  if (visualDirectionTemplate) {
    if (visualDirectionTemplate.schemaVersion !== 1 || visualDirectionTemplate.status !== "pending-timeline-contract") fail("visual direction template must be pending schemaVersion 1");
    if (visualDirectionTemplate.skillName !== "video-talkcraft" || visualDirectionTemplate.ownership?.masterTimeline !== "remotion" || visualDirectionTemplate.ownership?.captions !== "remotion") fail("visual direction ownership is invalid");
    if (!Array.isArray(visualDirectionTemplate.shots) || visualDirectionTemplate.shots.length !== 0) fail("visual direction template shots must start empty");
    for (const field of ["id", "timelineSceneId", "startSeconds", "endSeconds", "primaryVisualJob", "subjectRelay", "planes", "subjectGroupBudget", "emptyQuadrant", "safeLayout", "motionSource", "recipe", "globalSystems", "transition", "sfx", "qaAnchors", "selectionReason"]) {
      if (!visualDirectionTemplate.requiredShotFields?.includes(field)) fail(`visual direction template must document shot field: ${field}`);
    }
  }

  if (timelineContractTemplate) {
    if (timelineContractTemplate.schemaVersion !== 1 || timelineContractTemplate.status !== "pending-master-media") {
      fail("prompts/timeline-contract.json must be a pending schemaVersion 1 contract");
    }
    if (timelineContractTemplate.engine !== "remotion" || timelineContractTemplate.ownership?.masterTimeline !== "remotion" || timelineContractTemplate.ownership?.complexInsertRenderer !== "remotion") {
      fail("timeline contract must keep Remotion as master and complex shot renderer");
    }
    if (!Array.isArray(timelineContractTemplate.scenes) || timelineContractTemplate.scenes.length !== 0) fail("timeline contract template scenes must start empty");
    for (const field of ["id", "startSeconds", "endSeconds", "spokenText", "semanticIntent", "visualClaim", "forbiddenMisread", "renderer", "avatar", "captionSafeZone", "occupiedRegion", "transitionIntent", "assetRefs"]) {
      if (!timelineContractTemplate.requiredSceneFields?.includes(field)) fail(`timeline contract template must document scene field: ${field}`);
    }
  }

  if (semanticQcTemplate) {
    if (semanticQcTemplate.schemaVersion !== 1 || semanticQcTemplate.status !== "pending-preview") fail("prompts/semantic-qc.json must be a pending schemaVersion 1 report");
    if (!Array.isArray(semanticQcTemplate.shots) || semanticQcTemplate.shots.length !== 0) fail("semantic QC template shots must start empty");
    for (const checkName of ["sceneCoverage", "semanticAlignment", "forbiddenMisread", "avatarOcclusion", "captionSafeArea", "bakedTextOcr", "transitionContinuity", "visualDirectionMatch", "sourceAccuracy"]) {
      if (semanticQcTemplate.checks?.[checkName] !== "pending") fail(`semantic QC template missing pending check: ${checkName}`);
    }
    for (const field of ["sceneId", "sampleTimestamps", "sampleFrames", "semanticAlignment", "forbiddenMisread", "avatarOcclusion", "captionSafeArea", "bakedTextOcr", "transitionContinuity", "visualDirectionMatch", "sourceAccuracy", "notes"]) {
      if (!semanticQcTemplate.requiredShotFields?.includes(field)) fail(`semantic QC template must document shot field: ${field}`);
    }
  }

  if (deliveryManifestTemplate) {
    if (deliveryManifestTemplate.schemaVersion !== 1 || deliveryManifestTemplate.status !== "pending-final-render") {
      fail("prompts/delivery-manifest.json must be a pending schemaVersion 1 manifest");
    }
    for (const artifact of ["subtitles", "sources", "licenseManifest", "qualityReport"]) {
      if (!deliveryManifestTemplate.artifacts?.[artifact]) fail(`delivery manifest template missing artifact: ${artifact}`);
    }
    if (deliveryManifestTemplate.artifacts?.cover !== null || deliveryManifestTemplate.artifacts?.publishCopy !== null) fail("delivery manifest template must leave cover and publish copy optional by default");
  }

  if (digitalHumanTemplate) {
    if (digitalHumanTemplate.schemaVersion !== 4) fail("prompts/digital-human-segments.json schemaVersion must be 4");
    if (digitalHumanTemplate.avatarUsagePolicyRef !== "config/project.json#workflow.avatarUsagePolicy") {
      fail("digital-human template must reference the project avatar usage policy");
    }
    if (digitalHumanTemplate.selection?.targetCoverageRatioMin !== 0.12 || digitalHumanTemplate.selection?.targetCoverageRatioMax !== 0.25) {
      fail("digital-human template coverage targets must match the 12%–25% policy");
    }
    if (digitalHumanTemplate.selection?.status !== "pending-measured-audio") fail("digital-human template must wait for measured audio");
    if (digitalHumanTemplate.selection?.localPlaceholderPreview?.status !== "pending") {
      fail("digital-human template placeholder preview must default to pending");
    }
    const placeholder = digitalHumanTemplate.selection?.localPlaceholderPreview;
    if (placeholder?.previewTier !== "content-lock-review" || placeholder?.mode !== null) {
      fail("digital-human template must default to an unselected content-lock-review placeholder mode");
    }
    if (placeholder?.dynamicSourceAudit?.status !== "pending" || placeholder?.dynamicSourceAudit?.available !== null) {
      fail("digital-human template dynamic source audit must start pending");
    }
    if (JSON.stringify(placeholder?.dynamicSourceAudit?.searchedRoots) !== JSON.stringify(["assets/video", "logs/previews"])) {
      fail("digital-human template must audit assets/video and logs/previews for reusable dynamic avatars");
    }
    if (!Array.isArray(placeholder?.dynamicSourceAudit?.candidatePaths) || !Array.isArray(placeholder?.sourcePaths)) {
      fail("digital-human template placeholder candidate and source paths must be arrays");
    }
    if (!placeholder?.workingClipProfile || Object.values(placeholder.workingClipProfile).some((value) => value !== null)) {
      fail("digital-human template working clip profile must start unresolved");
    }
    if (!Array.isArray(digitalHumanTemplate.segments) || digitalHumanTemplate.segments.length !== 0) {
      fail("digital-human template segments must start empty");
    }
    if (digitalHumanTemplate.avatarDecision?.decision !== "pending" || digitalHumanTemplate.avatarDecision?.status !== "pending") fail("digital-human avatar decision must start pending");
    for (const field of ["id", "role", "scriptText", "decisionReason", "startSeconds", "endSeconds", "durationSeconds", "audioPath", "alternativeVisual", "status", "outputPath"]) {
      if (!digitalHumanTemplate.requiredSegmentFields?.includes(field)) fail(`digital-human template must document segment field: ${field}`);
    }
  }

  if (visualAssetsTemplate) {
    if (visualAssetsTemplate.schemaVersion !== 2) fail("prompts/visual-assets.json schemaVersion must be 2");
    if (visualAssetsTemplate.sourceConfig !== "config/media-sources.json") fail("visual asset template must reference config/media-sources.json");
    if (visualAssetsTemplate.balanceConfig !== "config/visual-balance.json" || visualAssetsTemplate.balancePreset !== "evidence-led-commentary") fail("visual asset template must reference the default visual balance preset");
    if (visualAssetsTemplate.status !== "pending-storyboard" || visualAssetsTemplate.mode !== "safe-auto") {
      fail("visual asset template must start pending-storyboard in safe-auto mode");
    }
    if (!Array.isArray(visualAssetsTemplate.scenes) || visualAssetsTemplate.scenes.length !== 0) fail("visual asset template scenes must start empty");
    for (const field of ["id", "startSeconds", "endSeconds", "sceneRole", "materialRequirement", "searchRequired", "semanticTarget", "queryVariants", "visualType", "decisionReason", "sourcePriority", "searchAttempts", "motionPreset", "fallback", "semanticReview", "candidates", "status"]) {
      if (!visualAssetsTemplate.requiredSceneFields?.includes(field)) fail(`visual asset template must document scene field: ${field}`);
    }
    if (visualAssetsTemplate.balanceReview?.status !== "pending") fail("visual balance review must start pending");
  }

  if (productionBriefTemplate) {
    if (productionBriefTemplate.schemaVersion !== 1 || productionBriefTemplate.status !== "pending" || productionBriefTemplate.productionMode !== "two-stage-avatar") fail("production brief template is invalid");
    if (productionBriefTemplate.phaseA?.userFacingPreviewProfile !== "content-lock-review" || productionBriefTemplate.phaseA?.paidAvatarAllowed !== false) fail("Phase A must use content-lock-review without paid avatar generation");
    if (JSON.stringify(productionBriefTemplate.phaseA?.onlyProvisionalElements) !== JSON.stringify(["avatar-lip-sync"])) {
      fail("Phase A may leave only avatar lip-sync provisional; resolution must already be 1080");
    }
    if (productionBriefTemplate.audio?.bgm?.required !== true || productionBriefTemplate.audio?.sfx?.mode !== "selective-required") fail("production brief must require BGM and selective SFX");
    if (productionBriefTemplate.visuals?.visualDirectionRef !== "logs/runs/<run-id>/visual-direction.json" || productionBriefTemplate.visuals?.visualDirectionResolved !== false) fail("production brief must track unresolved visual direction for the current run");
    if (productionBriefTemplate.delivery?.withBgmRequired !== true || productionBriefTemplate.delivery?.noBgmVariant !== "only-on-explicit-request") fail("production brief must default to with-BGM-only delivery");
  }

  if (sourceInventoryTemplate) {
    if (sourceInventoryTemplate.schemaVersion !== 1 || sourceInventoryTemplate.status !== "pending" || !Array.isArray(sourceInventoryTemplate.items) || sourceInventoryTemplate.items.length !== 0) fail("source inventory template must start empty and pending");
    if (sourceInventoryTemplate.sourceCapture?.expectedUserProvidedCount !== null || sourceInventoryTemplate.sourceCapture?.registeredUserProvidedCount !== 0 || sourceInventoryTemplate.sourceCapture?.complete !== false) fail("source inventory capture summary must start unresolved");
    for (const field of ["id", "origin", "sourceKind", "originalRef", "disposition", "rightsStatus", "processingStatus", "localFrozenPath", "usageSceneIds", "decisionReason"]) {
      if (!sourceInventoryTemplate.requiredItemFields?.includes(field)) fail(`source inventory template missing required item field ${field}`);
    }
  }

  if (assetManifestTemplate?.schemaVersion !== 1 || !Array.isArray(assetManifestTemplate?.assets)) {
    fail("prompts/asset-manifest.json must be a schemaVersion 1 asset list");
  }

  if (services) {
    if (services.jimeng?.maxCharactersPerSegment !== 120) fail("Jimeng segment limit must be 120 characters");
    if (services.fishAudio?.speed !== 1) fail("Fish Audio default speed must be 1.0x");
    if (services.localWhisper?.command !== "node scripts/fish-transcribe-run.mjs") fail("local Whisper must use scripts/fish-transcribe-run.mjs");
    if (services.localWhisper?.segmentTimeoutMsMin !== 180000) fail("local Whisper segment timeout floor must be 180000 ms");
    if (services.localWhisper?.segmentTimeoutMsPerAudioSecond !== 8000) fail("local Whisper must budget 8000 ms per audio second");
    if (services.localWhisper?.maxRetries !== 1) fail("local Whisper must retry a hung segment exactly once");
    if (services.localWhisper?.heartbeatMs !== 30000) fail("local Whisper must emit a heartbeat every 30 seconds");
    if (services.localWhisper?.allowSilentHang !== false) fail("local Whisper must not allow silent hangs");
    if (services.localWhisper?.unattendedContinue !== true) fail("local Whisper must continue unattended after a segment fallback");
    if (services.localWhisper?.onExhaustedRetries !== "duration-weighted-script-fallback") fail("local Whisper must fall back to duration-weighted script timing");
    if (services.localWhisper?.consecutiveExhaustedBeforeSkipRemaining !== 2) fail("local Whisper must skip remaining ASR after 2 exhausted segments");
    if (services.heygen?.voiceSource !== "external-audio-only") fail("HeyGen must use external audio only");
    if (services.visualAssets?.enabled !== true || services.visualAssets?.mode !== "safe-auto") fail("safe-auto visual assets service must be enabled");
    if (services.visualAssets?.config !== "config/media-sources.json") fail("visual assets service must reference config/media-sources.json");
    if (services.visualAssets?.allowArbitraryWebImages !== false || services.visualAssets?.unknownLicensePolicy !== "reject") {
      fail("visual assets service must block arbitrary web images and reject unknown licenses");
    }
    if (services.visualAssets?.requiresUserPreviewApproval !== true || services.visualAssets?.allowSilentFailover !== false) {
      fail("visual assets service must require preview approval and forbid silent failover");
    }
    if (services.hyperframes?.independentFromHeyGen !== true) fail("legacy HyperFrames archive must remain independent from HeyGen");
    if (services.hyperframes?.newWorkAllowed !== false) fail("HyperFrames must not accept new work");
    if (services.videoShotcraft?.enabled !== true || services.videoShotcraft?.masterTimeline !== false) fail("video-shotcraft must be enabled as a library, not a master timeline");
    if (services.remotion?.enabled !== true || services.remotion?.ownsNarrationOrCaptions !== true || services.remotion?.allowFullTimelineReplacement !== true) {
      fail("Remotion must own the master timeline, narration, and captions");
    }
    if (services.localEdlRunner?.preservesSource !== true || services.localEdlRunner?.allowOverwrite !== false) fail("local EDL runner must preserve source and refuse overwrite");
    if (services.videoUse?.enabled !== false || services.videoUse?.allowSilentFailover !== false) fail("unbundled Video Use must remain disabled without silent failover");
    if (services.elevenLabsScribe?.apiKeyEnv !== "ELEVENLABS_API_KEY") fail("ElevenLabs Scribe must read ELEVENLABS_API_KEY");
    if (services.elevenLabsScribe?.allowTts !== false) fail("ElevenLabs Scribe must remain transcription-only");
    if (services.elevenLabsScribe?.requiresExplicitApprovalForUncachedSource !== true) fail("uncached Scribe transcription must require approval");
  }

  if (runStateTemplate) {
    if (runStateTemplate.schemaVersion !== 4) fail("prompts/run-state.json schemaVersion must be 4");
    if (runStateTemplate.runType !== "production") fail("run state template must default to production");
    if (runStateTemplate.sourceMode !== "digital-human-generated") fail("run state template must default to digital-human-generated");
    if (runStateTemplate.generationPlan?.avatarUsagePolicyRef !== "config/project.json#workflow.avatarUsagePolicy") {
      fail("run state template must reference the project avatar usage policy");
    }
    if (runStateTemplate.generationPlan?.previewProfilesRef !== "config/project.json#workflow.previewProfiles") {
      fail("run state template must reference the project preview profiles");
    }
    if (runStateTemplate.generationPlan?.structureDraft) {
      fail("run state template must not schedule a structure-draft render");
    }
    if (runStateTemplate.generationPlan?.contentLockReview?.profile !== "content-lock-review" || runStateTemplate.generationPlan?.contentLockReview?.status !== "pending") {
      fail("run state template content lock review must start pending with the content-lock-review profile");
    }
    if (!String(runStateTemplate.generationPlan?.contentLockReview?.path || "").endsWith("content-lock-review-1080p.mp4")) {
      fail("run state template content lock review must target the 1080p preview path");
    }
    if (runStateTemplate.generationPlan?.productionBriefRef !== "logs/runs/YYYY-MM-DD_<topic-slug>_vN/production-brief.json") fail("run state template must reference the run production brief");
    if (runStateTemplate.generationPlan?.sourceInventoryRef !== "logs/runs/YYYY-MM-DD_<topic-slug>_vN/source-inventory.json") fail("run state template must reference the run source inventory");
    if (runStateTemplate.generationPlan?.visualDirectionRef !== "logs/runs/YYYY-MM-DD_<topic-slug>_vN/visual-direction.json") fail("run state template must reference the run visual direction");
    if (runStateTemplate.generationPlan?.avatarDecision?.decision !== "pending") fail("run state template avatar decision must start pending");
    if (runStateTemplate.generationPlan?.avatarSelectionStatus !== "pending-measured-audio") {
      fail("run state template avatar selection must wait for measured audio");
    }
    for (const stageName of ["productionContract", "sourceIntake", "masterMedia", "timelineContract", "semanticReview", "contentLockPreview", "contentLockApproval", "avatarDecision", "deliveryPackaging"]) {
      if (runStateTemplate.stages?.[stageName]?.status !== "pending") fail(`run state template ${stageName} stage must start pending`);
    }
    if (runStateTemplate.stages?.visualAssets?.status !== "pending") fail("run state template visualAssets stage must start pending");
    if (runStateTemplate.stages?.visualDirection?.status !== "pending") fail("run state template visualDirection stage must start pending");
    const editBranch = runStateTemplate.branches?.realFootageEdit;
    if (editBranch?.enabled !== false) fail("run state template realFootageEdit branch must default to disabled");
    for (const stageName of ["sourceImport", "wordTranscription", "editStrategyApproval", "roughCut", "cutPointQc"]) {
      if (editBranch?.stages?.[stageName]?.status !== "skipped") fail(`run state template realFootageEdit.${stageName} must default to skipped`);
    }
    if (runStateTemplate.stages?.qualityGates?.checks?.remotionCheck !== "pending") fail("run state template remotionCheck must start pending");
    if (runStateTemplate.stages?.qualityGates?.checks?.hyperframesCheck !== "skipped") fail("run state template hyperframesCheck must default to skipped");
    for (const checkName of ["previewRendered", "projectLint", "projectValidate", "mediaInspect", "previewFrames", "audioPackage", "sourceDisposition", "visualBalance", "semanticAssetReview", "visualDirectionPlan", "manualPlaybackAt1x"]) {
      if (runStateTemplate.stages?.qualityGates?.checks?.[checkName] !== "pending") fail(`run state template missing pending quality gate: ${checkName}`);
    }
    for (const checkName of ["sceneCoverage", "semanticAlignment", "forbiddenMisread", "avatarOcclusion", "captionSafeArea", "bakedTextOcr", "transitionContinuity", "visualDirectionMatch", "sourceAccuracy"]) {
      if (runStateTemplate.stages?.semanticReview?.checks?.[checkName] !== "pending") fail(`run state template missing pending semantic check: ${checkName}`);
    }
    for (const checkName of ["mediaInspect", "fullDecode", "videoSpec", "audioLoudness", "contentHash"]) {
      if (runStateTemplate.stages?.finalRender?.checks?.[checkName] !== "pending") fail(`run state template missing pending final-render check: ${checkName}`);
    }
  }

  if (sourceManifestTemplate?.schemaVersion !== 1 || !Array.isArray(sourceManifestTemplate?.sources)) {
    fail("prompts/source-manifest.json must be a schemaVersion 1 source list");
  }

  if (editPlanTemplate) {
    if (editPlanTemplate.schemaVersion !== 1) fail("prompts/edit-plan.json schemaVersion must be 1");
    if (editPlanTemplate.settings?.autoDeleteConfidenceThreshold !== 0.85) fail("edit plan auto-delete threshold must remain 0.85");
    if (editPlanTemplate.settings?.audioFadeMs !== 30) fail("edit plan template audio fade must remain 30ms");
    if (editPlanTemplate.settings?.allowSpeedChange !== false) fail("edit plan template must forbid speed changes");
    if (!Array.isArray(editPlanTemplate.intervals)) fail("edit plan template intervals must be an array");
  }

  const remotionTemplate = readJson("remotion/project-template.json");
  if (remotionTemplate) {
    if (remotionTemplate.schemaVersion !== 4) fail("remotion/project-template.json schemaVersion must be 4");
    if (remotionTemplate.engine !== "remotion") fail("Remotion project template must declare engine remotion");
    if (remotionTemplate.runType !== "production") fail("Remotion project template must default to production");
    if (remotionTemplate.timelineContractRef !== "logs/runs/<run-id>/timeline-contract.json") fail("Remotion project template must bind the run timeline contract");
    if (remotionTemplate.visualDirectionRef !== "logs/runs/<run-id>/visual-direction.json") fail("Remotion project template must bind the run visual direction");
    if (!("masterMediaSha256" in remotionTemplate) || !("transcriptSha256" in remotionTemplate)) fail("Remotion project template must bind master-media and transcript hashes");
    if (remotionTemplate.projectPath !== "remotion/<run-id>" || remotionTemplate.entryPath !== "remotion/<run-id>/src/index.ts") {
      fail("Remotion project template must use remotion/<run-id> paths");
    }
    if (!("targetDurationSeconds" in (remotionTemplate.timeline || {}))) fail("Remotion project template missing targetDurationSeconds");
    if (!("actualDurationSeconds" in (remotionTemplate.timeline || {}))) fail("Remotion project template missing actualDurationSeconds");
    if (!Array.isArray(remotionTemplate.timeline?.tracks?.broll)) fail("Remotion project template must include a broll track");
    if (!Array.isArray(remotionTemplate.timeline?.tracks?.shotcraft)) fail("Remotion project template must include a shotcraft track");
    if (remotionTemplate.quality?.semanticReview !== "pending") fail("Remotion project template must include semantic review");
    if (remotionTemplate.quality?.visualDirectionMatch !== "pending") fail("Remotion project template must include visual direction review");
    if (remotionTemplate.quality?.remotionCheck !== "pending") fail("Remotion project template remotionCheck must start pending");
    if (remotionTemplate.render?.profilesRef !== "config/project.json#workflow.previewProfiles") fail("Remotion project template must reference the preview profiles");
    if (remotionTemplate.render?.structureDraft) {
      fail("Remotion project template must not include a structure-draft render");
    }
    if (remotionTemplate.render?.contentLockReview?.profile !== "content-lock-review" || remotionTemplate.render?.contentLockReview?.status !== "pending") {
      fail("Remotion project template must include the pending 1080p content lock review");
    }
    if (!String(remotionTemplate.render?.contentLockReview?.path || "").endsWith("content-lock-review-1080p.mp4")) {
      fail("Remotion project template content lock review must target the 1080p preview path");
    }
    if (remotionTemplate.render?.finalPath !== "output/<run-id>/video.mp4") fail("Remotion final path must use the publishable delivery directory");
    if (remotionTemplate.render?.finalOutputVariant !== "with-bgm") fail("Remotion project template must default to a with-BGM final");
    if (remotionTemplate.render?.optionalNoBgmPath !== null) fail("Remotion project template must not predeclare a no-BGM delivery unless explicitly requested");
  }

  const remotionPackageTemplate = readJson("remotion/package-template.json");
  if (remotionPackageTemplate) {
    if (remotionPackageTemplate.private !== true || remotionPackageTemplate.type !== "module") {
      fail("remotion/package-template.json must be a private ESM Remotion package");
    }
    if (!remotionPackageTemplate.scripts?.studio || !remotionPackageTemplate.scripts?.lint) {
      fail("remotion/package-template.json must include studio and lint scripts");
    }
    if (Object.keys(remotionPackageTemplate.scripts || {}).some((name) => String(name).startsWith("render"))) {
      fail("remotion/package-template.json must not include render scripts; use npm run render:profile from video-agent/");
    }
    assertRemotionPackageScriptsAreFullRes("remotion/package-template.json", remotionPackageTemplate);
  }
  assertCurrentRemotionProjectsHaveFullResScripts();

  const envExample = readFileSync(join(projectRoot, ".env.example"), "utf8");
  for (const variable of ["OPENAI_API_KEY", "HEYGEN_API_KEY", "HEYGEN_AVATAR_ID", "FISH_API_KEY", "FISH_VOICE_ID", "FISH_MODEL", "ELEVENLABS_API_KEY", "PEXELS_API_KEY", "PIXABAY_API_KEY", "OPENVERSE_CLIENT_ID", "OPENVERSE_CLIENT_SECRET"]) {
    if (!new RegExp(`^${variable}=`, "m").test(envExample)) fail(`missing .env.example variable: ${variable}`);
  }
  if (!process.exitCode) console.log("validate passed: structure, JSON, backend boundaries, gates, and env template are valid");
}

const allowedRunTypes = new Set(["smoke-test", "prototype", "production"]);
const allowedSourceModes = new Set(["digital-human-generated", "recorded-talking-head"]);
const allowedStatuses = new Set(["pending", "running", "succeeded", "failed", "skipped"]);
const requiredGateChecks = [
  "previewRendered",
  "projectLint",
  "projectValidate",
  "mediaInspect",
  "previewFrames",
  "manualPlaybackAt1x"
];

function runDirectory(runId) {
  if (!/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId || "")) {
    throw new Error("run id must match YYYY-MM-DD_<topic-slug>_vN");
  }
  return join(projectRoot, "logs", "runs", runId);
}

function safeProjectPath(relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0) return null;
  const absolutePath = resolve(projectRoot, relativePath);
  if (absolutePath !== projectRoot && !absolutePath.startsWith(`${projectRoot}${sep}`)) return null;
  return absolutePath;
}

function projectFileExists(relativePath) {
  const absolutePath = safeProjectPath(relativePath);
  return Boolean(absolutePath && existsSync(absolutePath) && statSync(absolutePath).isFile());
}

function readAbsoluteJson(absolutePath, label) {
  try {
    return JSON.parse(readFileSync(absolutePath, "utf8"));
  } catch (error) {
    fail(`${label} is invalid JSON: ${error.message}`);
    return null;
  }
}

function validateTimelineContractForRun(runId, state, directory, requireLocked) {
  const contractPath = join(directory, "timeline-contract.json");
  if (!existsSync(contractPath)) {
    fail(`run ${runId} missing file: timeline-contract.json`);
    return null;
  }
  const contract = readAbsoluteJson(contractPath, `run ${runId} timeline-contract.json`);
  if (!contract) return null;
  if (contract.schemaVersion !== 1) fail(`run ${runId} timeline contract schemaVersion must be 1`);
  if (contract.runId !== runId) fail(`run ${runId} timeline contract runId does not match directory`);
  if (contract.sourceMode !== state.sourceMode) fail(`run ${runId} timeline contract sourceMode must match state.json`);
  const remotionMaster = contract.engine === "remotion"
    && contract.ownership?.masterTimeline === "remotion"
    && contract.ownership?.narration === "remotion"
    && contract.ownership?.captions === "remotion"
    && contract.ownership?.musicAndMix === "remotion"
    && contract.ownership?.complexInsertRenderer === "remotion";
  const legacyHyperframes = contract.ownership?.masterTimeline === "hyperframes"
    && contract.ownership?.narration === "hyperframes"
    && contract.ownership?.captions === "hyperframes"
    && contract.ownership?.musicAndMix === "hyperframes"
    && contract.ownership?.complexInsertRenderer === "remotion";
  if (!remotionMaster && !legacyHyperframes) {
    fail(`run ${runId} timeline contract has invalid renderer ownership`);
  }
  if (!requireLocked) return contract;
  if (contract.status !== "locked") fail(`run ${runId} timeline contract must be locked before dependent stages succeed`);

  const duration = Number(contract.timeline?.durationSeconds);
  const tolerance = Number(contract.timeline?.coverageToleranceSeconds);
  if (!(duration > 0)) fail(`run ${runId} timeline contract duration must be positive`);
  if (!(tolerance >= 0 && tolerance <= 0.25)) fail(`run ${runId} timeline coverage tolerance must be within 0–0.25 seconds`);
  if (contract.timeline?.width !== 1920 || contract.timeline?.height !== 1080 || contract.timeline?.frameRate !== 30) {
    fail(`run ${runId} timeline contract must use 1920x1080 at 30fps`);
  }
  for (const [label, media] of [["master media", contract.masterMedia], ["transcript", contract.transcript]]) {
    if (!media?.path || !projectFileExists(media.path)) {
      fail(`run ${runId} timeline ${label} is missing`);
      continue;
    }
    if (!isSha256(media.sha256)) fail(`run ${runId} timeline ${label} requires SHA-256`);
    else if (sha256File(safeProjectPath(media.path)) !== media.sha256) fail(`run ${runId} timeline ${label} hash is stale`);
  }
  if (Math.abs(Number(contract.masterMedia?.durationSeconds) - duration) > 0.05) fail(`run ${runId} master-media duration must match timeline duration`);
  if (!Array.isArray(contract.scenes) || contract.scenes.length === 0) {
    fail(`run ${runId} locked timeline contract requires scenes`);
    return contract;
  }

  const allowedRenderers = remotionMaster
    ? new Set(["remotion-native", "remotion-shotcraft"])
    : new Set(["hyperframes-native", "remotion-shotcraft"]);
  const seenIds = new Set();
  let previousEnd = 0;
  for (const scene of contract.scenes) {
    const prefix = `run ${runId} timeline scene ${scene.id || "unknown"}`;
    if (!/^scene-[a-z0-9-]+$/.test(scene.id || "")) fail(`${prefix} has an invalid id`);
    if (seenIds.has(scene.id)) fail(`${prefix} is duplicated`);
    seenIds.add(scene.id);
    const start = Number(scene.startSeconds);
    const end = Number(scene.endSeconds);
    if (!(start >= 0 && end > start && end <= duration + tolerance)) fail(`${prefix} has invalid timing`);
    if (Math.abs(start - previousEnd) > tolerance) fail(`${prefix} leaves a gap or overlap larger than ${tolerance}s`);
    previousEnd = end;
    for (const field of ["spokenText", "semanticIntent", "visualClaim", "forbiddenMisread"]) {
      if (!scene[field] || typeof scene[field] !== "string") fail(`${prefix} requires ${field}`);
    }
    if (!allowedRenderers.has(scene.renderer)) fail(`${prefix} has invalid renderer ${scene.renderer}`);
    if (typeof scene.avatar?.visible !== "boolean") fail(`${prefix} avatar.visible must be boolean`);
    if (scene.avatar?.visible === true) {
      if (!isNormalizedRect(scene.avatar.faceBBox)) fail(`${prefix} visible avatar requires a normalized faceBBox`);
      if (!scene.avatar.motionPurpose) fail(`${prefix} visible avatar requires a motionPurpose`);
      if (scene.renderer === "remotion-shotcraft") fail(`${prefix} cannot use a baked Remotion insert while the avatar is visible`);
    }
    if (scene.avatar?.visible === false && scene.avatar?.faceBBox !== null) fail(`${prefix} hidden avatar must use faceBBox=null`);
    if (!isNormalizedRect(scene.captionSafeZone)) fail(`${prefix} requires a normalized captionSafeZone`);
    if (!isNormalizedRect(scene.occupiedRegion)) fail(`${prefix} requires a normalized occupiedRegion`);
    if (!scene.transitionIntent?.entry || !scene.transitionIntent?.exit || Number(scene.transitionIntent?.handleFrames) < 3) {
      fail(`${prefix} requires entry/exit intent and at least three handle frames`);
    }
    if (!Array.isArray(scene.assetRefs)) fail(`${prefix} assetRefs must be an array`);
  }
  if (Math.abs(previousEnd - duration) > tolerance) fail(`run ${runId} timeline scenes do not cover the locked duration`);
  return contract;
}

const previewContainerDurationToleranceSeconds = 0.16;

const semanticCheckNames = [
  "sceneCoverage",
  "semanticAlignment",
  "forbiddenMisread",
  "avatarOcclusion",
  "captionSafeArea",
  "bakedTextOcr",
  "transitionContinuity",
  "sourceAccuracy"
];

function validateSemanticQcForRun(runId, state, directory, contract) {
  const stage = state.stages?.semanticReview;
  if (!stage || stage.status !== "succeeded") return;
  if (state.stages?.qualityGates?.status !== "succeeded") fail(`run ${runId} semantic review cannot succeed before preview quality gates`);
  const reportPath = join(directory, "semantic-qc.json");
  if (stage.report !== `logs/runs/${runId}/semantic-qc.json`) fail(`run ${runId} semanticReview.report must point to the run semantic-qc.json`);
  if (!existsSync(reportPath)) {
    fail(`run ${runId} semanticReview succeeded but semantic-qc.json is missing`);
    return;
  }
  const report = readAbsoluteJson(reportPath, `run ${runId} semantic-qc.json`);
  if (!report) return;
  if (report.schemaVersion !== 1 || report.runId !== runId || report.status !== "passed") fail(`run ${runId} semantic QC identity or status is invalid`);
  const expectedContractRef = `logs/runs/${runId}/timeline-contract.json`;
  if (report.timelineContractRef !== expectedContractRef) fail(`run ${runId} semantic QC must reference ${expectedContractRef}`);
  const hasVisualDirection = Boolean(state.stages?.visualDirection);
  if (hasVisualDirection && report.visualDirectionRef !== `logs/runs/${runId}/visual-direction.json`) fail(`run ${runId} semantic QC must reference visual-direction.json`);
  if (!projectFileExists(report.preview?.path) || !isSha256(report.preview?.sha256)) fail(`run ${runId} semantic QC requires the reviewed preview and SHA-256`);
  else if (sha256File(safeProjectPath(report.preview.path)) !== report.preview.sha256) fail(`run ${runId} semantic QC preview hash is stale`);
  if (report.preview?.path !== state.stages?.qualityGates?.previewMedia) fail(`run ${runId} semantic QC must review the quality-gate preview`);
  if (Math.abs(Number(report.preview?.durationSeconds) - Number(contract?.timeline?.durationSeconds)) > previewContainerDurationToleranceSeconds) fail(`run ${runId} semantic QC preview duration must match the locked timeline`);
  const requiredSemanticCheckNames = hasVisualDirection ? [...semanticCheckNames, "visualDirectionMatch"] : semanticCheckNames;
  for (const checkName of requiredSemanticCheckNames) {
    if (report.checks?.[checkName] !== "succeeded") fail(`run ${runId} semantic QC ${checkName} must succeed`);
    if (stage.checks?.[checkName] !== report.checks?.[checkName]) fail(`run ${runId} state semantic check ${checkName} must match semantic-qc.json`);
  }
  if (!Array.isArray(report.unresolvedIssues) || report.unresolvedIssues.length !== 0) fail(`run ${runId} semantic QC cannot pass with unresolved issues`);
  if (!report.reviewedAt || !report.reviewer) fail(`run ${runId} semantic QC requires reviewer and reviewedAt`);
  const sceneMap = new Map((contract?.scenes || []).map((scene) => [scene.id, scene]));
  if (!Array.isArray(report.shots) || report.shots.length !== sceneMap.size) fail(`run ${runId} semantic QC must review every timeline scene`);
  const reviewedScenes = new Set();
  for (const shot of report.shots || []) {
    const scene = sceneMap.get(shot.sceneId);
    if (!scene || reviewedScenes.has(shot.sceneId)) fail(`run ${runId} semantic QC has an unknown or duplicated scene ${shot.sceneId}`);
    reviewedScenes.add(shot.sceneId);
    if (!Array.isArray(shot.sampleTimestamps) || shot.sampleTimestamps.length !== 3) fail(`run ${runId} semantic QC ${shot.sceneId} requires entry/mid/exit timestamps`);
    if (!Array.isArray(shot.sampleFrames) || shot.sampleFrames.length !== 3 || shot.sampleFrames.some((path) => !projectFileExists(path))) {
      fail(`run ${runId} semantic QC ${shot.sceneId} requires three extracted sample frames`);
    }
    const frameDuration = 1 / Number(contract.timeline.frameRate);
    const sceneStart = Number(scene.startSeconds);
    const sceneEnd = Number(scene.endSeconds);
    const expectedTimestamps = [
      Math.min(sceneEnd - frameDuration, sceneStart + frameDuration),
      sceneStart + (sceneEnd - sceneStart) / 2,
      Math.max(sceneStart + frameDuration, sceneEnd - frameDuration)
    ].map((value) => Math.max(sceneStart, Math.min(sceneEnd - 0.001, value)));
    if ((shot.sampleTimestamps || []).some((value, index) => Math.abs(Number(value) - expectedTimestamps[index]) > 0.05)) {
      fail(`run ${runId} semantic QC ${shot.sceneId} samples must represent entry, midpoint, and exit`);
    }
    const shotCheckNames = hasVisualDirection
      ? ["semanticAlignment", "forbiddenMisread", "avatarOcclusion", "captionSafeArea", "bakedTextOcr", "transitionContinuity", "visualDirectionMatch", "sourceAccuracy"]
      : ["semanticAlignment", "forbiddenMisread", "avatarOcclusion", "captionSafeArea", "bakedTextOcr", "transitionContinuity", "sourceAccuracy"];
    for (const checkName of shotCheckNames) {
      if (shot[checkName] !== "succeeded") fail(`run ${runId} semantic QC ${shot.sceneId}.${checkName} must succeed`);
    }
  }
}

function validateDeliveryForRun(runId, state) {
  const stage = state.stages?.deliveryPackaging;
  if (!stage || stage.status !== "succeeded") return;
  if (state.runType !== "production") fail(`run ${runId} only production runs may complete a publishable delivery package`);
  if (state.stages?.finalRender?.status !== "succeeded") fail(`run ${runId} delivery packaging cannot succeed before final render`);
  const expectedManifest = `output/${runId}/delivery-manifest.json`;
  if (stage.manifest !== expectedManifest || !projectFileExists(expectedManifest)) {
    fail(`run ${runId} delivery package manifest is missing or misplaced`);
    return;
  }
  const manifest = readAbsoluteJson(safeProjectPath(expectedManifest), `run ${runId} delivery-manifest.json`);
  if (!manifest) return;
  if (manifest.schemaVersion !== 1 || manifest.runId !== runId || manifest.status !== "ready") fail(`run ${runId} delivery manifest identity or status is invalid`);
  const expectedVideo = `output/${runId}/video.mp4`;
  if (state.stages?.finalRender?.finalPath !== expectedVideo) fail(`run ${runId} finalRender.finalPath must be ${expectedVideo}`);
  if (manifest.finalVideo?.path !== expectedVideo || !projectFileExists(expectedVideo)) fail(`run ${runId} publishable video is missing or misplaced`);
  else {
    if (manifest.finalVideo.width !== 1920 || manifest.finalVideo.height !== 1080 || manifest.finalVideo.frameRate !== 30 || manifest.finalVideo.videoCodec !== "h264" || manifest.finalVideo.pixelFormat !== "yuv420p" || manifest.finalVideo.audioCodec !== "aac" || manifest.finalVideo.audioSampleRate !== 48000) {
      fail(`run ${runId} delivery manifest declares an invalid media profile`);
    }
    if (!isSha256(manifest.finalVideo.sha256) || sha256File(safeProjectPath(expectedVideo)) !== manifest.finalVideo.sha256) fail(`run ${runId} final video SHA-256 is missing or stale`);
    const probe = runProbe(safeProjectPath(expectedVideo));
    const video = probe.streams?.find((stream) => stream.codec_type === "video");
    const audio = probe.streams?.find((stream) => stream.codec_type === "audio");
    const fpsParts = String(video?.avg_frame_rate || "0/1").split("/").map(Number);
    const fps = fpsParts[1] ? fpsParts[0] / fpsParts[1] : 0;
    if (video?.width !== 1920 || video?.height !== 1080 || video?.codec_name !== "h264" || video?.pix_fmt !== "yuv420p" || Math.abs(fps - 30) > 0.001) {
      fail(`run ${runId} final video does not match the publishable video profile`);
    }
    if (audio?.codec_name !== "aac" || Number(audio?.sample_rate) !== 48000) fail(`run ${runId} final audio must be AAC at 48kHz`);
  }
  const expectedArtifacts = {
    subtitles: `output/${runId}/subtitles.srt`,
    sources: `output/${runId}/sources.md`,
    licenseManifest: `output/${runId}/asset-license-manifest.json`,
    qualityReport: `output/${runId}/quality-report.md`
  };
  for (const [key, expectedPath] of Object.entries(expectedArtifacts)) {
    if (manifest.artifacts?.[key] !== expectedPath || !projectFileExists(expectedPath)) fail(`run ${runId} delivery artifact ${key} is missing or misplaced`);
  }
  // 封面与发布文案为可选交付物；只有本次实际生产时才校验位置与规格。
  const optionalArtifacts = {
    cover: `output/${runId}/cover-3x4.jpg`,
    publishCopy: `output/${runId}/publish-copy.md`
  };
  for (const [key, expectedPath] of Object.entries(optionalArtifacts)) {
    const declared = manifest.artifacts?.[key];
    if (declared === undefined || declared === null) continue;
    if (declared !== expectedPath || !projectFileExists(expectedPath)) fail(`run ${runId} optional delivery artifact ${key} is declared but missing or misplaced`);
  }
  const coverPath = manifest.artifacts?.cover ? safeProjectPath(optionalArtifacts.cover) : null;
  if (coverPath && existsSync(coverPath)) {
    const coverProbe = runProbe(coverPath);
    const cover = coverProbe.streams?.find((stream) => stream.codec_type === "video");
    if (cover?.width !== 1080 || cover?.height !== 1440) fail(`run ${runId} cover must be 1080x1440`);
  }
  for (const checkName of ["finalMediaInspect", "fullDecode", "semanticQc", "manualPlaybackAt1x", "factsAndSources", "rightsAndLicenses", "costsFinalized", "userPreviewApproval"]) {
    if (manifest.checks?.[checkName] !== "succeeded") fail(`run ${runId} delivery check ${checkName} must succeed`);
  }
  if (!Array.isArray(manifest.unresolvedRisks) || manifest.unresolvedRisks.length !== 0) fail(`run ${runId} publishable delivery cannot contain unresolved risks`);
  if (!manifest.createdAt) fail(`run ${runId} delivery manifest requires createdAt`);
}

function loadAvatarPlan(directory, runId) {
  const planPath = join(directory, "digital-human-segments.json");
  try {
    return JSON.parse(readFileSync(planPath, "utf8"));
  } catch (error) {
    fail(`run ${runId} digital-human-segments.json is invalid: ${error.message}`);
    return null;
  }
}

function validateLocalPlaceholderPreview(runId, plan, selection, policy, allowNoAvatar) {
  const placeholder = selection.localPlaceholderPreview || {};
  if (placeholder.status !== "succeeded" || !projectFileExists(placeholder.path)) {
    fail(`run ${runId} requires a completed local placeholder preview`);
    return;
  }

  // Schema 2 plans remain valid as historical runs. Schemas 3 and 4 turn the
  // preferred dynamic placeholder behavior into an auditable contract.
  if (![3, 4].includes(plan.schemaVersion)) return;

  const placeholderPolicy = policy.placeholderPolicy || {};
  const allowedModes = new Set(placeholderPolicy.allowedModes || []);
  const mode = placeholder.mode;
  const expectedTier = plan.schemaVersion === 4 ? "content-lock-review" : "structure-draft";
  if (placeholder.previewTier !== expectedTier) fail(`run ${runId} local avatar placeholder must use the ${expectedTier} preview tier`);
  if (!allowedModes.has(mode)) fail(`run ${runId} has invalid avatar placeholder mode: ${mode}`);

  const audit = placeholder.dynamicSourceAudit || {};
  if (placeholderPolicy.requireDynamicSourceAudit === true) {
    if (audit.status !== "succeeded" || typeof audit.available !== "boolean" || !audit.checkedAt) {
      fail(`run ${runId} requires a completed dynamic avatar source audit`);
    }
    for (const root of ["assets/video", "logs/previews"]) {
      if (!Array.isArray(audit.searchedRoots) || !audit.searchedRoots.includes(root)) {
        fail(`run ${runId} dynamic avatar source audit must search ${root}`);
      }
    }
    if (!Array.isArray(audit.candidatePaths)) fail(`run ${runId} dynamic avatar source audit candidatePaths must be an array`);
    if (audit.available === true && (audit.candidatePaths.length === 0 || !audit.candidatePaths.some(projectFileExists))) {
      fail(`run ${runId} reports an available dynamic avatar source without a local candidate`);
    }
  }

  if (allowNoAvatar && mode === "none") return;
  if (mode === "none") fail(`run ${runId} cannot use placeholder mode none when avatar segments are selected`);

  const dynamicModes = new Set(["dynamic-authorized-non-lipsync", "dynamic-cached-lipsync"]);
  const sourcePaths = Array.isArray(placeholder.sourcePaths) ? placeholder.sourcePaths : [];
  if (sourcePaths.length === 0 || sourcePaths.some((path) => !projectFileExists(path))) {
    fail(`run ${runId} avatar placeholder requires valid local sourcePaths`);
  }

  if (audit.available === true && placeholderPolicy.requireDynamicWhenAuthorizedCacheAvailable === true && !dynamicModes.has(mode)) {
    fail(`run ${runId} found an authorized dynamic avatar source and may not fall back to a static image`);
  }

  if (dynamicModes.has(mode)) {
    if (audit.available !== true) fail(`run ${runId} dynamic avatar placeholder requires an audit-confirmed dynamic source`);
    const clipProfile = placeholder.workingClipProfile || {};
    if (placeholderPolicy.requireIndependentSilentCfrClips === true && (
      clipProfile.videoOnly !== true
      || clipProfile.cfr !== true
      || Number(clipProfile.frameRate) !== 30
      || clipProfile.eachStartsAtZero !== true
      || clipProfile.durationRangePassed !== true
    )) {
      fail(`run ${runId} dynamic avatar placeholders must be independent silent CFR30 clips starting at zero and passing the 4–8 second duration check`);
    }
    if (mode === "dynamic-authorized-non-lipsync" && placeholder.visibleDisclosure !== placeholderPolicy.nonLipSyncDisclosure) {
      fail(`run ${runId} dynamic non-lipsync placeholder must visibly disclose: ${placeholderPolicy.nonLipSyncDisclosure}`);
    }
    for (const sourcePath of sourcePaths) {
      try {
        const probe = runProbe(safeProjectPath(sourcePath));
        const duration = Number(probe.format?.duration || 0);
        const videoStreams = (probe.streams || []).filter((stream) => stream.codec_type === "video");
        const audioStreams = (probe.streams || []).filter((stream) => stream.codec_type === "audio");
        const [avgNumerator, avgDenominator] = String(videoStreams[0]?.avg_frame_rate || "0/1").split("/").map(Number);
        const [realNumerator, realDenominator] = String(videoStreams[0]?.r_frame_rate || "0/1").split("/").map(Number);
        const averageFrameRate = avgDenominator ? avgNumerator / avgDenominator : 0;
        const realFrameRate = realDenominator ? realNumerator / realDenominator : 0;
        const minSeconds = Number(placeholderPolicy.dynamicClipDurationSeconds?.min);
        const maxSeconds = Number(placeholderPolicy.dynamicClipDurationSeconds?.max);
        if (videoStreams.length !== 1 || audioStreams.length !== 0) {
          fail(`run ${runId} dynamic avatar working clip must contain one video stream and no audio: ${sourcePath}`);
        }
        if (Math.abs(averageFrameRate - 30) > 0.01 || Math.abs(realFrameRate - 30) > 0.01 || duration < minSeconds - 0.05 || duration > maxSeconds + 0.05) {
          fail(`run ${runId} dynamic avatar working clip must be CFR30 and ${minSeconds}–${maxSeconds}s: ${sourcePath}`);
        }
      } catch (error) {
        fail(`run ${runId} could not inspect dynamic avatar working clip ${sourcePath}: ${error.message}`);
      }
    }
  }

  if (mode === "static-layout-only") {
    if (audit.available !== false) fail(`run ${runId} static avatar fallback requires a completed audit with no dynamic source available`);
    if (placeholderPolicy.staticFallbackRequiresReason === true && !String(placeholder.staticFallbackReason || "").trim()) {
      fail(`run ${runId} static avatar fallback requires an explicit reason`);
    }
  }
}

function validateAvatarPlan(runId, plan, requireReady) {
  if (!plan) return;
  if (![2, 3, 4].includes(plan.schemaVersion)) fail(`run ${runId} digital-human-segments.json schemaVersion must be 2, 3, or 4`);
  if (plan.avatarUsagePolicyRef !== "config/project.json#workflow.avatarUsagePolicy") {
    fail(`run ${runId} avatar plan must reference the project avatar usage policy`);
  }

  const selection = plan.selection || {};
  const allowedSelectionStatuses = new Set(["pending-measured-audio", "draft", "ready", "not-needed", "override-approved"]);
  const allowedPolicyStatuses = new Set(["pending", "pass", "override-approved"]);
  if (!allowedSelectionStatuses.has(selection.status)) fail(`run ${runId} has invalid avatar selection status: ${selection.status}`);
  if (!allowedPolicyStatuses.has(selection.policyStatus)) fail(`run ${runId} has invalid avatar policy status: ${selection.policyStatus}`);
  if (!Array.isArray(plan.segments)) fail(`run ${runId} avatar segments must be an array`);
  if (!requireReady) return;

  if (!new Set(["ready", "not-needed", "override-approved"]).has(selection.status)) {
    fail(`run ${runId} avatar selection must be ready before avatarSegments succeeds`);
  }
  if (!new Set(["pass", "override-approved"]).has(selection.policyStatus)) {
    fail(`run ${runId} avatar policy must pass before avatarSegments succeeds`);
  }

  const measuredAudioSeconds = Number(selection.measuredAudioSeconds);
  const selectedAvatarSeconds = Number(selection.selectedAvatarSeconds);
  const coverageRatio = Number(selection.coverageRatio);
  if (!(measuredAudioSeconds > 0)) fail(`run ${runId} avatar selection requires measured audio seconds`);
  if (selection.status === "not-needed") {
    const project = readJson("config/project.json");
    const policy = project?.workflow?.avatarUsagePolicy || {};
    const zeroPlan = policy.allowZeroAvatarSegments === true
      && selectedAvatarSeconds === 0
      && coverageRatio === 0
      && Number(selection.segmentCount) === 0
      && plan.segments.length === 0
      && selection.policyStatus === "pass";
    if (!zeroPlan) fail(`run ${runId} not-needed avatar selection must contain measured audio and zero selected segments`);
    if (policy.requireLocalPlaceholderPreview === true) {
      validateLocalPlaceholderPreview(runId, plan, selection, policy, true);
    }
    return;
  }
  if (!(selectedAvatarSeconds > 0)) fail(`run ${runId} avatar selection requires positive selected seconds`);
  if (Number(selection.segmentCount) !== plan.segments.length || plan.segments.length === 0) {
    fail(`run ${runId} avatar segmentCount must match a non-empty segments array`);
  }

  const project = readJson("config/project.json");
  const policy = project?.workflow?.avatarUsagePolicy || {};
  let durationTotal = 0;
  let previousEnd = -1;
  let durationViolation = false;
  for (const segment of plan.segments) {
    const start = Number(segment.startSeconds);
    const end = Number(segment.endSeconds);
    const duration = Number(segment.durationSeconds);
    if (!segment.id || !segment.role || !segment.scriptText) fail(`run ${runId} avatar segment is missing id, role, or scriptText`);
    if (plan.schemaVersion === 4 && !segment.alternativeVisual) fail(`run ${runId} avatar segment ${segment.id || "unknown"} requires a planned alternative visual before content lock`);
    if (policy.requireDecisionReason === true && !segment.decisionReason) fail(`run ${runId} avatar segment ${segment.id || "unknown"} lacks a decision reason`);
    if (!(start >= 0 && end > start && duration > 0)) fail(`run ${runId} avatar segment ${segment.id || "unknown"} has invalid timing`);
    if (Math.abs((end - start) - duration) > 0.05) fail(`run ${runId} avatar segment ${segment.id || "unknown"} duration does not match its range`);
    if (start < previousEnd - 0.01) fail(`run ${runId} avatar segments overlap or are not ordered`);
    if (end > measuredAudioSeconds + 0.05) fail(`run ${runId} avatar segment ${segment.id || "unknown"} exceeds measured audio`);
    if (duration < Number(policy.minSegmentSeconds) - 0.01 || duration > Number(policy.maxSegmentSeconds) + 0.01) durationViolation = true;
    durationTotal += duration;
    previousEnd = end;
  }

  if (Math.abs(durationTotal - selectedAvatarSeconds) > 0.1) fail(`run ${runId} selectedAvatarSeconds does not match segment durations`);
  const expectedCoverage = Number((selectedAvatarSeconds / measuredAudioSeconds).toFixed(4));
  if (Math.abs(coverageRatio - expectedCoverage) > 0.0001) fail(`run ${runId} avatar coverageRatio must equal ${expectedCoverage}`);

  const secondsLimit = measuredAudioSeconds * Number(policy.maxAvatarSecondsPer60) / 60;
  const segmentLimit = Math.max(1, Math.ceil(measuredAudioSeconds * Number(policy.maxAvatarSegmentsPer60) / 60));
  const exceedsPolicy = selectedAvatarSeconds > secondsLimit + 0.05 || plan.segments.length > segmentLimit || durationViolation;
  const override = selection.policyOverrideApproval || {};
  if (exceedsPolicy && (!override.approvedAt || !override.approvalScope || selection.policyStatus !== "override-approved")) {
    fail(`run ${runId} avatar plan exceeds hard limits without an explicit policy override approval`);
  }
  if (!exceedsPolicy && selection.policyStatus !== "pass") fail(`run ${runId} avatar plan is within limits and policyStatus must be pass`);

  if (policy.requireLocalPlaceholderPreview === true) {
    validateLocalPlaceholderPreview(runId, plan, selection, policy, false);
  }
}

function readRunState(runId) {
  const statePath = join(runDirectory(runId), "state.json");
  if (!existsSync(statePath)) throw new Error(`state file not found: logs/runs/${runId}/state.json`);
  try {
    return JSON.parse(readFileSync(statePath, "utf8"));
  } catch (error) {
    throw new Error(`logs/runs/${runId}/state.json is not valid JSON: ${error.message}`);
  }
}

function validateVisualAssetsForRun(runId, state, directory) {
  if (!state.stages?.visualAssets) return;
  const planPath = join(directory, "visual-assets.json");
  const manifestPath = join(directory, "asset-manifest.json");
  if (!existsSync(planPath)) {
    fail(`run ${runId} visualAssets stage exists but visual-assets.json is missing`);
    return;
  }
  if (!existsSync(manifestPath)) {
    fail(`run ${runId} visualAssets stage exists but asset-manifest.json is missing`);
    return;
  }
  const result = spawnSync(process.execPath, [join(projectRoot, "scripts", "visual-assets.mjs"), "validate", "--run", runId], { encoding: "utf8" });
  if (result.status !== 0) fail(`run ${runId} visual asset validation failed: ${(result.stderr || result.stdout).trim()}`);
  let plan;
  try {
    plan = JSON.parse(readFileSync(planPath, "utf8"));
  } catch (error) {
    fail(`run ${runId} visual-assets.json is invalid: ${error.message}`);
    return;
  }
  const requireReady = state.stages.visualAssets.status === "succeeded" || state.stages?.composition?.status === "succeeded";
  if (requireReady && plan.status !== "ready") fail(`run ${runId} visual assets must be ready before visualAssets or composition succeeds`);
}

function validateRun(runId) {
  const errorsBefore = process.exitCode ? 1 : 0;
  const directory = runDirectory(runId);
  if (!existsSync(directory) || !statSync(directory).isDirectory()) throw new Error(`run directory not found: logs/runs/${runId}`);

  const state = readRunState(runId);
  const usesPublishableContract = [3, 4].includes(state.schemaVersion);
  const usesTwoStageContract = state.schemaVersion === 4;
  const sourceMode = state.sourceMode || "digital-human-generated";
  const requiredRunFiles = [
    "state.json",
    "goal-analysis.md",
    "research.md",
    "storyboard.md",
    "subtitles.md",
    "run-log.md",
    "lessons.md"
  ];
  if (sourceMode === "digital-human-generated") requiredRunFiles.push("script.md", "digital-human-segments.json");
  if (state.stages?.visualAssets) requiredRunFiles.push("visual-assets.json", "asset-manifest.json");
  if (state.stages?.visualDirection) requiredRunFiles.push("visual-direction.json");
  if (state.stages?.motionDesign) requiredRunFiles.push("shotcraft-plan.json");
  if (usesPublishableContract) requiredRunFiles.push("timeline-contract.json");
  if (usesTwoStageContract) requiredRunFiles.push("production-brief.json", "source-inventory.json");
  for (const name of requiredRunFiles) {
    const absolutePath = join(directory, name);
    if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) fail(`run ${runId} missing file: ${name}`);
  }

  if (![2, 3, 4].includes(state.schemaVersion)) fail(`run ${runId} schemaVersion must be 2, 3, or 4`);
  if (state.runId !== runId) fail(`run ${runId} state.runId does not match directory`);
  if (runDateOnOrAfter(runId, state, FULL_RES_RENDER_POLICY_START)) {
    const remotionPackageRel = `remotion/${runId}/package.json`;
    const compositionPkg = state.stages?.composition?.projectPath;
    const candidates = [remotionPackageRel];
    if (typeof compositionPkg === "string" && compositionPkg.endsWith("package.json")) candidates.push(compositionPkg);
    for (const relativePath of [...new Set(candidates)]) {
      const absolutePath = join(projectRoot, relativePath);
      if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) continue;
      const packageJson = readJson(relativePath);
      if (packageJson) assertRemotionPackageScriptsAreFullRes(`run ${runId} ${relativePath}`, packageJson);
    }
  }
  if (!allowedRunTypes.has(state.runType)) fail(`run ${runId} has invalid runType: ${state.runType}`);
  if (!allowedSourceModes.has(sourceMode)) fail(`run ${runId} has invalid sourceMode: ${sourceMode}`);
  if (!state.stages || typeof state.stages !== "object") fail(`run ${runId} has no stages object`);

  for (const [stageName, stage] of Object.entries(state.stages || {})) {
    if (!allowedStatuses.has(stage?.status)) fail(`run ${runId} stage ${stageName} has invalid status: ${stage?.status}`);
  }

  if (usesPublishableContract) {
    for (const stageName of ["masterMedia", "timelineContract", "semanticReview", "deliveryPackaging"]) {
      if (!state.stages?.[stageName]) fail(`run ${runId} schemaVersion ${state.schemaVersion} requires stage ${stageName}`);
    }
  }
  if (usesTwoStageContract) {
    for (const stageName of ["productionContract", "sourceIntake", "contentLockPreview", "contentLockApproval", "avatarDecision"]) {
      if (!state.stages?.[stageName]) fail(`run ${runId} schemaVersion 4 requires stage ${stageName}`);
    }
    const contractResult = spawnSync(process.execPath, [join(projectRoot, "scripts", "production-contract.mjs"), "validate", "--run", runId], {encoding: "utf8"});
    if (contractResult.status !== 0) fail(`run ${runId} production contract failed: ${(contractResult.stderr || contractResult.stdout).trim()}`);
  }

  const editBranch = state.branches?.realFootageEdit;
  if (sourceMode === "recorded-talking-head") {
    if (editBranch?.enabled !== true) fail(`run ${runId} recorded-talking-head requires branches.realFootageEdit.enabled=true`);
    for (const stageName of ["sourceImport", "wordTranscription", "editStrategyApproval", "roughCut", "cutPointQc"]) {
      if (!allowedStatuses.has(editBranch?.stages?.[stageName]?.status)) {
        fail(`run ${runId} realFootageEdit.${stageName} has invalid or missing status`);
      }
    }
    if (editBranch?.stages?.sourceImport?.status === "succeeded" && !projectFileExists(editBranch.sourceManifest)) {
      fail(`run ${runId} sourceImport succeeded but sourceManifest is missing`);
    }
    if (editBranch?.stages?.wordTranscription?.status === "succeeded") {
      if (!projectFileExists(editBranch.transcriptPath)) fail(`run ${runId} wordTranscription succeeded but transcriptPath is missing`);
      const transcription = editBranch.stages.wordTranscription;
      if (transcription.provider === "elevenlabs-scribe" && transcription.cacheHit !== true) {
        if (!transcription.billingApproval?.approvedAt || !transcription.billingApproval?.approvalScope) {
          fail(`run ${runId} uncached ElevenLabs Scribe transcription lacks billing approval`);
        }
      }
    }
    if (editBranch?.stages?.editStrategyApproval?.status === "succeeded") {
      const approval = editBranch.stages.editStrategyApproval;
      if (!approval.approvedAt || !approval.approvalScope) fail(`run ${runId} edit strategy approval lacks approvedAt and approvalScope`);
      if (!projectFileExists(editBranch.editPlanPath)) fail(`run ${runId} edit strategy approved but editPlanPath is missing`);
      else {
        try {
          loadAndValidateEditPlan(safeProjectPath(editBranch.editPlanPath));
        } catch (error) {
          fail(`run ${runId} edit plan failed validation: ${error.message}`);
        }
      }
    }
    if (editBranch?.stages?.roughCut?.status === "succeeded" && !projectFileExists(editBranch.roughCutPath)) {
      fail(`run ${runId} roughCut succeeded but roughCutPath is missing`);
    }
    if (editBranch?.stages?.cutPointQc?.status === "succeeded") {
      if (!projectFileExists(editBranch.cutQcReport)) fail(`run ${runId} cutPointQc succeeded but cutQcReport is missing`);
      const repairRounds = Number(editBranch.stages.cutPointQc.repairRounds);
      if (!(repairRounds >= 0 && repairRounds <= 3)) fail(`run ${runId} cutPointQc repairRounds must be 0–3`);
    }
    if (state.stages?.composition?.status === "succeeded" && editBranch?.stages?.cutPointQc?.status !== "succeeded") {
      fail(`run ${runId} composition cannot succeed before real-footage cut-point QC`);
    }
  }

  const targetSeconds = Number(state.duration?.targetSeconds);
  const actualSeconds = state.duration?.actualSeconds === null ? null : Number(state.duration?.actualSeconds);
  if (!(targetSeconds > 0)) fail(`run ${runId} duration.targetSeconds must be positive`);
  if (actualSeconds !== null && !(actualSeconds > 0)) fail(`run ${runId} duration.actualSeconds must be positive or null`);
  if (actualSeconds !== null) {
    const expectedDeviation = Number(Math.abs(targetSeconds - actualSeconds).toFixed(3));
    if (Math.abs(Number(state.duration?.deviationSeconds) - expectedDeviation) > 0.001) {
      fail(`run ${runId} duration.deviationSeconds must equal ${expectedDeviation}`);
    }
    const project = readJson("config/project.json");
    const threshold = Number(project?.workflow?.durationDeviationApprovalThresholdSeconds || 0);
    if (expectedDeviation > threshold && state.duration?.approvalRequired !== true) {
      fail(`run ${runId} duration deviation exceeds ${threshold}s but approvalRequired is not true`);
    }
  }

  const segmentsPath = join(directory, "digital-human-segments.json");
  const avatarPlan = existsSync(segmentsPath) ? loadAvatarPlan(directory, runId) : null;
  if (sourceMode === "digital-human-generated") {
    if (state.generationPlan?.avatarUsagePolicyRef !== "config/project.json#workflow.avatarUsagePolicy") {
      fail(`run ${runId} state must reference the project avatar usage policy`);
    }
    if (state.generationPlan?.avatarSelectionStatus !== avatarPlan?.selection?.status) {
      fail(`run ${runId} state avatarSelectionStatus must match digital-human-segments.json`);
    }
    validateAvatarPlan(runId, avatarPlan, state.stages?.avatarSegments?.status === "succeeded" || state.stages?.mediaGeneration?.status === "succeeded");
  }
  if (existsSync(segmentsPath) && state.stages?.mediaGeneration?.status === "succeeded") {
    const segments = avatarPlan?.segments || [];
    if (segments.length > 0 && (avatarPlan?.paidGenerationApproval?.status !== "approved" || !avatarPlan?.paidGenerationApproval?.approvedAt || !avatarPlan?.paidGenerationApproval?.approvalScope)) {
      fail(`run ${runId} mediaGeneration succeeded without explicit paid avatar approval`);
    }
    for (const segment of segments) {
      if (!projectFileExists(segment.outputPath)) fail(`run ${runId} missing generated segment: ${segment.outputPath || segment.id}`);
    }
  }

  validateVisualAssetsForRun(runId, state, directory);

  const contractRequired = usesPublishableContract && [
    "succeeded"
  ].includes(state.stages?.timelineContract?.status);
  const downstreamStarted = usesPublishableContract && ["avatarSegments", "visualAssets", "motionDesign", "mediaGeneration", "composition", "qualityGates", "semanticReview", "previewApproval", "contentLockPreview", "contentLockApproval", "avatarDecision", "finalRender", "deliveryPackaging"]
    .some((stageName) => new Set(["running", "succeeded"]).has(state.stages?.[stageName]?.status));
  const timelineContract = usesPublishableContract
    ? validateTimelineContractForRun(runId, state, directory, contractRequired || downstreamStarted)
    : null;
  if (state.stages?.visualDirection) {
    const result = spawnSync(process.execPath, [join(projectRoot, "scripts", "visual-direction.mjs"), "validate", "--run", runId], {encoding: "utf8"});
    if (result.status !== 0) fail(`run ${runId} visual direction validation failed: ${(result.stderr || result.stdout).trim()}`);
  }
  if (usesPublishableContract && state.stages?.masterMedia?.status === "succeeded") {
    const master = state.stages.masterMedia;
    if (!projectFileExists(master.path) || !isSha256(master.sha256)) fail(`run ${runId} succeeded masterMedia requires a local file and SHA-256`);
    else if (sha256File(safeProjectPath(master.path)) !== master.sha256) fail(`run ${runId} masterMedia hash is stale`);
    if (!(Number(master.durationSeconds) > 0)) fail(`run ${runId} masterMedia duration must be positive`);
    if (timelineContract && state.stages?.timelineContract?.status === "succeeded") {
      if (master.path !== timelineContract.masterMedia?.path || master.sha256 !== timelineContract.masterMedia?.sha256) {
        fail(`run ${runId} state masterMedia must match the locked timeline contract`);
      }
      if (Math.abs(Number(master.durationSeconds) - Number(timelineContract.masterMedia?.durationSeconds)) > 0.001) {
        fail(`run ${runId} state masterMedia duration must match the locked timeline contract`);
      }
    }
  }
  if (usesPublishableContract && state.stages?.timelineContract?.status === "succeeded" && state.stages?.masterMedia?.status !== "succeeded") {
    fail(`run ${runId} timelineContract cannot succeed before masterMedia`);
  }

  if (state.stages?.motionDesign?.status === "succeeded") {
    const remotionNative = (timelineContract?.engine === "remotion" || timelineContract?.ownership?.masterTimeline === "remotion")
      && state.stages.motionDesign.engine === "remotion-native";
    const allRemotionNative = (timelineContract?.scenes || []).every((scene) => scene.renderer === "remotion-native");
    if (remotionNative && allRemotionNative) {
      if (!projectFileExists(state.stages.motionDesign.projectPath)) {
        fail(`run ${runId} Remotion-native motion design project is missing`);
      }
    } else {
      const shotcraftPlan = join(directory, "shotcraft-plan.json");
      const resolvedPlan = join(directory, "shotcraft-resolved.json");
      if (!existsSync(resolvedPlan)) fail(`run ${runId} motionDesign succeeded but shotcraft-resolved.json is missing`);
      const result = spawnSync(process.execPath, [join(projectRoot, "scripts", "shotcraft-bridge.mjs"), "verify", "--plan", relative(projectRoot, shotcraftPlan)], { encoding: "utf8" });
      if (result.status !== 0) fail(`run ${runId} Shotcraft motion validation failed: ${(result.stderr || result.stdout).trim()}`);
    }
  }

  if (state.stages?.composition?.status === "succeeded") {
    if (usesPublishableContract && state.stages?.timelineContract?.status !== "succeeded") fail(`run ${runId} composition cannot succeed before the timeline contract is locked`);
    const remotionMaster = timelineContract?.engine === "remotion" || timelineContract?.ownership?.masterTimeline === "remotion";
    if (remotionMaster) {
      if (!projectFileExists(state.stages.composition.projectPath) || !projectFileExists(state.stages.composition.entryPath)) {
        fail(`run ${runId} composition succeeded but its Remotion project or entry point is missing`);
      }
    }
  }

  const gates = state.stages?.qualityGates;
  if (gates) {
    const gateChecks = usesTwoStageContract
      ? [...requiredGateChecks, "audioPackage", "sourceDisposition", "visualBalance", "semanticAssetReview", ...(state.stages?.visualDirection ? ["visualDirectionPlan"] : [])]
      : requiredGateChecks;
    for (const checkName of gateChecks) {
      if (!allowedStatuses.has(gates.checks?.[checkName])) fail(`run ${runId} quality gate ${checkName} has invalid or missing status`);
    }
    if (gates.status === "succeeded") {
      for (const checkName of gateChecks) {
        if (!new Set(["succeeded", "skipped"]).has(gates.checks?.[checkName])) {
          fail(`run ${runId} qualityGates succeeded while ${checkName} is ${gates.checks?.[checkName]}`);
        }
      }
      const remotionCheck = gates.checks?.remotionCheck;
      const hyperframesCheck = gates.checks?.hyperframesCheck;
      if (remotionCheck === "pending" || remotionCheck === "failed" || hyperframesCheck === "pending" || hyperframesCheck === "failed") {
        fail(`run ${runId} qualityGates succeeded while remotionCheck or hyperframesCheck is ${remotionCheck || hyperframesCheck}`);
      }
    }
    if (gates.checks?.previewRendered === "succeeded" && !projectFileExists(gates.previewMedia)) {
      fail(`run ${runId} previewRendered succeeded but previewMedia is missing`);
    }
    if (gates.checks?.previewFrames === "succeeded" && !projectFileExists(gates.previewReport)) {
      fail(`run ${runId} previewFrames succeeded but previewReport is missing`);
    }
  }

  if (usesPublishableContract) validateSemanticQcForRun(runId, state, directory, timelineContract);

  const approval = usesTwoStageContract ? state.stages?.contentLockApproval : state.stages?.previewApproval;
  if (approval?.status === "succeeded") {
    if (state.stages?.qualityGates?.status !== "succeeded") fail(`run ${runId} preview approval cannot succeed before technical quality gates`);
    if (usesPublishableContract && state.stages?.semanticReview?.status !== "succeeded") fail(`run ${runId} preview approval cannot succeed before semantic review`);
    if (!approval.approvedAt || !approval.approvalScope) fail(`run ${runId} ${usesTwoStageContract ? "contentLockApproval" : "previewApproval"} succeeded without approvedAt and approvalScope`);
    if (state.duration?.approvalRequired === true && (!state.duration.approvedAt || !state.duration.approvalScope)) {
      fail(`run ${runId} preview approved without explicit duration deviation approval`);
    }
  }

  const finalRender = state.stages?.finalRender;
  if (finalRender?.status === "succeeded") {
    const approvalStage = usesTwoStageContract ? state.stages?.contentLockApproval : state.stages?.previewApproval;
    if (approvalStage?.status !== "succeeded") fail(`run ${runId} final render cannot succeed before ${usesTwoStageContract ? "content lock" : "preview"} approval`);
    if (usesTwoStageContract && state.stages?.avatarDecision?.status !== "succeeded") fail(`run ${runId} final render cannot succeed before the avatar decision is resolved`);
    if (usesTwoStageContract && finalRender.outputVariant !== "with-bgm") fail(`run ${runId} default final render must use outputVariant=with-bgm`);
    if (!projectFileExists(finalRender.finalPath)) fail(`run ${runId} finalRender succeeded but finalPath is missing`);
    const finalCheckNames = usesPublishableContract
      ? ["mediaInspect", "fullDecode", "videoSpec", "audioLoudness", "contentHash"]
      : ["mediaInspect", "fullDecode"];
    for (const checkName of finalCheckNames) {
      if (finalRender.checks?.[checkName] !== "succeeded") fail(`run ${runId} finalRender succeeded while final ${checkName} is not succeeded`);
    }
  }

  if (usesPublishableContract) validateDeliveryForRun(runId, state);

  if (state.stages?.retrospective?.status === "succeeded" && !projectFileExists(`logs/runs/${runId}/video-retrospective.md`)) {
    fail(`run ${runId} retrospective succeeded but video-retrospective.md is missing`);
  }
  if (usesPublishableContract && state.runType === "production" && state.stages?.retrospective?.status === "succeeded" && state.stages?.deliveryPackaging?.status !== "succeeded") {
    fail(`run ${runId} production retrospective cannot finish before the publishable delivery package`);
  }

  if ((process.exitCode ? 1 : 0) === errorsBefore) {
    console.log(`run validation passed: ${runId} (${state.runType}) state and artifacts are consistent`);
  }
}

function validateEditPlanCommand(planArg) {
  if (!planArg) throw new Error("edit plan path required; use: npm run validate:edit-plan -- <edit-plan.json>");
  const absolutePath = safeProjectPath(planArg);
  if (!absolutePath) throw new Error("edit plan must be inside the project");
  const { plan, keepIntervals, outputDurationSec } = loadAndValidateEditPlan(absolutePath);
  console.log(
    `edit plan validation passed: ${plan.intervals.length} intervals, ${keepIntervals.length} keep segments, ${outputDurationSec.toFixed(3)}s expected output`
  );
}

function showStatus() {
  const runsRoot = join(projectRoot, "logs", "runs");
  if (!existsSync(runsRoot)) {
    console.log("no runs found");
    return;
  }
  const runIds = readdirSync(runsRoot)
    .filter((name) => existsSync(join(runsRoot, name, "state.json")))
    .sort();
  if (runIds.length === 0) {
    console.log("no runs found");
    return;
  }

  console.log("RUN ID                                      TYPE        NEXT STAGE         DURATION       FINAL");
  for (const runId of runIds) {
    const state = readRunState(runId);
    const nextEntry = Object.entries(state.stages || {}).find(([, stage]) => !new Set(["succeeded", "skipped"]).has(stage?.status));
    const nextStage = nextEntry ? nextEntry[0] : "complete";
    const target = state.duration?.targetSeconds ?? "?";
    const actual = state.duration?.actualSeconds ?? "?";
    const finalState = state.stages?.finalRender?.status || "missing";
    console.log(`${runId.padEnd(43)} ${(state.runType || "missing").padEnd(11)} ${nextStage.padEnd(18)} ${`${actual}/${target}s`.padEnd(14)} ${finalState}`);
  }
}

function runProbe(mediaPath) {
  const result = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration,format_name,size:stream=index,codec_type,codec_name,width,height,avg_frame_rate,r_frame_rate,pix_fmt,sample_rate,channels", "-of", "json", mediaPath],
    { encoding: "utf8" }
  );
  if (result.error) throw new Error(`ffprobe unavailable: ${result.error.message}`);
  if (result.status !== 0) throw new Error(result.stderr.trim() || "ffprobe failed");
  return JSON.parse(result.stdout);
}

function resolveMediaProfile(project, profileId = "final-delivery") {
  const profiles = Object.values(project?.workflow?.previewProfiles || {});
  const previewProfile = profiles.find((profile) => profile?.id === profileId);
  if (previewProfile) {
    return {
      ...project?.workflow?.publishableDelivery?.media,
      width: previewProfile.width,
      height: previewProfile.height,
      frameRate: previewProfile.frameRate
    };
  }
  if (profileId === "final-delivery") return project?.workflow?.publishableDelivery?.media;
  throw new Error(`unknown media profile: ${profileId}`);
}

function inspectMedia(mediaArg, quiet = false, profileId = "final-delivery") {
  if (!mediaArg) throw new Error("media path required; use: npm run inspect -- <preview-media>");
  const mediaPath = resolve(projectRoot, mediaArg);
  const probe = runProbe(mediaPath);
  const duration = Number(probe.format?.duration || 0);
  const videoStreams = (probe.streams || []).filter((stream) => stream.codec_type === "video");
  const audioStreams = (probe.streams || []).filter((stream) => stream.codec_type === "audio");
  if (!(duration > 0)) throw new Error("media duration is zero or unavailable");
  if (videoStreams.length === 0) throw new Error("no video stream found");
  if (audioStreams.length === 0) throw new Error("no audio stream found");
  const project = readJson("config/project.json");
  const profile = resolveMediaProfile(project, profileId);
  const video = videoStreams[0];
  const audio = audioStreams[0];
  const fpsParts = String(video.avg_frame_rate || "0/1").split("/").map(Number);
  const frameRate = fpsParts[1] ? fpsParts[0] / fpsParts[1] : 0;
  if (profile) {
    if (video.width !== profile.width || video.height !== profile.height) throw new Error(`expected ${profile.width}x${profile.height}, got ${video.width}x${video.height}`);
    if (Math.abs(frameRate - profile.frameRate) > 0.001) throw new Error(`expected ${profile.frameRate}fps, got ${video.avg_frame_rate}`);
    if (video.codec_name !== profile.videoCodec || video.pix_fmt !== profile.pixelFormat) throw new Error(`expected ${profile.videoCodec}/${profile.pixelFormat}, got ${video.codec_name}/${video.pix_fmt}`);
    if (audio.codec_name !== profile.audioCodec || Number(audio.sample_rate) !== profile.audioSampleRate) throw new Error(`expected ${profile.audioCodec} at ${profile.audioSampleRate}Hz, got ${audio.codec_name} at ${audio.sample_rate}Hz`);
  }
  if (!quiet) console.log(JSON.stringify({ mediaPath, profileId, duration, format: probe.format, videoStreams, audioStreams }, null, 2));
  return { mediaPath, profileId, duration, probe };
}

function createPreview(mediaArg, profileId = "final-delivery") {
  const inspection = inspectMedia(mediaArg, true, profileId);
  const previewSlug = basename(inspection.mediaPath, extname(inspection.mediaPath)).replace(/[^a-zA-Z0-9_-]+/g, "-");
  const previewDirectory = join(projectRoot, "logs", "previews", previewSlug);
  mkdirSync(previewDirectory, { recursive: true });
  const fractions = [0.05, 0.25, 0.5, 0.75, 0.95];
  const frames = [];

  fractions.forEach((fraction, index) => {
    const timestamp = Math.max(0, inspection.duration * fraction).toFixed(3);
    const framePath = join(previewDirectory, `frame-${String(index + 1).padStart(2, "0")}.jpg`);
    const result = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", timestamp, "-i", inspection.mediaPath, "-frames:v", "1", "-q:v", "2", "-y", framePath], { encoding: "utf8" });
    if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr.trim() || `failed to extract frame at ${timestamp}s`);
    frames.push({ timestamp, framePath: relative(projectRoot, framePath) });
  });

  const reportPath = join(previewDirectory, "preview-report.md");
  const report = [
    "# Preview Report",
    "",
    `- Media: \`${relative(projectRoot, inspection.mediaPath)}\``,
    `- Profile: \`${inspection.profileId}\``,
    `- Duration: ${inspection.duration.toFixed(3)} seconds`,
    `- Generated: ${new Date().toISOString()}`,
    "",
    "## Extracted frames",
    "",
    ...frames.map((frame) => `- ${frame.timestamp}s: \`${frame.framePath}\``),
    "",
    "## Manual checks required",
    "",
    "- Watch and listen at normal 1.0x speed.",
    "- Complete `docs/QUALITY_CHECKLIST.md`.",
    "- Obtain explicit user approval before final rendering.",
    ""
  ].join("\n");
  writeFileSync(reportPath, report, "utf8");
  console.log(`preview created: ${relative(projectRoot, reportPath)}`);
}

function extractFrame(mediaPath, timestamp, framePath) {
  const result = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-ss", timestamp.toFixed(3), "-i", mediaPath, "-frames:v", "1", "-pix_fmt", "yuvj420p", "-q:v", "2", "-y", framePath], { encoding: "utf8" });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr.trim() || `failed to extract frame at ${timestamp.toFixed(3)}s`);
}

function createSemanticPreview(runId, mediaArg) {
  if (!runId || !mediaArg) throw new Error("run id and preview media are required; use: npm run semantic:preview -- <run-id> <preview-media>");
  const directory = runDirectory(runId);
  const state = readRunState(runId);
  if (![3, 4].includes(state.schemaVersion)) throw new Error(`run ${runId} must use state schemaVersion 3 or 4 for semantic preview`);
  const contract = validateTimelineContractForRun(runId, state, directory, true);
  if (!contract || process.exitCode) throw new Error(`run ${runId} timeline contract is not ready for semantic preview`);
  const inspection = inspectMedia(mediaArg, true, state.schemaVersion === 4 ? "content-lock-review" : "final-delivery");
  if (Math.abs(inspection.duration - Number(contract.timeline.durationSeconds)) > previewContainerDurationToleranceSeconds) {
    throw new Error(`preview duration ${inspection.duration}s does not match locked timeline ${contract.timeline.durationSeconds}s`);
  }
  const reportPath = join(directory, "semantic-qc.json");
  if (existsSync(reportPath)) throw new Error(`semantic-qc.json already exists for ${runId}; preserve or version the existing review before creating another`);
  const previewDirectory = join(projectRoot, "logs", "previews", `${runId}-semantic`);
  mkdirSync(previewDirectory, { recursive: true });
  const frameDuration = 1 / Number(contract.timeline.frameRate);
  const shots = [];
  for (const scene of contract.scenes) {
    const start = Number(scene.startSeconds);
    const end = Number(scene.endSeconds);
    const timestamps = [
      Math.min(end - frameDuration, start + frameDuration),
      start + (end - start) / 2,
      Math.max(start + frameDuration, end - frameDuration)
    ].map((value) => Math.max(start, Math.min(end - 0.001, value)));
    const sampleFrames = timestamps.map((timestamp, index) => {
      const framePath = join(previewDirectory, `${scene.id}-${["entry", "mid", "exit"][index]}.jpg`);
      extractFrame(inspection.mediaPath, timestamp, framePath);
      return relative(projectRoot, framePath);
    });
    shots.push({
      sceneId: scene.id,
      sampleTimestamps: timestamps.map((value) => Number(value.toFixed(3))),
      sampleFrames,
      semanticAlignment: "pending",
      forbiddenMisread: "pending",
      avatarOcclusion: "pending",
      captionSafeArea: "pending",
      bakedTextOcr: "pending",
      transitionContinuity: "pending",
      ...(state.stages?.visualDirection ? {visualDirectionMatch: "pending"} : {}),
      sourceAccuracy: "pending",
      notes: ""
    });
  }
  const template = readJson("prompts/semantic-qc.json");
  const report = {
    ...template,
    runId,
    status: "pending-review",
    timelineContractRef: `logs/runs/${runId}/timeline-contract.json`,
    ...(state.stages?.visualDirection ? {visualDirectionRef: `logs/runs/${runId}/visual-direction.json`} : {}),
    preview: {
      path: relative(projectRoot, inspection.mediaPath),
      sha256: sha256File(inspection.mediaPath),
      durationSeconds: Number(inspection.duration.toFixed(3))
    },
    shots
  };
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`semantic preview created: ${relative(projectRoot, reportPath)} (${shots.length} scenes, ${shots.length * 3} frames)`);
}

try {
  if (command === "lint") lint();
  else if (command === "validate") validate();
  else if (command === "validate-run") {
    if (!targetArg) throw new Error("run id required; use: npm run validate:run -- <run-id>");
    validateRun(targetArg);
  }
  else if (command === "validate-edit-plan") validateEditPlanCommand(targetArg);
  else if (command === "status") showStatus();
  else if (command === "inspect") inspectMedia(targetArg, false, secondTargetArg || "final-delivery");
  else if (command === "preview") createPreview(targetArg, secondTargetArg || "final-delivery");
  else if (command === "semantic-preview") createSemanticPreview(targetArg, secondTargetArg);
  else if (command === "validate-delivery") {
    if (!targetArg) throw new Error("run id required; use: npm run validate:delivery -- <run-id>");
    const state = readRunState(targetArg);
    validateRun(targetArg);
    if (state.stages?.deliveryPackaging?.status !== "succeeded") throw new Error(`run ${targetArg} deliveryPackaging is not succeeded`);
  }
  else {
    console.error("Usage: node scripts/quality-gates.mjs <lint|validate|validate-run|validate-edit-plan|validate-delivery|status|inspect|preview|semantic-preview> [target] [media-profile]");
    process.exitCode = 2;
  }
} catch (error) {
  fail(error.message);
}

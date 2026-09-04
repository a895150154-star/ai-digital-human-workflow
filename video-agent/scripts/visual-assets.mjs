#!/usr/bin/env node

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync
} from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [command = "doctor", ...argv] = process.argv.slice(2);
const configPath = join(projectRoot, "config", "media-sources.json");
const balanceConfigPath = join(projectRoot, "config", "visual-balance.json");

function flag(name) {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return null;
  const next = argv[index + 1];
  return next && !next.startsWith("--") ? next : true;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJsonAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(temporary, path);
}

function loadLocalEnv() {
  const envPath = join(projectRoot, ".env");
  if (!existsSync(envPath)) return;
  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const separator = line.indexOf("=");
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (!(key in process.env)) process.env[key] = value;
  }
}

function runDirectory(runId) {
  if (!/^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_v\d+$/.test(runId || "")) {
    throw new Error("run id must match YYYY-MM-DD_<topic-slug>_vN");
  }
  return join(projectRoot, "logs", "runs", runId);
}

function projectPath(relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0) return null;
  const absolutePath = resolve(projectRoot, relativePath);
  if (absolutePath !== projectRoot && !absolutePath.startsWith(`${projectRoot}${sep}`)) return null;
  return absolutePath;
}

function runFiles(runId) {
  const directory = runDirectory(runId);
  return {
    directory,
    planPath: join(directory, "visual-assets.json"),
    manifestPath: join(directory, "asset-manifest.json")
  };
}

function topicSlug(runId) {
  const match = runId.match(/^\d{4}-\d{2}-\d{2}_(.+)_v\d+$/);
  if (!match) throw new Error("cannot derive topic slug from run id");
  return match[1];
}

function providerById(config, id) {
  return (config.providers || []).find((provider) => provider.id === id);
}

function targetRatio(config) {
  const [width, height] = String(config.selection?.preferredAspectRatio || "16:9").split(":").map(Number);
  return width > 0 && height > 0 ? width / height : 16 / 9;
}

function scoreCandidate(candidate, config, requireSemanticReview = false) {
  const provider = providerById(config, candidate.provider) || { priority: 0 };
  const weights = config.selection?.weights || {};
  const ratio = candidate.width > 0 && candidate.height > 0 ? candidate.width / candidate.height : 0;
  const aspectFit = ratio > 0 ? Math.max(0, 1 - Math.abs(ratio - targetRatio(config)) / targetRatio(config)) : 0;
  const widthFit = Math.min(1, Number(candidate.width || 0) / Number(config.selection?.minimumWidth || 1280));
  const heightFit = Math.min(1, Number(candidate.height || 0) / Number(config.selection?.minimumHeight || 720));
  const resolution = Math.max(0, Math.min(widthFit, heightFit));
  const approvedRights = new Set(["provider-license", "public-domain", "user-owned", "approved-for-commentary", "verified-open-license", "generated-authorized"]);
  const licenseConfidence = approvedRights.has(candidate.rightsStatus) ? 1 : 0;
  const providerTrust = Math.max(0, Math.min(1, Number(provider.priority || 0) / 100));
  const providerRank = Math.max(0, 1 - Number(candidate.providerResultIndex || 0) / Math.max(1, Number(config.search?.maxCandidatesPerProvider || 3)));
  const technicalQuality = providerTrust * 0.35 + licenseConfidence * 0.35 + aspectFit * 0.15 + resolution * 0.1 + providerRank * 0.05;
  const semanticReview = candidate.semanticReview || {};
  const semanticRelevance = Math.max(0, Math.min(1, Number(semanticReview.score || 0) / 100));
  const actionMatch = Math.max(0, Math.min(1, Number(semanticReview.actionScore || semanticReview.score || 0) / 100));
  const diversity = Math.max(0, Math.min(1, Number(semanticReview.diversityScore || 100) / 100));
  const semanticPassed = semanticReview.status === "passed"
    && Number(semanticReview.score) >= Number(config.selection?.minimumSemanticReviewScore || 0)
    && semanticReview.previewInspected === true;
  const score = requireSemanticReview
    ? 100 * (
      semanticRelevance * Number(weights.semanticRelevance || 0.45) +
      actionMatch * Number(weights.actionMatch || 0.15) +
      technicalQuality * Number(weights.technicalQuality || 0.25) +
      diversity * Number(weights.diversity || 0.15)
    )
    : technicalQuality * 100;
  return {
    ...candidate,
    semanticReview: requireSemanticReview ? {
      status: "pending",
      score: null,
      actionScore: null,
      diversityScore: null,
      previewInspected: false,
      reviewer: null,
      reviewedAt: null,
      reason: null,
      ...(candidate.semanticReview || {})
    } : candidate.semanticReview,
    automaticSelectionAllowed: licenseConfidence === 1
      && (provider.automaticSelectionAllowed === true || candidate.reviewStatus === "approved")
      && (!requireSemanticReview || semanticPassed),
    score: Number(score.toFixed(2)),
    scoreReasons: {
      providerTrust: Number(providerTrust.toFixed(3)),
      licenseConfidence,
      aspectFit: Number(aspectFit.toFixed(3)),
      resolution: Number(resolution.toFixed(3)),
      providerRank: Number(providerRank.toFixed(3)),
      technicalQuality: Number(technicalQuality.toFixed(3)),
      semanticRelevance: Number(semanticRelevance.toFixed(3)),
      actionMatch: Number(actionMatch.toFixed(3)),
      diversity: Number(diversity.toFixed(3))
    }
  };
}

function chooseCandidate(candidates, config) {
  const minimumScore = Number(config.selection?.minimumScore || 0);
  return [...candidates]
    .filter((candidate) => candidate.automaticSelectionAllowed === true && candidate.score >= minimumScore)
    .sort((a, b) => b.score - a.score)[0] || null;
}

function queryVariants(scene, config) {
  const variants = [
    ...(Array.isArray(scene.queryVariants) ? scene.queryVariants : []),
    scene.searchQueryEn,
    scene.searchQueryZh
  ].filter((value) => typeof value === "string" && value.trim().length > 0).map((value) => value.trim());
  return [...new Set(variants)].slice(0, Number(config.search?.maxQueryVariantsPerScene || 1));
}

function materialRequired(scene) {
  return scene.materialRequirement === "required" || scene.searchRequired === true;
}

function requestedMediaType(scene) {
  const value = String(scene.visualType || "").toLowerCase();
  if (["broll", "b-roll", "video", "stock-video"].some((token) => value.includes(token))) return "video";
  if (["image", "photo", "screenshot", "official"].some((token) => value.includes(token))) return "image";
  return null;
}

function searchLocalCache(scene, mediaType, config) {
  const runsRoot = join(projectRoot, "logs", "runs");
  if (!existsSync(runsRoot)) return [];
  const query = `${scene.searchQueryEn || ""} ${scene.searchQueryZh || ""}`.toLowerCase();
  const tokens = query.match(/[a-z0-9][a-z0-9-]{2,}|[\u4e00-\u9fff]{2,}/g) || [];
  if (tokens.length === 0) return [];
  const matches = [];
  for (const name of readdirSync(runsRoot)) {
    const manifestPath = join(runsRoot, name, "asset-manifest.json");
    if (!existsSync(manifestPath)) continue;
    let manifest;
    try {
      manifest = readJson(manifestPath);
    } catch {
      continue;
    }
    for (const asset of manifest.assets || []) {
      if (asset.mediaType !== mediaType || !asset.localPath || !projectPath(asset.localPath) || !existsSync(projectPath(asset.localPath))) continue;
      const haystack = `${asset.intent || ""} ${asset.searchQuery || ""} ${asset.localPath || ""} ${asset.creator || ""}`.toLowerCase();
      const tokenMatches = tokens.filter((token) => haystack.includes(token)).length;
      if (tokens.length > 0 && tokenMatches === 0) continue;
      matches.push({
        id: `local-${scene.id}-${asset.id}`,
        provider: "local-cache",
        originalProvider: asset.sourceProvider,
        providerResultIndex: Math.max(0, tokens.length - tokenMatches),
        queryUsed: scene.searchQueryEn || scene.searchQueryZh || "",
        semanticText: `${asset.intent || ""} ${asset.searchQuery || ""}`.trim(),
        mediaType,
        localPath: asset.localPath,
        sourcePageUrl: asset.sourcePageUrl,
        directUrl: asset.directUrl,
        previewUrl: asset.localPath,
        creator: asset.creator,
        creatorUrl: asset.creatorUrl,
        license: asset.license,
        licenseUrl: asset.licenseUrl,
        attribution: asset.attribution,
        rightsStatus: asset.rightsStatus,
        reviewStatus: "approved",
        width: asset.width,
        height: asset.height,
        durationSeconds: asset.durationSeconds
      });
    }
  }
  return matches.slice(0, Number(config.search.maxCandidatesPerProvider));
}

async function fetchJson(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, redirect: "follow", signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function pexelsVideoFile(video) {
  return [...(video.video_files || [])]
    .filter((file) => file.file_type === "video/mp4" && file.link)
    .sort((a, b) => Math.abs((a.width || 0) - 1920) - Math.abs((b.width || 0) - 1920))[0];
}

async function searchPexels(scene, mediaType, provider, config, queryOverride = null) {
  const key = process.env[provider.apiKeyEnv];
  if (!key) throw new Error(`missing ${provider.apiKeyEnv}`);
  const query = queryOverride || scene.searchQueryEn || scene.searchQueryZh;
  const count = Number(config.search.maxCandidatesPerProvider);
  const endpoint = mediaType === "video" ? "https://api.pexels.com/v1/videos/search" : "https://api.pexels.com/v1/search";
  const url = new URL(endpoint);
  url.searchParams.set("query", query);
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("size", "large");
  url.searchParams.set("per_page", String(count));
  const data = await fetchJson(url, { headers: { Authorization: key, "user-agent": "ai-video-agent/1.0" } }, config.search.timeoutMs);
  const results = mediaType === "video" ? data.videos || [] : data.photos || [];
  return results.flatMap((item, index) => {
    if (mediaType === "video") {
      const file = pexelsVideoFile(item);
      if (!file) return [];
      return [{
        id: `pexels-${scene.id}-${item.id}`,
        provider: "pexels",
        providerResultIndex: index,
        queryUsed: query,
        semanticText: item.url || "",
        mediaType,
        sourcePageUrl: item.url,
        directUrl: file.link,
        previewUrl: item.image,
        creator: item.user?.name || null,
        creatorUrl: item.user?.url || null,
        license: provider.license,
        licenseUrl: provider.licenseUrl,
        attribution: item.user?.name ? `Video by ${item.user.name} on Pexels` : "Video from Pexels",
        rightsStatus: "provider-license",
        width: Number(file.width || item.width || 0),
        height: Number(file.height || item.height || 0),
        durationSeconds: Number(item.duration || 0)
      }];
    }
    return [{
      id: `pexels-${scene.id}-${item.id}`,
      provider: "pexels",
      providerResultIndex: index,
      queryUsed: query,
      semanticText: item.alt || item.url || "",
      mediaType,
      sourcePageUrl: item.url,
      directUrl: item.src?.large2x || item.src?.original,
      previewUrl: item.src?.medium,
      creator: item.photographer || null,
      creatorUrl: item.photographer_url || null,
      license: provider.license,
      licenseUrl: provider.licenseUrl,
      attribution: item.photographer ? `Photo by ${item.photographer} on Pexels` : "Photo from Pexels",
      rightsStatus: "provider-license",
      width: Number(item.width || 0),
      height: Number(item.height || 0),
      durationSeconds: null
    }];
  });
}

async function searchPixabay(scene, mediaType, provider, config, queryOverride = null) {
  const key = process.env[provider.apiKeyEnv];
  if (!key) throw new Error(`missing ${provider.apiKeyEnv}`);
  const query = queryOverride || scene.searchQueryEn || scene.searchQueryZh;
  const count = Math.max(3, Number(config.search.maxCandidatesPerProvider));
  const endpoint = mediaType === "video" ? "https://pixabay.com/api/videos/" : "https://pixabay.com/api/";
  const url = new URL(endpoint);
  url.searchParams.set("key", key);
  url.searchParams.set("q", query);
  url.searchParams.set("safesearch", "true");
  url.searchParams.set("per_page", String(count));
  if (mediaType === "video") url.searchParams.set("video_type", "film");
  else {
    url.searchParams.set("image_type", "photo");
    url.searchParams.set("orientation", "horizontal");
    url.searchParams.set("min_width", String(config.selection.minimumWidth));
    url.searchParams.set("min_height", String(config.selection.minimumHeight));
  }
  const data = await fetchJson(url, { headers: { "user-agent": "ai-video-agent/1.0" } }, config.search.timeoutMs);
  return (data.hits || []).flatMap((item, index) => {
    if (mediaType === "video") {
      const file = item.videos?.large?.url ? item.videos.large : item.videos?.medium;
      if (!file?.url) return [];
      return [{
        id: `pixabay-${scene.id}-${item.id}`,
        provider: "pixabay",
        providerResultIndex: index,
        queryUsed: query,
        semanticText: item.tags || item.pageURL || "",
        mediaType,
        sourcePageUrl: item.pageURL,
        directUrl: file.url,
        previewUrl: file.thumbnail,
        creator: item.user || null,
        creatorUrl: item.user_id ? `https://pixabay.com/users/${item.user}-${item.user_id}/` : null,
        license: provider.license,
        licenseUrl: provider.licenseUrl,
        attribution: item.user ? `Video by ${item.user} on Pixabay` : "Video from Pixabay",
        rightsStatus: "provider-license",
        width: Number(file.width || 0),
        height: Number(file.height || 0),
        durationSeconds: Number(item.duration || 0)
      }];
    }
    return [{
      id: `pixabay-${scene.id}-${item.id}`,
      provider: "pixabay",
      providerResultIndex: index,
      queryUsed: query,
      semanticText: item.tags || item.pageURL || "",
      mediaType,
      sourcePageUrl: item.pageURL,
      directUrl: item.largeImageURL || item.webformatURL,
      previewUrl: item.previewURL,
      creator: item.user || null,
      creatorUrl: item.user_id ? `https://pixabay.com/users/${item.user}-${item.user_id}/` : null,
      license: provider.license,
      licenseUrl: provider.licenseUrl,
      attribution: item.user ? `Image by ${item.user} on Pixabay` : "Image from Pixabay",
      rightsStatus: "provider-license",
      width: Number(item.imageWidth || item.webformatWidth || 0),
      height: Number(item.imageHeight || item.webformatHeight || 0),
      durationSeconds: null
    }];
  });
}

async function searchOpenverse(scene, mediaType, provider, config, queryOverride = null) {
  if (mediaType !== "image") return [];
  const query = queryOverride || scene.searchQueryEn || scene.searchQueryZh;
  const url = new URL("https://api.openverse.org/v1/images/");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(config.search.maxCandidatesPerProvider));
  url.searchParams.set("mature", "false");
  const headers = { "user-agent": "ai-video-agent/1.0" };
  let accessToken = process.env.OPENVERSE_ACCESS_TOKEN || null;
  if (!accessToken && process.env.OPENVERSE_CLIENT_ID && process.env.OPENVERSE_CLIENT_SECRET) {
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.OPENVERSE_CLIENT_ID,
      client_secret: process.env.OPENVERSE_CLIENT_SECRET
    });
    const token = await fetchJson("https://api.openverse.org/v1/auth_tokens/token/", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "ai-video-agent/1.0" },
      body
    }, config.search.timeoutMs);
    accessToken = token.access_token || null;
  }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const data = await fetchJson(url, { headers }, config.search.timeoutMs);
  return (data.results || []).filter((item) => item.url && item.foreign_landing_url).map((item, index) => ({
    id: `openverse-${scene.id}-${item.id}`,
    provider: "openverse",
    providerResultIndex: index,
    queryUsed: query,
    semanticText: [item.title, item.description].filter(Boolean).join(" "),
    mediaType,
    sourcePageUrl: item.foreign_landing_url,
    directUrl: item.url,
    previewUrl: item.thumbnail,
    creator: item.creator || null,
    creatorUrl: item.creator_url || null,
    license: [item.license, item.license_version].filter(Boolean).join(" ") || null,
    licenseUrl: item.license_url || null,
    attribution: item.attribution || null,
    rightsStatus: "review-required",
    width: Number(item.width || 0),
    height: Number(item.height || 0),
    durationSeconds: null
  }));
}

async function searchProvider(scene, mediaType, provider, config, query) {
  if (provider.id === "pexels") return searchPexels(scene, mediaType, provider, config, query);
  if (provider.id === "pixabay") return searchPixabay(scene, mediaType, provider, config, query);
  if (provider.id === "openverse") return searchOpenverse(scene, mediaType, provider, config, query);
  return [];
}

function updateSummary(plan) {
  const scenes = plan.scenes || [];
  const durationSeconds = Math.max(0, ...scenes.map((scene) => Number(scene.endSeconds || 0)));
  const materialScenes = scenes.filter((scene) => scene.status === "ready" && scene.localAssetPath);
  const materialSeconds = materialScenes.reduce((total, scene) => total + Math.max(0, Number(scene.endSeconds) - Number(scene.startSeconds)), 0);
  const sortedScenes = [...scenes].sort((a, b) => Number(a.startSeconds) - Number(b.startSeconds));
  let remotionRun = 0;
  let maxContinuousRemotionSeconds = 0;
  let previousEnd = null;
  for (const scene of sortedScenes) {
    const start = Number(scene.startSeconds);
    const end = Number(scene.endSeconds);
    const isRemotion = scene.status === "fallback-ready" || String(scene.visualType || "").includes("remotion-graphic");
    if (isRemotion) {
      remotionRun = previousEnd !== null && Math.abs(start - previousEnd) <= 0.08
        ? remotionRun + Math.max(0, end - start)
        : Math.max(0, end - start);
      maxContinuousRemotionSeconds = Math.max(maxContinuousRemotionSeconds, remotionRun);
    } else {
      remotionRun = 0;
    }
    previousEnd = end;
  }
  plan.summary = {
    sceneCount: scenes.length,
    selectedAssetCount: scenes.filter((scene) => Boolean(scene.selectedCandidateId)).length,
    fallbackCount: scenes.filter((scene) => scene.status === "fallback-ready").length,
    reviewRequiredCount: scenes.filter((scene) => scene.reviewRequired === true || scene.status === "semantic-review-required").length,
    materialBlockedCount: scenes.filter((scene) => scene.status === "material-blocked").length,
    realMaterialCoverageRatio: durationSeconds > 0 ? Number((materialSeconds / durationSeconds).toFixed(4)) : 0,
    materialNodeCount: materialScenes.length,
    distinctMaterialFileCount: new Set(materialScenes.map((scene) => scene.localAssetPath)).size,
    maxContinuousRemotionSeconds: Number(maxContinuousRemotionSeconds.toFixed(3))
  };
}

function balanceAssessment(plan) {
  updateSummary(plan);
  if (plan.schemaVersion < 2) return {errors: [], minimums: null};
  const balance = readJson(balanceConfigPath);
  const preset = balance.presets?.[plan.balancePreset || balance.defaultPreset];
  if (!preset) return {errors: [`unknown visual balance preset: ${plan.balancePreset}`], minimums: null};
  const durationSeconds = Math.max(0, ...(plan.scenes || []).map((scene) => Number(scene.endSeconds || 0)));
  const hard = preset.hardMinimums || {};
  const maximums = preset.maximums || {};
  const minNodes = durationSeconds > 0 ? Math.ceil(durationSeconds / 60 * Number(hard.materialNodesPer60Seconds || 0)) : 0;
  const minDistinct = durationSeconds > 0 ? Math.ceil(durationSeconds / 60 * Number(hard.distinctMaterialFilesPer60Seconds || 0)) : 0;
  const errors = [];
  if (Number(plan.summary.realMaterialCoverageRatio) + 0.0001 < Number(hard.realMaterialCoverageRatio || 0)) {
    errors.push(`real material coverage ${plan.summary.realMaterialCoverageRatio} is below ${hard.realMaterialCoverageRatio}`);
  }
  if (Number(plan.summary.materialNodeCount) < minNodes) errors.push(`material node count ${plan.summary.materialNodeCount} is below ${minNodes}`);
  if (Number(plan.summary.distinctMaterialFileCount) < minDistinct) errors.push(`distinct material files ${plan.summary.distinctMaterialFileCount} is below ${minDistinct}`);
  const exceptions = plan.balanceReview?.exceptions || [];
  const longRemotionAllowedRoles = new Set(preset.rolesAllowedLongRemotionWithReason || []);
  const sorted = [...(plan.scenes || [])].sort((a, b) => Number(a.startSeconds) - Number(b.startSeconds));
  const sequences = [];
  let active = null;
  for (const scene of sorted) {
    const isRemotion = scene.status === "fallback-ready" || String(scene.visualType || "").includes("remotion-graphic");
    const contiguous = active && Math.abs(Number(scene.startSeconds) - active.endSeconds) <= 0.08;
    if (!isRemotion) {
      if (active) sequences.push(active);
      active = null;
      continue;
    }
    if (!contiguous) {
      if (active) sequences.push(active);
      active = {startSeconds: Number(scene.startSeconds), endSeconds: Number(scene.endSeconds), sceneIds: [scene.id], roles: [scene.sceneRole]};
    } else {
      active.endSeconds = Number(scene.endSeconds);
      active.sceneIds.push(scene.id);
      active.roles.push(scene.sceneRole);
    }
  }
  if (active) sequences.push(active);
  for (const sequence of sequences) {
    const seconds = sequence.endSeconds - sequence.startSeconds;
    if (seconds <= Number(maximums.continuousRemotionSeconds || Infinity)) continue;
    const exception = exceptions.find((item) => sequence.sceneIds.every((id) => (item.sceneIds || []).includes(id)) && item.reason);
    const rolesAllowed = sequence.roles.every((role) => longRemotionAllowedRoles.has(role));
    if (!exception || !rolesAllowed) errors.push(`${sequence.sceneIds.join(",")} uses continuous Remotion for ${seconds.toFixed(3)}s without an allowed-role exception`);
  }
  if (Number(plan.summary.materialBlockedCount) > 0) errors.push(`${plan.summary.materialBlockedCount} required material scenes are blocked`);
  return {
    errors,
    minimums: {
      realMaterialCoverageRatio: Number(hard.realMaterialCoverageRatio || 0),
      materialNodeCount: minNodes,
      distinctMaterialFileCount: minDistinct,
      maximumContinuousRemotionSeconds: Number(maximums.continuousRemotionSeconds || 0)
    }
  };
}

function updateBalanceReview(plan) {
  if (plan.schemaVersion < 2) return;
  const assessment = balanceAssessment(plan);
  const override = plan.balanceReview?.overrideApproval || {};
  const overrideApproved = Boolean(override.approvedAt && override.approvalScope);
  plan.balanceReview = {
    status: assessment.errors.length === 0 ? "passed" : (overrideApproved ? "override-approved" : "failed"),
    reviewedAt: new Date().toISOString(),
    reviewer: "deterministic-visual-balance-gate",
    exceptions: plan.balanceReview?.exceptions || [],
    computed: {...plan.summary, minimums: assessment.minimums},
    errors: assessment.errors,
    overrideApproval: override
  };
}

async function search(runId, dryRun) {
  const config = readJson(configPath);
  const { planPath } = runFiles(runId);
  if (!existsSync(planPath)) throw new Error(`missing logs/runs/${runId}/visual-assets.json`);
  const plan = readJson(planPath);
  const attempted = new Set();
  const skipped = new Set();
  const errors = [];
  plan.status = "searching";
  const requireSemanticReview = plan.schemaVersion >= 2 && config.selection?.requireVisualInspectionBeforeFreeze === true;

  for (const scene of plan.scenes || []) {
    const mediaType = requestedMediaType(scene);
    if (scene.presentationMode === "avatar") {
      scene.status = "not-applicable";
      continue;
    }
    if (!mediaType) {
      scene.status = materialRequired(scene) ? "material-blocked" : "fallback-ready";
      continue;
    }
    const preserved = (scene.candidates || []).filter((candidate) => ["official", "local-cache"].includes(candidate.provider));
    const found = [];
    const queries = queryVariants(scene, config);
    scene.searchAttempts = [];
    for (const query of queries) {
      const attempt = {query, providersAttempted: [], resultCount: 0, completedAt: null, outcome: "pending"};
      const beforeCount = found.length;
      for (const providerId of scene.sourcePriority || []) {
        const provider = providerById(config, providerId);
        if (!provider?.enabled || !provider.supports?.includes(mediaType)) {
          skipped.add(`${providerId}: disabled or unsupported for ${mediaType}`);
          continue;
        }
        if (provider.kind === "local") {
          attempted.add(providerId);
          attempt.providersAttempted.push(providerId);
          found.push(...searchLocalCache({...scene, searchQueryEn: query, searchQueryZh: ""}, mediaType, config));
          continue;
        }
        if (provider.kind !== "api") {
          skipped.add(`${providerId}: requires agent capture or manual review`);
          continue;
        }
        attempted.add(providerId);
        attempt.providersAttempted.push(providerId);
        try {
          found.push(...await searchProvider(scene, mediaType, provider, config, query));
        } catch (error) {
          const message = `${scene.id}/${providerId}: ${error?.cause?.message || error.message}`;
          if (message.includes("missing ")) skipped.add(message);
          else errors.push(message);
        }
      }
      attempt.resultCount = found.length - beforeCount;
      attempt.completedAt = new Date().toISOString();
      attempt.outcome = attempt.resultCount > 0 ? "candidates-found" : "no-results";
      scene.searchAttempts.push(attempt);
    }
    const unique = new Map();
    for (const candidate of [...preserved, ...found]) {
      const key = candidate.directUrl || candidate.localPath || candidate.id;
      if (!unique.has(key)) unique.set(key, candidate);
    }
    scene.candidates = [...unique.values()]
      .map((candidate) => scoreCandidate(candidate, config, requireSemanticReview))
      .sort((a, b) => b.score - a.score)
      .slice(0, Number(config.search.maxTotalCandidatesPerScene));
    const selected = chooseCandidate(scene.candidates, config);
    scene.selectedCandidateId = selected?.id || null;
    scene.localAssetPath = null;
    scene.reviewRequired = !selected && scene.candidates.length > 0;
    scene.semanticReview = selected?.semanticReview || scene.semanticReview || {
      status: scene.candidates.length > 0 ? "pending" : "not-applicable",
      selectedCandidateId: null,
      score: null,
      previewInspected: false,
      reviewer: null,
      reviewedAt: null,
      reason: null
    };
    if (selected) scene.status = "selected";
    else if (scene.candidates.length > 0 && requireSemanticReview) scene.status = "semantic-review-required";
    else if (materialRequired(scene)) scene.status = "material-blocked";
    else scene.status = "fallback-ready";
  }

  plan.status = "searched";
  plan.searchReport = {
    searchedAt: new Date().toISOString(),
    providersAttempted: [...attempted],
    providersSkipped: [...skipped],
    errors
  };
  updateSummary(plan);
  if (!dryRun) writeJsonAtomic(planPath, plan);
  console.log(`visual asset search ${dryRun ? "dry-run " : ""}completed: ${plan.summary.selectedAssetCount} selected, ${plan.summary.reviewRequiredCount} review, ${plan.summary.fallbackCount} fallback`);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function reviewSheet(runId) {
  const {directory, planPath} = runFiles(runId);
  const plan = readJson(planPath);
  const sections = (plan.scenes || []).filter((scene) => (scene.candidates || []).length > 0).map((scene) => {
    const cards = (scene.candidates || []).map((candidate) => {
      const preview = candidate.previewUrl || candidate.directUrl || candidate.localPath;
      const media = candidate.mediaType === "video"
        ? `<video controls muted preload="metadata" poster="${escapeHtml(candidate.previewUrl || "")}" src="${escapeHtml(candidate.directUrl || candidate.localPath)}"></video>`
        : `<img loading="lazy" src="${escapeHtml(preview)}" alt="${escapeHtml(candidate.id)}">`;
      return `<article><h3>${escapeHtml(candidate.id)}</h3>${media}<p>${escapeHtml(candidate.provider)} · technical ${escapeHtml(candidate.scoreReasons?.technicalQuality ?? candidate.score)}</p><p>${escapeHtml(candidate.semanticText || "No provider caption")}</p><a href="${escapeHtml(candidate.sourcePageUrl)}">source page</a></article>`;
    }).join("\n");
    return `<section><h2>${escapeHtml(scene.id)} · ${escapeHtml(scene.semanticTarget || scene.narration)}</h2><p>${escapeHtml((scene.queryVariants || []).join(" / "))}</p><div class="grid">${cards}</div></section>`;
  }).join("\n");
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(runId)} asset review</title><style>body{font:16px system-ui;background:#101216;color:#f5f5f5;margin:32px}section{margin:0 0 48px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}article{background:#1b1f27;border:1px solid #343b49;border-radius:14px;padding:14px}img,video{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;background:#000}a{color:#7dd3fc}p{color:#cbd5e1}</style></head><body><h1>${escapeHtml(runId)} 素材语义复核</h1><p>可选审查页。默认每镜只看最多 2 张入围缩略图，不要打开原图像素。在 visual-assets.json 的 candidate.semanticReview 写入 passed/failed、score、actionScore、diversityScore、previewInspected、reviewer、reviewedAt 和 reason。没有通过语义复核的候选不得冻结进成片。</p>${sections || "<p>没有待复核候选。</p>"}</body></html>\n`;
  const output = join(directory, "asset-review.html");
  writeFileSync(output, html, "utf8");
  console.log(`visual asset review sheet created: ${relative(projectRoot, output)}`);
}

function extensionFor(candidate) {
  try {
    const extension = extname(new URL(candidate.directUrl).pathname).toLowerCase();
    if ([".jpg", ".jpeg", ".png", ".webp", ".mp4", ".mov", ".webm"].includes(extension)) return extension;
  } catch {
    // Local or unusual URLs use a type-safe default below.
  }
  return candidate.mediaType === "video" ? ".mp4" : ".jpg";
}

function assertSafeRemoteUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("asset URL must use HTTPS");
  const host = url.hostname.toLowerCase();
  const blocked = host === "localhost" || host === "::1" || host.endsWith(".local") || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host);
  const match172 = host.match(/^172\.(\d+)\./);
  if (blocked || (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31)) throw new Error("asset URL points to a local or private host");
  return url;
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function inspectMedia(path) {
  const result = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "json", path], { encoding: "utf8" });
  if (result.status !== 0) return {};
  try {
    const data = JSON.parse(result.stdout);
    const video = (data.streams || []).find((stream) => stream.codec_type === "video") || {};
    return { width: Number(video.width || 0) || null, height: Number(video.height || 0) || null, durationSeconds: Number(data.format?.duration || 0) || null };
  } catch {
    return {};
  }
}

async function download(candidate, destination, timeoutMs) {
  const sourceUrl = assertSafeRemoteUrl(candidate.directUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs * 5);
  const partial = `${destination}.partial`;
  try {
    const response = await fetch(candidate.directUrl, { redirect: "follow", signal: controller.signal, headers: { "user-agent": "ai-video-agent/1.0" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    assertSafeRemoteUrl(response.url);
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("text/html")) throw new Error("asset URL returned HTML instead of media");
    const declaredBytes = Number(response.headers.get("content-length") || 0);
    if (declaredBytes > 150 * 1024 * 1024) throw new Error("asset exceeds 150 MB safety limit");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > 150 * 1024 * 1024) throw new Error("asset size is invalid or exceeds 150 MB");
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(partial, bytes);
    renameSync(partial, destination);
  } catch (error) {
    if (existsSync(partial)) unlinkSync(partial);
    const trustedMediaHosts = new Set(["videos.pexels.com", "cdn.pixabay.com", "pixabay.com"]);
    if (trustedMediaHosts.has(sourceUrl.hostname.toLowerCase())) {
      mkdirSync(dirname(destination), { recursive: true });
      const curl = spawnSync("curl", [
        "-fL",
        "--proto", "=https",
        "--proto-redir", "=https",
        "--max-time", String(Math.max(30, Math.ceil(timeoutMs / 1000) * 5)),
        "--max-filesize", String(150 * 1024 * 1024),
        "--output", partial,
        candidate.directUrl
      ], { encoding: "utf8" });
      if (curl.status === 0 && existsSync(partial)) {
        const bytes = statSync(partial).size;
        if (bytes > 0 && bytes <= 150 * 1024 * 1024) {
          renameSync(partial, destination);
          return;
        }
      }
      if (existsSync(partial)) unlinkSync(partial);
      const curlReason = String(curl.stderr || "").trim().split(/\r?\n/).pop();
      throw new Error(`${error.message}; curl fallback failed${curlReason ? `: ${curlReason}` : ""}`, {cause: error.cause});
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchSelected(runId, autoSelect, dryRun) {
  const config = readJson(configPath);
  const { planPath, manifestPath } = runFiles(runId);
  const plan = readJson(planPath);
  const manifest = existsSync(manifestPath) ? readJson(manifestPath) : { schemaVersion: 1, runId, generatedAt: null, assets: [] };
  const slug = topicSlug(runId);
  const requireSemanticReview = plan.schemaVersion >= 2 && config.selection?.requireVisualInspectionBeforeFreeze === true;

  for (const scene of plan.scenes || []) {
    if (["not-applicable", "fallback-ready", "material-blocked"].includes(scene.status)) continue;
    scene.candidates = (scene.candidates || []).map((candidate) => scoreCandidate(candidate, config, requireSemanticReview));
    let candidate = (scene.candidates || []).find((item) => item.id === scene.selectedCandidateId && item.automaticSelectionAllowed === true);
    if (!candidate && autoSelect) candidate = chooseCandidate(scene.candidates || [], config);
    if (!candidate) {
      scene.status = materialRequired(scene) ? "material-blocked" : (scene.candidates.length > 0 ? "semantic-review-required" : "fallback-ready");
      continue;
    }
    if (candidate.automaticSelectionAllowed !== true && candidate.reviewStatus !== "approved") {
      scene.status = "review-required";
      continue;
    }
    const extension = extensionFor(candidate);
    const relativePath = candidate.localPath || (candidate.mediaType === "video"
      ? `assets/video/${slug}/broll/${scene.id}-${candidate.provider}${extension}`
      : `assets/images/${slug}/broll/${scene.id}-${candidate.provider}${extension}`);
    const destination = projectPath(relativePath);
    if (!destination) throw new Error(`unsafe destination for ${scene.id}`);
    if (!existsSync(destination) && candidate.localPath) throw new Error(`cached asset is missing: ${candidate.localPath}`);
    if (!existsSync(destination) && !dryRun) await download(candidate, destination, Number(config.search.timeoutMs));
    if (dryRun) {
      scene.status = "selected";
      scene.selectedCandidateId = candidate.id;
      continue;
    }
    const inspection = inspectMedia(destination);
    const asset = {
      id: candidate.id,
      sceneId: scene.id,
      mediaType: candidate.mediaType,
      localPath: relativePath,
      sha256: sha256(destination),
      bytes: statSync(destination).size,
      sourceProvider: candidate.originalProvider || candidate.provider,
      sourcePageUrl: candidate.sourcePageUrl,
      directUrl: candidate.directUrl,
      creator: candidate.creator,
      creatorUrl: candidate.creatorUrl,
      license: candidate.license,
      licenseUrl: candidate.licenseUrl,
      attribution: candidate.attribution,
      rightsStatus: candidate.rightsStatus,
      intent: scene.decisionReason,
      searchQuery: scene.searchQueryEn || scene.searchQueryZh,
      downloadedAt: new Date().toISOString(),
      width: inspection.width || candidate.width || null,
      height: inspection.height || candidate.height || null,
      durationSeconds: inspection.durationSeconds || candidate.durationSeconds || null,
      status: "ready"
    };
    manifest.assets = (manifest.assets || []).filter((item) => item.id !== asset.id);
    manifest.assets.push(asset);
    scene.selectedCandidateId = candidate.id;
    scene.semanticReview = {...candidate.semanticReview, selectedCandidateId: candidate.id};
    scene.localAssetPath = relativePath;
    scene.status = "ready";
  }

  updateSummary(plan);
  const readyStatuses = new Set(["ready", "fallback-ready", "not-applicable"]);
  if ((plan.scenes || []).every((scene) => readyStatuses.has(scene.status))) updateBalanceReview(plan);
  plan.status = (plan.scenes || []).every((scene) => readyStatuses.has(scene.status))
    && (plan.schemaVersion < 2 || ["passed", "override-approved"].includes(plan.balanceReview?.status))
    ? "ready"
    : "selected";
  manifest.generatedAt = new Date().toISOString();
  if (!dryRun) {
    writeJsonAtomic(planPath, plan);
    writeJsonAtomic(manifestPath, manifest);
  }
  console.log(`visual asset fetch ${dryRun ? "dry-run " : ""}completed: plan status ${plan.status}`);
}

function validatePlan(runId, plan, manifest, requireReady = false, config = null) {
  const errors = [];
  const statuses = new Set(["pending-storyboard", "ready-to-search", "searching", "searched", "selected", "ready", "failed"]);
  const sceneStatuses = new Set(["pending", "selected", "review-required", "semantic-review-required", "material-blocked", "ready", "fallback-ready", "not-applicable", "failed"]);
  if (![1, 2].includes(plan.schemaVersion)) errors.push("schemaVersion must be 1 or 2");
  if (plan.runId !== runId) errors.push("runId does not match directory");
  if (plan.sourceConfig !== "config/media-sources.json") errors.push("sourceConfig must reference config/media-sources.json");
  if (plan.schemaVersion >= 2 && plan.balanceConfig !== "config/visual-balance.json") errors.push("schemaVersion 2 plan must reference config/visual-balance.json");
  if (plan.mode !== "safe-auto") errors.push("plan mode must be safe-auto");
  if (!statuses.has(plan.status)) errors.push(`invalid plan status: ${plan.status}`);
  if (!Array.isArray(plan.scenes)) errors.push("scenes must be an array");
  if (!Array.isArray(plan.requiredSceneFields) || plan.requiredSceneFields.length === 0) errors.push("requiredSceneFields must be a non-empty array");
  if (manifest.schemaVersion !== 1 || manifest.runId !== runId || !Array.isArray(manifest.assets)) errors.push("asset-manifest.json must be a matching schemaVersion 1 asset list");
  for (const scene of plan.scenes || []) {
    for (const field of plan.requiredSceneFields || []) {
      if (!(field in scene)) errors.push(`${scene.id || "unknown"} missing field ${field}`);
    }
    if (!(Number(scene.startSeconds) >= 0 && Number(scene.endSeconds) > Number(scene.startSeconds))) errors.push(`${scene.id || "unknown"} has invalid timing`);
    if (!sceneStatuses.has(scene.status)) errors.push(`${scene.id || "unknown"} has invalid status ${scene.status}`);
    if (!scene.decisionReason) errors.push(`${scene.id || "unknown"} lacks decisionReason`);
    if (!scene.motionPreset) errors.push(`${scene.id || "unknown"} lacks motionPreset`);
    if (!scene.fallback?.type) errors.push(`${scene.id || "unknown"} lacks fallback.type`);
    if (!Array.isArray(scene.sourcePriority) || scene.sourcePriority.length === 0) errors.push(`${scene.id || "unknown"} lacks sourcePriority`);
    if (config) {
      const providerIds = new Set((config.providers || []).map((provider) => provider.id));
      for (const providerId of scene.sourcePriority || []) if (!providerIds.has(providerId)) errors.push(`${scene.id || "unknown"} uses unknown provider ${providerId}`);
    }
    if (!Array.isArray(scene.candidates)) errors.push(`${scene.id || "unknown"} candidates must be an array`);
    if (requestedMediaType(scene) && queryVariants(scene, config || {search: {}}).length === 0) errors.push(`${scene.id || "unknown"} media scene lacks a search query`);
    if (plan.schemaVersion >= 2) {
      const balance = readJson(balanceConfigPath);
      const preset = balance.presets?.[plan.balancePreset || balance.defaultPreset];
      const rolesRequiringRealMaterial = new Set(preset?.rolesRequiringRealMaterial || []);
      if (!new Set(["required", "preferred", "not-required"]).has(scene.materialRequirement)) errors.push(`${scene.id || "unknown"} has invalid materialRequirement`);
      if (typeof scene.searchRequired !== "boolean") errors.push(`${scene.id || "unknown"} searchRequired must be boolean`);
      if (!scene.sceneRole || !scene.semanticTarget) errors.push(`${scene.id || "unknown"} requires sceneRole and semanticTarget`);
      if (rolesRequiringRealMaterial.has(scene.sceneRole) && scene.materialRequirement !== "required") errors.push(`${scene.id} role ${scene.sceneRole} must require real material`);
      if (!Array.isArray(scene.queryVariants)) errors.push(`${scene.id || "unknown"} queryVariants must be an array`);
      if (!Array.isArray(scene.searchAttempts)) errors.push(`${scene.id || "unknown"} searchAttempts must be an array`);
      if (!scene.semanticReview || typeof scene.semanticReview !== "object") errors.push(`${scene.id || "unknown"} semanticReview must be an object`);
      if (materialRequired(scene) && scene.status === "fallback-ready") errors.push(`${scene.id} required material cannot silently use a Remotion fallback`);
      if (scene.searchRequired === true) {
        const minimumQueries = Number(preset?.hardMinimums?.queryVariantsPerRequiredScene || 1);
        if (queryVariants(scene, config || {search: {}}).length < minimumQueries) errors.push(`${scene.id} requires at least ${minimumQueries} semantic query variants`);
        if (requireReady) {
          const completedQueries = new Set(scene.searchAttempts.filter((attempt) => attempt.completedAt).map((attempt) => attempt.query));
          if (completedQueries.size < minimumQueries) errors.push(`${scene.id} requires evidence that at least ${minimumQueries} semantic queries ran`);
        }
      }
    }
    if (scene.status === "ready") {
      const asset = (manifest.assets || []).find((item) => item.id === scene.selectedCandidateId);
      if (!asset) errors.push(`${scene.id} selected asset is absent from asset-manifest.json`);
      else {
        const absolutePath = projectPath(asset.localPath);
        if (!absolutePath || !existsSync(absolutePath)) errors.push(`${scene.id} local asset is missing`);
        if (!asset.sourcePageUrl || !asset.license || !asset.licenseUrl || !asset.rightsStatus) errors.push(`${scene.id} asset lacks source or rights metadata`);
        if (!["provider-license", "public-domain", "user-owned", "approved-for-commentary", "verified-open-license", "generated-authorized"].includes(asset.rightsStatus)) {
          errors.push(`${scene.id} asset rightsStatus is not approved`);
        }
      }
      if (plan.schemaVersion >= 2) {
        const candidate = (scene.candidates || []).find((item) => item.id === scene.selectedCandidateId);
        const review = candidate?.semanticReview || scene.semanticReview;
        if (review?.status !== "passed" || review?.previewInspected !== true || !review?.reviewer || !review?.reviewedAt || !review?.reason) {
          errors.push(`${scene.id} selected material lacks completed visual semantic review`);
        }
        if (Number(review?.score) < Number(config?.selection?.minimumSemanticReviewScore || 70)) errors.push(`${scene.id} semantic review score is below threshold`);
      }
    }
    if (scene.status === "fallback-ready") {
      const fallbackType = String(scene.fallback?.type || "");
      if (!fallbackType.startsWith("remotion-") && !fallbackType.startsWith("hyperframes-")) {
        errors.push(`${scene.id} automatic fallback must be a Remotion or legacy HyperFrames visual`);
      }
      if (plan.schemaVersion >= 2 && scene.fallback?.allowed !== true) errors.push(`${scene.id} fallback-ready requires fallback.allowed=true`);
    }
  }
  if (requireReady) {
    if (plan.status !== "ready") errors.push("plan must be ready");
    if ((plan.scenes || []).length === 0) errors.push("ready plan must contain scenes");
    const readyStatuses = new Set(["ready", "fallback-ready", "not-applicable"]);
    for (const scene of plan.scenes || []) if (!readyStatuses.has(scene.status)) errors.push(`${scene.id} is not ready for composition`);
    if (plan.schemaVersion >= 2) {
      const assessment = balanceAssessment(plan);
      const override = plan.balanceReview?.overrideApproval || {};
      const overrideApproved = Boolean(override.approvedAt && override.approvalScope);
      if (assessment.errors.length > 0 && !overrideApproved) errors.push(...assessment.errors.map((error) => `visual balance: ${error}`));
      if (!["passed", "override-approved"].includes(plan.balanceReview?.status)) errors.push("visual balance review must pass or have an explicit override");
    }
  }
  return errors;
}

function doctor() {
  loadLocalEnv();
  const config = readJson(configPath);
  console.log(`visual assets mode: ${config.mode}; arbitrary web images: ${config.allowArbitraryWebImages ? "allowed" : "blocked"}`);
  for (const provider of config.providers || []) {
    const credential = provider.apiKeyEnv ? (process.env[provider.apiKeyEnv] ? "configured" : `missing ${provider.apiKeyEnv}`) : "no key required";
    console.log(`- ${provider.id}: ${provider.enabled ? "enabled" : "disabled"}; ${credential}; auto-select=${provider.automaticSelectionAllowed === true}`);
  }
  console.log("doctor is local-only; no provider request was sent");
}

function validateCommand(runId) {
  const { planPath, manifestPath } = runFiles(runId);
  const plan = readJson(planPath);
  const manifest = existsSync(manifestPath) ? readJson(manifestPath) : { assets: [] };
  const errors = validatePlan(runId, plan, manifest, plan.status === "ready", readJson(configPath));
  if (errors.length > 0) throw new Error(errors.join("; "));
  console.log(`visual asset validation passed: ${runId} (${plan.status}, ${(plan.scenes || []).length} scenes)`);
}

function selfTest() {
  const config = readJson(configPath);
  const pexels = scoreCandidate({ provider: "pexels", providerResultIndex: 0, rightsStatus: "provider-license", width: 1920, height: 1080 }, config);
  const openverse = scoreCandidate({ provider: "openverse", providerResultIndex: 0, rightsStatus: "review-required", width: 1920, height: 1080 }, config);
  if (!(pexels.automaticSelectionAllowed && pexels.score > openverse.score)) throw new Error("safe automatic ranking self-test failed");
  if (chooseCandidate([openverse], config) !== null) throw new Error("review-required candidate must not auto-select");
  const unreviewed = scoreCandidate({provider: "pexels", providerResultIndex: 0, rightsStatus: "provider-license", width: 1920, height: 1080}, config, true);
  if (unreviewed.automaticSelectionAllowed) throw new Error("schemaVersion 2 candidate must not auto-select before visual semantic review");
  const reviewed = scoreCandidate({
    provider: "pexels",
    providerResultIndex: 0,
    rightsStatus: "provider-license",
    width: 1920,
    height: 1080,
    semanticReview: {status: "passed", score: 88, actionScore: 82, diversityScore: 90, previewInspected: true, reviewer: "self-test", reviewedAt: "2026-08-23T00:00:00Z", reason: "matches"}
  }, config, true);
  if (!reviewed.automaticSelectionAllowed) throw new Error("reviewed licensed candidate should be selectable");
  const fallbackPlan = {
    schemaVersion: 1,
    runId: "2026-08-09_test-topic_v2",
    sourceConfig: "config/media-sources.json",
    mode: "safe-auto",
    status: "ready",
    requiredSceneFields: ["id", "startSeconds", "endSeconds", "narration", "presentationMode", "visualType", "decisionReason", "searchQueryEn", "searchQueryZh", "sourcePriority", "motionPreset", "fallback", "candidates", "selectedCandidateId", "localAssetPath", "status"],
    scenes: [{
      id: "scene-001",
      startSeconds: 0,
      endSeconds: 4,
      narration: "test",
      presentationMode: "voiceover",
      visualType: "hyperframes-graphic",
      decisionReason: "No safely licensed external candidate is required.",
      searchQueryEn: "",
      searchQueryZh: "",
      sourcePriority: ["local-cache"],
      motionPreset: "data-card-reveal",
      fallback: { type: "hyperframes-graphic", brief: "Render a local data card." },
      candidates: [],
      selectedCandidateId: null,
      localAssetPath: null,
      status: "fallback-ready"
    }]
  };
  const fallbackErrors = validatePlan(fallbackPlan.runId, fallbackPlan, { schemaVersion: 1, runId: fallbackPlan.runId, assets: [] }, true, config);
  if (fallbackErrors.length > 0) throw new Error(`safe fallback validation self-test failed: ${fallbackErrors.join("; ")}`);
  if (projectPath("../outside") !== null) throw new Error("project path containment self-test failed");
  try {
    assertSafeRemoteUrl("http://127.0.0.1/private.jpg");
    throw new Error("unsafe remote URL self-test failed");
  } catch (error) {
    if (error.message === "unsafe remote URL self-test failed") throw error;
  }
  if (topicSlug("2026-08-09_test-topic_v2") !== "test-topic") throw new Error("run slug self-test failed");
  console.log("visual assets self-test passed");
}

async function main() {
  loadLocalEnv();
  if (command === "doctor") return doctor();
  if (command === "self-test") return selfTest();
  const runId = flag("run");
  if (typeof runId !== "string") throw new Error(`--run is required for ${command}`);
  if (command === "search") return search(runId, flag("dry-run") === true);
  if (command === "review-sheet") return reviewSheet(runId);
  if (command === "fetch") return fetchSelected(runId, flag("auto-select") === true, flag("dry-run") === true);
  if (command === "validate") return validateCommand(runId);
  throw new Error("usage: visual-assets.mjs doctor|search|review-sheet|fetch|validate|self-test [--run <run-id>] [--auto-select] [--dry-run]");
}

main().catch((error) => {
  const cause = error?.cause?.message ? ` (${error.cause.message})` : "";
  console.error(`visual-assets error: ${error.message}${cause}`);
  process.exitCode = 1;
});

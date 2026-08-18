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

function scoreCandidate(candidate, config) {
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
  const score = 100 * (
    providerTrust * Number(weights.providerTrust || 0) +
    licenseConfidence * Number(weights.licenseConfidence || 0) +
    aspectFit * Number(weights.aspectFit || 0) +
    resolution * Number(weights.resolution || 0) +
    providerRank * Number(weights.providerRank || 0)
  );
  return {
    ...candidate,
    automaticSelectionAllowed: licenseConfidence === 1 && (provider.automaticSelectionAllowed === true || candidate.reviewStatus === "approved"),
    score: Number(score.toFixed(2)),
    scoreReasons: {
      providerTrust: Number(providerTrust.toFixed(3)),
      licenseConfidence,
      aspectFit: Number(aspectFit.toFixed(3)),
      resolution: Number(resolution.toFixed(3)),
      providerRank: Number(providerRank.toFixed(3))
    }
  };
}

function chooseCandidate(candidates, config) {
  const minimumScore = Number(config.selection?.minimumScore || 0);
  return [...candidates]
    .filter((candidate) => candidate.automaticSelectionAllowed === true && candidate.score >= minimumScore)
    .sort((a, b) => b.score - a.score)[0] || null;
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

async function searchPexels(scene, mediaType, provider, config) {
  const key = process.env[provider.apiKeyEnv];
  if (!key) throw new Error(`missing ${provider.apiKeyEnv}`);
  const query = scene.searchQueryEn || scene.searchQueryZh;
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

async function searchPixabay(scene, mediaType, provider, config) {
  const key = process.env[provider.apiKeyEnv];
  if (!key) throw new Error(`missing ${provider.apiKeyEnv}`);
  const query = scene.searchQueryEn || scene.searchQueryZh;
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

async function searchOpenverse(scene, mediaType, provider, config) {
  if (mediaType !== "image") return [];
  const query = scene.searchQueryEn || scene.searchQueryZh;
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

async function searchProvider(scene, mediaType, provider, config) {
  if (provider.id === "pexels") return searchPexels(scene, mediaType, provider, config);
  if (provider.id === "pixabay") return searchPixabay(scene, mediaType, provider, config);
  if (provider.id === "openverse") return searchOpenverse(scene, mediaType, provider, config);
  return [];
}

function updateSummary(plan) {
  const scenes = plan.scenes || [];
  plan.summary = {
    sceneCount: scenes.length,
    selectedAssetCount: scenes.filter((scene) => Boolean(scene.selectedCandidateId)).length,
    fallbackCount: scenes.filter((scene) => scene.status === "fallback-ready").length,
    reviewRequiredCount: scenes.filter((scene) => scene.reviewRequired === true).length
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

  for (const scene of plan.scenes || []) {
    const mediaType = requestedMediaType(scene);
    if (scene.presentationMode === "avatar") {
      scene.status = "not-applicable";
      continue;
    }
    if (!mediaType) {
      scene.status = "fallback-ready";
      continue;
    }
    const preserved = (scene.candidates || []).filter((candidate) => ["official", "local-cache"].includes(candidate.provider));
    const found = [];
    for (const providerId of scene.sourcePriority || []) {
      const provider = providerById(config, providerId);
      if (!provider?.enabled || !provider.supports?.includes(mediaType)) {
        skipped.add(`${providerId}: disabled or unsupported for ${mediaType}`);
        continue;
      }
      if (provider.kind === "local") {
        attempted.add(providerId);
        found.push(...searchLocalCache(scene, mediaType, config));
        continue;
      }
      if (provider.kind !== "api") {
        skipped.add(`${providerId}: requires agent capture or manual review`);
        continue;
      }
      attempted.add(providerId);
      try {
        found.push(...await searchProvider(scene, mediaType, provider, config));
      } catch (error) {
        const message = `${scene.id}/${providerId}: ${error?.cause?.message || error.message}`;
        if (message.includes("missing ")) skipped.add(message);
        else errors.push(message);
      }
    }
    scene.candidates = [...preserved, ...found]
      .map((candidate) => scoreCandidate(candidate, config))
      .sort((a, b) => b.score - a.score)
      .slice(0, Number(config.search.maxTotalCandidatesPerScene));
    const selected = chooseCandidate(scene.candidates, config);
    scene.selectedCandidateId = selected?.id || null;
    scene.localAssetPath = null;
    scene.reviewRequired = !selected && scene.candidates.some((candidate) => candidate.rightsStatus === "review-required");
    scene.status = selected ? "selected" : "fallback-ready";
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
  assertSafeRemoteUrl(candidate.directUrl);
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

  for (const scene of plan.scenes || []) {
    if (["not-applicable", "fallback-ready"].includes(scene.status)) continue;
    let candidate = (scene.candidates || []).find((item) => item.id === scene.selectedCandidateId);
    if (!candidate && autoSelect) candidate = chooseCandidate(scene.candidates || [], config);
    if (!candidate) {
      scene.status = "fallback-ready";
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
    scene.localAssetPath = relativePath;
    scene.status = "ready";
  }

  updateSummary(plan);
  const readyStatuses = new Set(["ready", "fallback-ready", "not-applicable"]);
  plan.status = (plan.scenes || []).every((scene) => readyStatuses.has(scene.status)) ? "ready" : "selected";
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
  const sceneStatuses = new Set(["pending", "selected", "review-required", "ready", "fallback-ready", "not-applicable", "failed"]);
  if (plan.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (plan.runId !== runId) errors.push("runId does not match directory");
  if (plan.sourceConfig !== "config/media-sources.json") errors.push("sourceConfig must reference config/media-sources.json");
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
    if (requestedMediaType(scene) && !scene.searchQueryEn && !scene.searchQueryZh) errors.push(`${scene.id || "unknown"} media scene lacks a search query`);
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
    }
    if (scene.status === "fallback-ready") {
      const fallbackType = String(scene.fallback?.type || "");
      if (!fallbackType.startsWith("remotion-") && !fallbackType.startsWith("hyperframes-")) {
        errors.push(`${scene.id} automatic fallback must be a Remotion or legacy HyperFrames visual`);
      }
    }
  }
  if (requireReady) {
    if (plan.status !== "ready") errors.push("plan must be ready");
    if ((plan.scenes || []).length === 0) errors.push("ready plan must contain scenes");
    const readyStatuses = new Set(["ready", "fallback-ready", "not-applicable"]);
    for (const scene of plan.scenes || []) if (!readyStatuses.has(scene.status)) errors.push(`${scene.id} is not ready for composition`);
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
  if (command === "fetch") return fetchSelected(runId, flag("auto-select") === true, flag("dry-run") === true);
  if (command === "validate") return validateCommand(runId);
  throw new Error("usage: visual-assets.mjs doctor|search|fetch|validate|self-test [--run <run-id>] [--auto-select] [--dry-run]");
}

main().catch((error) => {
  console.error(`visual-assets error: ${error.message}`);
  process.exitCode = 1;
});

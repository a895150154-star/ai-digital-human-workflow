#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

function usage() {
  console.error("Usage: node scripts/heygen-external-audio.mjs <submit|poll|download> --run <run-id>");
  process.exit(2);
}

function parseArgs(argv) {
  const mode = argv[2];
  const runIndex = argv.indexOf("--run");
  if (!['submit', 'poll', 'download'].includes(mode) || runIndex < 0 || !argv[runIndex + 1]) usage();
  return { mode, runId: argv[runIndex + 1] };
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

async function apiJson(url, init = {}) {
  const response = await fetch(url, init);
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text.slice(0, 1000) };
  }
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} from ${url}`);
    error.status = response.status;
    error.retryAfter = response.headers.get("retry-after");
    error.body = body;
    throw error;
  }
  return body;
}

function publicError(error) {
  return {
    message: error.message,
    status: error.status ?? null,
    retryAfter: error.retryAfter ?? null,
    body: error.body ?? null,
  };
}

function isPaidHeygenSegment(segment) {
  if (!segment) return false;
  if (segment.status === "reused-from-cache") return false;
  if (Number(segment.billableSeconds) === 0) return false;
  if (String(segment.audioPath || "").includes("master-final")) return false;
  return true;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const { mode, runId } = parseArgs(process.argv);
loadDotEnv(path.join(projectRoot, ".env"));

const apiKey = process.env.HEYGEN_API_KEY;
if (!apiKey) throw new Error("HEYGEN_API_KEY is not configured");

const headers = { "X-Api-Key": apiKey };
const runDir = path.join(projectRoot, "logs", "runs", runId);
const planPath = path.join(runDir, "digital-human-segments.json");
const journalPath = path.join(runDir, "provider-jobs", "heygen-submission.json");
const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const estimatedUsd = plan.selection.estimatedCost.amount;
const approvalCapUsd = plan.selection.estimatedCost.approvalCapRequested;

let journal = fs.existsSync(journalPath)
  ? JSON.parse(fs.readFileSync(journalPath, "utf8"))
  : {
      schemaVersion: 1,
      runId,
      provider: "heygen",
      api: "legacy-v2-avatar-iii-with-external-audio",
      avatarId: plan.avatarId,
      avatarName: plan.avatarDisplayName,
      resolution: "1920x1080",
      fishActualCostUsd: 0,
      selectedSeconds: plan.selection.selectedAvatarSeconds,
      estimatedHeygenCostUsd: estimatedUsd,
      approvalCapUsd,
      createdAt: new Date().toISOString(),
      segments: plan.segments.filter(isPaidHeygenSegment).map((segment) => ({
        id: segment.id,
        audioPath: segment.audioPath,
        durationSeconds: segment.durationSeconds,
        outputPath: segment.outputPath,
        asset: null,
        video: null,
      })),
    };

if (estimatedUsd > approvalCapUsd) {
  throw new Error(`Estimated HeyGen cost ${estimatedUsd} exceeds approved cap ${approvalCapUsd}`);
}

if (mode === "submit") {
  if (plan.paidGenerationApproval?.status !== "approved") {
    throw new Error(
      "Refusing HeyGen upload and paid generation: digital-human-segments.json paidGenerationApproval.status must be approved."
    );
  }
  if (!plan.paidGenerationApproval?.approvedAt || !plan.paidGenerationApproval?.approvalScope) {
    throw new Error("Refusing HeyGen upload and paid generation: approval timestamp and scope are required.");
  }
  if (journal.segments.length === 0) {
    throw new Error("Refusing HeyGen upload: no paid segments remain after excluding reused cache clips.");
  }
  for (const segment of journal.segments) {
    if (!isPaidHeygenSegment(segment) && !isPaidHeygenSegment(plan.segments.find((item) => item.id === segment.id))) {
      throw new Error(`Refusing HeyGen upload for non-paid or reused segment ${segment.id}`);
    }
    if (!segment.outputPath) {
      throw new Error(`Refusing HeyGen upload: ${segment.id} is missing outputPath`);
    }
    if (String(segment.audioPath || "").includes("master-final")) {
      throw new Error(`Refusing to upload the unified master as HeyGen input for ${segment.id}`);
    }
    const planned = Number(segment.durationSeconds);
    if (!Number.isFinite(planned) || planned > 12) {
      throw new Error(`Refusing HeyGen upload: ${segment.id} planned duration ${segment.durationSeconds}s is unsafe`);
    }
  }
  const user = await apiJson("https://api.heygen.com/v3/users/me", { headers });
  const wallet = user.data?.wallet;
  if (!wallet || wallet.currency !== "usd") throw new Error("HeyGen USD wallet not available");
  if (wallet.auto_reload?.enabled) throw new Error("HeyGen auto reload is enabled; refusing submission");
  if (Number(wallet.remaining_balance) < estimatedUsd) throw new Error("HeyGen wallet is below the approved generation estimate");
  journal.walletBefore ??= {
    currency: wallet.currency,
    remainingBalance: wallet.remaining_balance,
    autoReloadEnabled: Boolean(wallet.auto_reload?.enabled),
    checkedAt: new Date().toISOString(),
  };
  writeJson(journalPath, journal);

  for (const segment of journal.segments) {
    if (!segment.asset?.id) {
      const absoluteAudio = path.join(projectRoot, segment.audioPath);
      const audio = fs.readFileSync(absoluteAudio);
      const upload = await apiJson("https://upload.heygen.com/v1/asset", {
        method: "POST",
        headers: { ...headers, "Content-Type": "audio/x-wav" },
        body: audio,
      });
      const asset = upload.data ?? upload;
      if (!asset.id) throw new Error(`HeyGen upload for ${segment.id} returned no asset id`);
      segment.asset = {
        id: asset.id,
        fileType: asset.file_type ?? "audio",
        uploadedAt: new Date().toISOString(),
      };
      writeJson(journalPath, journal);
      console.log(`${segment.id}: uploaded audio asset ${asset.id}`);
    }

    if (!segment.video?.id) {
      const payload = {
        video_inputs: [
          {
            character: {
              type: "avatar",
              avatar_id: plan.avatarId,
              avatar_style: "normal",
            },
            voice: {
              type: "audio",
              audio_asset_id: segment.asset.id,
            },
          },
        ],
        dimension: { width: 1920, height: 1080 },
        aspect_ratio: "16:9",
        test: false,
        caption: false,
        title: `${runId}-${segment.id}`,
      };

      let generated;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          generated = await apiJson("https://api.heygen.com/v2/video/generate", {
            method: "POST",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          break;
        } catch (error) {
          if (error.status !== 429 || attempt === 3) throw error;
          const waitSeconds = Number(error.retryAfter) || 20;
          await sleep(waitSeconds * 1000);
        }
      }
      const videoId = generated?.data?.video_id;
      if (!videoId) throw new Error(`HeyGen generation for ${segment.id} returned no video id`);
      segment.video = {
        id: videoId,
        status: "submitted",
        submittedAt: new Date().toISOString(),
      };
      writeJson(journalPath, journal);
      console.log(`${segment.id}: submitted video ${videoId}`);
      await sleep(1200);
    }
  }
  journal.status = "all-segments-submitted";
  journal.submittedAt = new Date().toISOString();
  writeJson(journalPath, journal);
}

if (mode === "poll") {
  for (const segment of journal.segments) {
    if (!segment.video?.id) continue;
    const status = await apiJson(`https://api.heygen.com/v1/video_status.get?video_id=${encodeURIComponent(segment.video.id)}`, { headers });
    const data = status.data ?? status;
    segment.video.status = data.status ?? "unknown";
    segment.video.failureCode = data.error?.code ?? data.failure_code ?? null;
    segment.video.failureMessage = data.error?.message ?? data.failure_message ?? null;
    segment.video.duration = data.duration ?? segment.video.duration ?? null;
    segment.video.videoUrl = data.video_url ?? segment.video.videoUrl ?? null;
    segment.video.checkedAt = new Date().toISOString();
    writeJson(journalPath, journal);
    console.log(`${segment.id}: ${segment.video.status}`);
  }
  const statuses = journal.segments.map((segment) => segment.video?.status);
  journal.status = statuses.every((status) => status === "completed")
    ? "all-segments-completed"
    : statuses.some((status) => status === "failed")
      ? "one-or-more-segments-failed"
      : "generation-in-progress";
  journal.lastPolledAt = new Date().toISOString();
  writeJson(journalPath, journal);
}

if (mode === "download") {
  for (const segment of journal.segments) {
    if (segment.video?.status !== "completed" || !segment.video?.videoUrl) {
      throw new Error(`${segment.id} is not completed or has no video URL`);
    }
    const outputPath = path.join(projectRoot, segment.outputPath);
    if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
      console.log(`${segment.id}: kept existing ${segment.outputPath}`);
      continue;
    }
    const response = await fetch(segment.video.videoUrl);
    if (!response.ok) throw new Error(`${segment.id} download failed with HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, bytes);
    segment.video.downloadedAt = new Date().toISOString();
    segment.video.localBytes = bytes.length;
    writeJson(journalPath, journal);
    console.log(`${segment.id}: downloaded ${bytes.length} bytes`);
  }
  journal.status = "all-segments-downloaded";
  journal.downloadedAt = new Date().toISOString();
  const user = await apiJson("https://api.heygen.com/v3/users/me", { headers });
  const wallet = user.data?.wallet;
  if (!wallet || wallet.currency !== "usd") throw new Error("HeyGen USD wallet not available after download");
  if (wallet.auto_reload?.enabled) throw new Error("HeyGen auto reload became enabled; refusing to finalize the journal");
  journal.walletAfter = {
    currency: wallet.currency,
    remainingBalance: wallet.remaining_balance,
    autoReloadEnabled: Boolean(wallet.auto_reload?.enabled),
    checkedAt: new Date().toISOString(),
  };
  journal.actualHeygenCostUsd = Number(
    Math.max(0, Number(journal.walletBefore.remainingBalance) - Number(wallet.remaining_balance)).toFixed(3)
  );
  if (journal.actualHeygenCostUsd > approvalCapUsd + 0.0001) {
    journal.costCapStatus = "exceeded";
    journal.costCapExceededByUsd = Number((journal.actualHeygenCostUsd - approvalCapUsd).toFixed(3));
    writeJson(journalPath, journal);
    throw new Error(`Actual HeyGen cost ${journal.actualHeygenCostUsd} exceeded approved cap ${approvalCapUsd}`);
  }
  journal.costCapStatus = "within-approved-cap";
  journal.costCapExceededByUsd = 0;
  writeJson(journalPath, journal);
}

console.log(JSON.stringify({
  runId,
  status: journal.status ?? "submission-in-progress",
  estimatedHeygenCostUsd: journal.estimatedHeygenCostUsd,
  approvalCapUsd: journal.approvalCapUsd,
  segments: journal.segments.map((segment) => ({
    id: segment.id,
    assetId: segment.asset?.id ?? null,
    videoId: segment.video?.id ?? null,
    status: segment.video?.status ?? null,
  })),
}, null, 2));

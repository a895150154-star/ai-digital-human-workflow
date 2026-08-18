#!/usr/bin/env node

import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const projectRoot = process.cwd();
const runIndex = process.argv.indexOf("--run");
const evidenceIndex = process.argv.indexOf("--evidence");
const runId = runIndex >= 0 ? process.argv[runIndex + 1] : null;
const evidence = evidenceIndex >= 0 ? process.argv[evidenceIndex + 1] : null;
if (!runId || !evidence) {
  throw new Error("Usage: node scripts/mark-wechat-delivery.mjs --run <run-id> --evidence <human-readable-send-evidence>");
}

const manifestPath = `output/${runId}/delivery-manifest.json`;
const absolute = (filePath) => resolve(projectRoot, filePath);
if (!existsSync(absolute(manifestPath))) throw new Error(`Missing ${manifestPath}`);
const manifest = JSON.parse(readFileSync(absolute(manifestPath), "utf8"));
if (manifest.status !== "ready") throw new Error("Delivery manifest is not ready");
if (manifest.delivery?.wechat?.sentAt) {
  throw new Error(`Refusing duplicate WeChat delivery: already marked sent at ${manifest.delivery.wechat.sentAt}`);
}

const filePaths = [
  manifest.finalVideo.path,
  manifest.additionalArtifacts.douyinHorizontalCover,
  manifest.additionalArtifacts.bilibiliVerticalCover,
  manifest.artifacts.publishCopy,
  manifest.artifacts.subtitles,
  manifest.artifacts.sources,
  manifest.artifacts.qualityReport,
];
const files = filePaths.map((filePath) => {
  if (!existsSync(absolute(filePath))) throw new Error(`Cannot mark unsent or missing file: ${filePath}`);
  return {
    path: filePath,
    sha256: createHash("sha256").update(readFileSync(absolute(filePath))).digest("hex"),
  };
});
if (files[0].sha256 !== manifest.finalVideo.sha256) throw new Error("Final video hash no longer matches the delivery manifest");

manifest.delivery.wechat = {
  recipient: "文件传输助手",
  status: "sent",
  sentAt: new Date().toISOString(),
  files,
  evidence,
};
writeFileSync(absolute(manifestPath), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ runId, status: "sent", sentAt: manifest.delivery.wechat.sentAt, files }, null, 2));

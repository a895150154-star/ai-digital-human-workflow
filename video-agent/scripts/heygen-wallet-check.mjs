#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

function readEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  for (const raw of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const env = { ...readEnv(path.join(process.cwd(), ".env")), ...process.env };
if (!env.HEYGEN_API_KEY) throw new Error("HEYGEN_API_KEY is not configured");

const response = await fetch("https://api.heygen.com/v3/users/me", {
  headers: { "X-Api-Key": env.HEYGEN_API_KEY },
});
const body = await response.json();
const wallet = body.data?.wallet;
console.log(JSON.stringify({
  status: response.status,
  currency: wallet?.currency ?? null,
  remainingBalance: wallet?.remaining_balance ?? null,
  autoReloadEnabled: Boolean(wallet?.auto_reload?.enabled),
}, null, 2));
if (!response.ok || !wallet) process.exit(1);

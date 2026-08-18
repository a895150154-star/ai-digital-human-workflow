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
if (!env.FISH_API_KEY) throw new Error("FISH_API_KEY is not configured");

const response = await fetch(
  "https://api.fish.audio/task?state=finished&type=tts&page_size=20&page_number=1",
  { headers: { Authorization: `Bearer ${env.FISH_API_KEY}` } },
);
const body = await response.json();
if (!response.ok) {
  console.error(JSON.stringify({ status: response.status, error: body }, null, 2));
  process.exit(1);
}

const rows = Array.isArray(body) ? body : body.items ?? body.data ?? body.results ?? [];
console.log(JSON.stringify(rows.map((row) => ({
  id: row.id ?? row.task_id ?? null,
  createdAt: row.created_at ?? row.createdAt ?? null,
  text: row.text ?? row.input?.text ?? row.request?.text ?? null,
  state: row.state ?? row.status ?? null,
  url: row.url ?? row.audio_url ?? row.output?.url ?? null,
})), null, 2));

#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

function parseEnv(filePath) {
  const values = {};
  if (!fs.existsSync(filePath)) return values;
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

const [requestArg, outputArg] = process.argv.slice(2);
if (!requestArg || !outputArg) {
  console.error("Usage: node scripts/fish-tts-run.mjs <request.json> <output.wav>");
  process.exit(2);
}

const root = process.cwd();
const env = { ...parseEnv(path.join(root, ".env")), ...process.env };
if (!env.FISH_API_KEY || !env.FISH_VOICE_ID) {
  throw new Error("FISH_API_KEY or FISH_VOICE_ID is missing from the local environment");
}

const requestPath = path.resolve(root, requestArg);
const outputPath = path.resolve(root, outputArg);
const sourceRequest = JSON.parse(fs.readFileSync(requestPath, "utf8"));
const request = {
  text: sourceRequest.text,
  reference_id: env.FISH_VOICE_ID,
  temperature: sourceRequest.temperature ?? 0.82,
  top_p: sourceRequest.top_p ?? 0.78,
  prosody: sourceRequest.prosody ?? {
    speed: 1.0,
    volume: 0,
    normalize_loudness: true
  },
  chunk_length: sourceRequest.chunk_length ?? 180,
  normalize: sourceRequest.normalize ?? true,
  format: sourceRequest.format ?? "wav",
  sample_rate: sourceRequest.sample_rate ?? 44100,
  latency: sourceRequest.latency ?? "normal",
  max_new_tokens: sourceRequest.max_new_tokens ?? 2048,
  repetition_penalty: sourceRequest.repetition_penalty ?? 1.18,
  min_chunk_length: sourceRequest.min_chunk_length ?? 40,
  condition_on_previous_chunks: sourceRequest.condition_on_previous_chunks ?? true,
  early_stop_threshold: sourceRequest.early_stop_threshold ?? 1
};

const model = env.FISH_MODEL || "s2.1-pro-free";
const response = await fetch("https://api.fish.audio/v1/tts", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${env.FISH_API_KEY}`,
    "Content-Type": "application/json",
    model
  },
  body: JSON.stringify(request)
});

if (!response.ok) {
  const message = (await response.text()).slice(0, 800);
  throw new Error(`Fish Audio TTS failed with HTTP ${response.status}: ${message}`);
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, Buffer.from(await response.arrayBuffer()));
console.log(`Fish Audio TTS succeeded: model=${model}, output=${path.relative(root, outputPath)}`);

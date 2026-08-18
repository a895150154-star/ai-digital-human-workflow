import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const bridgeRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = resolve(bridgeRoot, "bridge-smoke-plan.json");
const outputPath = resolve(bridgeRoot, "out", "bridge-smoke-plan.rendered.json");
const plan = JSON.parse(readFileSync(sourcePath, "utf8"));

for (const shot of plan.shots) shot.handoff.status = "rendered";
plan.status = "ready";
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(plan, null, 2)}\n`);
console.log(outputPath);

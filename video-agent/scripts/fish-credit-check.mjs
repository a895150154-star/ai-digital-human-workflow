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

const root = process.cwd();
const env = { ...parseEnv(path.join(root, ".env")), ...process.env };
if (!env.FISH_API_KEY) throw new Error("FISH_API_KEY is missing from the local environment");

const headers = { Authorization: `Bearer ${env.FISH_API_KEY}` };
const [creditsResponse, packageResponse] = await Promise.all([
  fetch("https://api.fish.audio/wallet/self/api-credit?check_free_credit=true", { headers }),
  fetch("https://api.fish.audio/wallet/self/package", { headers })
]);

const credits = await creditsResponse.json();
const accountPackage = await packageResponse.json();

const result = {
  credits: {
    status: creditsResponse.status,
    currency: "USD",
    balance: credits.credit ?? null,
    hasFreeCredit: credits.has_free_credit ?? null
  },
  package: {
    status: packageResponse.status,
    type: accountPackage.type ?? null,
    total: accountPackage.total ?? null,
    balance: accountPackage.balance ?? null,
    extraBalance: accountPackage.extra_balance ?? null,
    currentPeriodEnd: accountPackage.current_period_end ?? null
  }
};

console.log(JSON.stringify(result, null, 2));
if (!creditsResponse.ok || !packageResponse.ok) process.exit(1);

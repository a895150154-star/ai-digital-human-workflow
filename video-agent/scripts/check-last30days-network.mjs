#!/usr/bin/env node

const timeoutMs = 8000;
const targets = [
  {
    source: "Reddit",
    url: "https://www.reddit.com/r/all/hot.json?limit=1",
    requiredForDiscovery: true
  },
  {
    source: "Hacker News",
    url: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=1",
    requiredForDiscovery: true
  },
  {
    source: "GitHub",
    url: "https://api.github.com/rate_limit",
    requiredForDiscovery: false
  },
  {
    source: "Polymarket",
    url: "https://gamma-api.polymarket.com/markets?limit=1",
    requiredForDiscovery: false
  }
];

function classify(results) {
  const requiredFailures = results.filter((result) => result.requiredForDiscovery && !result.ok);
  const optionalFailures = results.filter((result) => !result.requiredForDiscovery && !result.ok);
  return { requiredFailures, optionalFailures };
}

function formatFailure(result) {
  return `${result.source}: ${result.error || "unreachable"}`;
}

async function probe(target) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(target.url, {
      headers: { "user-agent": "ai-video-agent-network-check/1.0" },
      redirect: "follow",
      signal: controller.signal
    });
    return { ...target, ok: true, status: response.status };
  } catch (error) {
    return { ...target, ok: false, error: error?.cause?.message || error.message };
  } finally {
    clearTimeout(timeout);
  }
}

if (process.argv.includes("--self-test")) {
  const sample = classify([
    { source: "Reddit", requiredForDiscovery: true, ok: false, error: "dns" },
    { source: "Hacker News", requiredForDiscovery: true, ok: true },
    { source: "GitHub", requiredForDiscovery: false, ok: false, error: "dns" }
  ]);
  if (sample.requiredFailures.length !== 1 || sample.optionalFailures.length !== 1) {
    throw new Error("network-check classification self-test failed");
  }
  console.log("last30days network-check self-test passed");
} else {
  const results = await Promise.all(targets.map(probe));
  const { requiredFailures, optionalFailures } = classify(results);

  if (requiredFailures.length > 0) {
    console.error("NETWORK_ACCESS_REQUIRED");
    console.error("last30days discovery cannot reach its required public feeds:");
    for (const result of requiredFailures) console.error(`- ${formatFailure(result)}`);
    console.error("This is an execution-environment failure, not evidence that no topics exist.");
    console.error("Re-run the last30days command with approved external network access.");
    process.exitCode = 2;
  } else {
    const working = results.filter((result) => result.ok).map((result) => result.source);
    console.log(`last30days research network passed: ${working.join(", ")}`);
    if (optionalFailures.length > 0) {
      console.warn("Optional research sources unavailable:");
      for (const result of optionalFailures) console.warn(`- ${formatFailure(result)}`);
    }
  }
}

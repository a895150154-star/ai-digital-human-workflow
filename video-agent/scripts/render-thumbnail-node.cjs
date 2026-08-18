#!/usr/bin/env node

const {readFileSync, mkdirSync} = require("node:fs");
const {dirname, resolve} = require("node:path");
const {chromium} = require("playwright");

const [briefArg, outputArg] = process.argv.slice(2);
if (!briefArg || !outputArg) {
  throw new Error("usage: node render-thumbnail-node.cjs <brief.json> <output.png>");
}

const projectRoot = resolve(__dirname, "..");
const workspaceRoot = resolve(projectRoot, "..");
const skillRoot = resolve(workspaceRoot, ".agents/skills/yyl-video-thumbnail");
const brief = JSON.parse(readFileSync(resolve(briefArg), "utf8"));
const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");
const dataUri = (path, mime) => `data:${mime};base64,${readFileSync(path).toString("base64")}`;
const titleHtml = (title) => title.split("\n").map((line) => {
  const highlighted = escapeHtml(line).replace(/\[([^\]]+)\]/g, '<span class="hi">$1</span>');
  return `<span class="tline">${highlighted}</span>`;
}).join("<br>");
const rows = (brief.results || []).map((row) => {
  const cls = row.sel ? "cmd-row sel" : "cmd-row";
  return `<div class="${cls}"><span class="ic">${escapeHtml(row.icon || "›")}</span>${escapeHtml(row.label || "")}</div>`;
}).join("");

let html = readFileSync(resolve(skillRoot, "assets/template-ui.html"), "utf8");
const photo = resolve(brief.photo);
const person = resolve(brief.person_image);
const replacements = {
  "{{BODY_CLASS}}": "person-right src-wide ratio-3x4",
  "{{BGPHOTO_HTML}}": `<img class="bg-photo" src="${dataUri(photo, "image/jpeg")}" style="object-position:50% 50%">`,
  "{{UI_KICKER_HTML}}": `<div class="cmd-kicker">${escapeHtml(brief.kicker || "")}</div>`,
  "{{TITLE_HTML}}": titleHtml(brief.title || ""),
  "{{UI_LIST_HTML}}": `<div class="cmd-list">${rows}</div>`,
  "{{PERSON_HTML}}": `<img class="person" src="${dataUri(person, "image/png")}" style="object-position:50% 50%">`,
  "{{BRAND_NAME}}": escapeHtml(brief.brand_name || "@")
};
for (const [needle, value] of Object.entries(replacements)) html = html.replaceAll(needle, value);
html = html.replace("</style>", ".ratio-3x4 .cmd-row{justify-content:flex-end;padding-right:1em}</style>");

async function main() {
  mkdirSync(dirname(resolve(outputArg)), {recursive: true});
  const browser = await chromium.launch({
    headless: true,
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  });
  try {
    const page = await browser.newPage({viewport: {width: 1080, height: 1440}, deviceScaleFactor: 2});
    await page.setContent(html, {waitUntil: "networkidle"});
    await page.screenshot({path: resolve(outputArg)});
  } finally {
    await browser.close();
  }
  console.log(`thumbnail ready: ${resolve(outputArg)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

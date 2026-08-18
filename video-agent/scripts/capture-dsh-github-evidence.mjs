#!/usr/bin/env node
// Capture first-party GitHub evidence screenshots for 2026-08-17_dsh-agent-skills_v1.
// Uses system Chrome (PL-2026-08-15-036: do not rely on bundled sandbox browser).

import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(path.resolve('../node_modules/_'));
const puppeteer = require('puppeteer');

const OUT_DIR = 'assets/images/dsh-agent-skills';
fs.mkdirSync(OUT_DIR, {recursive: true});
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const SHOTS = [
  {
    name: 'github-repo-home',
    url: 'https://github.com/deepseek-ai/deepseek-harness',
    scrollTo: null,
  },
  {
    name: 'github-skills-tree',
    url: 'https://github.com/deepseek-ai/deepseek-harness/tree/master/.agents/skills',
    scrollTo: null,
  },
  {
    name: 'github-cordis-skills',
    url: 'https://github.com/deepseek-ai/deepseek-harness/tree/master/apps/cli/config/agent-presets/cordis/skills',
    scrollTo: null,
  },
  {
    name: 'github-skills-doc-ranks',
    url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.zh.md',
    scrollToText: '本地发现优先级',
  },
  {
    name: 'github-badge-readme',
    url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-badge/README.zh.md',
    scrollToText: 'disabled: true',
  },
  {
    name: 'github-claude-symlink',
    url: 'https://github.com/deepseek-ai/deepseek-harness/blob/master/.claude/skills',
    scrollTo: null,
  },
];

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-first-run', '--disable-extensions', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({width: 1760, height: 1100, deviceScaleFactor: 2});

const manifest = [];
for (const shot of SHOTS) {
  process.stdout.write(`[capture] ${shot.name}\n`);
  await page.goto(shot.url, {waitUntil: 'networkidle2', timeout: 60000});
  await page.evaluate(() => document.fonts.ready);
  await delay(1200);
  if (shot.scrollToText) {
    await page.evaluate((needle) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.textContent && node.textContent.includes(needle)) {
          node.parentElement.scrollIntoView({block: 'center'});
          return;
        }
      }
    }, shot.scrollToText);
    await delay(800);
  }
  const file = path.join(OUT_DIR, `${shot.name}.png`);
  await page.screenshot({path: file, fullPage: false});
  manifest.push({
    file,
    url: shot.url,
    capturedAt: new Date().toISOString(),
    purpose: 'first-party evidence screenshot for review commentary',
  });
}
await browser.close();
fs.writeFileSync(
  path.join(OUT_DIR, 'capture-manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log('CAPTURE_DONE', manifest.length);

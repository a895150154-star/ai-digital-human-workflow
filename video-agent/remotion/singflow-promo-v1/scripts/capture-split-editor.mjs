// Capture the phrase/letter editor — the product's main split feature.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../public/textures/live');
const layoutPath = path.resolve(here, '../src/live-layout.json');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const boxOf = async (page, sel) => {
  const el = await page.$(sel);
  if (!el) return null;
  return el.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x + window.scrollX, y: r.y + window.scrollY, w: r.width, h: r.height};
  });
};

const browser = await puppeteer.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check'],
});
const page = await browser.newPage();
await page.setViewport({width: 1920, height: 1080, deviceScaleFactor: 2});
page.setDefaultTimeout(20000);
await page.goto('http://localhost:3004/', {waitUntil: 'networkidle0'});
await delay(900);

const current = await page.$eval('[data-current-avatar]', (el) => el.getAttribute('data-current-avatar'));
if (current !== 'flow-bear') {
  await page.click('[data-current-avatar]');
  await page.waitForFunction(
    () => document.querySelector('[data-current-avatar]')?.getAttribute('data-current-avatar') === 'flow-bear',
  );
  await delay(1600);
}

await page.evaluate(() => {
  document.querySelectorAll('.stage-import-button small').forEach((el) => {
    el.style.visibility = 'hidden';
  });
  document.querySelectorAll('audio, video').forEach((media) => {
    media.muted = true;
  });
});

const adjust = await page.$('button[aria-label="调整词组"]');
if (!adjust) throw new Error('调整词组 button missing');
await adjust.click();
await page.waitForSelector('.chunk-word-editor', {timeout: 8000});
await delay(500);
await page.screenshot({path: path.join(outDir, 'split-words-full.png'), fullPage: true});
const wordsEditor = await boxOf(page, '.chunk-word-editor');
const wordsHud = await boxOf(page, '.stage-karaoke-hud');
if (wordsEditor) {
  const el = await page.$('.chunk-word-editor');
  await el.screenshot({path: path.join(outDir, 'split-words-editor.png')});
}

const wordUnits = await page.$$eval('.chunk-word-editor-word', (els) =>
  els.map((e) => {
    const r = e.getBoundingClientRect();
    return {
      label: e.getAttribute('aria-label') || '',
      text: e.querySelector('.chunk-word-editor-word-text')?.textContent || '',
      x: r.x + window.scrollX,
      y: r.y + window.scrollY,
      w: r.width,
      h: r.height,
    };
  }),
);
const boundaries = await page.$$eval('.chunk-word-boundary', (els) =>
  els.map((e) => {
    const r = e.getBoundingClientRect();
    return {
      label: e.getAttribute('aria-label') || '',
      text: e.querySelector('small')?.textContent || '',
      x: r.x + window.scrollX,
      y: r.y + window.scrollY,
      w: r.width,
      h: r.height,
    };
  }),
);
console.log('words editor', wordsEditor);
console.log('word units', wordUnits);
console.log('boundaries', boundaries);

const dontBtn = await page.$('button[aria-label*="拆字母并逐字调整"][aria-label*="don"]');
if (!dontBtn) throw new Error('don’t 拆字母 button missing');
await dontBtn.click();
await page.waitForSelector('.chunk-inline-letter-editor', {timeout: 5000});
await delay(400);
await page.screenshot({path: path.join(outDir, 'split-letters-full.png'), fullPage: true});
const letterEditor = await boxOf(page, '.chunk-inline-letter-editor');
const letterHud = await boxOf(page, '.stage-karaoke-hud');
const editorAfter = await boxOf(page, '.chunk-word-editor');
if (letterEditor) {
  const el = await page.$('.chunk-inline-letter-editor');
  await el.screenshot({path: path.join(outDir, 'split-letters-editor.png')});
}
if (editorAfter) {
  const el = await page.$('.chunk-word-editor');
  await el.screenshot({path: path.join(outDir, 'split-letters-row.png')});
}
const letterChars = await page.$$eval('.chunk-inline-letter-character', (els) =>
  els.map((e) => {
    const r = e.getBoundingClientRect();
    return {
      text: e.textContent || '',
      x: r.x + window.scrollX,
      y: r.y + window.scrollY,
      w: r.width,
      h: r.height,
    };
  }),
);
console.log('letter editor', letterEditor, editorAfter);
console.log('letters', letterChars);

const existing = fs.existsSync(layoutPath) ? JSON.parse(fs.readFileSync(layoutPath, 'utf8')) : {};
existing.split = {
  pageH: 1080,
  words: {
    editor: wordsEditor,
    hud: wordsHud,
    units: wordUnits,
    boundaries,
    file: 'split-words-full.png',
    editorFile: 'split-words-editor.png',
  },
  letters: {
    editor: letterEditor,
    hud: letterHud,
    row: editorAfter,
    chars: letterChars,
    file: 'split-letters-full.png',
    editorFile: 'split-letters-editor.png',
    rowFile: 'split-letters-row.png',
  },
};
fs.writeFileSync(layoutPath, JSON.stringify(existing, null, 2));
console.log('wrote split layout');
await browser.close();

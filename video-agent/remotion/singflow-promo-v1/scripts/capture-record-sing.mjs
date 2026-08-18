// Fresh-page recapture for record + singing. Does not mutate React DOM.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../public/textures/live');
const layoutPath = path.resolve(here, '../src/live-layout.json');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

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

const labels = await page.evaluate(() =>
  [...document.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')).filter(Boolean),
);
console.log('buttons', labels);

const recordSel = [
  'button[aria-label="打开当前句录唱"]',
  'button[aria-label*="录唱"]',
  '.line-recording-trigger',
];
let opened = false;
for (const sel of recordSel) {
  const el = await page.$(sel);
  if (el) {
    await el.click();
    opened = true;
    console.log('clicked', sel);
    break;
  }
}
if (!opened) {
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent || '').includes('录'));
    btn?.click();
  });
}

await delay(800);
const hasCard = await page.$('.line-recording-card');
console.log('record card', Boolean(hasCard));
await page.evaluate(() => {
  document.querySelectorAll('.line-recording-input select').forEach((el) => {
    el.style.visibility = 'hidden';
  });
});
await delay(300);
await page.screenshot({path: path.join(outDir, 'record-full.png'), fullPage: true});

const boxOf = async (sel) => {
  const el = await page.$(sel);
  if (!el) return null;
  return el.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x + window.scrollX, y: r.y + window.scrollY, w: r.width, h: r.height};
  });
};

const recordCard = await boxOf('.line-recording-card');
const recordStart = await boxOf('.line-recording-start');
if (recordCard) {
  const el = await page.$('.line-recording-card');
  await el.screenshot({path: path.join(outDir, 'record-card.png')});
}
if (recordStart) {
  const el = await page.$('.line-recording-start');
  await el.screenshot({path: path.join(outDir, 'record-start.png')});
}
console.log('record boxes', {recordCard, recordStart});

const close = await page.$('button[aria-label="关闭录唱卡片"], button[aria-label="收起当前句录唱"], button[aria-label*="关闭"]');
if (close) await close.click();
await delay(400);

const play = await page.$('button[aria-label="连续循环播放当前练习范围"]');
if (play) {
  await play.click();
  console.log('playing');
} else {
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || '').includes('播放'));
    btn?.click();
  });
}
await delay(2200);
await page.screenshot({path: path.join(outDir, 'sing-full.png'), fullPage: true});
const singHud = await boxOf('.stage-karaoke-hud');
const singStage = await boxOf('.practice-stage-card');
if (singHud) {
  const el = await page.$('.stage-karaoke-hud');
  await el.screenshot({path: path.join(outDir, 'sing-hud.png')});
}
if (singStage) {
  const el = await page.$('.practice-stage-card');
  await el.screenshot({path: path.join(outDir, 'sing-stage.png')});
}
console.log('sing boxes', {singHud, singStage});

const existing = fs.existsSync(layoutPath) ? JSON.parse(fs.readFileSync(layoutPath, 'utf8')) : {};
existing.record = {
  pageH: 1080,
  boxes: {card: recordCard, start: recordStart},
  cutouts: {
    ...(recordCard ? {card: {...recordCard, file: 'record-card.png'}} : {}),
    ...(recordStart ? {start: {...recordStart, file: 'record-start.png'}} : {}),
  },
};
existing.sing = {
  pageH: 1080,
  boxes: {hud: singHud, stage: singStage},
  cutouts: {
    ...(singHud ? {hud: {...singHud, file: 'sing-hud.png'}} : {}),
    ...(singStage ? {stage: {...singStage, file: 'sing-stage.png'}} : {}),
  },
};
fs.writeFileSync(layoutPath, JSON.stringify(existing, null, 2));
console.log('merged layout');
await browser.close();

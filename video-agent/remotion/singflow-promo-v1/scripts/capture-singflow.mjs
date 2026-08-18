// SINGFLOW promo capture — 1920×1080 @2x textures + cutouts + layout.json
// Does not open the local library. Forces Flow Bear. Redacts mic device names
// and hides the library track-count badge before every screenshot.

import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const CONFIG = {
  BASE: 'http://localhost:3004',
  OUT_DIR: '../public/textures/live',
  LAYOUT_JSON: '../src/live-layout.json',
  VIEWPORT: {width: 1920, height: 1080, deviceScaleFactor: 2},
  SETTLE_MS: 700,
};

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, CONFIG.OUT_DIR);
const layoutPath = path.resolve(here, CONFIG.LAYOUT_JSON);
fs.mkdirSync(outDir, {recursive: true});
fs.mkdirSync(path.dirname(layoutPath), {recursive: true});

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const pageBox = (el) =>
  el.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return {x: r.x + window.scrollX, y: r.y + window.scrollY, w: r.width, h: r.height};
  });

const settle = async (page, extra = 0) => {
  await page.evaluate(() => document.fonts.ready);
  await delay(CONFIG.SETTLE_MS + extra);
};

const sanitize = async (page) => {
  await page.evaluate(() => {
    document.querySelectorAll('.stage-import-button small').forEach((el) => {
      el.style.visibility = 'hidden';
    });
    document.querySelectorAll('.song-library-overlay, .song-import-overlay, .song-library-lyrics-overlay').forEach((el) => {
      el.style.visibility = 'hidden';
    });
    document.querySelectorAll('audio, video').forEach((media) => {
      media.muted = true;
    });
  });
};

const ensureFlowBear = async (page) => {
  const current = await page.$eval('[data-current-avatar]', (el) => el.getAttribute('data-current-avatar'));
  if (current !== 'flow-bear') {
    await page.click('[data-current-avatar]');
    await page.waitForFunction(
      () => document.querySelector('[data-current-avatar]')?.getAttribute('data-current-avatar') === 'flow-bear',
    );
    await delay(1600);
  }
};

const setNativeInput = async (page, selector, value) => {
  await page.$eval(
    selector,
    (el, next) => {
      const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      proto?.set?.call(el, next);
      el.dispatchEvent(new Event('input', {bubbles: true}));
      el.dispatchEvent(new Event('change', {bubbles: true}));
    },
    value,
  );
};

const captureFull = async (page, name) => {
  await sanitize(page);
  const pageH = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({path: path.join(outDir, `${name}-full.png`), fullPage: true});
  console.log(`captured ${name}-full`, pageH);
  return pageH;
};

const captureBoxes = async (page, specs) => {
  const boxes = {};
  for (const spec of specs) {
    const els = await page.$$(spec.selector);
    const picked = spec.all ? els.slice(0, spec.max ?? els.length) : els.slice(0, 1);
    const values = [];
    for (const el of picked) values.push(await pageBox(el));
    boxes[spec.key] = spec.all ? values : values[0] ?? null;
    console.log(`  boxes.${spec.key}:`, values.length);
  }
  return boxes;
};

const captureCutouts = async (page, specs) => {
  const cutouts = [];
  for (const spec of specs) {
    const els = await page.$$(spec.selector);
    const picked = spec.all ? els.slice(0, spec.max ?? els.length) : els.slice(0, 1);
    for (let i = 0; i < picked.length; i++) {
      const file = spec.all ? `${spec.name}${i + 1}.png` : `${spec.name}.png`;
      const bb = await pageBox(picked[i]);
      try {
        await picked[i].screenshot({
          path: path.join(outDir, file),
          omitBackground: !!spec.omitBackground,
        });
        cutouts.push({file, key: spec.all ? `${spec.name}${i + 1}` : spec.name, ...bb});
        console.log(`  captured ${file}`, bb);
      } catch (error) {
        console.log(`  cutout miss ${file}:`, error.message);
      }
    }
    if (picked.length === 0) console.log(`  cutout miss ${spec.name} (${spec.selector})`);
  }
  return cutouts;
};

const hide = async (page, selector) => {
  await page.evaluate((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      el.style.visibility = 'hidden';
    });
  }, selector);
};

const show = async (page, selector) => {
  await page.evaluate((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      el.style.visibility = '';
    });
  }, selector);
};

const browser = await puppeteer.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check'],
});
const page = await browser.newPage();
await page.setViewport(CONFIG.VIEWPORT);
page.setDefaultTimeout(20000);

await page.goto(`${CONFIG.BASE}/`, {waitUntil: 'networkidle0'});
await settle(page, 800);
await ensureFlowBear(page);
await sanitize(page);

const layout = {pageW: CONFIG.VIEWPORT.width};

const sharedBoxes = [
  {key: 'stage', selector: '.practice-stage-card'},
  {key: 'hud', selector: '.stage-karaoke-hud'},
  {key: 'phrases', selector: '.stage-karaoke-phrases > button[aria-label^="只练词组"]', all: true, max: 3},
  {key: 'bear', selector: '.beatles-art-stage'},
  {key: 'rail', selector: '.stage-lyric-rail'},
  {key: 'recordTrigger', selector: '.line-recording-trigger'},
  {key: 'settings', selector: '.playback-settings-summary'},
];

const sharedCutouts = [
  {name: 'stage', selector: '.practice-stage-card'},
  {name: 'hud', selector: '.stage-karaoke-hud'},
  {name: 'phrase', selector: '.stage-karaoke-phrases > button[aria-label^="只练词组"]', all: true, max: 3},
  {name: 'bear', selector: '.beatles-art-stage'},
  {name: 'record-trigger', selector: '.line-recording-trigger', omitBackground: true},
  {name: 'settings-summary', selector: '.playback-settings-summary'},
  {name: 'guide', selector: '.stage-karaoke-guide'},
];

// ---- 1. hero: Flow Bear idle + phrase HUD ----
{
  const pageH = await captureFull(page, 'hero');
  layout.hero = {
    pageH,
    boxes: await captureBoxes(page, sharedBoxes),
    cutouts: await captureCutouts(page, sharedCutouts),
  };
  await hide(page, '.stage-karaoke-phrases > button[aria-label^="只练词组"]');
  await page.screenshot({path: path.join(outDir, 'hero-empty.png'), fullPage: true});
  console.log('captured hero-empty');
  await show(page, '.stage-karaoke-phrases > button[aria-label^="只练词组"]');
}

// ---- 2. loop: don’t‿make selected ----
{
  const loopBtn = await page.$('button[aria-label="只练词组：don’t‿make"]');
  if (!loopBtn) throw new Error('missing don’t‿make phrase button');
  await loopBtn.click();
  await settle(page, 400);
  const pageH = await captureFull(page, 'loop');
  layout.loop = {
    pageH,
    boxes: await captureBoxes(page, sharedBoxes),
    cutouts: await captureCutouts(page, [
      {name: 'loop-hud', selector: '.stage-karaoke-hud'},
      {name: 'loop-phrase', selector: '.stage-karaoke-phrases > button.active'},
    ]),
  };
}

// ---- 3. speed 55% + visible stem options ----
{
  await page.click('.playback-settings-summary');
  await page.waitForSelector('.playback-settings-panel');
  await setNativeInput(page, '.stage-speed-slider input[type="range"]', '55');
  await page.$eval('.stage-listening-control select', (el) => {
    el.size = 3;
    el.style.height = 'auto';
  });
  await settle(page, 300);
  const pageH = await captureFull(page, 'speed');
  layout.speed = {
    pageH,
    boxes: await captureBoxes(page, [
      {key: 'panel', selector: '.playback-settings-panel'},
      {key: 'speed', selector: '.stage-speed-control'},
      {key: 'listening', selector: '.stage-listening-control'},
      {key: 'options', selector: '.stage-listening-control select option', all: true, max: 3},
    ]),
    cutouts: await captureCutouts(page, [
      {name: 'settings-panel', selector: '.playback-settings-panel'},
      {name: 'speed-control', selector: '.stage-speed-control'},
      {name: 'listening-control', selector: '.stage-listening-control'},
      {name: 'stem', selector: '.stage-listening-control select option', all: true, max: 3},
    ]),
  };
  await page.$eval('.stage-listening-control select', (el) => {
    el.size = 1;
    el.style.height = '';
  });
  await page.click('.playback-settings-summary');
  await settle(page, 200);
}

// ---- 4. multi-line: first three Hey Jude lines ----
{
  await page.click('.stage-lyric-multi-toggle');
  await settle(page, 200);
  await page.click('button[aria-label*="第 2 句"]');
  await page.click('button[aria-label*="第 3 句"]');
  await settle(page, 300);
  const pageH = await captureFull(page, 'multi');
  layout.multi = {
    pageH,
    boxes: await captureBoxes(page, [
      {key: 'rail', selector: '.stage-lyric-rail'},
      {key: 'selected', selector: '.stage-lyric-rail button.selected', all: true, max: 4},
    ]),
    cutouts: await captureCutouts(page, [
      {name: 'lyric-rail', selector: '.stage-lyric-rail'},
      {name: 'multi-line', selector: '.stage-lyric-rail button.selected', all: true, max: 3},
    ]),
  };
  await page.click('.stage-lyric-multi-toggle');
  await settle(page, 200);
}

// ---- 5. record entrance, device names covered (do not mutate React DOM) ----
{
  await page.click('button[aria-label="切换到第 1 句：Hey Jude, don’t make it bad"]').catch(() => {});
  await settle(page, 200);
  const recordBtn = await page.$('button[aria-label="打开当前句录唱"], .line-recording-trigger');
  if (recordBtn) await recordBtn.click();
  await page.waitForSelector('.line-recording-card', {timeout: 8000}).catch(() => {});
  await page.evaluate(() => {
    document.querySelectorAll('.line-recording-input select, .line-recording-input option').forEach((el) => {
      el.style.visibility = 'hidden';
    });
  });
  await settle(page, 300);
  const pageH = await captureFull(page, 'record');
  layout.record = {
    pageH,
    boxes: await captureBoxes(page, [
      {key: 'card', selector: '.line-recording-card'},
      {key: 'trigger', selector: '.line-recording-trigger'},
      {key: 'start', selector: '.line-recording-start'},
    ]),
    cutouts: await captureCutouts(page, [
      {name: 'record-card', selector: '.line-recording-card'},
      {name: 'record-start', selector: '.line-recording-start'},
    ]),
  };
  const closeBtn = await page.$('button[aria-label="关闭录唱卡片"], button[aria-label="收起当前句录唱"]');
  if (closeBtn) await closeBtn.click();
  await settle(page, 200);
}

// ---- 6. singing Flow Bear ----
{
  await page.evaluate(() => {
    document.querySelectorAll('audio, video').forEach((media) => {
      media.muted = true;
    });
  });
  const play = await page.$('button[aria-label="连续循环播放当前练习范围"]');
  if (play) await play.click();
  await delay(2200);
  const pageH = await captureFull(page, 'sing');
  layout.sing = {
    pageH,
    boxes: await captureBoxes(page, sharedBoxes),
    cutouts: await captureCutouts(page, [
      {name: 'sing-stage', selector: '.practice-stage-card'},
      {name: 'sing-hud', selector: '.stage-karaoke-hud'},
      {name: 'sing-bear', selector: '.beatles-art-stage'},
    ]),
  };
}

fs.writeFileSync(layoutPath, JSON.stringify(layout, null, 2));
console.log('wrote', layoutPath);
await browser.close();

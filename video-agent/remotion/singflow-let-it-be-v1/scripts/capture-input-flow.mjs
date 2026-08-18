// Record the live SINGFLOW import path for the Let It Be intro insert.
// Does not click 开始后台导入. Restores Hey Jude demo afterwards when possible.

import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import puppeteer from '../../singflow-promo-v1/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../public/assets/video');
const cuePath = path.resolve(here, '../../../logs/runs/2026-08-16_singflow-let-it-be_input-v1/input-capture-cues.json');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(outDir, {recursive: true});
fs.mkdirSync(path.dirname(cuePath), {recursive: true});

const LYRICS = [
  'When I find myself in times of trouble',
  'Mother Mary comes to me',
  'Speaking words of wisdom',
  'Let it be',
].join('\n');

const cues = {startedAt: new Date().toISOString(), clips: {}};
const nowMark = (started) => Date.now() - started;
const writeCues = () => fs.writeFileSync(cuePath, JSON.stringify(cues, null, 2));

const browser = await puppeteer.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: [
    '--autoplay-policy=no-user-gesture-required',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1920,1080',
  ],
});
const page = await browser.newPage();
await page.setViewport({width: 1920, height: 1080, deviceScaleFactor: 1});
page.setDefaultTimeout(20000);
await page.goto('http://localhost:3004/', {waitUntil: 'networkidle0'});
await delay(900);

const current = await page.$eval('[data-current-avatar]', (el) => el.getAttribute('data-current-avatar')).catch(() => null);
if (current && current !== 'flow-bear') {
  await page.click('[data-current-avatar]');
  await page.waitForFunction(
    () => document.querySelector('[data-current-avatar]')?.getAttribute('data-current-avatar') === 'flow-bear',
  );
  await delay(1600);
}

await page.evaluate(() => {
  document.querySelectorAll('audio, video').forEach((media) => {
    media.muted = true;
  });
  if (document.getElementById('promo-cursor')) return;
  const style = document.createElement('style');
  style.textContent = `
    #promo-cursor {
      position: fixed; left: 0; top: 0; width: 26px; height: 26px;
      margin-left: -3px; margin-top: -3px; z-index: 2147483647;
      pointer-events: none; border-radius: 50% 50% 50% 0;
      background: #ff6b4a; border: 2px solid #fffdf8;
      box-shadow: 0 6px 16px rgba(16,45,41,0.28);
      transform: rotate(-18deg) translate(960px, 540px);
      transition: transform 0.45s cubic-bezier(0.22, 0.8, 0.2, 1);
    }
    .promo-hit {
      position: fixed; width: 46px; height: 46px; margin-left: -23px; margin-top: -23px;
      border: 2px solid #ff6b4a; border-radius: 50%; pointer-events: none;
      z-index: 2147483646; opacity: 0.9;
      animation: promo-hit 0.42s ease-out forwards;
    }
    @keyframes promo-hit {
      to { transform: scale(1.7); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
  const cursor = document.createElement('div');
  cursor.id = 'promo-cursor';
  document.body.appendChild(cursor);
});

const pointOf = async (selector) => {
  const el = await page.$(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el.evaluate((node) => {
    node.scrollIntoView({block: 'center', inline: 'center'});
    const r = node.getBoundingClientRect();
    return {x: r.x + r.width / 2, y: r.y + r.height / 2};
  });
};

const moveCursor = async (x, y, ms = 480) => {
  await page.evaluate(({x, y}) => {
    const cursor = document.getElementById('promo-cursor');
    cursor.style.transform = `rotate(-18deg) translate(${x}px, ${y}px)`;
  }, {x, y});
  await delay(ms);
};

const flashHit = async (x, y) => {
  await page.evaluate(({x, y}) => {
    const hit = document.createElement('div');
    hit.className = 'promo-hit';
    hit.style.left = `${x}px`;
    hit.style.top = `${y}px`;
    document.body.appendChild(hit);
    setTimeout(() => hit.remove(), 450);
  }, {x, y});
};

const clickAt = async (point, waitAfter = 400) => {
  await moveCursor(point.x, point.y, 480);
  await delay(180);
  await flashHit(point.x, point.y);
  await page.mouse.click(point.x, point.y);
  await delay(waitAfter);
};

const clickVisible = async (selector, waitAfter = 400) => {
  const point = await pointOf(selector);
  await clickAt(point, waitAfter);
};

const pasteLyrics = async () => {
  await page.$eval('textarea', (el, next) => {
    const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
    proto?.set?.call(el, next);
    el.dispatchEvent(new Event('input', {bubbles: true}));
    el.dispatchEvent(new Event('change', {bubbles: true}));
  }, LYRICS);
};

const recordClip = async (name, action) => {
  const file = path.join(outDir, `${name}.mp4`);
  const started = Date.now();
  const recorder = await page.screencast({
    path: file,
    format: 'mp4',
    fps: 30,
    quality: 16,
    overwrite: true,
  });
  try {
    await delay(240);
    const marks = await action(started);
    await delay(280);
    cues.clips[name] = {
      file: `remotion/singflow-let-it-be-v1/public/assets/video/${name}.mp4`,
      durationMs: Date.now() - started,
      marks: marks ?? {},
    };
    writeCues();
  } finally {
    await recorder.stop();
  }
  console.log(`recorded ${name}`, cues.clips[name]);
};

await recordClip('screen-input-flow-raw', async (started) => {
  const marks = {};
  await delay(400);
  marks.libraryAtMs = nowMark(started);
  await clickVisible('button[aria-label="打开本机曲库"]', 900);
  marks.importAtMs = nowMark(started);
  await clickVisible('.song-library-import', 800);
  const fileField = await page.$('.song-file-field');
  if (fileField) {
    const box = await fileField.evaluate((node) => {
      const r = node.getBoundingClientRect();
      return {x: r.x + r.width / 2, y: r.y + r.height / 2};
    });
    marks.fileAtMs = nowMark(started);
    await moveCursor(box.x, box.y, 520);
    await delay(700);
  }
  const lyricsField = await page.$('.song-lyrics-field textarea, .song-lyrics-field');
  if (lyricsField) {
    const box = await lyricsField.evaluate((node) => {
      const r = node.getBoundingClientRect();
      return {x: r.x + Math.min(240, r.width / 2), y: r.y + 36};
    });
    marks.lyricsAtMs = nowMark(started);
    await moveCursor(box.x, box.y, 420);
    await page.mouse.click(box.x, box.y);
    await pasteLyrics();
    await delay(1100);
  }
  marks.cancelAtMs = nowMark(started);
  const cancel = await page.$('.song-import-actions button:not(.primary)');
  if (cancel) {
    const box = await cancel.evaluate((node) => {
      const r = node.getBoundingClientRect();
      return {x: r.x + r.width / 2, y: r.y + r.height / 2};
    });
    await clickAt(box, 500);
  } else {
    await page.keyboard.press('Escape');
    await delay(400);
  }
  if (!(await page.$('.song-library-overlay'))) {
    await clickVisible('button[aria-label="打开本机曲库"]', 700);
  }
  marks.continueAtMs = nowMark(started);
  const continueBtn = await page.evaluateHandle(() => {
    return [...document.querySelectorAll('.song-library-overlay button')].find((el) =>
      (el.textContent || '').includes('继续练唱'),
    );
  });
  const continueEl = continueBtn.asElement();
  if (continueEl) {
    const box = await continueEl.evaluate((node) => {
      const r = node.getBoundingClientRect();
      return {x: r.x + r.width / 2, y: r.y + r.height / 2};
    });
    await clickAt(box, 1400);
  }
  marks.phrasesAtMs = nowMark(started);
  await delay(1600);
  return marks;
});

const restore = await page.$('button');
const restoreDemo = await page.evaluateHandle(() =>
  [...document.querySelectorAll('button')].find((el) => (el.textContent || '').includes('恢复 Hey Jude 演示')),
);
if (restoreDemo.asElement()) {
  await restoreDemo.asElement().click();
  await delay(800);
  console.log('restored Hey Jude demo');
}

writeCues();
console.log('wrote', cuePath);
await browser.close();
void restore;

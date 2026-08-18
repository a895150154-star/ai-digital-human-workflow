// Drive the live SINGFLOW page and record real interactions as 1920×1080 mp4s.
// Flow Bear only. Do not open 本机曲库. Do not mutate React DOM.
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../public/captures');
const cuePath = path.join(outDir, 'cues.json');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(outDir, {recursive: true});

const cues = {startedAt: new Date().toISOString(), clips: {}};
const nowMark = (started) => Date.now() - started;
const writeCues = () => fs.writeFileSync(cuePath, JSON.stringify(cues, null, 2));

const SELECT_SEL = 'select[aria-label="切换声乐分离音轨"]';
const MODE_LABEL = {mix: '原曲', vocals: '普通人声', accompaniment: '纯伴奏'};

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
await delay(800);

const current = await page.$eval('[data-current-avatar]', (el) => el.getAttribute('data-current-avatar'));
if (current !== 'flow-bear') {
  await page.click('[data-current-avatar]');
  await page.waitForFunction(
    () => document.querySelector('[data-current-avatar]')?.getAttribute('data-current-avatar') === 'flow-bear',
  );
  await delay(1800);
}

await page.evaluate(() => {
  document.querySelectorAll('.stage-import-button small').forEach((el) => {
    el.style.visibility = 'hidden';
  });
  document.querySelectorAll('audio').forEach((media) => {
    media.muted = true;
  });
});

await page.evaluate(() => {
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

const dumpControls = async () => {
  return page.$$eval('button, select, option, [aria-label]', (els) =>
    els.slice(0, 80).map((el) => el.getAttribute('aria-label') || el.textContent?.trim()?.slice(0, 40) || el.className),
  );
};

const pointOf = async (selector) => {
  const el = await page.$(selector);
  if (!el) {
    const labels = await dumpControls();
    throw new Error(`missing ${selector}\ncontrols: ${labels.join(' | ')}`);
  }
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
  await moveCursor(point.x, point.y, 500);
  await delay(280);
  await page.evaluate(({x, y}) => {
    const cursor = document.getElementById('promo-cursor');
    cursor.style.transform = `rotate(-18deg) translate(${x}px, ${y}px) scale(0.78)`;
  }, point);
  await flashHit(point.x, point.y);
  await page.mouse.click(point.x, point.y);
  await delay(80);
  await page.evaluate(({x, y}) => {
    const cursor = document.getElementById('promo-cursor');
    cursor.style.transform = `rotate(-18deg) translate(${x}px, ${y}px)`;
  }, point);
  await delay(waitAfter);
};

const clickVisible = async (selector, waitAfter = 400, hoverMs = 420) => {
  const point = await pointOf(selector);
  await moveCursor(point.x, point.y, 500);
  await delay(hoverMs);
  await clickAt(point, waitAfter);
};

const ensureSettingsOpen = async () => {
  const open = await page.$(SELECT_SEL);
  if (open) return;
  await clickVisible('.playback-settings-summary', 550, 380);
  await page.waitForSelector(SELECT_SEL, {visible: true, timeout: 8000});
};

const expandListenSelect = async () => {
  await page.$eval(SELECT_SEL, (el) => {
    el.size = 3;
    el.style.height = 'auto';
    el.style.fontSize = '13px';
  });
  await delay(260);
};

const clickSelectValue = async (value, holdMs) => {
  await page.waitForSelector(SELECT_SEL, {visible: true});
  await expandListenSelect();
  const point = await page.$eval(SELECT_SEL, (el, next) => {
    const option = [...el.options].find((item) => item.value === next);
    const optionBox = option?.getBoundingClientRect();
    if (optionBox && optionBox.height > 2) {
      return {x: optionBox.x + optionBox.width / 2, y: optionBox.y + optionBox.height / 2};
    }
    const box = el.getBoundingClientRect();
    const index = Math.max(0, [...el.options].findIndex((item) => item.value === next));
    const row = box.height / Math.max(1, el.options.length);
    return {x: box.x + box.width / 2, y: box.y + row * (index + 0.5)};
  }, value);
  await clickAt(point, 180);
  await page.select(SELECT_SEL, value);
  await page.waitForFunction(
    (mode, labels) => {
      const strong = document.querySelector('.playback-settings-summary strong');
      return Boolean(strong?.textContent?.includes(labels[mode]));
    },
    {timeout: 8000},
    value,
    MODE_LABEL,
  );
  await expandListenSelect();
  await delay(holdMs);
};

const pauseIfPlaying = async () => {
  const pause = await page.$('button[aria-label="暂停当前练习范围"]');
  if (pause) await clickVisible('button[aria-label="暂停当前练习范围"]', 400, 240);
};

const recordClip = async (name, action) => {
  const file = path.join(outDir, `${name}.mp4`);
  const started = Date.now();
  const recorder = await page.screencast({
    path: file,
    format: 'mp4',
    fps: 30,
    quality: 18,
    overwrite: true,
  });
  try {
    await delay(280);
    const marks = await action(started);
    await delay(240);
    cues.clips[name] = {
      file: `captures/${name}.mp4`,
      durationMs: Date.now() - started,
      marks: marks ?? {},
    };
    writeCues();
  } finally {
    await recorder.stop();
  }
  console.log(`recorded ${name}`, cues.clips[name]?.durationMs, 'ms', cues.clips[name]?.marks);
};

await page.waitForSelector('button[aria-label="连续循环播放当前练习范围"]');
await page.waitForSelector('button[aria-label="只练词组：don’t‿make"]');

await recordClip('live-phrase', async (started) => {
  const marks = {};
  await clickVisible('button[aria-label="只练词组：don’t‿make"]', 1500, 620);
  marks.phraseSelectedAtMs = nowMark(started);
  await clickVisible('button[aria-label="连续循环播放当前练习范围"]', 220, 320);
  marks.phrasePlayAtMs = nowMark(started);
  await delay(5400);
  await clickVisible('button[aria-label="返回当前整句：don’t‿make"]', 1200, 500);
  marks.backToLineAtMs = nowMark(started);
  await clickVisible('button[aria-label="连续循环播放当前练习范围"]', 220, 300);
  marks.linePlayAtMs = nowMark(started);
  await delay(6600);
  await pauseIfPlaying();
  return marks;
});

await recordClip('live-stems', async (started) => {
  const marks = {};
  await clickVisible('button[aria-label="只练词组：don’t‿make"]', 1000, 420);
  marks.playAtMs = nowMark(started);
  await clickVisible('button[aria-label="连续循环播放当前练习范围"]', 280, 280);
  await ensureSettingsOpen();
  marks.mixAtMs = nowMark(started);
  await clickSelectValue('mix', 4000);
  marks.vocalsAtMs = nowMark(started);
  await clickSelectValue('vocals', 4000);
  marks.accAtMs = nowMark(started);
  await clickSelectValue('accompaniment', 4000);
  await pauseIfPlaying();
  return marks;
});

await recordClip('live-editor', async () => {
  const lineBtn = await page.$('button[aria-label="返回当前整句：don’t‿make"]');
  if (lineBtn) await clickVisible('button[aria-label="返回当前整句：don’t‿make"]', 500, 300);
  await ensureSettingsOpen();
  await clickSelectValue('mix', 350);
  await clickVisible('.playback-settings-summary', 400, 240);
  await clickVisible('button[aria-label="调整词组"]', 1200, 400);
  await clickVisible('button[aria-label="拆字母并逐字调整 it"]', 700, 400);
  await clickVisible('button[aria-label="标记 it 为不发音"]', 1200, 360);
  await clickVisible('button[aria-label="完成 it 的逐字调整"]', 500, 280);
  await clickVisible('button[aria-label*="拆字母并逐字调整"][aria-label*="don"]', 700, 400);
  await clickVisible('button[aria-label="标记 don’t 的第 5 个字母 t 为不发音"]', 1100, 360);
  await clickVisible('button[aria-label="完成 don’t 的逐字调整"]', 500, 280);
  await clickVisible('.chunk-word-editor-actions button.primary', 1300, 360);
  return {};
});

await recordClip('live-multi', async (started) => {
  const marks = {};
  await clickVisible('button.stage-lyric-multi-toggle', 500, 320);
  await clickVisible('button[aria-label*="加入第 2 句"]', 450, 300);
  await clickVisible('button[aria-label*="加入第 3 句"]', 500, 300);
  await clickVisible('button.stage-lyric-multi-toggle', 450, 280);
  await clickVisible('button[aria-label="连续循环播放当前练习范围"]', 220, 280);
  marks.playAtMs = nowMark(started);
  await delay(17800);
  await pauseIfPlaying();
  return marks;
});

writeCues();
console.log('wrote', cuePath);
await browser.close();

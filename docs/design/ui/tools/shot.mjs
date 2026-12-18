/**
 * 辰光 Agent 平台 · 原型截图脚本
 * 用法：node tools/shot.mjs
 * 说明：以 2 倍设备像素比截取每个页面全高，输出到 docs/design/ui/screenshots/
 */
import { chromium } from 'playwright';
import { mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const uiRoot = join(here, '..');
const pagesDir = join(uiRoot, 'pages');
const outDir = join(uiRoot, 'screenshots');

const VIEWPORT = { width: 1600, height: 1000 };
const SCALE = 2;

await mkdir(outDir, { recursive: true });

const entries = await readdir(pagesDir);
const targets = entries.filter((f) => f.endsWith('.html')).sort();

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: SCALE,
  locale: 'zh-CN',
  reducedMotion: 'reduce'
});

const page = await context.newPage();
const failures = [];

for (const file of targets) {
  const url = 'file:///' + join(pagesDir, file).replace(/\\/g, '/');
  const name = basename(file, '.html') + '.png';

  try {
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(450);

    // 触发一次重绘，确保 SVG 图表已完成布局
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));

    await page.screenshot({ path: join(outDir, name), fullPage: true });
    console.log('  ✓', file, '→', name);
  } catch (err) {
    failures.push({ file, error: err.message });
    console.error('  ✗', file, err.message);
  }
}

// 顺带截一张原型总览
try {
  await page.goto('file:///' + join(uiRoot, 'index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(outDir, '00-overview.png'), fullPage: true });
  console.log('  ✓ index.html → 00-overview.png');
} catch (err) {
  failures.push({ file: 'index.html', error: err.message });
}

await browser.close();

console.log(`\n共 ${targets.length + 1} 张，失败 ${failures.length} 张`);
if (failures.length) process.exitCode = 1;

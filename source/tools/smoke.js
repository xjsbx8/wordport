/* 冒烟测试：无头 Edge + SwiftShader 打开 wordport.html，检查启动与各关卡画面 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const HTML = path.join(__dirname, '..', 'wordport.html');
const OUT = path.join(__dirname, 'shots');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720', '--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const logs = [];
  page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(t + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message + '\n' + (e.stack || '')));
  const t0 = Date.now();
  await page.goto('file:///' + HTML.replace(/\\/g, '/') + '?test', { waitUntil: 'load' });
  try {
    await page.waitForFunction('window.__game && window.__game.frames > 2', { timeout: 90000 });
  } catch (e) {
    console.log('BOOT FAILED', e.message);
    console.log(await page.evaluate(() => document.getElementById('fatal').textContent));
    console.log(logs.join('\n'));
    await page.screenshot({ path: path.join(OUT, 'boot-fail.png') });
    await browser.close();
    process.exit(1);
  }
  console.log('boot ms', Date.now() - t0);
  const shot = async (name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); console.log('shot', name); };
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  await ev(() => { window.__game.manual(true); });
  const time = async (n) => { const s = Date.now(); await ev(n => window.__game.step(1 / 30, n), n); return Date.now() - s; };
  console.log('frame ms (title)', await time(10));
  await shot('00-title');
  await ev(() => { const g = window.__game; g.Game.start(); g.Player.teleport(0, 0, 6, 0, 0); });
  console.log('frame ms (play)', await time(20));
  await shot('01-hub');
  await browser.close();
  if (logs.length) { console.log('--- console ---\n' + logs.join('\n')); }
  else console.log('no console errors');
}
main().catch(e => { console.error(e); process.exit(1); });

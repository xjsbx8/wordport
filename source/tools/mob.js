/* 移动端视口检查：横屏 / 竖屏 + 触摸 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const HTML = path.join(__dirname, '..', 'wordport.html');
const OUT = path.join(__dirname, 'shots');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
(async () => {
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, w, h] of [['land', 844, 390], ['port', 390, 844]]) {
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const logs = [];
    page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
    page.on('pageerror', e => logs.push('pageerror: ' + e.message));
    await page.goto('file:///' + HTML.replace(/\\/g, '/') + '?test', { waitUntil: 'load' });
    await page.waitForFunction('window.__game && window.__game.frames > 2', { timeout: 90000 });
    await page.evaluate(() => { const g = window.__game; g.manual(true); g.step(1 / 30, 5); });
    await page.screenshot({ path: path.join(OUT, 'mob-' + name + '-title.png') });
    await page.evaluate(() => { const g = window.__game; g.Store.reset(); g.Game.applySave(); g.Game.start(); g.Player.teleport(0, 0, 6, 0, 0); g.step(1 / 30, 30); });
    await page.screenshot({ path: path.join(OUT, 'mob-' + name + '-play.png') });
    await page.evaluate(() => { const g = window.__game; g.Game.goto(0); g.Player.teleport(0, 0, -42, 0, .14); g.step(1 / 30, 40); });
    await page.screenshot({ path: path.join(OUT, 'mob-' + name + '-altar.png') });
    console.log(name, logs.length ? logs.join('\n') : 'ok');
    await page.close();
  }
  await browser.close();
})();

/* 真实模式（非 ?test）冒烟：音频解锁、键盘移动、鼠标视角、按钮点击 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const HTML = path.join(__dirname, '..', 'wordport.html');
const OUT = path.join(__dirname, 'shots');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const logs = [];
  page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(t + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message + '\n' + (e.stack || '')));
  await page.goto('file:///' + HTML.replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.waitForFunction('window.__game && window.__game.frames > 2', { timeout: 90000 });
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const snap = () => ev(() => { const g = window.__game, P = g.Player; return { state: g.Game.state, x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), yaw: +P.yaw.toFixed(2), pitch: +P.pitch.toFixed(2), playing: P.playing, locked: !!g.Input.o.locked, noLock: !!g.Input.o.noLock, audio: g.Audio.ready, bgm: g.Audio.bgmOn, screen: g.UI.screen }; });
  console.log('title', JSON.stringify(await snap()));
  await page.click('#btnStart');
  await sleep(1500);
  console.log('after start', JSON.stringify(await snap()));
  await page.keyboard.down('KeyW');
  await sleep(2500);
  await page.keyboard.up('KeyW');
  console.log('after W', JSON.stringify(await snap()));
  // 鼠标拖动转向（无指针锁定时的回退）
  await page.mouse.move(640, 360); await page.mouse.down(); await page.mouse.move(760, 330, { steps: 6 }); await page.mouse.up();
  await sleep(400);
  console.log('after drag', JSON.stringify(await snap()));
  await page.keyboard.press('Space'); await sleep(250);
  console.log('after jump', JSON.stringify(await snap()));
  await page.keyboard.press('KeyH'); await sleep(300);
  await page.screenshot({ path: path.join(OUT, 'real-play.png') });
  await page.keyboard.press('Escape'); await sleep(600);
  console.log('after esc', JSON.stringify(await snap()));
  await page.screenshot({ path: path.join(OUT, 'real-pause.png') });
  await page.click('#pBook'); await sleep(500);
  await page.screenshot({ path: path.join(OUT, 'real-book.png') });
  await page.click('#bookBack'); await sleep(300);
  await page.click('#pSet'); await sleep(500);
  await page.screenshot({ path: path.join(OUT, 'real-settings.png') });
  await page.click('#setBack'); await sleep(300);
  await page.click('#pAch'); await sleep(500);
  await page.screenshot({ path: path.join(OUT, 'real-ach.png') });
  await page.click('#achBack'); await sleep(300);
  await page.click('#pTitle'); await sleep(800);
  console.log('back to title', JSON.stringify(await snap()));
  await browser.close();
  console.log(logs.length ? '--- console ---\n' + logs.join('\n') : 'no console errors');
}
main().catch(e => { console.error(e); process.exit(1); });

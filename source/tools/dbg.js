/* 调试：ONLY 模式下祭坛未进入 armed 的原因 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const HTML = path.join(__dirname, '..', 'wordport.html');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
(async () => {
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto('file:///' + HTML.replace(/\\/g, '/') + '?test', { waitUntil: 'load' });
  await page.waitForFunction('window.__game && window.__game.frames > 2', { timeout: 90000 });
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  await ev(() => window.__game.manual(true));
  const out = await ev(() => {
    const g = window.__game, G = g.Game, P = g.Player, log = [];
    g.Store.reset(); G.applySave(); G.start(); P.teleport(0, 0, -14, 0, .12); g.step(1 / 30, 30);
    G.hit({ type: 'tutbtn', idx: 0 }); g.step(1 / 30, 20); G.hit({ type: 'tutbtn', idx: 1 }); g.step(1 / 30, 120);
    log.push(['tut', g.Store.d.progress.tutorial, g.World.tut.state]);
    G.goto(4); log.push(['goto', G.cur, G.state, P.pos.toArray().map(v => +v.toFixed(1)), G.armed, G.zoneIn]);
    const L = G.L; P.teleport(L.pos[0], L.pos[1], L.pos[2] + 8, 0, .14);
    for (let k = 0; k < 6; k++) { g.step(1 / 30, 8); log.push(['f' + k, P.pos.toArray().map(v => +v.toFixed(2)), G.armed, G.zoneIn, G.altar.state, G.state, P.playing, P.frozen, !!g.UI.screen]); }
    return log;
  });
  console.log(out.map(r => JSON.stringify(r)).join('\n'));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'dbg.png') });
  console.log('after shot', JSON.stringify(await ev(() => { const g = window.__game, G = g.Game, P = g.Player; return { pos: P.pos.toArray().map(v => +v.toFixed(2)), armed: G.armed, zoneIn: G.zoneIn, altar: G.altar.state, state: G.state, playing: P.playing, screen: g.UI.screen, cur: G.cur, L: G.L.n }; })));
  await browser.close();
})();

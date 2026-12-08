/* 全流程测试：教程 → 8 关 → 终章 → 复习，并沿途截图 */
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const HTML = path.join(__dirname, '..', 'wordport.html');
const OUT = path.join(__dirname, 'shots');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ONLY = process.argv[2] ? process.argv[2].split(',').map(Number) : null;

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: EDGE, headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720', '--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const logs = [];
  page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(t + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message + '\n' + (e.stack || '')));
  await page.goto('file:///' + HTML.replace(/\\/g, '/') + '?test', { waitUntil: 'load' });
  try { await page.waitForFunction('window.__game && window.__game.frames > 2', { timeout: 90000 }); }
  catch (e) { console.log('BOOT FAILED'); console.log(await page.evaluate(() => document.getElementById('fatal').textContent)); console.log(logs.join('\n')); await browser.close(); process.exit(1); }
  const shot = async (name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); };
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  await ev(() => window.__game.manual(true));
  const step = (n) => ev(n => window.__game.step(1 / 30, n), n);
  const report = {};

  await step(5); await shot('00-title');
  await ev(() => { const g = window.__game; g.Store.reset(); g.Game.applySave(); g.Game.start(); g.Player.teleport(0, 0, -14, 0, .12); });
  await step(30); await shot('01-tutorial');
  await ev(() => { const g = window.__game; g.Game.hit({ type: 'tutbtn', idx: 0 }); });
  await step(20); await shot('02-tutorial-a');
  await ev(() => { const g = window.__game; g.Game.hit({ type: 'tutbtn', idx: 1 }); });
  await step(120); await shot('03-tutorial-open');
  report.tut = await ev(() => {
    const g = window.__game, T = g.World.tut, P = g.Player;
    const r = { state: T.state, colOn: T.col.on, gateY: +T.gate.position.y.toFixed(2) };
    // 真实走一遍：按住 W 从闸门前走到闸门后
    P.teleport(0, 0, -22, 0, 0);
    g.Input.keys.KeyW = true; g.step(1 / 30, 150); g.Input.keys.KeyW = false;
    r.walkZ = +P.pos.z.toFixed(2);
    return r;
  });
  console.log('tutorial', JSON.stringify(report.tut));

  for (let i = 0; i < 8; i++) {
    if (ONLY && !ONLY.includes(i)) continue;
    const info = await ev(i => {
      const g = window.__game, A = g.World.altars[i];
      g.Game.goto(i);
      const L = g.Game.L;
      g.Player.teleport(L.pos[0], L.pos[1], L.pos[2] + 8, 0, .14);
      return { pos: L.pos, cp: L.cp, cpEnd: L.cpEnd, opts: A.options.map(o => o.text) };
    }, i);
    await step(45); await shot('L' + (i + 1) + '-altar');
    const st0 = await ev(i => { const g = window.__game; return { armed: g.Game.armed, state: g.Game.state, cur: g.Game.cur }; }, i);
    if (i === 5) { // 错误击打 + 三级提示
      await ev(() => { const g = window.__game; g.Game.hit({ type: 'option', altar: g.World.altars[5], idx: 1 }); });
      await step(40);
      await ev(() => { const g = window.__game; g.Game.hint(); });
      await step(30);
      await ev(() => { const g = window.__game; g.Game.hint(); });
      await step(30);
      await ev(() => { const g = window.__game; g.Game.hint(); });
      await step(60); await shot('L6-hint3');
    }
    // 逐个击打正确方块
    const correct = await ev(i => {
      const g = window.__game, L = g.Game.L, A = g.World.altars[i];
      const idx = [];
      let base = 0;
      L.options.forEach((grp, gi) => { const k = grp.indexOf(L.slots[gi].ans); idx.push(base + k); base += grp.length; });
      for (const k of idx) g.Game.hit({ type: 'option', altar: A, idx: k });
      return idx;
    }, i);
    await step(60); await shot('L' + (i + 1) + '-solving');
    await step(260);
    const st1 = await ev(i => {
      const g = window.__game, A = g.World.altars[i], M = g.World.mechs[i];
      return { solved: g.Game.solved, altarState: A.state, mechSolved: M.solved, card: !!g.Game.cardOpen, stars: g.Store.d.progress.solved[g.Game.L.word] && g.Store.d.progress.solved[g.Game.L.word].stars, opts: A.options.map(o => o.text + ':' + o.state) };
    }, i);
    await shot('L' + (i + 1) + '-card');
    await ev(() => window.__game.Game.closeCard());
    await step(90); await shot('L' + (i + 1) + '-after');
    // 落脚点探测：从祭坛沿 z 方向每 2 米采样，看玩家是否站得住
    const probe = await ev(i => {
      const g = window.__game, L = g.Game.L, P = g.Player, out = [];
      for (let z = L.pos[2] + 4; z > L.cpEnd[2] - 6; z -= 2) {
        P.teleport(0, L.cpEnd[1] + 3, z, 0, 0);
        g.step(1 / 30, 40);
        out.push([Math.round(z), +P.pos.y.toFixed(2)]);
      }
      g.Player.teleport(L.cpEnd[0], L.cpEnd[1], L.cpEnd[2], 0, 0);
      return out;
    }, i);
    report['L' + (i + 1)] = { st0, correct, st1, probe };
    console.log('L' + (i + 1), JSON.stringify({ st0, correct, st1 }));
    console.log('   probe', probe.map(p => p.join(':')).join(' '));
  }
  if (!ONLY) {
    await ev(() => { const g = window.__game; g.Player.teleport(0, 44, -447, 0, 0); });
    await step(60); await shot('90-finale');
    report.finaleFront = await ev(() => { const P = window.__game.Player; return { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2) }; });
    await ev(() => { const g = window.__game; g.Game.toFinale(); });
    await step(330); await shot('91-finale-summary');
    report.finale = await ev(() => ({ state: window.__game.Game.state, sum: !!window.__game.Game.sumOpen, cards: window.__game.World.cards.length }));
    console.log('finale', JSON.stringify(report.finale));
    await ev(() => { const g = window.__game; g.Game.closeSummary(); g.Game.goHome(); });
    await step(120);
    await ev(() => { const g = window.__game; g.Game.reviewFromTitle(); });
    await step(60); await shot('92-review');
    report.review = await ev(() => { const R = window.__game.Review; return { active: R.active, n: R.qs.length, i: R.i }; });
    console.log('review', JSON.stringify(report.review));
    await ev(() => { const g = window.__game, R = g.Review; const q = R.qs[R.i]; g.Game.hit({ type: 'option', altar: g.World.reviewAltar, idx: q.opts.indexOf(q.ans) }); });
    await step(150); await shot('93-review-answer');
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  await browser.close();
  console.log(logs.length ? '--- console ---\n' + logs.join('\n') : 'no console errors');
}
main().catch(e => { console.error(e); process.exit(1); });

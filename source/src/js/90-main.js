/* =====================================================================
 * 90-main.js  ·  启动、主循环、标题镜头
 * ===================================================================== */
function fatal(msg) { const f = document.getElementById('fatal'); f.textContent = msg; f.classList.remove('hidden'); }

let _last = 0, _manual = false, _frames = 0, _slow = 0, _fast = 0;
function titleCam(t) {
  const cam = World.camera, a = t * .07;
  cam.position.set(Math.sin(a) * 6, 7.4 + Math.sin(a * 1.7) * .6, 10 + Math.cos(a) * 2.2);
  cam.lookAt(0, 2.6, -42);
  if (Math.abs(cam.fov - 62) > .01) { cam.fov = 62; cam.updateProjectionMatrix(); }
}
function resize() {
  const w = window.innerWidth || 1280, h = window.innerHeight || 720;
  World.renderer.setSize(w, h, false);
  World.camera.aspect = w / h; World.camera.updateProjectionMatrix();
}
function frame(dt) {
  World.t += dt; _frames++;
  const title = Game.state === 'title';
  Player.hand.visible = !title && !IS_TOUCH; Player.drone.visible = !title;
  if (title) titleCam(World.t);
  else {
    Player.update(dt, World.t);
    if (Game.state === 'play' || Game.state === 'finale') Store.d.progress.playTime += dt;
  }
  Tweens.update(dt);
  for (let i = 0; i < World.updaters.length; i++) World.updaters[i](dt, World.t);
  for (let i = 0; i < World.altars.length; i++) if (World.altars[i]) World.altars[i].update(dt, World.t);
  World.reviewAltar.update(dt, World.t);
  updateNpcs(dt, World.t);
  updateFrogs(dt, World.t);
  Particles.update(dt);
  // 天空与太阳跟随
  const py = title ? 0 : Player.pos.y, sd = World.sky.material.uniforms.sunDir.value;
  updateSky(py, dt);
  World.sun.position.set(Player.pos.x + sd.x * 120, py + sd.y * 120, Player.pos.z + sd.z * 120);
  World.sun.target.position.set(Player.pos.x, py, Player.pos.z); World.sun.target.updateMatrixWorld();
  if (!title) { Game.update(dt); Game.updatePrompt(); }
  World.renderer.render(World.scene, World.camera);
  // 性能自适应：持续低帧率时自动降画质
  if (!title && !TEST) {
    if (dt > .045) { _slow += dt; _fast = 0; } else { _fast += dt; if (_fast > 1) _slow = 0; }
    if (_slow > 4 && Store.d.settings.quality !== 'low') { Store.d.settings.quality = 'low'; applySettings(); HUD.toast('已自动切换到低画质以保证流畅'); _slow = 0; }
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, Math.max(.001, (now - _last) / 1000));
  _last = now;
  if (!_manual) frame(dt);
}

function boot() {
  UI.init();
  if (IS_TOUCH) document.body.classList.add('touch');
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: UI.el.gl, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { fatal('无法初始化 WebGL：请使用支持 WebGL 的现代浏览器（Chrome / Edge / Safari / Firefox）。'); return; }
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  World.renderer = r;
  World.scene = new THREE.Scene();
  World.camera = new THREE.PerspectiveCamera(72, 1, .08, 2600);
  World.camera.rotation.order = 'YXZ';
  World.scene.add(World.camera);
  buildTextures();
  buildWorld();
  Player.init();
  UI.bind();
  Store.load();
  applySettings();
  Game.applySave();
  Game.setLevel(Math.min(Store.d.progress.level, 7));
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  Game.state = 'title';
  UI.setScreen('title');
  window.__game = {
    THREE, World, Game, Player, Input, Store, Review, Practice, BOOKS, BookQuest, QUEST_ACTIVE, QUEST_BOOK, QUEST_VOYAGE, WORDS, WORD_IDS, LEVELS, HUD, UI, Audio, SRS, Tweens, Particles, FROG_IMG, FROG_POSES, FrogStory, frogPoseFor,
    get frames() { return _frames; },
    manual(v) { _manual = !!v; },
    step(dt, n) { for (let i = 0; i < (n || 1); i++) frame(dt || 1 / 30); }
  };
  _last = performance.now();
  requestAnimationFrame(loop);
}

/* 等待内嵌字体就绪后再绘制贴图 */
(function () {
  const go = () => { try { boot(); } catch (e) { console.error((e && e.stack) || e); fatal('启动失败：' + (e && e.message ? e.message : e)); } };
  let done = false;
  const once = () => { if (done) return; done = true; go(); };
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('700 32px Fredoka'), document.fonts.load('600 32px Fredoka')]).then(once, once);
    setTimeout(once, 2500);
  } else window.addEventListener('load', once);
})();

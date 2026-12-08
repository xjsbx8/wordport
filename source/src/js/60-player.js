/* =====================================================================
 * 60-player.js  ·  输入、第一人称控制、碰撞、交互扫描（支持准星与自由光标直点）、手臂与无人机
 * ===================================================================== */
const Input = (() => {
  const keys = Object.create(null);
  const o = { dx: 0, dy: 0, locked: false, drag: false, dragMoved: 0, dragT: 0, joy: { x: 0, y: 0 }, hitQ: false, jumpQ: false, noLock: false, mx: 0, my: 0, hasMouse: false };
  const BLOCK = { Space: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Tab: 1 };
  function init(canvas) {
    window.addEventListener('keydown', e => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
        if (e.code === 'Escape') e.target.blur();
        return;
      }
      if (typeof SpellMode !== 'undefined' && SpellMode.active && !UI.screen && !Game.cardOpen && !Game.sumOpen) {
        if (e.code === 'Tab' || e.code === 'Space' || e.code === 'Backspace') e.preventDefault();
        if (!e.repeat) SpellMode.onKey(e);
        return;
      }
      if (Player.playing && BLOCK[e.code]) e.preventDefault();
      if (e.repeat) return;
      keys[e.code] = true;
      if (Player.hooks.key) Player.hooks.key(e.code, e);
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
    const updMouse = e => {
      const w = window.innerWidth || 1, h2 = window.innerHeight || 1;
      o.mx = (e.clientX / w) * 2 - 1;
      o.my = -(e.clientY / h2) * 2 + 1;
      o.hasMouse = true;
    };
    canvas.addEventListener('mousedown', e => {
      if (!Player.playing) return;
      if (typeof SpellMode !== 'undefined' && SpellMode.active) return;
      updMouse(e);
      if (e.button === 0) {
        if (o.locked) o.hitQ = true;
        else {
          o.drag = true; o.dragMoved = 0; o.dragT = performance.now();
          if (!o.noLock && !Player.noAutoLock) {
            // 若光标已直接指在交互物体上则直接触发点击，否则尝试锁定视角
            Player.scan();
            if (Player.target) { o.hitQ = true; o.drag = false; }
            else requestLock();
          }
        }
      } else if (e.button === 2) { o.drag = true; o.dragMoved = 99; }
    });
    window.addEventListener('mousemove', e => {
      if (!Player.playing) return;
      updMouse(e);
      if (o.locked) { o.dx += e.movementX; o.dy += e.movementY; }
      else if (o.drag) { o.dx += e.movementX * 1.5; o.dy += e.movementY * 1.5; o.dragMoved += Math.abs(e.movementX) + Math.abs(e.movementY); }
    });
    window.addEventListener('mouseup', e => {
      if (o.drag && e.button === 0 && o.dragMoved < 6 && performance.now() - o.dragT < 400) o.hitQ = true;
      o.drag = false;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = o.locked;
      o.locked = document.pointerLockElement === canvas;
      if (o.locked) o.noLock = false;
      if (was && !o.locked && Player.playing && !Player.noAutoLock && Player.hooks.lockLost) Player.hooks.lockLost();
    });
    document.addEventListener('pointerlockerror', () => { o.locked = false; o.noLock = true; });
    if (IS_TOUCH) {
      const joy = $('#joy'), knob = joy.querySelector('i');
      let jid = null;
      const setJoy = t => {
        const r = joy.getBoundingClientRect(), max = r.width * .38;
        let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy); if (d > max) { dx *= max / d; dy *= max / d; }
        o.joy.x = dx / max; o.joy.y = dy / max; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      };
      const jend = e => { for (const t of e.changedTouches) if (t.identifier === jid) { jid = null; o.joy.x = o.joy.y = 0; knob.style.transform = ''; } };
      joy.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; jid = t.identifier; setJoy(t); }, { passive: false });
      joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) setJoy(t); }, { passive: false });
      joy.addEventListener('touchend', jend); joy.addEventListener('touchcancel', jend);
      let lid = null, lx = 0, ly = 0;
      canvas.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (lid == null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
      canvas.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === lid) { o.dx += (t.clientX - lx) * 1.7; o.dy += (t.clientY - ly) * 1.7; lx = t.clientX; ly = t.clientY; } }, { passive: true });
      const lend = e => { for (const t of e.changedTouches) if (t.identifier === lid) lid = null; };
      canvas.addEventListener('touchend', lend); canvas.addEventListener('touchcancel', lend);
      $('#tJump').addEventListener('touchstart', e => { e.preventDefault(); o.jumpQ = true; }, { passive: false });
      $('#tHit').addEventListener('touchstart', e => { e.preventDefault(); o.hitQ = true; }, { passive: false });
    }
  }
  function requestLock() {
    if (IS_TOUCH || Player.noAutoLock) return;
    try { const p = World.renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => { o.noLock = true; if (Player.hooks.lockFail) Player.hooks.lockFail(); }); }
    catch (e) { o.noLock = true; }
  }
  function exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }
  return { keys, o, init, requestLock, exitLock };
})();

/* =====================================================================
 * 玩家
 * ===================================================================== */
const Player = {
  pos: new THREE.Vector3(0, 0, 6), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
  onGround: true, playing: false, frozen: false, noAutoLock: false, liftLock: 0, coyote: 0, visY: 0, bob: 0, bobAmt: 0, swingT: 0, stepAcc: 0,
  R: .34, H: 1.75, EYE: 1.6, STEP: .62, G: 24, JUMP: 8,
  hooks: {}, target: null, hand: null, drone: null, ray: new THREE.Raycaster(), _map: new Map(), _ver: -1,
  init() {
    Input.init(World.renderer.domElement);
    const hg = new THREE.Group();
    const skin = new THREE.MeshLambertMaterial({ color: 0xe9e4dc, emissive: 0xffffff, emissiveIntensity: .05 });
    const slv = new THREE.MeshLambertMaterial({ color: 0x1c1f26, emissive: 0xffffff, emissiveIntensity: .04 });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.15, .15, .46), skin); arm.position.set(0, 0, -.14);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .26), slv); sleeve.position.set(0, 0, .2);
    hg.add(arm, sleeve);
    hg.position.set(.56, -.5, -.62); hg.rotation.set(.1, -.1, .06);
    World.camera.add(hg);
    this.hand = hg; this.handSkin = skin; this.handSleeve = slv;
    this.handPos = new THREE.Vector3(.5, -.44, -.62);
    const dg = new THREE.Group();
    dg.add(new THREE.Mesh(new THREE.BoxGeometry(.3, .26, .3), new THREE.MeshLambertMaterial({ color: 0x15181d, emissive: 0x0b0e12 })));
    const eye = new THREE.Mesh(new THREE.BoxGeometry(.15, .08, .02), new THREE.MeshBasicMaterial({ color: 0x35d6f0 })); eye.position.set(0, .02, .155);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(.44, .03, .07), new THREE.MeshLambertMaterial({ color: 0x2b313a })); r1.position.set(0, .17, 0);
    dg.add(eye, r1);
    World.scene.add(dg); dg.scale.setScalar(.8); this.drone = dg; this.droneRotor = r1;
    this.setSkin(Store.d.settings.skin);
    this.teleport(0, 0, 6, 0, 0);
  },
  setSkin(id) {
    const s = SKINS.find(k => k.id === id) || SKINS[0];
    this.handSkin.color.setHex(s.hand); this.handSleeve.color.setHex(s.sleeve);
  },
  teleport(x, y, z, yaw, pitch) {
    this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.visY = y; this.onGround = false;
    if (yaw != null) this.yaw = yaw; if (pitch != null) this.pitch = pitch;
    this.liftLock = 0;
  },
  swing() { if (this.swingT <= 0) this.swingT = 1; },

  update(dt, t) {
    const I = Input.o, K = Input.keys, S = Store.d.settings;
    const lockMovement = typeof SpellMode !== 'undefined' && SpellMode.active;
    if (this.playing && !this.frozen && !lockMovement) {
      const sens = (S.sens || 1) * .0023;
      this.yaw -= I.dx * sens; this.pitch -= I.dy * sens * (S.invertY ? -1 : 1);
      const turn = (K.ArrowLeft ? 1 : 0) - (K.ArrowRight ? 1 : 0);
      if (turn) this.yaw += turn * 2.3 * dt;
      this.pitch = clamp(this.pitch, -1.45, 1.45);
    }
    I.dx = I.dy = 0;
    let mx = 0, mz = 0;
    if (this.playing && !this.frozen && !lockMovement) {
      mz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0);
      mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0);
      if (I.joy.x || I.joy.y) { mx += I.joy.x; mz -= I.joy.y; }
    }
    const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    const sprint = !!(K.ShiftLeft || K.ShiftRight) && mz > 0;
    const sp = sprint ? 7.6 : 5.2;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const wx = (fx * mz + rx * mx) * sp, wz = (fz * mz + rz * mx) * sp;
    let acc = this.onGround ? 14 : 4;
    if (this.liftLock > 0) { this.liftLock -= dt; acc = .2; }
    const k = Math.min(1, dt * acc);
    this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    this.coyote -= dt;
    if (this.playing && !this.frozen && !lockMovement && (K.Space || I.jumpQ) && this.onGround && this.coyote > 0) {
      this.vel.y = this.JUMP; this.onGround = false; this.coyote = 0; Audio.play('jump');
    }
    I.jumpQ = false;
    if (!this.frozen && World.mechs[5]) World.mechs[5].lift(this, dt);
    const n = Math.max(1, Math.ceil(this.vel.length() * dt / .22)), hh = dt / n;
    for (let i = 0; i < n; i++) this.step(hh);
    if (this.pos.y < -1.05 && !this.frozen) { if (this.hooks.fell) this.hooks.fell(); }
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && hs > 1.2) { this.stepAcc += hs * dt; if (this.stepAcc > 2.3) { this.stepAcc = 0; Audio.play('step'); } }
    this.sprinting = sprint && hs > 5.5;
    this.applyCamera(dt, t, hs, rx, rz);
    this.scan();
    if (this.playing && !this.frozen && !lockMovement && I.hitQ) {
      if (this.hooks.hit) this.hooks.hit(this.target);
    }
    I.hitQ = false;
  },

  step(h) {
    const p = this.pos, v = this.vel, cols = World.cols, R = this.R, STEP = this.STEP, H = this.H;
    const prevY = p.y;
    p.x += v.x * h; p.z += v.z * h;
    for (let it = 0; it < 2; it++) for (let i = 0; i < cols.length; i++) {
      const c = cols[i]; if (!c.on || !c.solid) continue;
      const dx = p.x - c.x, dz = p.z - c.z, ext = c.hw + c.hd + 1;
      if (dx > ext || dx < -ext || dz > ext || dz < -ext) continue;
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd);
      const ddx = lx - qx, ddz = lz - qz, d2 = ddx * ddx + ddz * ddz;
      if (d2 >= R * R) continue;
      const top = c.ramp ? lerp(c.ramp.hA, c.ramp.hB, sat((lz + c.hd) / (2 * c.hd))) : c.y1;
      if (p.y + STEP >= top || p.y + H <= c.y0) continue;
      let nlx = lx, nlz = lz;
      if (d2 > 1e-9) { const d = Math.sqrt(d2), push = R - d; nlx += ddx / d * push; nlz += ddz / d * push; }
      else { const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz); if (px < pz) nlx = (lx >= 0 ? 1 : -1) * (c.hw + R); else nlz = (lz >= 0 ? 1 : -1) * (c.hd + R); }
      p.x = c.x + nlx * c.c + nlz * c.s; p.z = c.z - nlx * c.s + nlz * c.c;
    }
    v.y -= this.G * h; if (v.y < -42) v.y = -42;
    p.y += v.y * h;
    let g = -1e9;
    const lim = Math.max(prevY, p.y) + STEP;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i]; if (!c.on) continue;
      const dx = p.x - c.x, dz = p.z - c.z, ext = c.hw + c.hd + 1;
      if (dx > ext || dx < -ext || dz > ext || dz < -ext) continue;
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const a = R * .7;
      for (let s = 0; s < 5; s++) {
        const sx = lx + (s === 1 ? a : s === 2 ? -a : 0), sz = lz + (s === 3 ? a : s === 4 ? -a : 0);
        if (sx > c.hw || sx < -c.hw || sz > c.hd || sz < -c.hd) continue;
        const top = c.ramp ? lerp(c.ramp.hA, c.ramp.hB, (sz + c.hd) / (2 * c.hd)) : c.y1;
        if (top <= lim && top > g) g = top;
      }
    }
    if (v.y <= 0 && p.y <= g) { p.y = g; v.y = 0; this.onGround = true; this.coyote = .1; }
    else if (this.onGround && v.y <= 0 && p.y - g < STEP) { p.y = g; v.y = 0; }
    else this.onGround = false;
  },

  applyCamera(dt, t, hs, rx, rz) {
    const cam = World.camera, S = Store.d.settings;
    if (Math.abs(this.pos.y - this.visY) > 2.2) this.visY = this.pos.y;
    else this.visY += (this.pos.y - this.visY) * (1 - Math.exp(-dt * 22));
    const bt = this.onGround && S.motion ? Math.min(1, hs / 5) : 0;
    this.bobAmt += (bt - this.bobAmt) * Math.min(1, dt * 8);
    this.bob += dt * hs * 1.55;
    const by = Math.sin(this.bob * 2) * .05 * this.bobAmt, bx = Math.cos(this.bob) * .035 * this.bobAmt;
    let sx = 0, sy = 0;
    if (World.shakeAmt > 0) {
      World.shakeAmt = Math.max(0, World.shakeAmt - dt * 1.3);
      const a = World.shakeAmt * (S.motion ? 1 : .3);
      sx = (Math.random() - .5) * a * .5; sy = (Math.random() - .5) * a * .5;
    }
    cam.position.set(this.pos.x + rx * bx, this.visY + this.EYE + by, this.pos.z + rz * bx);
    cam.rotation.set(this.pitch + sy, this.yaw + sx, 0);
    const fovT = (S.fov || 72) + (this.sprinting ? 6 : 0);
    if (Math.abs(cam.fov - fovT) > .05) { cam.fov += (fovT - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
    if (this.swingT > 0) this.swingT = Math.max(0, this.swingT - dt / .3);
    const sk = Math.sin((1 - this.swingT) * PI) * (this.swingT > 0 ? 1 : 0);
    const hgd = this.hand, sw = S.motion ? 1 : .3;
    hgd.position.set(.56 + Math.cos(this.bob) * .012 * this.bobAmt * sw, -.5 + Math.sin(this.bob * 2) * .014 * this.bobAmt * sw - sk * .06, -.62 - sk * .26);
    hgd.rotation.set(.1 - sk * 1.0, -.1 + sk * .25, .06);
    const d = this.drone, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const tx = cam.position.x + fx * 2.0 + rx * 1.25, ty = cam.position.y + .72 + Math.sin(t * 1.7) * .05, tz = cam.position.z + fz * 1.9 + rz * .95;
    const kk = 1 - Math.exp(-dt * 7);
    d.position.x += (tx - d.position.x) * kk; d.position.y += (ty - d.position.y) * kk; d.position.z += (tz - d.position.z) * kk;
    d.lookAt(cam.position);
    this.droneRotor.rotation.y = t * 30;
  },

  scan() {
    const it = World.interact;
    if (this._ver !== it.length) { this._map.clear(); it.forEach(e => this._map.set(e.mesh, e)); this._ver = it.length; }
    let tgt = null;
    if (this.playing && !this.frozen) {
      const meshes = it.map(e => e.mesh);
      const pickRay = (rx, ry) => {
        this.ray.setFromCamera({ x: rx, y: ry }, World.camera);
        this.ray.far = 16;
        const hits = this.ray.intersectObjects(meshes, false);
        for (let i = 0; i < hits.length; i++) {
          const e = this._map.get(hits[i].object); if (!e) continue;
          const reach = e.type === 'option' ? 15 : e.type === 'tutbtn' ? 14 : e.type === 'card' ? 12 : 8;
          if (hits[i].distance <= reach) return e;
        }
        return null;
      };
      // 优先准星检测，未锁定鼠标时同时支持鼠标光标直接悬停点选 3D 方块与全息按钮
      tgt = pickRay(0, 0);
      if (!tgt && !Input.o.locked && Input.o.hasMouse && !IS_TOUCH) {
        tgt = pickRay(Input.o.mx, Input.o.my);
      }
    }
    if (tgt !== this.target) {
      this.target = tgt;
      if (this.hooks.target) this.hooks.target(tgt);
    }
    World.altars.forEach(a => { if (a) a.hover = tgt && tgt.type === 'option' && tgt.altar === a && a.state === 'armed' ? tgt.idx : -1; });
    const ra = World.reviewAltar;
    if (ra) ra.hover = tgt && tgt.type === 'option' && tgt.altar === ra && ra.state === 'armed' ? tgt.idx : -1;
    const tut = World.tut;
    if (tut) {
      const hot = tgt && tgt.type === 'tutbtn' ? tgt.idx : -1;
      if (hot !== tut.hot) {
        tut.hot = hot;
        if (tut.spec && tut.spec.chips) { tut.spec.chips.forEach((c, i) => { c.hot = i === hot && !c.done; }); tut.holo.userData.refresh(); }
      }
    }
  }
};

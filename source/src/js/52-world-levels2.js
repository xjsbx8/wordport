/* =====================================================================
 * 52-world-levels2.js  ·  第 5–8 关、终章、远景、珍珠、海鸥、跨词库场景热重载
 * ===================================================================== */
function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  return geo;
}
function P_house(S, x, y, z, w, d, h, yaw, wall, roofCol) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  S.box(x, y + h / 2, z, w, h, d, { t: 'brick', c: wall == null ? 0xffffff : wall, col: true, r: yaw });
  const slope = Math.atan2(h * .42, w / 2), lw = Math.hypot(w / 2, h * .42) + .35;
  for (const sg of [-1, 1]) {
    const lx = sg * (w / 4 + .06);
    S.box(x + lx * c, y + h + h * .21 + .12, z - lx * s, lw, .24, d + .7, { t: 'roof', c: roofCol == null ? 0xffffff : roofCol, r: yaw, rl: -sg * slope });
  }
  const fz = d / 2 + .03;
  S.box(x + fz * s, y + 1.0, z + fz * c, 1.0, 2.0, .08, { t: 'door', r: yaw });
  [[-w * .3, 1.9], [w * .3, 1.9]].forEach(q => S.box(x + q[0] * c + fz * s, y + q[1], z - q[0] * s + fz * c, .9, .9, .08, { t: 'glass', r: yaw }));
  S.box(x, y + h + h * .42 + .1, z, w * .16, .5, d + .4, { c: 0x6b4a2b, r: yaw });
}

/* =====================================================================
 * 第 5 关 · 悬索桥
 * ===================================================================== */
function buildL5(S) {
  S.bx(-10, 10, -5, 6, -254, -228, { t: 'rock', c: 0x9aa3ad, ct: 0x6ab04a, col: true });
  S.bx(-10, 10, -5, 6, -318, -282, { t: 'rock', c: 0x9aa3ad, ct: 0x6ab04a, col: true });
  S.box(-3.15, 8.3, -228.4, .55, 4.6, .55, { t: 'log' }); S.box(3.15, 8.3, -228.4, .55, 4.6, .55, { t: 'log' }); S.box(0, 10.85, -228.4, 7.2, .6, .6, { t: 'log' });
  addSign(['EXIT ➜ 出口'], 3.0, .9, 0, 11.9, -228.3, 0, { bg: '#141c28', border: '#7fe6ff', color: '#bfeaff' });
  P_tree(S, -8, 6, -232, 'pine', 1.4); P_tree(S, 8.5, 6, -234, 'pine', 1.2); P_tree(S, -8.5, 6, -250, 'pine', 1.3); P_tree(S, 8.5, 6, -249, 'maple', 1.2);
  P_rocks(S, 7, 6, -230, 3, .8); P_rocks(S, -7, 6, -246, 2, .7);
  S.box(-5.6, 6.9, -251.6, .18, 1.8, .18, { t: 'log' }); S.box(-3.6, 6.9, -251.6, .18, 1.8, .18, { t: 'log' });
  addSign(['⚠ 悬索桥维修中', '桥板脱落 · 禁止通行'], 3.2, 1.2, -4.6, 7.5, -251.5, 0, { bg: '#c8372d', border: '#fff3c0', color: '#ffffff' });
  const z0 = -254, z1 = -282;
  [[-2.3, z0 - .6], [2.3, z0 - .6], [-2.3, z1 + .6], [2.3, z1 + .6]].forEach(p => { S.box(p[0], 8.5, p[1], .4, 5, .4, { t: 'log', col: true }); S.box(p[0], 11.15, p[1], .6, .3, .6, { t: 'gold' }); });
  const cableY = z => 7.4 + 3.6 * Math.pow(2 * (z - z0) / (z1 - z0) - 1, 2);
  for (const sx of [-2.3, 2.3]) for (let i = 0; i < 14; i++) {
    const za = z0 - i * 2, zb = za - 2, ya = cableY(za), yb = cableY(zb);
    S.box(sx, (ya + yb) / 2, (za + zb) / 2, .12, .12, Math.hypot(2, yb - ya) + .05, { t: 'log', c: 0x5a4630, p: Math.atan2(yb - ya, 2) });
    S.box(sx * .86, (yb + 6) / 2, zb, .05, yb - 6, .05, { c: 0x3a2a1a });
  }
  const pgeo = scaleUV(new THREE.BoxGeometry(3.8, .22, 1.86), 2, 1);
  const pmat = new THREE.MeshLambertMaterial({ map: TEX.plank });
  const planks = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(pgeo, pmat);
    m.userData.home = new THREE.Vector3(0, 5.89, -255 - i * 2);
    m.position.copy(m.userData.home); m.castShadow = true; m.receiveShadow = true; m.visible = i < 2;
    World.scene.add(m); planks.push(m);
  }
  const rm = new Model(71);
  rm.box(-1.95, 6.9, -268, .1, .1, 28, { t: 'log', c: 0x5a4630 }); rm.box(1.95, 6.9, -268, .1, .1, 28, { t: 'log', c: 0x5a4630 });
  for (let z = -255; z > -282; z -= 2) { rm.box(-1.95, 6.45, z, .08, .9, .08, { t: 'log', c: 0x5a4630 }); rm.box(1.95, 6.45, z, .08, .9, .08, { t: 'log', c: 0x5a4630 }); }
  const rails = rm.finish(); rails.visible = false; World.scene.add(rails);
  const cDeck = S.col(0, 5.89, -268, 3.8, .22, 28), cR1 = S.col(-1.95, 6.5, -268, .14, 1.0, 28), cR2 = S.col(1.95, 6.5, -268, .14, 1.0, 28);
  [cDeck, cR1, cR2].forEach(c => { c.on = false; });
  const pgeo2 = scaleUV(new THREE.BoxGeometry(1.5, 14, 1.5), 1, 5);
  const pmat2 = new THREE.MeshLambertMaterial({ map: TEX.stone });
  const pillars = [[-2.6, -261], [2.6, -261], [-2.6, -275], [2.6, -275]].map(p => {
    const m = new THREE.Mesh(pgeo2, pmat2); m.position.set(p[0], -9, p[1]); m.visible = false; m.castShadow = true; m.receiveShadow = true;
    World.scene.add(m); return m;
  });
  const mech = {
    type: 'pillars', solved: false, timer: 0, fall: [],
    reset() {
      this.solved = false; this.fall.length = 0;
      pillars.forEach(m => { m.visible = false; m.position.y = -9; });
      planks.forEach((p, i) => { p.visible = i < 2; p.position.copy(p.userData.home); p.scale.set(1, 1, 1); p.rotation.set(0, 0, 0); p.userData.st = 0; });
      rails.visible = false; cDeck.on = cR1.on = cR2.on = false;
    },
    solve(instant) {
      if (this.solved) return; this.solved = true; this.fall.length = 0;
      planks.forEach(p => { p.visible = true; p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); p.userData.st = 0; });
      if (instant) { pillars.forEach(m => { m.visible = true; m.position.y = -1.2; }); rails.visible = true; cDeck.on = cR1.on = cR2.on = true; return; }
      Audio.play('rumble', 3);
      pillars.forEach((m, i) => after(.2 + i * .35, () => {
        m.visible = true; Audio.play('whoosh');
        Tweens.add({ dur: 2.2, ease: Ease.out3, update: k => { m.position.y = lerp(-9, -1.2, k); }, done: () => {
          Audio.play('land'); World.shake(.25);
          Particles.burst(m.position.x, -.3, m.position.z, 26, { colors: [0xffffff, 0xbfefff], speed: 4.5, up: 4, size: .2, life: 1 });
        } });
      }));
      for (let i = 0; i < 14; i++) after(1.5 + i * .1, () => {
        const p = planks[i], h = p.userData.home;
        p.visible = true; p.userData.st = 0;
        Tweens.add({ dur: .4, ease: Ease.outBack, update: k => { p.scale.set(k, 1, k); p.position.set(h.x, h.y + (1 - k) * 1.2, h.z); }, done: () => { p.scale.set(1, 1, 1); } });
        if (i % 3 === 0) Audio.play('clack');
      });
      after(3.4, () => { rails.visible = true; cDeck.on = cR1.on = cR2.on = true; Audio.play('correct'); });
    },
    update(dt, t) {
      if (this.solved) return;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 1.5 + Math.random() * 1.2;
        const cands = planks.filter((p, i) => i >= 2 && !p.visible && !(p.userData.st > 0));
        if (cands.length) { const p = cands[Math.floor(Math.random() * cands.length)]; p.visible = true; p.position.copy(p.userData.home); p.userData.st = 1; p.userData.vy = 0; this.fall.push(p); }
      }
      for (let i = this.fall.length - 1; i >= 0; i--) {
        const p = this.fall[i]; p.userData.st += dt;
        if (p.userData.st < .7) { p.position.x = p.userData.home.x + Math.sin(t * 50) * .05; p.rotation.z = Math.sin(t * 40) * .03; }
        else {
          p.userData.vy -= 20 * dt; p.position.y += p.userData.vy * dt; p.rotation.x += dt * 1.6;
          if (p.position.y < -.4) { Particles.burst(p.position.x, -.4, p.position.z, 10, { colors: [0xffffff, 0xbfefff], speed: 3, up: 3, size: .16 }); Audio.play('water', .6); p.visible = false; p.userData.st = 0; p.rotation.set(0, 0, 0); this.fall.splice(i, 1); }
        }
      }
    }
  };
  World.mechs[4] = mech; World.addUpd((dt, t) => mech.update(dt, t));
  World.altars[4] = new Altar(LEVELS[4], S);
}

/* =====================================================================
 * 第 6 关 · 间歇泉水柱 + 云端岛
 * ===================================================================== */
function buildL6(S) {
  const pz = -310;
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; S.box(Math.cos(a) * 2.7, 6.25, pz + Math.sin(a) * 2.7, 1.5, .5, .62, { t: 'stone', r: -a - PI / 2, col: true }); }
  S.cyl(0, 6.05, pz, 2.4, 2.4, .1, 0x5fd0f0, { seg: 16 });
  S.box(4.0, 6.9, -305.2, .18, 1.8, .18, { t: 'log' }); S.box(6.0, 6.9, -305.2, .18, 1.8, .18, { t: 'log' });
  addSign(['间歇泉 · 通往云端', '↑ 站到泉眼中央'], 3.2, 1.2, 5.0, 7.5, -305.1, 0, { bg: '#141c28', border: '#7fe6ff', color: '#bfeaff' });
  P_tree(S, -8, 6, -288, 'pine', 1.3); P_tree(S, 8.4, 6, -290, 'pine', 1.5); P_tree(S, -8.2, 6, -312, 'maple', 1.2); P_tree(S, 8.6, 6, -314, 'pine', 1.2);
  P_rocks(S, -6, 6, -302, 3, .8); P_rocks(S, 7, 6, -298, 2, .7);
  P_lamp(S, -3.6, 6, -290, 0); P_lamp(S, 3.6, 6, -290, PI);
  P_island(S, 0, 30, -342.25, 13, 29.75, 14);
  S.bx(-3, 3, 29.4, 30, -313.6, -311.4, { t: 'stone', col: true });
  S.bx(-2.2, 2.2, 30, 30.07, -371, -313.6, { t: 'pave' });
  P_house(S, -8.5, 30, -320, 6, 5, 4, PI / 2, 0xffffff, 0xd2402f);
  P_house(S, 10.5, 30, -321, 6, 5, 4.2, -PI / 2, 0xfff0d0, 0x2a6fd6);
  P_house(S, -8.8, 30, -337, 5.5, 5, 3.8, PI / 2, 0xffffff, 0x2f7a4a);
  P_house(S, 10.8, 30, -350, 6, 5, 4, -PI / 2, 0xffe8d0, 0xd2402f);
  P_tree(S, -10, 30, -352, 'cherry', 1.4); P_tree(S, 10.5, 30, -341, 'cherry', 1.3); P_tree(S, -10.5, 30, -366, 'maple', 1.3); P_tree(S, 10.8, 30, -316, 'cherry', 1.2);
  P_lamp(S, -3.2, 30, -318, 0); P_lamp(S, 3.2, 30, -318, PI); P_lamp(S, -3.2, 30, -341, 0); P_lamp(S, 3.2, 30, -341, PI);
  const wt = TEX.water.clone(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(1, 9); wt.needsUpdate = true;
  const wmat = new THREE.MeshBasicMaterial({ map: wt, color: 0xcdf3ff, transparent: true, opacity: .8, depthWrite: false });
  const falls = [new THREE.Mesh(new THREE.BoxGeometry(.5, 27, 2.4), wmat), new THREE.Mesh(new THREE.BoxGeometry(.5, 27, 2.0), wmat)];
  falls[0].position.set(-13.3, 16.5, -329); falls[1].position.set(13.3, 16.5, -350);
  falls.forEach(f => World.scene.add(f));
  World.addUpd((dt, t) => {
    wt.offset.y = -(t * 1.3) % 1;
    if (Math.random() < .3) { const f = falls[Math.random() < .5 ? 0 : 1]; Particles.emit(f.position.x, -.2, f.position.z + (Math.random() - .5) * 2, (Math.random() - .5) * 2, 2 + Math.random() * 2, (Math.random() - .5) * 2, .8, .2, 0xe8f8ff, 6, 1); }
  });
  const bt = TEX.beam.clone(); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(3, 9); bt.needsUpdate = true;
  const bmat = new THREE.MeshBasicMaterial({ map: bt, color: 0x9fefff, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const imat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const H = 26, col1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, H, 14, 1, true), bmat);
  const col2 = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, H, 10, 1, true), imat);
  col1.renderOrder = 4; col2.renderOrder = 4; col1.visible = col2.visible = false;
  col1.position.z = col2.position.z = pz;
  World.scene.add(col1, col2);
  const mech = {
    type: 'geyser', solved: false, k: 0,
    reset() { this.solved = false; this.k = 0; col1.visible = col2.visible = false; },
    solve(instant) {
      if (this.solved) return; this.solved = true;
      col1.visible = col2.visible = true;
      const set = k => { this.k = k; col1.scale.y = col2.scale.y = Math.max(.01, k); col1.position.y = col2.position.y = 6 + H * k / 2; bmat.opacity = .8 * k; imat.opacity = .42 * k; };
      if (instant) { set(1); return; }
      Audio.play('rumble', 1.2); Audio.play('water', 4); World.shake(.4);
      Tweens.add({ dur: 1.6, ease: Ease.out3, update: set });
    },
    lift(p, dt) {
      if (!this.solved || this.k < .6) return false;
      if (Math.abs(p.pos.x) > 2.4 || Math.abs(p.pos.z + 310) > 2.4 || p.pos.y >= 31.4) return false;
      p.vel.y = 9.4; p.onGround = false;
      p.pos.x += (0 - p.pos.x) * Math.min(1, dt * 4); p.pos.z += (-310 - p.pos.z) * Math.min(1, dt * 4);
      if (p.pos.y > 31.0) { p.vel.set(0, 2.2, -7.2); p.liftLock = .45; }
      return true;
    },
    update(dt, t) {
      if (!this.solved) return;
      bt.offset.y = -(t * 2.2) % 1;
      if (this.k > .5 && Math.random() < .7) {
        const a = Math.random() * TAU, r = Math.random() * 1.6;
        Particles.emit(Math.cos(a) * r, 6.2 + Math.random() * 1.5, pz + Math.sin(a) * r, Math.cos(a) * 1.5, 6 + Math.random() * 5, Math.sin(a) * 1.5, 1 + Math.random() * .6, .16 + Math.random() * .14, 0xdff6ff, 9, .4);
      }
    }
  };
  World.mechs[5] = mech; World.addUpd((dt, t) => mech.update(dt, t));
  World.altars[5] = new Altar(LEVELS[5], S);
}

/* =====================================================================
 * 第 7 关 · 云端海关
 * ===================================================================== */
function buildL7(S) {
  const z = -346;
  S.box(-4.7, 34.5, z, 2.2, 9, 2.4, { t: 'stone', col: true }); S.box(4.7, 34.5, z, 2.2, 9, 2.4, { t: 'stone', col: true });
  S.box(0, 39.8, z, 11.6, 1.8, 2.6, { t: 'stone' }); S.box(0, 40.85, z, 12.1, .3, 3.0, { t: 'gold' });
  S.bx(-13, -5.8, 30, 34.5, z - 1, z + 1, { t: 'stone', col: true }); S.bx(5.8, 13, 30, 34.5, z - 1, z + 1, { t: 'stone', col: true });
  addSign(['SKY CUSTOMS', '云端港口暗卡'], 6.4, 1.5, 0, 39.8, z + 1.32, 0, { bg: '#141c28', border: '#ffc928', color: '#ffd95a' });
  S.box(-3.6, 34, z, .3, 8, .3, { t: 'metal' }); S.box(3.6, 34, z, .3, 8, .3, { t: 'metal' });
  const barMat = new THREE.MeshBasicMaterial({ color: 0xff4d5e, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bars = [];
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(7.2, .2, .2), barMat.clone()); b.position.set(0, 30.7 + i * 1.3, z); b.renderOrder = 4; World.scene.add(b); bars.push(b); }
  const cGate = S.wall(-3.6, 3.6, 30, 39, z - .3, z + .3);
  addNpc(-5.2, 30, z + 2.2, .3, 0x1f5a3c, 0x22262e, 0x1c1c22); addNpc(5.2, 30, z + 2.2, -.3, 0x1f5a3c, 0x22262e, 0x1c1c22);
  const mech = {
    type: 'customs', solved: false,
    reset() {
      this.solved = false; cGate.on = true;
      bars.forEach((b, i) => { b.visible = true; b.scale.y = 1; b.position.y = 30.7 + i * 1.3; b.material.opacity = .95; });
    },
    solve(instant) {
      if (this.solved) return; this.solved = true;
      const fin = () => { cGate.on = false; };
      if (instant) { bars.forEach(b => { b.visible = false; }); fin(); return; }
      Audio.play('assemble'); World.shake(.15);
      bars.forEach((b, i) => after(.25 + i * .22, () => {
        Audio.play('sparkle', i + 2);
        Tweens.add({ dur: .5, ease: Ease.in2, update: k => { b.scale.y = 1 - k; b.position.y = 30.7 + i * 1.3 + k * 1.2; b.material.opacity = .95 * (1 - k); }, done: () => { b.visible = false; if (i === bars.length - 1) { fin(); Audio.play('correct'); } } });
      }));
    },
    update(dt, t) { if (!this.solved) bars.forEach((b, i) => { b.material.opacity = .7 + Math.sin(t * 9 + i) * .25; }); }
  };
  World.mechs[6] = mech; World.addUpd((dt, t) => mech.update(dt, t));
  World.altars[6] = new Altar(LEVELS[6], S);
}

/* =====================================================================
 * 第 8 关 · 传送门
 * ===================================================================== */
const PORTAL_FS = [
  'uniform float time; uniform float on; uniform vec3 c1; uniform vec3 c2; varying vec2 vUv;',
  'void main(){',
  '  vec2 p = vUv - .5; float r = length(p * vec2(1.0, 1.25)); float a = atan(p.y, p.x);',
  '  float sw = sin(a * 5.0 + time * 2.4 + r * 9.0) * .5 + .5;',
  '  float ring = smoothstep(.55, .0, r);',
  '  vec3 col = mix(c1, c2, sw) * (.3 + ring * 1.25) + vec3(.06);',
  '  float al = mix(.16, .62 + .34 * ring, on) * (.86 + .14 * sin(time * 6.0 + r * 20.0));',
  '  gl_FragColor = vec4(col, al);',
  '}'
].join('\n');
function makePortalMat(c1, c2) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, on: { value: 0 }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: PORTAL_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide
  });
}
function buildL8(S) {
  const pz = -369.5;
  S.box(0, 30.15, pz, 8.4, .3, 4.6, { t: 'stone', col: true });
  S.box(-2.75, 33.4, pz, 1.1, 6.2, 1.1, { t: 'stone', col: true }); S.box(2.75, 33.4, pz, 1.1, 6.2, 1.1, { t: 'stone', col: true });
  S.box(0, 37.05, pz, 6.6, 1.1, 1.1, { t: 'stone' }); S.box(0, 37.7, pz, 7.0, .2, 1.5, { t: 'gold' });
  [[-2.75, 31.3], [2.75, 31.3], [-2.75, 35.4], [2.75, 35.4]].forEach(q => S.box(q[0], q[1], pz + .57, .5, .5, .06, { t: 'glow', c: 0xb07cff }));
  S.box(0, 37.05, pz + .57, 1.6, .5, .06, { t: 'glow', c: 0x35d6f0 });
  const mat = makePortalMat(0x7a3cff, 0x35d6f0);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.6), mat);
  mesh.position.set(0, 33.1, pz); mesh.renderOrder = 4; World.scene.add(mesh);
  const portal = { mesh, mat, zone: { x0: -2.0, x1: 2.0, z0: pz - 2.0, z1: pz + .9, y0: 30.1, y1: 32.2 }, active: false, used: false };
  World.portal = portal;
  const mech = {
    type: 'portal', solved: false,
    reset() { this.solved = false; portal.active = false; portal.used = false; mat.uniforms.on.value = 0; },
    solve(instant) {
      if (this.solved) return; this.solved = true; portal.active = true;
      if (instant) { mat.uniforms.on.value = 1; return; }
      Audio.play('portal'); World.shake(.3);
      Tweens.add({ dur: 1.6, ease: Ease.out3, update: k => { mat.uniforms.on.value = k; } });
      Particles.burst(0, 33, pz, 50, { colors: [0xb07cff, 0x35d6f0, 0xffffff], speed: 7, up: 2, size: .16, life: 1.2, grav: 2 });
    },
    update(dt, t) {
      mat.uniforms.time.value = t;
      if (portal.active && Math.random() < .5) {
        const a = Math.random() * TAU;
        Particles.emit(Math.cos(a) * 2.4, 31 + Math.random() * 5, pz + Math.sin(a) * .6, -Math.cos(a) * 2.4, .5, 0, .8, .13, Math.random() < .5 ? 0xb07cff : 0x35d6f0, 0, 1);
      }
    }
  };
  World.mechs[7] = mech; World.addUpd((dt, t) => mech.update(dt, t));
  World.altars[7] = new Altar(LEVELS[7], S);
}

/* =====================================================================
 * 终章 · 八词通关总览
 * ===================================================================== */
function drawFinaleCard(g, W, H, w) {
  if (!w) return;
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(11,34,74,.95)'; roundRect(g, 6, 6, W - 12, H - 12, 26); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#7fe6ff'; g.stroke();
  g.textBaseline = 'middle';
  let fontSize = Math.round(H * .19);
  g.font = '700 ' + fontSize + 'px ' + FONT;
  let tw = 0; w.parts.forEach(p => { tw += g.measureText(p[0]).width; });
  if (tw > W * .86) { fontSize = Math.round(fontSize * (W * .86 / tw)); g.font = '700 ' + fontSize + 'px ' + FONT; tw = 0; w.parts.forEach(p => { tw += g.measureText(p[0]).width; }); }
  let x = W / 2 - tw / 2;
  w.parts.forEach(p => { g.fillStyle = COL[p[1]] || '#fff'; g.textAlign = 'left'; g.fillText(p[0], x, H * .24); x += g.measureText(p[0]).width; });
  g.textAlign = 'center';
  g.font = '600 ' + Math.round(H * .082) + 'px ' + FONT; g.fillStyle = '#bfeaff'; g.fillText(w.ipa, W / 2, H * .43);
  fitText(g, w.pos + ' ' + w.cn, W * .86, Math.round(H * .11), 700);
  g.fillStyle = '#ffffff'; g.fillText(w.pos + ' ' + w.cn, W / 2, H * .6);
  fitText(g, w.brk, W * .88, Math.round(H * .068), 600);
  g.fillStyle = '#9fd8ff'; g.fillText(w.brk, W / 2, H * .77);
  g.font = '600 ' + Math.round(H * .066) + 'px ' + FONT; g.fillStyle = '#ffd95a'; g.fillText('🔊 点击查看知识卡与朗读', W / 2, H * .91);
}
function makeCardMesh(w) {
  return textPlane(4.4, 2.7, (g, W, H) => drawFinaleCard(g, W, H, w), { res: 140, transparent: true, side: THREE.DoubleSide });
}
function buildFinale(S) {
  P_island(S, 0, 44, -470, 30, 19, 16);
  S.bx(-26, 26, 44, 46.2, -486, -475, { t: 'stone', col: true });
  S.bx(-4, 4, 44, 45.1, -475, -473.2, { t: 'stone', col: true }); S.bx(-4, 4, 44, 45.65, -475, -474.1, { t: 'stone', col: true });
  S.bx(-26.4, 26.4, 46.2, 46.35, -486.4, -474.6, { t: 'gold' });
  World.finaleSign = addSign(['本组八词通关总览'], 9, 1.3, 0, 48.6, -486.2, 0, { bg: '#141c28', border: '#ffc928', color: '#ffd95a' });
  S.box(-6, 47.4, -486.4, .5, 2.4, .5, { t: 'log' }); S.box(6, 47.4, -486.4, .5, 2.4, .5, { t: 'log' });
  World.cards = [];
  World.cardInteracts = [];
  for (let i = 0; i < 8; i++) {
    const id = WORD_IDS[i] || PORT_WORD_IDS[i];
    const back = i < 4, x = -18 + (i % 4) * 12, z = back ? -481 : -466, y = back ? 46.2 : 44;
    S.box(x, y + .6, z, 3.6, 1.2, 1.3, { t: 'stone', col: true }); S.box(x, y + 1.3, z, 3.9, .2, 1.6, { t: 'gold' });
    const card = makeCardMesh(WORDS[id]);
    card.position.set(x, y + 3.1, z); World.scene.add(card);
    const it = { mesh: card, type: 'card', id };
    World.interact.push(it);
    World.cards.push(card);
    World.cardInteracts.push(it);
  }
  P_tree(S, -25, 46.2, -483, 'cherry', 1.5); P_tree(S, 25, 46.2, -483, 'maple', 1.5); P_tree(S, -27, 44, -457, 'cherry', 1.4); P_tree(S, 27, 44, -457, 'maple', 1.4);
  for (let x = -28; x <= 28; x += 4) S.box(x, 44.5, -452.2, .2, 1.0, .2, { t: 'log' });
  S.box(0, 45.0, -452.2, 57, .14, .14, { t: 'log' }); S.col(0, 44.5, -452.2, 57, 1.1, .2);
  P_lamp(S, -7, 44, -456, 0); P_lamp(S, 7, 44, -456, PI); P_crate(S, -12, 44, -460, 1.3, .2); P_crate(S, -13.4, 44, -459.4, 1.0, -.3);
  P_crate(S, 13, 44, -461, 1.2, .4);
  S.box(-22, 44.15, -463, 5.2, .3, 3.4, { t: 'stone', col: true });
  S.box(-24.1, 46.6, -463, .8, 4.6, .8, { t: 'stone', col: true }); S.box(-19.9, 46.6, -463, .8, 4.6, .8, { t: 'stone', col: true }); S.box(-22, 49.2, -463, 5.0, .8, .8, { t: 'stone' });
  const hm = makePortalMat(0x1f9a8c, 0x7fe6ff);
  const home = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.4), hm); home.position.set(-22, 46.5, -463); home.renderOrder = 4; World.scene.add(home);
  hm.uniforms.on.value = 1;
  World.home = { mesh: home, mat: hm };
  World.interact.push({ mesh: home, type: 'home' });
  World.addUpd((dt, t) => { hm.uniforms.time.value = t; });
  addSign(['返回港口'], 2.6, .8, -22, 50.1, -462.5, 0, { bg: '#141c28', border: '#7fe6ff', color: '#bfeaff' });
  const shirts = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x14b8a6, 0xf97316];
  [[-9, -455, 2.6], [9, -455, -2.6], [-15, -462, 1.9], [15, -462, -1.9], [-4, -471, 3.0], [4, -471, -3.0], [-23, -468, 1.2], [23, -468, -1.2]].forEach((p, i) => addNpc(p[0], 44, p[1], p[2], shirts[i], 0x2b3a55, 0x1c1c22));
  World.finalePos = new THREE.Vector3(0, 44, -454.5);
}

/* 跨词库/跨章节热更新 8 座祭坛、8 组机关与终章纪念碑 */
World.rebuildCampaign = function () {
  for (let i = 0; i < 8; i++) {
    if (World.mechs[i] && World.mechs[i].reset) World.mechs[i].reset();
    if (World.altars[i]) World.altars[i].rebuild(LEVELS[i]);
  }
  const b = Vocab.curBook();
  const bs = Store.bookState(b.id);
  if (World.hubSign && World.hubSign.userData.setLines) {
    if (b.id === 'port') World.hubSign.userData.setLines(['port = 搬运 · 港口', '前缀(方向) + port + 后缀']);
    else World.hubSign.userData.setLines([b.icon + ' ' + b.name, (bs.order === 'rnd' ? '随机抽词组' : '第 ' + (bs.chapter + 1) + ' 组') + ' · 按 V 切玩法']);
  }
  if (World.finaleSign && World.finaleSign.userData.setLines) {
    World.finaleSign.userData.setLines([b.short + ' · 本组八词通关总览']);
  }
  if (World.cards && World.cards.length === 8) {
    for (let i = 0; i < 8; i++) {
      const id = WORD_IDS[i];
      if (World.cardInteracts[i]) World.cardInteracts[i].id = id;
      World.cards[i].userData.redraw((g, W, H) => drawFinaleCard(g, W, H, WORDS[id]));
    }
  }
  if (World.tut && World.tut.refreshForBook) World.tut.refreshForBook();
  if (Player) Player._ver = -1; // 强制刷新射线交互映射表
};

/* =====================================================================
 * 远景、珍珠、海鸥
 * ===================================================================== */
function buildDistant(S) {
  const isl = [[-95, -60, 16, 20, 9], [115, -150, 20, 18, 12], [-125, -265, 22, 26, 14], [100, -335, 18, 22, 11], [-85, -430, 20, 20, 13], [150, -50, 26, 22, 15], [-150, 30, 24, 24, 12], [70, -520, 30, 26, 16], [-60, -560, 26, 30, 14]];
  isl.forEach((d, i) => {
    S.dome(d[0], -1.5, d[1], d[2], d[3], d[4], i % 3 === 1 ? 0xd9c08a : 0x5fae3a, { seg: 12, rings: 4 });
    for (let k = 0; k < 6; k++) {
      const a = k * 1.7 + i, r = .2 + (k % 3) * .2, tx = d[0] + Math.cos(a) * d[2] * r, tz = d[1] + Math.sin(a) * d[3] * r;
      P_tree(S, tx, domeH(tx, tz, d[0], d[1], d[2], d[3], d[4]) - 2.2, tz, ['pine', 'green', 'cherry', 'maple'][(k + i) % 4], 1.6 + (k % 2) * .6);
    }
  });
  P_ship(S, -62, -125, .5, { s: 1.3 }); P_ship(S, 74, -225, -.4, { s: 1.2 }); P_ship(S, -72, -345, .9, { s: 1.4 }); P_ship(S, 52, -40, 2.2, { s: 1.1 });
  P_rocks(S, -32, -.6, -96, 4, 1.3); P_rocks(S, 30, -.6, -140, 5, 1.4); P_rocks(S, -36, -.6, -230, 4, 1.5); P_rocks(S, 34, -.6, -300, 4, 1.3); P_rocks(S, -30, -.6, -380, 3, 1.2);
}
const PEARL_POS = [
  [-6.2, 1.95, 10.5], [6.2, 4.45, -4.4], [12.4, 1.2, -9], [-20, 1.2, -22], [-7.3, 1.3, -27.2], [14, 1.2, -96],
  [4.2, 1.2, -135.2], [0, 4.1, -157], [-9, 1.2, -190], [1.9, 4.45, -216], [-8.5, 7.2, -248], [0, 8.4, -268],
  [7.5, 7.2, -296], [8, 31.2, -322], [-10, 31.2, -352], [-20, 45.2, -456], [20, 47.4, -478], [0, 45.2, -461]
];
function buildPearls() {
  const geo = new THREE.IcosahedronGeometry(.3, 1);
  const mat = new THREE.MeshLambertMaterial({ color: 0xfff4fa, emissive: 0xff9fd0, emissiveIntensity: .6 });
  const ct = canvasTex(64, 64);
  const gr = ct.g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,220,245,.95)'); gr.addColorStop(.35, 'rgba(255,160,220,.45)'); gr.addColorStop(1, 'rgba(255,160,220,0)');
  ct.g.fillStyle = gr; ct.g.fillRect(0, 0, 64, 64); ct.t.needsUpdate = true;
  const smat = new THREE.SpriteMaterial({ map: ct.t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  PEARL_POS.forEach((p, i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(geo, mat), s = new THREE.Sprite(smat);
    s.scale.set(1.9, 1.9, 1); g.add(m, s);
    g.position.set(p[0], p[1], p[2]); g.userData = { i, base: p[1], got: false };
    World.scene.add(g); World.pearls.push(g);
  });
  World.addUpd((dt, t) => World.pearls.forEach(g => { if (g.visible) { g.position.y = g.userData.base + Math.sin(t * 2 + g.userData.i) * .12; g.children[0].rotation.y = t * 1.5; } }));
}
function buildGulls() {
  const geo = new THREE.BoxGeometry(1, .05, .32); geo.translate(.5, 0, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const spots = [[-12, 9, -20], [14, 11, -70], [-10, 10, -130], [8, 14, -180], [0, 22, -250], [-8, 36, -330], [0, 52, -460], [20, 8, 0]];
  const gulls = spots.map((sp, i) => {
    const g = new THREE.Group(), lw = new THREE.Mesh(geo, mat), rw = new THREE.Mesh(geo, mat);
    rw.scale.x = -1; g.add(lw, rw);
    g.userData = { c: sp, r: 7 + (i % 3) * 3, sp: .35 + (i % 4) * .07, ph: i * 1.3, lw, rw };
    World.scene.add(g); return g;
  });
  World.addUpd((dt, t) => gulls.forEach(g => {
    const u = g.userData, a = t * u.sp + u.ph;
    g.position.set(u.c[0] + Math.cos(a) * u.r, u.c[1] + Math.sin(t * .7 + u.ph) * .8, u.c[2] + Math.sin(a) * u.r);
    g.rotation.y = -a;
    const f = Math.sin(t * 7 + u.ph) * .55;
    u.lw.rotation.z = f; u.rw.rotation.z = -f;
  }));
}

/* =====================================================================
 * 组装整个世界
 * ===================================================================== */
function buildWorld() {
  buildSky(); buildSea(); buildClouds();
  Particles.init(World.scene);
  const S = new Model(2026);
  buildHub(S); buildTutorial(S);
  buildL1(S); buildL2(S); buildL3(S); buildL4(S); buildL5(S); buildL6(S); buildL7(S); buildL8(S);
  buildFinale(S); buildDistant(S);
  World.reviewAltar = new Altar(null, S, { kind: 'review', pos: [-17, 0, -17] });
  World.addStatic(S);
  buildPearls(); buildGulls();
}

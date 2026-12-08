/* =====================================================================
 * 50-world-base.js  ·  场景、天空、海面、云、粒子、通用预制件
 * ===================================================================== */
const World = {
  scene: null, camera: null, renderer: null,
  cols: [], updaters: [], interact: [], altars: [], mechs: [], pearls: [], npcs: [],
  t: 0, sky: null, sun: null, hemi: null, water: null, cloudLayers: [],
  seaY: -0.55,
  addUpd(fn) { this.updaters.push(fn); },
  shake(a) { this.shakeAmt = Math.max(this.shakeAmt || 0, a); },
  addStatic(m, o) { const g = m.finish(o); this.scene.add(g); for (let i = 0; i < m.cols.length; i++) this.cols.push(m.cols[i]); return g; }
};

const SKY = {
  day:  { top: 0x2a6fdb, mid: 0xcfe8ff, sun: 0xfff4d8, sunI: 2.7, hs: 0xd6ecff, hg: 0x7c8f6a, hI: 1.55 },
  gold: { top: 0x3a63c8, mid: 0xffe6c0, sun: 0xffdca8, sunI: 2.5, hs: 0xffe9cc, hg: 0x8a7a66, hI: 1.4 },
  dusk: { top: 0x4b4fb8, mid: 0xffcfae, sun: 0xffb680, sunI: 2.3, hs: 0xffd9c2, hg: 0x7a6a78, hI: 1.3 }
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function skyLerp(a, b, t, key) { _c1.set(a[key]); _c2.set(b[key]); return _c1.lerp(_c2, t); }

function buildSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(SKY.day.top) }, mid: { value: new THREE.Color(SKY.day.mid) }, bot: { value: new THREE.Color(0x9fc4e8) },
      sunDir: { value: new THREE.Vector3(-.45, .62, -.64).normalize() }, sunCol: { value: new THREE.Color(SKY.day.sun) }
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;',
      'void main(){',
      '  vec3 d = normalize(vDir); float h = d.y;',
      '  vec3 col = mix(mid, top, smoothstep(0.0, 0.62, h));',
      '  col = mix(col, bot, smoothstep(0.0, -0.4, h));',
      '  float s = max(dot(d, sunDir), 0.0);',
      '  col += sunCol * (pow(s, 900.0) * 2.2 + pow(s, 60.0) * 0.32 + pow(s, 7.0) * 0.13);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n'),
    side: THREE.BackSide, depthWrite: false, fog: false
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 24, 16), mat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  World.scene.add(sky); World.sky = sky;

  const hemi = new THREE.HemisphereLight(SKY.day.hs, SKY.day.hg, SKY.day.hI);
  World.scene.add(hemi); World.hemi = hemi;
  const sun = new THREE.DirectionalLight(SKY.day.sun, SKY.day.sunI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 1; sc.far = 260;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  World.scene.add(sun); World.scene.add(sun.target); World.sun = sun;
  World.scene.fog = new THREE.Fog(SKY.day.mid, 95, 460);
}

/* 根据玩家高度在 白天 → 金色午后 → 黄昏 之间过渡 */
function updateSky(py, dt) {
  let a = SKY.day, b = SKY.gold, t = 0;
  if (py < 34) { t = sat((py - 6) / 26); } else { a = SKY.gold; b = SKY.dusk; t = sat((py - 34) / 10); }
  t = smooth(t);
  const u = World.sky.material.uniforms;
  u.top.value.copy(skyLerp(a, b, t, 'top')); u.mid.value.copy(skyLerp(a, b, t, 'mid')); u.sunCol.value.copy(skyLerp(a, b, t, 'sun'));
  u.bot.value.copy(u.mid.value).multiplyScalar(.78);
  World.scene.fog.color.copy(u.mid.value);
  World.sun.color.copy(u.sunCol.value); World.sun.intensity = lerp(a.sunI, b.sunI, t);
  World.hemi.color.copy(skyLerp(a, b, t, 'hs')); World.hemi.groundColor.copy(skyLerp(a, b, t, 'hg')); World.hemi.intensity = lerp(a.hI, b.hI, t);
}

function buildSea() {
  const geo = new THREE.PlaneGeometry(4400, 4400);
  geo.rotateX(-PI / 2);
  const m = new THREE.Mesh(geo, MATS.water);
  m.position.y = World.seaY; m.receiveShadow = true;
  m.renderOrder = 1;
  World.scene.add(m); World.water = m;
  const t = TEX.water; t.repeat.set(1100, 1100);
  World.addUpd((dt, tt) => { t.offset.x = tt * .012; t.offset.y = tt * .02 + Math.sin(tt * .5) * .01; });
}

function buildClouds() {
  const R = makeRng(77);
  const layers = [[62, 110, 1.1, .9, 26], [92, 150, 1.8, 1.5, 20]];
  layers.forEach((L, li) => {
    const m = new Model(900 + li);
    for (let i = 0; i < L[4]; i++) {
      const cx = -600 + R() * 600, cz = -640 + R() * 760, cy = L[0] + R() * (L[1] - L[0]);
      const n = 3 + Math.floor(R() * 4), bs = (6 + R() * 9) * L[2];
      for (let k = 0; k < n; k++) {
        const w = bs * (.6 + R() * .8), h = bs * (.28 + R() * .2), d = bs * (.5 + R() * .7);
        const ox = (R() - .5) * bs * 1.3, oy = (R() - .5) * bs * .25, oz = (R() - .5) * bs * 1.1;
        [-600, 0].forEach(sh => m.box(cx + ox + sh, cy + oy, cz + oz, w, h, d, { t: 'cloud', c: 0xffffff }));
      }
    }
    // 海平面附近的低云（悬索桥 / 云端岛两侧）
    if (li === 0) for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1, cx = side * (34 + R() * 70), cz = -230 - R() * 190, cy = 16 + R() * 22, bs = 4 + R() * 6;
      for (let k = 0; k < 3; k++) m.box(cx + (R() - .5) * bs, cy + (R() - .5) * 1.5, cz + (R() - .5) * bs, bs * (.7 + R() * .6), bs * .3, bs * (.6 + R() * .6), { t: 'cloud', c: 0xffffff });
    }
    const g = m.finish({ cast: false, receive: false });
    World.scene.add(g); World.cloudLayers.push({ g, speed: L[3] });
  });
  World.addUpd((dt, tt) => { World.cloudLayers.forEach(l => { l.g.position.x = (tt * l.speed) % 600; }); });
}

/* ---------- 粒子 ---------- */
const Particles = (() => {
  const MAX = 900;
  const ps = [];
  let mesh = null;
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  function init(scene) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, MAX);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; mesh.count = 0;
    for (let i = 0; i < MAX; i++) mesh.setColorAt(i, col.set(0xffffff));
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
  }
  function emit(x, y, z, vx, vy, vz, life, size, color, grav, drag) {
    if (ps.length >= MAX) ps.shift();
    col.set(color);
    ps.push({ x, y, z, vx, vy, vz, life, max: life, size, r: col.r, g: col.g, b: col.b, grav: grav == null ? 9 : grav, drag: drag == null ? .6 : drag, rot: Math.random() * 6 });
  }
  function burst(x, y, z, n, o) {
    o = o || {};
    const sp = o.speed == null ? 5 : o.speed, up = o.up == null ? 3 : o.up, cols = o.colors || [0xffffff], sz = o.size == null ? .16 : o.size;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, e = (Math.random() - .3) * 1.6, s = sp * (.4 + Math.random() * .8);
      emit(x + (Math.random() - .5) * (o.spread || .3), y + (Math.random() - .5) * (o.spread || .3), z + (Math.random() - .5) * (o.spread || .3),
        Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + up, Math.sin(a) * Math.cos(e) * s, (o.life || 1) * (.6 + Math.random() * .7), sz * (.6 + Math.random() * .8), cols[i % cols.length], o.grav, o.drag);
    }
  }
  function update(dt) {
    let n = 0;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (let i = 0; i < ps.length && n < MAX; i++) {
      const p = ps[i], k = p.life / p.max;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rot + k * 3, p.rot * 2, 0);
      const s = p.size * (k < .25 ? k * 4 : 1);
      dummy.scale.set(s, s, s); dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
      col.setRGB(p.r, p.g, p.b); mesh.setColorAt(n, col);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { init, emit, burst, update, clear() { ps.length = 0; } };
})();

/* =====================================================================
 * 预制件（全部向 Model 里追加盒子）
 * ===================================================================== */
const TREE_COL = { cherry: [0xf7b6d2, 0xf9c6dc, 0xf29fc4], maple: [0xf08a3c, 0xf59a48, 0xe8762e], green: [0x5fae3a, 0x6bbb45, 0x4f9a30], pine: [0x2f7a4a, 0x2a6e43, 0x378a55] };
function P_tree(m, x, y, z, kind, s) {
  s = s || 1;
  if (kind === 'pine') {
    m.box(x, y + .9 * s, z, .4 * s, 1.8 * s, .4 * s, { t: 'log' });
    [[2.6, 1.1, 1.5], [2.0, 1.1, 2.3], [1.4, 1.0, 3.1], [.8, .9, 3.85]].forEach((a, i) => m.box(x, y + a[2] * s, z, a[0] * s, a[1] * s, a[0] * s, { t: 'leaves', c: TREE_COL.pine[i % 3], j: .14, r: i * .4 }));
    return;
  }
  const col = TREE_COL[kind] || TREE_COL.green, R = m.rnd;
  m.box(x, y + 1.1 * s, z, .45 * s, 2.2 * s, .45 * s, { t: 'log' });
  const n = 4 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) {
    const w = (1.5 + R() * 1.1) * s;
    m.box(x + (R() - .5) * 1.5 * s, y + (1.9 + R() * 1.6) * s, z + (R() - .5) * 1.5 * s, w, w * (.7 + R() * .25), w, { t: 'leaves', c: col[i % 3], j: .12, r: R() * 1.5 });
  }
}
function P_flags(m, x0, y0, z0, x1, y1, z1, n, sag) {
  const cols = [0xd2402f, 0xf2c230, 0x35b6e6, 0xf4efe6, 0x4caf50, 0xf08a3c];
  sag = sag == null ? .9 : sag;
  const pts = [];
  for (let i = 0; i <= n; i++) { const k = i / n; pts.push([lerp(x0, x1, k), lerp(y0, y1, k) - Math.sin(k * PI) * sag, lerp(z0, z1, k)]); }
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / L, uy = dy / L, uz = dz / L;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, mz = (a[2] + b[2]) / 2, hw = Math.min(.42, L * .4);
    m.tri(a[0], a[1], a[2], b[0], b[1], b[2], a[0], a[1] - .07, a[2], 0x3a2a1a);
    m.tri(a[0], a[1] - .07, a[2], b[0], b[1], b[2], b[0], b[1] - .07, b[2], 0x3a2a1a);
    m.tri(mx - ux * hw, my - uy * hw, mz - uz * hw, mx + ux * hw, my + uy * hw, mz + uz * hw, mx, my - .9, mz, cols[i % cols.length]);
  }
}
function P_pole(m, x, y, z, h) { m.box(x, y + h / 2, z, .32, h, .32, { t: 'log' }); m.box(x, y + h + .1, z, .5, .2, .5, { c: 0xf2c230 }); m.col(x, y + h / 2, z, .32, h, .32); }
function P_lamp(m, x, y, z, yaw) {
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
  m.box(x, y + 1.7, z, .22, 3.4, .22, { t: 'metal' }); m.col(x, y + 1.7, z, .22, 3.4, .22);
  m.box(x + .45 * c, y + 3.35, z - .45 * s, 1.1, .14, .14, { t: 'metal', r: yaw || 0 });
  m.box(x + .9 * c, y + 3.05, z - .9 * s, .42, .46, .42, { t: 'glow' });
  m.box(x + .9 * c, y + 3.32, z - .9 * s, .56, .1, .56, { t: 'metal' });
}
function P_bollard(m, x, y, z) { m.cyl(x, y, z, .26, .22, .6, 0x22262e, { seg: 8 }); m.cyl(x, y + .6, z, .34, .34, .14, 0x2b3440, { seg: 8 }); }
function P_crate(m, x, y, z, s, yaw) { m.box(x, y + s / 2, z, s, s, s, { t: 'crate', r: yaw || 0, j: .1, col: true }); }
function P_container(m, x, y, z, col, yaw) {
  yaw = yaw || 0;
  m.box(x, y + 1.25, z, 2.5, 2.5, 6.1, { t: 'metal', c: col, r: yaw, col: true });
  const c = Math.cos(yaw), s = Math.sin(yaw);
  m.box(x + 1.27 * c, y + 1.25, z - 1.27 * s, .05, 2.1, 5.6, { c: 0xffffff, r: yaw, t: 'plain' });
  m.box(x + 1.29 * c, y + 1.25, z - 1.29 * s, .05, 2.2, .14, { c: 0x22262e, r: yaw });
}
function P_rocks(m, x, y, z, n, s) {
  const R = m.rnd;
  for (let i = 0; i < n; i++) {
    const w = (.7 + R() * 1.6) * s;
    m.box(x + (R() - .5) * 3 * s, y + w * .3, z + (R() - .5) * 3 * s, w, w * (.6 + R() * .6), w * (.7 + R() * .6), { t: 'rock', j: .2, r: R() * 2 });
  }
}
function P_rail(m, x0, x1, y, z0, z1) {
  m.bx(x0 - .75, x0 - .55, y, y + .12, z0, z1, { t: 'metal' }); m.bx(x1 + .55, x1 + .75, y, y + .12, z0, z1, { t: 'metal' });
  for (let z = z0 + .5; z < z1; z += 1.2) m.bx(x0 - 1.05, x1 + 1.05, y, y + .07, z - .2, z + .2, { t: 'plank', c: 0x8a6a4a });
}
function P_ship(m, x, z, yaw, o) {
  o = o || {};
  const y = o.y == null ? World.seaY : o.y, sc = o.s || 1, c = Math.cos(yaw), s = Math.sin(yaw);
  const L = (lx, ly, lz) => [x + (lx * c + lz * s) * sc, y + ly * sc, z + (-lx * s + lz * c) * sc];
  const B = (lx, ly, lz, w, h, d, opt) => { const p = L(lx, ly, lz); m.box(p[0], p[1], p[2], w * sc, h * sc, d * sc, Object.assign({ r: yaw }, opt)); };
  B(0, .3, 0, 2.2, .9, 8.4, { t: 'log', c: 0x9a7a58 });
  B(0, .98, 0, 2.9, .7, 9.6, { t: 'plank', c: 0xc9a06a });
  B(0, 1.45, 0, 3.1, .22, 9.9, { c: 0xc8372d });
  B(0, 1.63, 0, 3.0, .14, 9.7, { t: 'plank', c: 0xe6c690 });
  B(0, 1.1, 5.3, 1.5, 1.0, 1.5, { t: 'plank', c: 0xb98a55 });
  B(0, 2.15, -3.6, 2.6, 1.1, 2.2, { t: 'plank', c: 0xb98a55 });
  B(0, 2.78, -3.6, 2.9, .16, 2.5, { c: 0xc8372d });
  B(1.32, 2.2, -3.6, .06, .5, 1.2, { t: 'glass' }); B(-1.32, 2.2, -3.6, .06, .5, 1.2, { t: 'glass' });
  B(0, 1.9, -4.75, .3, .3, .3, { t: 'glow' });
  const masts = o.masts || [[.6, 8.4, 4.8, 3.3], [-1.9, 6.2, 3.4, 2.3]];
  masts.forEach((mm, i) => {
    const mz = mm[0], mh = mm[1], sw = mm[2], sh = mm[3];
    B(0, 1.6 + mh / 2, mz, .26, mh, .26, { t: 'log' });
    const sy = 1.6 + mh * .36, sz = mz + .22;
    B(0, sy, sz, sw, sh, .1, { t: 'sail' });
    B(0, sy + sh / 2 - .07, sz, sw + .12, .16, .14, { c: 0xc8372d }); B(0, sy - sh / 2 + .07, sz, sw + .12, .16, .14, { c: 0xc8372d });
    B(-sw / 2, sy, sz, .14, sh, .14, { c: 0xc8372d }); B(sw / 2, sy, sz, .14, sh, .14, { c: 0xc8372d });
    B(0, 1.6 + mh * .8, sz, sw * .6, sh * .48, .1, { t: 'sail' });
    B(0, 1.6 + mh + .25, mz, .04, .4, .7, { c: i % 2 ? 0xf2c230 : 0xd2402f });
  });
  if (o.jib !== false) {
    const p0 = L(0, 2.0, 5.7), p1 = L(0, 1.6 + masts[0][1] * .92, masts[0][0] + .3), p2 = L(0, 2.5, masts[0][0] + .9);
    m.tri(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], 0xc8372d);
  }
}
function P_crane(m, x, y, z, yaw, o) {
  o = o || {};
  const c = Math.cos(yaw), s = Math.sin(yaw), H = o.h || 13, J = o.jib || 11;
  const L = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const B = (lx, ly, lz, w, h, d, opt) => { const p = L(lx, ly, lz); m.box(p[0], p[1], p[2], w, h, d, Object.assign({ r: yaw, t: 'metal' }, opt)); };
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(a => B(a[0] * .9, H / 2, a[1] * .9, .22, H, .22));
  for (let yy = 2.2; yy < H; yy += 2.2) { B(0, yy, -.9, 1.8, .14, .14); B(0, yy, .9, 1.8, .14, .14); B(-.9, yy, 0, .14, .14, 1.8); B(.9, yy, 0, .14, .14, 1.8); }
  B(0, H + .8, 0, 2.2, 1.6, 2.2, { c: 0xc8372d, t: 'plain' });
  B(0, H + .95, 1.12, 1.4, .7, .06, { t: 'glass' });
  B(0, H + 1.75, 0, 2.5, .2, 2.5);
  B(0, H + 1.0, J / 2 + 1, .5, .5, J); B(0, H + 2.4, J / 2 + 1, .12, .12, J);
  for (let d = 1; d < J; d += 1.5) B(0, H + 1.7, d + 1, .1, 1.4, .1);
  B(0, H + .9, -2.6, 1.6, 1.2, 1.8, { c: 0x8892a0 });
  B(0, H - 1.5, J - 1.5, .06, 4.6, .06); B(0, H - 3.95, J - 1.5, .5, .3, .5, { c: 0xf2c230, t: 'plain' });
  const p = L(0, H / 2, 0); m.col(p[0], p[1], p[2], 2.1, H, 2.1, yaw);
}
function P_warehouse(m, x, y, z, w, d, h, o) {
  o = o || {};
  const yaw = o.yaw || 0, c = Math.cos(yaw), s = Math.sin(yaw);
  const L = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const B = (lx, ly, lz, bw, bh, bd, opt) => { const p = L(lx, ly, lz); m.box(p[0], p[1], p[2], bw, bh, bd, Object.assign({ r: yaw }, opt)); };
  B(0, h / 2, 0, w, h, d, { t: o.wall || 'brick', c: o.wallC || 0xffffff, col: true });
  B(0, h + .15, 0, w + .6, .3, d + .6, { t: 'roof' });
  for (let i = 0; i < 3; i++) B(0, h + .55 + i * .5, 0, w * .8 - i * w * .22, .5, d + .3, { t: 'roof' });
  const fz = d / 2 + .04;
  B(0, 1.3, fz, 2.2, 2.6, .1, { t: 'door' });
  const nW = Math.max(2, Math.round(w / 3.2));
  for (let i = 0; i < nW; i++) { const lx = (i - (nW - 1) / 2) * (w / nW); if (Math.abs(lx) > 1.6) B(lx, h * .62, fz, 1.5, 1.3, .08, { t: 'glass' }); }
  B(0, 3.05, fz + .95, w * .72, .12, 1.9, { t: 'stripe', p: .28 });
  B(-w * .36, 2.35, fz + .95, .14, 1.5, .14, { t: 'log' }); B(w * .36, 2.35, fz + .95, .14, 1.5, .14, { t: 'log' });
  if (o.awn) { B(0, h * .62 + 1.0, fz + .05, w * .6, .9, .1, { c: 0x1c2530 }); }
}
function P_train(m, x, y, z) {
  const B = (lx, ly, lz, bw, bh, bd, opt) => m.box(x + lx, y + ly, z + lz, bw, bh, bd, opt);
  B(0, 1.5, -1.2, 1.7, 1.5, 4.2, { c: 0x1f5a3c }); B(0, 2.5, -1.2, 1.2, .5, 3.6, { c: 0x174a30 });
  B(0, 1.3, -3.5, 1.9, 1.2, .9, { c: 0xc8372d }); B(0, 3.1, -2.6, .7, 1.0, .7, { c: 0x22262e }); B(0, 3.65, -2.6, .95, .18, .95, { c: 0x22262e });
  B(0, 1.0, -1.0, 1.9, .5, 5.6, { c: 0x22262e }); B(0, 2.0, 1.6, 2.0, 2.2, 1.9, { c: 0x1f5a3c }); B(0, 3.2, 1.6, 2.3, .18, 2.2, { c: 0xc8372d });
  B(1.02, 2.4, 1.6, .06, .9, 1.2, { t: 'glass' }); B(-1.02, 2.4, 1.6, .06, .9, 1.2, { t: 'glass' });
  B(0, 1.3, -3.98, .5, .5, .06, { t: 'glow' });
  for (let i = 0; i < 3; i++) { B(1.0, .55, -2.6 + i * 1.7, .2, 1.1, 1.1, { c: 0xc8372d }); B(-1.0, .55, -2.6 + i * 1.7, .2, 1.1, 1.1, { c: 0xc8372d }); }
  const wagon = (lz, col) => {
    B(0, 1.5, lz, 1.9, 1.7, 3.8, { c: col }); B(0, 2.45, lz, 2.1, .16, 4.0, { c: 0x22262e }); B(0, .8, lz, 1.7, .4, 3.6, { c: 0x22262e });
    [[-1.2], [1.2]].forEach(q => { B(1.0, .5, lz + q[0], .2, .9, .9, { c: 0xc8372d }); B(-1.0, .5, lz + q[0], .2, .9, .9, { c: 0xc8372d }); });
    B(0, 1.6, lz + 1.92, 1.1, .7, .06, { t: 'glass' });
  };
  wagon(4.6, 0xc8372d); wagon(9.0, 0x1f5a3c);
  m.col(x, y + 1.5, z + 3, 2.1, 3, 16);
}
function P_island(m, x, y, z, hx, hz, depth, o) {
  o = o || {};
  m.bx(x - hx, x + hx, y - .6, y, z - hz, z + hz, { t: 'grass', ct: 0xffffff, c: 0x8a6239, col: true });
  const n = 5;
  for (let k = 0; k < n; k++) {
    const f = 1 - (k + 1) * .17, hh = depth / n;
    m.bx(x - hx * f, x + hx * f, y - .6 - (k + 1) * hh, y - .6 - k * hh, z - hz * f, z + hz * f, { t: k < 2 ? 'dirt' : 'rock', c: k < 2 ? 0x8a6239 : (k < 4 ? 0x8f97a2 : 0x6c7480), j: .1 });
  }
  const R = m.rnd;
  for (let i = 0; i < 7; i++) m.box(x + (R() - .5) * hx * 1.1, y - depth - R() * 2.5, z + (R() - .5) * hz * 1.1, 1.2 + R() * 2, 2 + R() * 4, 1.2 + R() * 2, { t: 'rock', c: 0x6c7480, j: .15 });
}
/* 像素小人（动态） */
function makeNpc(shirt, pants, hair) {
  const m = new Model(hashStr('npc' + shirt + pants));
  m.box(0, .35, 0, .5, .7, .3, { c: pants });
  m.box(0, .95, 0, .62, .55, .34, { c: shirt });
  m.box(-.42, .95, 0, .18, .55, .22, { c: shirt }); m.box(.42, .95, 0, .18, .55, .22, { c: shirt });
  m.box(-.42, .62, 0, .18, .14, .2, { c: 0xf2c9a0 }); m.box(.42, .62, 0, .18, .14, .2, { c: 0xf2c9a0 });
  m.box(0, 1.52, 0, .52, .5, .5, { c: 0xf2c9a0 });
  m.box(0, 1.82, 0, .58, .16, .58, { c: hair }); m.box(0, 1.6, -.27, .58, .34, .08, { c: hair });
  m.box(-.13, 1.56, .26, .08, .09, .02, { c: 0x22262e }); m.box(.13, 1.56, .26, .08, .09, .02, { c: 0x22262e });
  m.box(0, 1.42, .26, .16, .05, .02, { c: 0xc85a5a });
  const g = m.finish();
  g.userData.phase = Math.random() * 6; g.userData.cheer = 0; g.userData.y0 = 0;
  return g;
}
function addNpc(x, y, z, yaw, shirt, pants, hair) {
  const g = makeNpc(shirt, pants || 0x2b3a55, hair || 0x1c1c22);
  g.position.set(x, y, z); g.rotation.y = yaw || 0; g.userData.y0 = y;
  World.scene.add(g); World.npcs.push(g);
  return g;
}
function updateNpcs(dt, t) {
  for (let i = 0; i < World.npcs.length; i++) {
    const g = World.npcs[i], u = g.userData;
    if (u.cheer > 0) { u.cheer -= dt; g.position.y = u.y0 + Math.abs(Math.sin(t * 9 + u.phase)) * .45; g.rotation.y += dt * 5; }
    else { g.position.y = u.y0 + Math.sin(t * 2.2 + u.phase) * .03; }
  }
}
function cheerNpcs(near, dist) {
  World.npcs.forEach(g => { const dx = g.position.x - near.x, dz = g.position.z - near.z; if (dx * dx + dz * dz < (dist || 14) * (dist || 14)) g.userData.cheer = 2.4; });
}

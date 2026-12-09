/* =====================================================================
 * 45-frog.js  ·  港口向导：参考形象高精度曲面与挤出轮廓
 * 正面保留原形象的精细五官、手势和光影，侧面有真实厚度与接触阴影。
 * ===================================================================== */
const FROG_POSES = ['wave', 'laugh', 'yawn', 'point', 'hug', 'proud', 'scream', 'calm', 'sad'];
const FROG_RULES = [
  ['laugh', /笑|乐|趣|喜|开心|愉快|幽默|滑稽|高兴|快活|欢笑|喜剧|逗|机会|良机|幸运|成功|庆祝|满意|乐观/],
  ['sad', /悲|哀|痛|伤心|伤感|受伤|创伤|哭泣|忧|丧|愁|惨|孤独|寂寞|沮丧|失望|绝望|遗憾|可惜|可怜/],
  ['scream', /惊恐|歇斯底里|惊慌|慌张|疯狂|恐惧|害怕|震惊|惊讶|惊险|惊奇|惊人|紧张|焦虑|恐慌|愤怒|生气/],
  ['point', /嘲|讽|贬|讥|挖苦|讽刺|侮辱|责备|批评|报告|汇报|陈述|宣布|指示|命令|警告/],
  ['proud', /傲慢|居高|俯视|轻视|蔑|骄傲|自大|优越|高傲|不屑|炫耀|自信/],
  ['yawn', /困倦|昏昏欲睡|疲倦|疲劳|劳累|疲惫|乏味|无聊|单调|枯燥|冗长|沉闷|烦闷|厌倦|懒惰/],
  ['hug', /亲密|亲切|亲人|亲情|亲热|亲吻|拥抱|温暖|温柔|友|爱|家庭|恋|支持|帮助|照顾|保护|信任/],
  ['calm', /和平|宁静|平静|安静|安全|安慰|平安|安心|安宁|祥和|缓和|轻松|舒适|稳定|放松|温和|镇静|冷静|寂静|静/]
];
const FROG_LINES = {
  wave: '嗨！跟我一起记住这个词～', laugh: '哈哈，这个词是不是很欢乐？', sad: '呜……这个词有点难过。',
  scream: '哇！！这个词情绪拉满！', point: '看这里，这是本关重点！', proud: '哼哼，这个词有点傲娇。',
  yawn: '好困……这个词有点磨人。', hug: '抱抱～这个词很温暖。', calm: '嘘——安静地记住它。'
};
function frogPoseFor(w) {
  const s = ((w && w.cn) || '') + ((w && w.gloss) || '');
  for (let i = 0; i < FROG_RULES.length; i++) if (FROG_RULES[i][1].test(s)) return FROG_RULES[i][0];
  return 'wave';
}

let FROG_KIT = null;
function frogKit() {
  if (FROG_KIT) return FROG_KIT;
  FROG_KIT = {};
  const loader = new THREE.TextureLoader(), H = 1.82, THICK = .115;
  const sideMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 });
  sideMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.16;'); };
  for (const pose of FROG_POSES) {
    const data = FROG_MODEL[pose], W = H * data.aspect;
    const depth = (x, y) => {
      const nx = x / (W * .5), ny = y / (H * .5);
      return .075 * Math.max(0, 1 - nx * nx - ny * ny);
    };
    /* 高密度曲面，而非一张刚性平面；透明区由纹理 alpha 精确裁出轮廓 */
    const front = new THREE.PlaneGeometry(W, H, 36, 44), a = front.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, depth(a.getX(i), a.getY(i)));
    front.computeVertexNormals();
    const tex = loader.load(FROG_IMG[pose]); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const frontMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .035, depthWrite: true, side: THREE.DoubleSide, toneMapped: false });
    const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .35, side: THREE.DoubleSide });
    /* 沿参考图轮廓挤出侧壁；边缘颜色直接取自身体、手掌或脚底对应像素 */
    const pos = [], col = [], idx = [];
    for (const path of data.paths) {
      for (let i = 0; i < path.length; i++) {
        const p = path[i], q = path[(i + 1) % path.length];
        const x1 = p[0] * W, y1 = p[1] * H, x2 = q[0] * W, y2 = q[1] * H;
        const z1 = depth(x1, y1), z2 = depth(x2, y2), base = pos.length / 3;
        pos.push(x1, y1, z1, x2, y2, z2, x2, y2, z2 - THICK, x1, y1, z1 - THICK);
        for (const k of [0, 0, 1, 1]) {
          const c = k ? q : p, dim = k ? .70 : .90;
          col.push(c[2] * dim, c[3] * dim, c[4] * dim);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const side = new THREE.BufferGeometry();
    side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    side.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    side.setIndex(idx); side.computeVertexNormals();
    FROG_KIT[pose] = { front, frontMat, depthMat, side, sideMat, W, H };
  }
  const sh = canvasTex(128, 128), sg = sh.g.createRadialGradient(64, 64, 5, 64, 64, 62);
  sg.addColorStop(0, 'rgba(20,24,20,.30)'); sg.addColorStop(.58, 'rgba(20,24,20,.14)'); sg.addColorStop(1, 'rgba(20,24,20,0)');
  sh.g.fillStyle = sg; sh.g.fillRect(0, 0, 128, 128); sh.t.needsUpdate = true;
  FROG_KIT.shadowMat = new THREE.MeshBasicMaterial({ map: sh.t, transparent: true, depthWrite: false, toneMapped: false });
  FROG_KIT.shadowGeo = new THREE.PlaneGeometry(1.65, 1.35); FROG_KIT.shadowGeo.rotateX(-PI / 2);
  FROG_KIT.hitGeo = new THREE.BoxGeometry(1.35, 1.95, .55);
  FROG_KIT.hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  return FROG_KIT;
}

function makeFrog(o) {
  o = o || {}; const K = frogKit(), root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const front = new THREE.Mesh(K.wave.front, K.wave.frontMat), side = new THREE.Mesh(K.wave.side, K.wave.sideMat);
  front.customDepthMaterial = K.wave.depthMat; front.castShadow = true; side.castShadow = true;
  front.renderOrder = 3; side.renderOrder = 2;
  const relief = new THREE.Group(); relief.position.y = K.wave.H * .5; relief.add(side, front); inner.add(relief);
  const hitMesh = new THREE.Mesh(K.hitGeo, K.hitMat); hitMesh.position.y = .93; root.add(hitMesh);
  const shadow = new THREE.Mesh(K.shadowGeo, K.shadowMat); shadow.position.y = .009; shadow.renderOrder = 2; root.add(shadow);
  const q = makeBlock('?', 'slot', { color: COL.gold, sub: '' }); q.scale.setScalar(.42); q.position.set(0, 2.20, 0); q.visible = false; inner.add(q);
  root.scale.setScalar(o.scale || 1);
  const frog = {
    group: root, pose: 'idle', base: 'idle', modelPose: '', yaw0: 0, y0: 0, phase: Math.random() * 6,
    cheerT: 0, nopeT: 0, tempT: 0, dozeT: 0, asleep: false, canDoze: !!o.canDoze, q, shadow, hitMesh,
    setModel(id) {
      const key = K[id] ? id : 'wave'; if (this.modelPose === key) return;
      const m = K[key]; this.modelPose = key; front.geometry = m.front; front.material = m.frontMat; front.customDepthMaterial = m.depthMat;
      side.geometry = m.side; side.material = m.sideMat; shadow.scale.x = Math.max(1, m.W / 1.25);
    },
    setPose(id) { this.base = id; this.pose = id; this.asleep = false; this.dozeT = 0; this.q.visible = false; this.setModel(id); },
    setIdle() { this.setPose('idle'); this.q.visible = true; },
    flash(id, sec) { this.pose = id; this.tempT = sec || 2.6; this.setModel(id); }, cheer() { this.cheerT = 2.2; }, nope() { this.nopeT = .7; },
    update(dt, t, dist) {
      if (this.tempT > 0) { this.tempT -= dt; if (this.tempT <= 0) { this.pose = this.base; this.setModel(this.pose); } }
      if (this.canDoze && !this.asleep && this.base === 'idle') {
        if (dist > 15) { this.dozeT += dt; if (this.dozeT > 9) { this.asleep = true; this.pose = 'yawn'; this.setModel('yawn'); } } else this.dozeT = 0;
      } else if (this.asleep && dist < 11) { this.asleep = false; this.pose = this.base; this.setModel(this.pose); this.cheerT = .9; this.dozeT = 0; }
      const p = this.pose;
      /* 面向玩家，但保持竖直；对话、转向和答对旋转都具有真实侧壁厚度 */
      const cam = World.camera ? World.camera.position : { x: root.position.x, z: root.position.z + 1 };
      const targetYaw = Math.atan2(cam.x - root.position.x, cam.z - root.position.z);
      let dy = (targetYaw - root.rotation.y) % TAU; if (dy > PI) dy -= TAU; if (dy < -PI) dy += TAU;
      root.rotation.y += dy * (1 - Math.exp(-dt * 10));
      if (this.nopeT > 0) { this.nopeT -= dt; root.rotation.y += Math.sin(this.nopeT * 40) * .12; }
      if (this.cheerT > 0) { this.cheerT -= dt; inner.rotation.y += dt * 5; }
      else { let d = inner.rotation.y % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; inner.rotation.y -= d * (1 - Math.exp(-dt * 8)); }
      const tilt = p === 'laugh' ? -.10 : p === 'proud' ? -.055 : p === 'sad' ? .09 : 0;
      inner.rotation.x += (tilt - inner.rotation.x) * (1 - Math.exp(-dt * 9));
      const rock = p === 'wave' ? Math.sin(t * 3.8 + this.phase) * .025 : this.asleep ? Math.sin(t * 1.3) * .035 : 0;
      inner.rotation.z += (rock - inner.rotation.z) * (1 - Math.exp(-dt * 8));
      let y = Math.sin(t * 2.2 + this.phase) * .015;
      if (p === 'laugh') y += Math.abs(Math.sin(t * 8 + this.phase)) * .065;
      if (this.cheerT > 0) y += Math.abs(Math.sin(t * 9)) * .43;
      inner.position.y = y; q.rotation.y = t * 1.4;
    }
  };
  frog.setModel(o.pose || 'idle');
  return frog;
}
function addFrog(x, y, z, yaw, o) {
  o = o || {}; const f = makeFrog(o); f.group.position.set(x, y, z); f.yaw0 = yaw || 0; f.group.rotation.y = f.yaw0; f.y0 = y;
  World.scene.add(f.group); (World.frogs || (World.frogs = [])).push(f);
  if (o.role) FrogStory.register(f, o.role, o.level);
  if (o.solid !== false) World.cols.push(makeCol(x, y + .85 * (o.scale || 1), z, 1.2 * (o.scale || 1), 1.7 * (o.scale || 1), 1.0 * (o.scale || 1), 0));
  return f;
}
function updateFrogs(dt, t) {
  if (!World.frogs) return; const p = Player.pos;
  for (let i = 0; i < World.frogs.length; i++) { const f = World.frogs[i]; f.update(dt, t, Math.hypot(p.x - f.group.position.x, p.z - f.group.position.z)); }
}

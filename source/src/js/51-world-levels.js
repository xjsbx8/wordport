/* =====================================================================
 * 51-world-levels.js  ·  可动态重装填祭坛、码头广场、教学闸门、第 1–4 关
 * ===================================================================== */
const OPT_LAYOUT = {
  2: [[-3.9, 0, 0], [3.9, 0, 0]],
  3: [[-3.9, 0, 0], [3.9, 0, 0], [6.3, .9, -.22]],
  4: [[-6.3, .9, .22], [-3.9, 0, 0], [3.9, 0, 0], [6.3, .9, -.22]]
};
const OPT_LAYOUT2 = [
  [[-3.7, 0, 0], [-5.6, .7, .16], [-7.5, 1.4, .32]],
  [[3.7, 0, 0], [5.6, .7, -.16], [7.5, 1.4, -.32]]
];
const LETTERS = 'ABCDEF';

function addSign(lines, w, h, x, y, z, yaw, o) {
  const m = signPlane(lines, w, h, o);
  m.position.set(x, y, z); m.rotation.y = yaw || 0;
  World.scene.add(m);
  return m;
}

/* =====================================================================
 * 祭坛：舞台 + 动态词素/单词槽位 + 动态选项基座 + 全息面板
 * ===================================================================== */
class Altar {
  constructor(level, S, o) {
    o = o || {};
    this.level = level; this.kind = o.kind || 'level';
    const p = o.pos || level.pos;
    this.pos = new THREE.Vector3(p[0], p[1], p[2]);
    const ax = p[0], ay = p[1], az = p[2];
    this.group = new THREE.Group(); World.scene.add(this.group);
    this.pedGroup = new THREE.Group(); this.group.add(this.pedGroup);
    this.zoneR = 10.5; this.hover = -1; this.state = 'idle';
    this.options = []; this.peds = []; this.labels = []; this.pedCols = [];
    this.stageMeshes = []; this.seq = []; this.slots = [];
    this.glow = 0;

    // 静态舞台与全息立柱
    S.box(ax, ay + .06, az, 5.6, .12, 3.2, { t: 'stone' });
    S.box(ax, ay + .5, az, 4.6, 1.0, 2.2, { t: 'dark', col: true });
    S.box(ax, ay + 1.07, az, 4.3, .14, 2.0, { t: 'gold' });

    this.holo = makeHolo(9.0, 4.4);
    this.holo.position.set(ax, ay + 5.6, az - 1.0); this.holo.rotation.x = -.06;
    this.group.add(this.holo);
    S.box(ax, ay + 3.36, az - 1.0, 2.6, .1, .1, { t: 'metal' });
    S.box(ax, ay + 2.2, az - 1.0, .1, 2.3, .1, { t: 'beam', c: 0x9fefff });

    if (this.kind === 'level') {
      this.npcs = [addNpc(ax - 1.6, ay, az - 2.5, .25, 0x3b82f6, 0x2b3a55), addNpc(ax + 1.6, ay, az - 2.5, -.25, 0xef4444, 0x3a3f4a)];
      this.rebuild(level);
    } else if (this.kind === 'review') {
      this._buildPedestals(OPT_LAYOUT[4]);
      const pt = makeBlock('★', 'root');
      pt.position.set(ax, ay + 1.74, az);
      this.group.add(pt); this.stageMeshes.push(pt);
      this.setHolo({ icon: '🌊', head: '港口挑战台', title: [{ t: '多维特训', c: '#7fe6ff' }], sub: '支持潮汐复习 · 极速风暴 · 拼写铸造 · 声呐听辨', chips: [{ t: '靠近后按 E 开始复习' }] });
    }
  }

  _clearDynamic() {
    this.clearOptions();
    this.stageMeshes.forEach(m => {
      this.group.remove(m);
      if (m.geometry) m.geometry.dispose();
      if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); }
    });
    this.stageMeshes = [];
    this.slots.forEach(s => {
      if (s.block) {
        this.group.remove(s.block);
        if (s.block.geometry) s.block.geometry.dispose();
        if (s.block.material) { if (s.block.material.map) s.block.material.map.dispose(); s.block.material.dispose(); }
        s.block = null;
      }
    });
    this.slots = []; this.seq = [];
    this.labels.forEach(lab => {
      this.group.remove(lab);
      if (lab.geometry) lab.geometry.dispose();
      if (lab.material) { if (lab.material.map) lab.material.map.dispose(); lab.material.dispose(); }
    });
    this.labels = [];
    while (this.pedGroup.children.length) {
      const ch = this.pedGroup.children[0];
      this.pedGroup.remove(ch);
      ch.traverse(obj => { if (obj.geometry) obj.geometry.dispose(); });
    }
    if (this.pedCols.length) {
      World.cols = World.cols.filter(c => this.pedCols.indexOf(c) < 0);
      this.pedCols = [];
    }
    this.peds = [];
  }

  _buildPedestals(coordsList) {
    const ax = this.pos.x, ay = this.pos.y, az = this.pos.z;
    const pm = new Model(hashStr('ped' + ax + ':' + az + ':' + coordsList.length));
    coordsList.forEach(L => {
      const px = ax + L[0], py = ay, pz = az + L[1], yaw = L[2] || 0;
      pm.box(px, py + .5, pz, 1.9, 1.0, 1.9, { t: 'dark', col: true, r: yaw });
      pm.box(px, py + 1.08, pz, 2.1, .16, 2.1, { c: 0x9fd8e8, r: yaw });
      pm.box(px, py + 4.6, pz - .75, .22, 7.0, .22, { t: 'beam', c: 0x8fe9ff, r: yaw });
      const lab = textPlane(1.7, .74, (g, W, H) => this._drawLabel(g, W, H, this.peds.length, 'idle'), { res: 150 });
      lab.position.set(px + Math.sin(yaw) * .97, py + .5, pz + Math.cos(yaw) * .97); lab.rotation.y = yaw;
      this.group.add(lab);
      this.peds.push({ x: px, y: py, z: pz, yaw });
      this.labels.push(lab);
    });
    const grp = pm.finish();
    this.pedGroup.add(grp);
    pm.cols.forEach(c => { this.pedCols.push(c); World.cols.push(c); });
  }

  /* 根据新的关卡配置（切换开源词库或章节后）动态重构舞台槽位与基座方块 */
  rebuild(level) {
    this.level = level;
    this.state = 'idle'; this.hover = -1;
    this._clearDynamic();
    if (!level) return;
    const ax = this.pos.x, ay = this.pos.y, az = this.pos.z;
    const word = WORDS[level.word];
    let seq;
    if (level.stageSeq) {
      seq = level.stageSeq.map(s => Object.assign({}, s));
    } else if (word) {
      const slotIdxMap = {};
      level.slots.forEach((sl, si) => { if (sl.partIdx != null) slotIdxMap[sl.partIdx] = sl; });
      const hasExplicitIdx = Object.keys(slotIdxMap).length > 0;
      let autoK = 0;
      seq = word.parts.map((pt, pi) => {
        if (hasExplicitIdx) {
          const sl = slotIdxMap[pi];
          return sl ? { t: pt[0], kind: pt[1], slot: true, ans: sl.ans } : { t: pt[0], kind: pt[1], slot: false };
        }
        if (pt[1] !== 'root' && autoK < level.slots.length) {
          const sl = level.slots[autoK++];
          return { t: pt[0], kind: pt[1], slot: true, ans: sl.ans };
        }
        return { t: pt[0], kind: pt[1], slot: false };
      });
    } else {
      seq = [{ t: '?', kind: 'word', slot: true, ans: '' }];
    }

    this.seq = seq; this.slots = [];
    const n = seq.length;
    seq.forEach((pt, i) => {
      pt.home = new THREE.Vector3(ax + (i - (n - 1) / 2) * 1.38, ay + 1.74, az);
      if (pt.slot) {
        pt.q = makeBlock('?', 'slot', { color: COL.gold, sub: KIND_CN[pt.kind] || '待选' });
        pt.q.position.copy(pt.home); this.group.add(pt.q);
        this.stageMeshes.push(pt.q);
        this.slots.push(pt);
      } else {
        const blk = makeBlock(pt.t, pt.kind === 'root' ? 'root' : pt.kind);
        blk.position.copy(pt.home); this.group.add(blk);
        this.stageMeshes.push(blk);
      }
    });

    const two = level.options.length === 2;
    const groups = two ? [level.options[0], level.options[1]] : [level.options[0]];
    const lay = two ? OPT_LAYOUT2 : [OPT_LAYOUT[groups[0].length] || OPT_LAYOUT[4]];
    const coords = [];
    groups.forEach((opts, gi) => opts.forEach((_, oi) => coords.push(lay[gi][oi] || OPT_LAYOUT[4][oi % 4])));
    this._buildPedestals(coords);

    let k = 0;
    groups.forEach((opts, gi) => opts.forEach(txt => {
      this._option(txt, gi, k, level.optSub ? { sub: level.optSub, kind: 'word' } : null);
      k++;
    }));
    this.setTask();
  }

  _drawLabel(g, W, H, idx, st) {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(10,22,40,.94)'; roundRect(g, 3, 3, W - 6, H - 6, 14); g.fill();
    g.lineWidth = 5; g.strokeStyle = st === 'ok' ? '#4be37a' : st === 'bad' ? '#ff5a5f' : st === 'out' ? '#7a8798' : '#7fe6ff'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = st === 'out' ? '#8a97a8' : '#ffffff';
    const keyNum = idx + 1;
    fitText(g, '[' + keyNum + '] 选项 ' + LETTERS[idx], W * .84, H * .4, 700);
    g.fillText('[' + keyNum + '] 选项 ' + LETTERS[idx], W / 2, H * .34);
    g.font = '600 ' + Math.round(H * .26) + 'px ' + FONT;
    g.fillStyle = st === 'ok' ? '#8dffb5' : st === 'bad' ? '#ff9a9d' : st === 'out' ? '#7a8798' : '#7fe6ff';
    g.fillText(st === 'ok' ? '已选择 ✓' : st === 'bad' ? '错误 ✗' : st === 'out' ? '已排除' : '击打 / 按' + keyNum, W / 2, H * .74);
  }
  _setLabel(idx, st) { const lab = this.labels[idx]; if (lab) lab.userData.redraw((g, W, H) => this._drawLabel(g, W, H, idx, st)); }
  _option(text, group, idx, o) {
    const ped = this.peds[idx];
    const af = AFFIX[text];
    const kind = (o && o.kind) || (af ? af.kind : 'word');
    const color = (o && o.color) || COL[kind] || COL.word;
    const sub = o && o.sub != null ? o.sub : (o && o.kind ? '' : KIND_CN[kind]);
    const b = makeBlock(text, kind, { color, sub });
    b.position.set(ped.x, ped.y + 1.9, ped.z);
    this.group.add(b);
    const opt = { text, group, idx, kind, color, mesh: b, home: b.position.clone(), state: 'idle', shake: 0, pop: 1, sub };
    this.options[idx] = opt;
    World.interact.push({ mesh: b, type: 'option', altar: this, idx });
    this._setLabel(idx, 'idle');
    return opt;
  }
  setOptions(list) {
    this.clearOptions();
    list.forEach((o, i) => this._option(o.t, 0, i, o));
  }
  clearOptions() {
    this.options.forEach(o => { if (o) { this.group.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.map.dispose(); o.mesh.material.dispose(); } });
    World.interact = World.interact.filter(it => !(it.altar === this && it.type === 'option'));
    this.options = []; this.hover = -1;
  }
  setHolo(spec) { this.holo.userData.set(spec); }
  refreshHolo() { this.holo.userData.refresh(); }
  setTask() {
    const L = this.level;
    const labels = L.options.length === 2 ? L.options[0].concat(L.options[1]) : L.options[0];
    this.setHolo({
      icon: L.clue.icon, head: '第 ' + L.n + ' 关 · ' + L.name, title: L.clue.title, sub: L.clue.sub,
      chips: labels.map((t, i) => ({ t: '[' + (i + 1) + '] ' + (t.length > 9 ? t.slice(0, 8) + '…' : t) }))
    });
  }
  setHint(k) {
    const L = this.level;
    this.setHolo({ icon: '💡', head: '系统提示 · 破题线索', theme: 'hint', lines: ['提示 ' + (k + 1) + ' / ' + L.hints.length + '：' + L.hints[k]], chips: [{ t: '记忆线索' }, { t: '击打方块或按 1-4' }] });
  }
  setDone() {
    const w = WORDS[this.level.word];
    if (!w) return;
    this.setHolo({ icon: '✅', head: '第 ' + this.level.n + ' 关 · 已解锁', theme: 'done', title: w.parts.map(p => ({ t: p[0], c: COL[p[1]] || '#fff' })), sub: w.pos + ' ' + w.cn + '　' + w.brk, foot: '机关已启动 · 继续前进' });
  }
  arm() {
    this.state = 'armed';
    this.slots.forEach(s => { s.filled = false; if (s.block) { this.group.remove(s.block); s.block = null; } s.q.visible = true; s.q.scale.set(1, 1, 1); });
    this.options.forEach((o, i) => {
      o.state = 'idle'; o.shake = 0; o.pop = 1;
      o.mesh.position.copy(o.home); o.mesh.scale.set(1, 1, 1); o.mesh.rotation.set(0, 0, 0);
      o.mesh.userData.setFace(o.text, o.color, o.sub);
      this._setLabel(i, 'idle');
    });
    if (this.kind === 'level') this.setTask();
  }
  reset() {
    this.state = 'idle'; this.hover = -1;
    this.slots.forEach(s => {
      s.filled = false;
      if (s.block) { this.group.remove(s.block); if (s.block.userData.own) { s.block.geometry.dispose(); s.block.material.map.dispose(); s.block.material.dispose(); } s.block = null; }
      s.q.visible = true; s.q.scale.set(1, 1, 1);
    });
    this.options.forEach((o, i) => {
      o.state = 'idle'; o.shake = 0; o.pop = 1;
      this.group.add(o.mesh); o.mesh.position.copy(o.home); o.mesh.scale.set(1, 1, 1); o.mesh.rotation.set(0, 0, 0);
      o.mesh.userData.setFace(o.text, o.color, o.sub);
      this._setLabel(i, 'idle');
    });
    if (this.kind === 'level') this.setTask();
  }
  setSolvedInstant() {
    this.state = 'done';
    this.slots.forEach((s, si) => {
      s.filled = true; s.q.visible = false;
      const ansText = s.ans || (this.level.slots[si] && this.level.slots[si].ans) || '?';
      const b = makeBlock(ansText, s.kind, { color: COL[s.kind] || COL.word, sub: KIND_CN[s.kind] || '' });
      b.userData.own = true; b.position.copy(s.home); this.group.add(b); s.block = b;
    });
    this.options.forEach(o => { if (o.text === this.level.slots[o.group].ans) this.markOk(o.idx); else this.markOut(o.idx); });
    this.setDone();
  }
  markWrong(i) {
    const o = this.options[i]; if (!o) return;
    o.state = 'wrong'; o.shake = .5;
    o.mesh.userData.setFace(o.text, COL.bad, '✗');
    this._setLabel(i, 'bad');
  }
  markOut(i) {
    const o = this.options[i]; if (!o) return;
    o.state = 'out';
    o.mesh.userData.setFace(o.text, 0x7a8798, '已排除');
    this._setLabel(i, 'out');
  }
  markOk(i) {
    const o = this.options[i]; if (!o) return;
    o.state = 'ok';
    o.mesh.userData.setFace(o.text, COL.ok, '✓');
    this._setLabel(i, 'ok');
  }
  fill(i, slotIdx, done) {
    const o = this.options[i], s = this.slots[slotIdx];
    s.filled = true;
    const from = o.mesh.position.clone(), to = s.home.clone();
    s.q.visible = false;
    this.group.attach(o.mesh);
    Tweens.add({ dur: .7, ease: Ease.io3, update: k => {
      o.mesh.position.lerpVectors(from, to, k); o.mesh.position.y += Math.sin(k * PI) * 1.5;
      o.mesh.rotation.y = k * TAU;
    }, done: () => {
      o.mesh.rotation.set(0, 0, 0); s.block = o.mesh;
      Particles.burst(to.x, to.y, to.z, 22, { colors: [o.color, 0xffffff, COL.gold], speed: 4, up: 2, size: .14, life: .8 });
      if (done) done();
    } });
  }
  update(dt, t) {
    const hv = this.hover;
    for (let i = 0; i < this.options.length; i++) {
      const o = this.options[i]; if (!o) continue;
      if (o.state === 'ok') continue;
      if (o.shake > 0) { o.shake -= dt; o.mesh.position.x = o.home.x + Math.sin(o.shake * 60) * .12 * (o.shake / .5); }
      else o.mesh.position.x = o.home.x;
      const hot = i === hv && o.state === 'idle';
      const ts = (hot ? 1.12 : 1) * o.pop;
      o.mesh.scale.lerp(_v1.set(ts, ts, ts), Math.min(1, dt * 12));
      o.mesh.position.y = o.home.y + Math.sin(t * 2 + i * 1.3) * .06 + (hot ? .08 : 0);
      o.mesh.rotation.y += dt * (hot ? 1.6 : .35);
    }
    this.slots.forEach((s, i) => { if (!s.filled) { const k = 1 + Math.sin(t * 3 + i) * .04; s.q.scale.set(k, k, k); s.q.rotation.y = Math.sin(t * 1.2 + i) * .25; } });
    this.holo.material.opacity = .93 + Math.sin(t * 7.3) * .05;
  }
}
const _v1 = new THREE.Vector3();

/* =====================================================================
 * 码头广场（起点）
 * ===================================================================== */
function domeH(x, z, cx, cz, rx, rz, h) { const a = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2; return a >= 1 ? 0 : h * Math.sqrt(1 - a); }
function buildHub(S) {
  S.bx(-8, 8, -1.6, 0, -62, 16, { t: 'pave', col: true, nb: true });
  S.bx(8, 13.5, -1.6, 0, -30, 16, { t: 'pave', c: 0xe6e6e6, col: true, nb: true });
  for (let z = 14; z > -62; z -= 6) { S.box(-8.25, -1.0, z, .5, 2.6, .5, { t: 'log' }); S.box(8.25, -1.0, z, .5, 2.6, .5, { t: 'log' }); }
  S.box(-6.6, 3, 14.6, 1.6, 6, 1.6, { t: 'brick', col: true }); S.box(6.6, 3, 14.6, 1.6, 6, 1.6, { t: 'brick', col: true });
  S.box(0, 6.6, 14.6, 15, 1.4, 1.8, { t: 'stone' }); S.box(0, 7.45, 14.6, 15.6, .3, 2.2, { t: 'roof' });
  addSign(['WORDPORT HARBOR', '单词海港'], 8, 1.7, 0, 6.6, 13.66, PI, { border: '#ffc928', color: '#ffd95a' });
  [[-7.3, 12], [7.3, 12], [-7.3, 4], [7.3, 4], [-7.3, -28], [7.3, -28]].forEach(p => P_pole(S, p[0], 0, p[1], 5.6));
  P_flags(S, -7.3, 5.4, 12, 7.3, 5.4, 12, 12, 1.0); P_flags(S, -7.3, 5.4, 4, 7.3, 5.4, 4, 12, 1.0);
  P_flags(S, -7.3, 5.4, 12, -7.3, 5.4, 4, 7, .5); P_flags(S, 7.3, 5.4, 12, 7.3, 5.4, 4, 7, .5);
  P_flags(S, -7.3, 5.4, 4, -7.3, 5.4, -28, 20, 1.2); P_flags(S, 7.3, 5.4, 4, 7.3, 5.4, -28, 20, 1.2);
  P_lamp(S, -6.9, 0, 8, 0); P_lamp(S, 6.9, 0, 8, PI); P_lamp(S, -6.9, 0, -20, 0); P_lamp(S, 6.9, 0, -20, PI);
  [-2, -16, -34, -48].forEach(z => { P_bollard(S, -7.6, 0, z); });
  P_crate(S, 5.0, 0, -5.6, 1.2); P_crate(S, 6.2, 0, -5.6, 1.2); P_crate(S, 6.2, 1.2, -5.6, 1.2);
  P_crate(S, 6.2, 0, -4.4, 1.2); P_crate(S, 6.2, 1.2, -4.4, 1.2); P_crate(S, 6.2, 2.4, -4.4, 1.2);
  P_crate(S, -6.2, 0, 10.5, 1.4, .3); P_crate(S, -6.0, 0, 12.2, 1.1, -.2);
  P_rail(S, 10, 10, 0, -29, 15.5);
  P_train(S, 10, .12, -12);
  P_warehouse(S, 18.5, 0, 5, 12, 10, 6.5, { yaw: -PI / 2 });
  P_warehouse(S, 18.5, 0, -15, 12, 10, 5.6, { yaw: -PI / 2 });
  addSign(['WAREHOUSE 01'], 4.4, .8, 13.42, 5.2, 5, -PI / 2, { bg: '#141c28', border: '#ffc928', color: '#ffd95a' });
  addSign(['WAREHOUSE 02'], 4.4, .8, 13.42, 4.6, -15, -PI / 2, { bg: '#141c28', border: '#ffc928', color: '#ffd95a' });
  const hills = [[40, 2, 20, 26, 13], [46, -32, 22, 20, 15], [34, 30, 14, 14, 8]];
  hills.forEach((hh, i) => {
    S.dome(hh[0], -1.5, hh[1], hh[2], hh[3], hh[4], 0x5fae3a, { seg: 12, rings: 5 });
    const kinds = ['cherry', 'maple', 'green', 'pine'];
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + i, r = .25 + (k % 3) * .22;
      const tx = hh[0] + Math.cos(a) * hh[2] * r, tz = hh[1] + Math.sin(a) * hh[3] * r;
      const ty = domeH(tx, tz, hh[0], hh[1], hh[2], hh[3], hh[4]) - 1.5 - .5;
      P_tree(S, tx, ty, tz, kinds[(k + i) % 4], 1.1 + (k % 3) * .25);
    }
  });
  S.bx(-26, -8, -1.2, 0, -26, -4, { t: 'plank', c: 0xdcc096, col: true, nb: true });
  for (let x = -24; x < -8; x += 5) { S.box(x, -1.3, -26.2, .5, 2.6, .5, { t: 'log' }); S.box(x, -1.3, -3.8, .5, 2.6, .5, { t: 'log' }); }
  P_crane(S, -23.5, 0, -23.3, .7, { h: 12, jib: 9 });
  P_crate(S, -24, 0, -7, 1.3, .2); P_crate(S, -22.4, 0, -6.4, 1.1, -.3); P_crate(S, -24, 1.3, -7, 1.0, .5);
  P_bollard(S, -9, 0, -4.6); P_bollard(S, -18, 0, -4.6); P_bollard(S, -25.4, 0, -12); P_bollard(S, -25.4, 0, -20);
  P_lamp(S, -9.2, 0, -25.2, .6);
  P_ship(S, -16.5, 9, .12); P_ship(S, -33, -15, .5, { s: .92 }); P_ship(S, -17, -42, -.05);
  S.box(5.6, 1.3, -1.2, .2, 2.6, .2, { t: 'log' }); S.box(7.6, 1.3, -1.2, .2, 2.6, .2, { t: 'log' });
  World.hubSign = addSign(['单词海港', '按 V 切换词库与玩法'], 3.6, 1.35, 6.6, 2.3, -1.08, 0, { bg: '#5a3d22', border: '#ffc928', color: '#fff3c0' });
  addNpc(3.6, 0, 9.5, -2.6, 0x3b82f6, 0x2b3a55); addNpc(-3.8, 0, 2.5, 2.5, 0xf59e0b, 0x3a3f4a, 0x6b4a2b); addNpc(-12, 0, -8, .8, 0x10b981, 0x2b3a55);
}

/* =====================================================================
 * 教学闸门（CITY LOCK GATE）
 * ===================================================================== */
function buildTutorial(S) {
  const z = -30;
  S.box(-5.6, 4, z, 2.2, 8, 2.2, { t: 'stone', col: true }); S.box(5.6, 4, z, 2.2, 8, 2.2, { t: 'stone', col: true });
  S.box(0, 8.8, z, 13.4, 1.6, 2.4, { t: 'stone' }); S.box(0, 9.75, z, 13.9, .3, 2.8, { t: 'gold' });
  S.bx(-8, -6.7, 0, 5, z - .7, z + .7, { t: 'stone', col: true });
  S.bx(6.7, 13.5, 0, 5, z - .7, z + .7, { t: 'stone', col: true });
  addSign(['CITY LOCK GATE'], 7.2, 1.0, 0, 8.8, z + 1.22, 0, { bg: '#141c28', border: '#ffc928', color: '#ffd95a' });
  const m = new Model(31);
  for (let x = -4.05; x <= 4.06; x += .9) m.box(x, 3.3, 0, .16, 6.6, .16, { t: 'metal' });
  for (let y = .8; y < 6.6; y += 1.7) m.box(0, y, 0, 9, .14, .2, { t: 'metal' });
  const gate = m.finish(); gate.position.set(0, 0, z); World.scene.add(gate);
  const col = S.wall(-4.5, 4.5, 0, 6.6, z - .3, z + .3);
  const holo = makeHolo(9.0, 4.6); holo.position.set(0, 4.7, z + 3.8); World.scene.add(holo);
  S.box(0, .2, z + 3.8, 1.2, .4, 1.2, { t: 'metal' }); S.box(0, 1.2, z + 3.8, .12, 1.6, .12, { t: 'beam', c: 0x9fefff });
  const tut = { holo, gate, col, btns: [], done: [false, false], state: 'idle', spec: null };

  function makeTutSpec() {
    const b = (typeof Vocab !== 'undefined' && Vocab.curBook) ? Vocab.curBook() : null;
    if (!b || b.id === 'port') {
      return {
        icon: '⚙', head: '规则同步 · port 专项',
        title: [{ t: '前缀', c: COL.pre }, { t: '(方向) + ', c: '#ffffff' }, { t: 'port', c: COL.root }, { t: '(搬运) + ', c: '#ffffff' }, { t: '后缀', c: COL.suf }],
        sub: '观察前后词缀方向 · 击打正确方块或按数字键 1-4 解锁机关',
        chips: [{ t: '① 前缀决定方向' }, { t: '② port = 搬运 · 港口' }]
      };
    }
    const bs = Store.bookState(b.id);
    return {
      icon: b.icon || '⚙', head: '系统规则同步 · ' + b.name,
      title: [{ t: '词根拆解', c: COL.pre }, { t: ' · ', c: '#ffffff' }, { t: '语境挖空', c: COL.root }, { t: ' · ', c: '#ffffff' }, { t: '辨词识义', c: COL.suf }],
      sub: '当前航线：第 ' + ((bs.chapter || 0) + 1) + ' 组（8 词）· 左键击打方块或按 1-4 启动机关',
      chips: [{ t: '① 观察全息线索' }, { t: '② 击打方块开启机关' }]
    };
  }

  tut.setSpec = s => { tut.spec = s; holo.userData.set(s); };
  const initSpec = makeTutSpec();
  tut.setSpec(initSpec);
  const H = Math.round(HOLO_W * 4.6 / 9.0), W = HOLO_W;
  initSpec.rects.forEach((r, i) => {
    const bw = r.w / W * 9.0, bh = r.h / H * 4.6;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ visible: false }));
    b.position.set((r.x + r.w / 2) / W * 9.0 - 4.5, 2.3 - (r.y + r.h / 2) / H * 4.6, .02);
    holo.add(b); tut.btns.push(b);
    World.interact.push({ mesh: b, type: 'tutbtn', idx: i });
  });
  tut.reset = () => { tut.done = [false, false]; tut.state = 'idle'; gate.position.y = 0; col.on = true; tut.setSpec(makeTutSpec()); };
  tut.setDone = () => {
    const b = (typeof Vocab !== 'undefined' && Vocab.curBook) ? Vocab.curBook() : { name: '单词海港' };
    tut.setSpec({ icon: '✅', head: '规则同步完成', theme: 'done', title: [{ t: b.name, c: COL.root }], sub: '闸门已开启 · 前往第 1 关（按 V 可随时切换五大玩法与词库）' });
  };
  tut.refreshForBook = () => {
    if (tut.state === 'open') tut.setDone();
    else { tut.done = [false, false]; tut.setSpec(makeTutSpec()); }
  };
  tut.hot = -1;
  tut.hit = i => {
    if (tut.state !== 'sync' || tut.done[i]) return;
    tut.done[i] = true;
    tut.spec.chips[i].done = true; tut.spec.chips[i].t = '✓ ' + tut.spec.chips[i].t.replace(/^[①②✓]\s*/, '');
    tut.setSpec(tut.spec);
  };
  tut.open = instant => {
    if (tut.state === 'open') return;
    tut.state = 'open'; tut.col.on = false;
    if (instant) { gate.position.y = 6.9; return; }
    Audio.play('rumble', 2); Audio.play('clack');
    Tweens.add({ dur: 2.2, ease: Ease.io3, update: k => { gate.position.y = 6.9 * k; }, done: () => Audio.play('clack') });
  };
  World.tut = tut;
  World.addUpd((dt, t) => { holo.material.opacity = .93 + Math.sin(t * 7.3) * .05; });
}

/* =====================================================================
 * 第 1 关 · 水闸
 * ===================================================================== */
function buildL1(S) {
  S.bx(-9.3, -8, -1.6, 1.2, -76, -75.4, { t: 'stone' }); S.bx(-9.3, -8, -1.6, 1.2, -62.6, -62, { t: 'stone' });
  S.bx(8, 9.3, -1.6, 1.2, -76, -62, { t: 'stone' });
  S.box(-5.8, 3.6, -77.3, 2, 7.2, 2, { t: 'stone', col: true }); S.box(5.8, 3.6, -77.3, 2, 7.2, 2, { t: 'stone', col: true });
  S.box(0, 7.9, -77.3, 13.6, 1.4, 2.2, { t: 'stone' }); S.box(0, 8.75, -77.3, 14.1, .3, 2.6, { t: 'gold' });
  addSign(['HARBOR LOCK'], 6.4, 1.0, 0, 7.9, -76.18, 0, { bg: '#141c28', border: '#ffc928', color: '#ffd95a' });
  S.bx(8, 16, -1.6, 0, -54, -40, { t: 'pave', col: true, nb: true });
  P_crane(S, 12.6, 0, -47, -PI / 2, { h: 12, jib: 9 });
  P_container(S, 12, 0, -42, 0x2a6fd6, PI / 2); P_crate(S, 9.4, 0, -52, 1.3, .2); P_crate(S, 10.9, 0, -52.4, 1.1, -.2);
  [[-7.3, -40], [7.3, -40]].forEach(p => P_pole(S, p[0], 0, p[1], 5.6));
  P_flags(S, -7.3, 5.4, -40, 7.3, 5.4, -40, 12, 1.0);
  P_lamp(S, -6.9, 0, -56, 0); P_bollard(S, -7.6, 0, -58); P_bollard(S, 7.6, 0, -58); P_bollard(S, -7.6, 0, -46);
  World.altars[0] = new Altar(LEVELS[0], S);

  const mkDoor = (hz, dir, seed) => {
    const m = new Model(seed);
    m.box(0, 1.1, dir * 3.2, .45, 5.2, 6.4, { t: 'door' });
    m.box(0, 3.4, dir * 3.2, .56, .3, 6.4, { t: 'metal' }); m.box(0, -1.0, dir * 3.2, .56, .3, 6.4, { t: 'metal' });
    const g = m.finish(); g.position.set(-8.5, 0, hz); World.scene.add(g); return g;
  };
  const dA = mkDoor(-62.6, -1, 41), dB = mkDoor(-75.4, 1, 42);
  const bm = new Model(43);
  bm.box(0, -.5, 0, 6.0, 1.0, 12.6, { t: 'plank', c: 0xb98a55 });
  bm.box(0, -.14, 0, 6.2, .26, 12.8, { c: 0xc8372d });
  bm.box(0, .0, 0, 5.8, .06, 12.4, { t: 'plank', c: 0xe6c690 });
  bm.box(-2.15, .7, -3.4, 1.4, 1.4, 1.4, { t: 'crate' }); bm.box(2.15, .7, 3.2, 1.4, 1.4, 1.4, { t: 'crate' });
  bm.box(-2.15, .7, 3.2, 1.4, 1.4, 1.4, { t: 'crate', c: 0x9fe0a0 });
  bm.box(0, .9, -5.7, .2, 1.8, .2, { t: 'log' }); bm.box(0, 1.9, -5.7, .42, .42, .42, { t: 'glow' });
  bm.box(0, 1.5, -5.7, .9, .5, .05, { c: 0x35d6f0 });
  const barge = bm.finish(); barge.position.set(-36, 0, -69); World.scene.add(barge);
  const cDeck = S.col(0, -.47, -69, 6, 1.0, 13.5), c1 = S.col(-2.15, .7, -72.4, 1.4, 1.4, 1.4), c2 = S.col(2.15, .7, -65.8, 1.4, 1.4, 1.4), c3 = S.col(-2.15, .7, -65.8, 1.4, 1.4, 1.4);
  [cDeck, c1, c2, c3].forEach(c => { c.on = false; });
  const mech = {
    type: 'lock', solved: false, docked: false, moving: false,
    reset() {
      this.solved = false; this.docked = false; this.moving = false;
      dA.rotation.y = 0; dB.rotation.y = 0; barge.position.x = -36;
      cDeck.on = c1.on = c2.on = c3.on = false;
    },
    solve(instant) {
      if (this.solved) return; this.solved = true;
      if (instant) { dA.rotation.y = 1.45; dB.rotation.y = -1.45; barge.position.x = 0; this.docked = true; cDeck.on = c1.on = c2.on = c3.on = true; return; }
      Audio.play('rumble', 2.4); Audio.play('water', 4);
      Tweens.add({ dur: 2.2, ease: Ease.io3, update: k => { dA.rotation.y = 1.45 * k; dB.rotation.y = -1.45 * k; } });
      after(1.0, () => Audio.play('horn'));
      this.moving = true;
      Tweens.add({ dur: 4.4, delay: 1.2, ease: Ease.out3, update: k => { barge.position.x = lerp(-36, 0, k); }, done: () => {
        this.moving = false; this.docked = true; cDeck.on = c1.on = c2.on = c3.on = true; Audio.play('clack');
        Particles.burst(0, .1, -62.6, 16, { colors: [0xffffff, 0xbfefff], speed: 3, up: 2, size: .14 });
      } });
    },
    update(dt, t) {
      barge.position.y = Math.sin(t * 1.3) * .035;
      barge.rotation.z = Math.sin(t * .9) * .006;
      if (this.moving && Math.random() < .5) Particles.emit(barge.position.x + 3.1, -.3, -69 + (Math.random() - .5) * 10, 1 + Math.random() * 2, 1 + Math.random() * 2, (Math.random() - .5), .7, .16 + Math.random() * .12, 0xe8f8ff, 6, 1);
    }
  };
  World.mechs[0] = mech; World.addUpd((dt, t) => mech.update(dt, t));
}

/* =====================================================================
 * 第 2 关 · 吊桥
 * ===================================================================== */
function buildL2(S) {
  S.bx(-8, 8, -1.6, 0, -104, -76, { t: 'pave', col: true, nb: true });
  S.bx(-8, 8, -1.6, 0, -142, -116, { t: 'pave', col: true, nb: true });
  for (let z = -80; z > -142; z -= 6) { if (z > -103 || z < -117) { S.box(-8.25, -1.0, z, .5, 2.6, .5, { t: 'log' }); S.box(8.25, -1.0, z, .5, 2.6, .5, { t: 'log' }); } }
  [[-4.4, -105.4], [4.4, -105.4]].forEach(p => { S.box(p[0], 5.5, p[1], 2.4, 11, 2.4, { t: 'stone', col: true }); S.box(p[0], 11.2, p[1], 2.9, .4, 2.9, { t: 'gold' }); S.box(p[0], 11.75, p[1], .6, .7, .6, { t: 'glow' }); });
  [[-3.7, -116.9], [3.7, -116.9]].forEach(p => { S.box(p[0], 1.6, p[1], 1.6, 3.2, 1.6, { t: 'stone', col: true }); S.box(p[0], 3.35, p[1], 1.9, .3, 1.9, { t: 'gold' }); });
  addSign(['OUT ➜'], 2.2, .9, 4.4, 5.2, -104.16, 0, { bg: '#141c28', border: '#7fe6ff', color: '#bfeaff' });
  S.bx(8, 16, -1.6, 0, -100, -82, { t: 'pave', col: true, nb: true });
  P_container(S, 12, 0, -86, 0xd2402f, PI / 2); P_container(S, 12, 0, -89.6, 0x2a6fd6, PI / 2); P_container(S, 12, 2.5, -87.8, 0xf2c230, PI / 2);
  P_crate(S, 9.2, 0, -97.5, 1.2, .2);
  P_ship(S, -15.5, -97, .03);
  P_lamp(S, 6.9, 0, -84, PI); P_lamp(S, -6.9, 0, -84, 0); P_bollard(S, -7.6, 0, -90); P_bollard(S, -7.6, 0, -100); P_bollard(S, 7.6, 0, -100);
  P_lamp(S, 6.9, 0, -124, PI); P_lamp(S, -6.9, 0, -124, 0);
  World.altars[1] = new Altar(LEVELS[1], S);
  const m = new Model(51);
  m.box(0, -.17, -6.1, 5.0, .34, 12.2, { t: 'plank', c: 0xc9a06a });
  m.box(-2.4, -.1, -6.1, .3, .5, 12.2, { t: 'log' }); m.box(2.4, -.1, -6.1, .3, .5, 12.2, { t: 'log' });
  for (let z = -1.4; z > -12; z -= 2.6) m.box(0, -.01, z, 5.0, .08, .3, { t: 'metal' });
  for (let z = -.8; z > -12; z -= 2.3) { m.box(-2.4, .6, z, .14, 1.0, .14, { t: 'log' }); m.box(2.4, .6, z, .14, 1.0, .14, { t: 'log' }); }
  m.box(-2.4, 1.1, -6.1, .12, .12, 12.2, { t: 'log' }); m.box(2.4, 1.1, -6.1, .12, .12, 12.2, { t: 'log' });
  const leaf = m.finish(); leaf.position.set(0, 0, -104); leaf.rotation.x = 1.22; World.scene.add(leaf);
  const chainGeo = new THREE.CylinderGeometry(.07, .07, 1, 6); chainGeo.rotateX(PI / 2);
  const chains = [-1, 1].map(sx => { const c = new THREE.Mesh(chainGeo, MATS.metal); World.scene.add(c); return { mesh: c, sx }; });
  const _A = new THREE.Vector3(), _B = new THREE.Vector3();
  function updChains() {
    const a = leaf.rotation.x, ey = Math.sin(a) * 11.4, ez = -104 - Math.cos(a) * 11.4;
    chains.forEach(c => {
      _A.set(c.sx * 3.4, 10.5, -105.4); _B.set(c.sx * 2.4, ey + .3, ez);
      c.mesh.position.copy(_A).add(_B).multiplyScalar(.5);
      c.mesh.lookAt(_B); c.mesh.scale.set(1, 1, _A.distanceTo(_B));
    });
  }
  updChains();
  const cDeck = S.col(0, -.17, -110.1, 5.0, .34, 12.2), cR1 = S.col(-2.4, .6, -110.1, .16, 1.2, 12.2), cR2 = S.col(2.4, .6, -110.1, .16, 1.2, 12.2);
  [cDeck, cR1, cR2].forEach(c => { c.on = false; });
  const cm = new Model(52); cm.box(0, 0, 0, 1.3, 1.3, 1.3, { t: 'crate', c: 0x9fe0a0 });
  const crate = cm.finish(); crate.position.set(6.3, .65, -99); World.scene.add(crate);
  const mech = {
    type: 'bridge', solved: false,
    reset() {
      this.solved = false; leaf.rotation.x = 1.22; updChains();
      cDeck.on = cR1.on = cR2.on = false;
      crate.position.set(6.3, .65, -99); crate.rotation.set(0, 0, 0);
    },
    solve(instant) {
      if (this.solved) return; this.solved = true;
      const fly = () => {
        const from = crate.position.clone(), to = new THREE.Vector3(-15.6, 1.8, -97.6);
        Tweens.add({ dur: 1.7, ease: Ease.lin, update: k => { crate.position.lerpVectors(from, to, k); crate.position.y += Math.sin(k * PI) * 6; crate.rotation.set(k * 9, k * 5, 0); }, done: () => { crate.rotation.set(0, .3, 0); Particles.burst(to.x, to.y, to.z, 14, { colors: [0x9fe0a0, 0xffffff], speed: 3, up: 2 }); Audio.play('clack'); } });
        Audio.play('whoosh');
      };
      if (instant) { leaf.rotation.x = 0; updChains(); cDeck.on = cR1.on = cR2.on = true; crate.position.set(-15.6, 1.8, -97.6); return; }
      Audio.play('rumble', 2.8);
      after(.9, fly);
      Tweens.add({ dur: 2.8, ease: Ease.io3, update: k => { leaf.rotation.x = 1.22 * (1 - k); updChains(); }, done: () => {
        cDeck.on = cR1.on = cR2.on = true; Audio.play('clack'); Audio.play('land');
        Particles.burst(0, .2, -116.2, 26, { colors: [0xd8d8d8, 0xffffff, 0xc9a06a], speed: 3.5, up: 1.5, size: .18 });
        World.shake(.35);
      } });
    },
    update() { }
  };
  World.mechs[1] = mech; World.addUpd((dt, t) => mech.update(dt, t));
}

/* =====================================================================
 * 第 3 关 · 彩虹桥
 * ===================================================================== */
function buildL3(S) {
  const lx = 6.1, lz = -138;
  for (let i = 0; i < 5; i++) S.cyl(lx, i * 2.2, lz, 1.5 - i * .12, 1.38 - i * .12, 2.2, i % 2 ? 0xd2402f : 0xf4efe6, { seg: 10 });
  S.cyl(lx, 11, lz, 1.55, 1.55, .25, 0x22262e, { seg: 10 });
  S.cyl(lx, 11.25, lz, .9, .9, 1.4, 0xffe08a, { seg: 8, t: 'glow' });
  S.cyl(lx, 12.65, lz, 1.25, 0, 1.3, 0xd2402f, { seg: 8 });
  S.col(lx, 5.5, lz, 2.5, 11, 2.5);
  S.box(lx - 1.9, .9, lz + 1.6, .16, 1.8, .16, { t: 'log' }); S.box(lx - 1.9, 1.6, lz + 1.6, .5, .4, .5, { t: 'glow' });
  S.dome(-13, -1.2, -156, 5, 4.5, 2.6, 0x5fae3a, { seg: 9, rings: 3 }); P_tree(S, -13, .9, -156, 'green', 1.3);
  S.dome(14, -1.2, -166, 4, 4, 2.2, 0x5fae3a, { seg: 9, rings: 3 }); P_tree(S, 14, .6, -166, 'cherry', 1.2);
  P_rocks(S, -5, -.6, -150, 4, 1.2); P_rocks(S, 7, -.6, -160, 5, 1.4); P_rocks(S, -8, -.6, -168, 3, 1);
  P_bollard(S, -7.6, 0, -120); P_bollard(S, 7.6, 0, -120); P_bollard(S, -7.6, 0, -139); P_bollard(S, 7.6, 0, -124);
  P_lamp(S, -6.9, 0, -122, 0);
  World.altars[2] = new Altar(LEVELS[2], S);
  const N = 15, cols = [0xff5a5f, 0xff9f43, 0xffd93d, 0x6ddc6d, 0x4dd2ff, 0x5b8cff, 0xb07cff];
  const slabs = [];
  const hgt = u => 2.2 * (1 - (2 * u - 1) * (2 * u - 1));
  const mats = cols.map(c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .38, transparent: true, opacity: .93 }));
  const geo = new THREE.BoxGeometry(5.2, .36, 2.08);
  const cList = [];
  for (let i = 0; i < N; i++) {
    const h0 = hgt(i / N), h1 = hgt((i + 1) / N), zc = -142 - 2 * i - 1;
    const pitch = Math.atan2(h1 - h0, 2);
    const mesh = new THREE.Mesh(geo, mats[i % 7]);
    mesh.userData.base = new THREE.Vector3(0, (h0 + h1) / 2 - .18, zc);
    mesh.userData.pitch = pitch;
    mesh.position.copy(mesh.userData.base); mesh.rotation.x = pitch; mesh.visible = false;
    mesh.castShadow = true; mesh.receiveShadow = true;
    World.scene.add(mesh); slabs.push(mesh);
    const c = S.col(0, -4, zc, 5.2, 8 + Math.max(h0, h1) + 4, 2.0, 0, { ramp: { hA: h1, hB: h0 } });
    c.y1 = Math.max(h0, h1); c.y0 = -6; c.on = false; cList.push(c);
  }
  const mech = {
    type: 'rainbow', solved: false,
    reset() {
      this.solved = false;
      for (let i = 0; i < N; i++) { slabs[i].visible = false; cList[i].on = false; }
    },
    solve(instant) {
      if (this.solved) return; this.solved = true;
      const show = i => {
        const m = slabs[i], b = m.userData.base;
        m.visible = true; cList[i].on = true;
        if (instant) { m.position.copy(b); m.scale.set(1, 1, 1); return; }
        Tweens.add({ dur: .5, ease: Ease.outBack, update: k => { m.scale.set(k, k, k); m.position.set(b.x, b.y + (1 - k) * 1.6, b.z); } });
        Particles.burst(b.x + (Math.random() - .5) * 4, b.y + .3, b.z, 8, { colors: [cols[i % 7], 0xffffff], speed: 2.5, up: 2.5, size: .13, grav: 3 });
      };
      if (instant) { for (let i = 0; i < N; i++) show(i); return; }
      Audio.play('assemble');
      for (let i = 0; i < N; i++) after(.35 + i * .17, () => { show(i); Audio.play('sparkle', i); });
      after(.35 + N * .17 + .3, () => Audio.play('correct'));
    },
    update(dt, t) { slabs.forEach((m, i) => { if (m.visible) m.material.emissiveIntensity = .34 + Math.sin(t * 2.4 + i * .5) * .1; }); }
  };
  World.mechs[2] = mech; World.addUpd((dt, t) => mech.update(dt, t));
}

/* =====================================================================
 * 第 4 关 · 缩小货箱 + 矿洞
 * ===================================================================== */
function buildL4(S) {
  S.bx(-13, 13, -3.6, 0, -204, -172, { t: 'grass', c: 0x8a6239, col: true });
  S.dome(11, -.6, -190, 4.2, 5, 3.6, 0x5fae3a, { seg: 10, rings: 4 });
  P_tree(S, 11, 2.6, -190, 'maple', 1.5); P_tree(S, 12.5, 1.4, -193.5, 'green', 1.1);
  P_tree(S, -10, 0, -176, 'cherry', 1.4); P_tree(S, -11, 0, -182, 'pine', 1.3); P_tree(S, -9.5, 0, -196, 'pine', 1.5); P_tree(S, 10.5, 0, -198, 'pine', 1.2);
  P_rocks(S, -8, 0, -200, 4, .9); P_rocks(S, 8, 0, -176, 3, .8);
  P_lamp(S, -6.9, 0, -180, 0); P_bollard(S, 7.6, 0, -174); P_bollard(S, -7.6, 0, -174);
  S.box(-3.15, 2.3, -203.6, .55, 4.6, .55, { t: 'log' }); S.box(3.15, 2.3, -203.6, .55, 4.6, .55, { t: 'log' });
  S.box(0, 4.85, -203.6, 7.2, .6, .6, { t: 'log' });
  addSign(['⚠ 限高 3M', 'MINE · 矿洞'], 3.6, 1.5, 0, 6.0, -203.55, 0, { bg: '#f2c230', border: '#22262e', color: '#22262e' });
  P_rail(S, 0, 0, 0, -203.5, -194);
  const segs = [[0, 4, 9, 22], [4, 8, 12, 19], [8, 12, 14, 16], [12, 16, 14, 14], [16, 20, 13, 15], [20, 24, 11, 18]];
  segs.forEach(sg => {
    const z0 = -204 - sg[0], z1 = -204 - sg[1], top = sg[2], W = sg[3];
    const floorY = sg[0] * .25, ceil = floorY + 4.3;
    S.bx(-W, -2.9, -3, top, z1, z0, { t: 'rock', j: .08, col: true });
    S.bx(2.9, W, -3, top, z1, z0, { t: 'rock', j: .08, col: true });
    if (top > ceil + .2) S.bx(-2.9, 2.9, ceil, top, z1, z0, { t: 'rock', j: .08 });
    S.bx(-W * .62, W * .62, top, top + 2.2, z1 - .6, z0 + .6, { t: 'rock', c: 0x9aa3ad, ct: 0x5fae3a });
    S.bx(-2.9, -2.74, floorY - .3, ceil, z1, z0, { t: 'rock', c: 0x4a505a });
    S.bx(2.74, 2.9, floorY - .3, ceil, z1, z0, { t: 'rock', c: 0x4a505a });
    S.bx(-2.9, 2.9, ceil, ceil + .16, z1, z0, { t: 'rock', c: 0x3a3f48 });
  });
  for (let j = 0; j < 24; j++) S.bx(-2.9, 2.9, -1, (j + 1) * .25, -204 - (j + 1), -204 - j, { t: 'rock', c: 0x8b9199, col: true });
  [[-209, 1.3], [-216, 3.0], [-223, 4.8]].forEach((tp, i) => {
    const side = i % 2 ? 1 : -1;
    S.box(side * 2.66, tp[1] + 2.3, tp[0], .16, .7, .16, { t: 'log' }); S.box(side * 2.6, tp[1] + 2.8, tp[0], .34, .34, .34, { t: 'glow' });
    const pl = new THREE.PointLight(0xffb060, 26, 13, 1.6); pl.position.set(side * 2.1, tp[1] + 2.7, tp[0]); World.scene.add(pl);
  });
  [[-1.9, -207, 1.2, 0x35d6f0], [2.2, -212, 2.6, 0xffd93d], [-2.2, -219, 4.3, 0x35d6f0], [2.0, -225, 5.9, 0xb07cff]].forEach(o => S.box(o[0], o[1], o[2], .3, .3, .5, { t: 'glow', c: o[3] }));
  P_tree(S, -8, 11.2, -207, 'pine', 1.2); P_tree(S, 7, 13.2, -212, 'cherry', 1.3); P_tree(S, -5, 16.2, -217, 'pine', 1.2); P_tree(S, 6, 15.2, -222, 'maple', 1.2);
  P_tree(S, -15, 9, -206, 'pine', 1.4); P_tree(S, 16, 9, -206, 'green', 1.3);
  World.altars[3] = new Altar(LEVELS[3], S);
  const cm = new Model(61);
  cm.box(0, 0, 0, 4.5, 4.5, 4.5, { t: 'crate', u: 1 / 4.5 });
  const crate = cm.finish(); crate.position.set(0, 2.25, -199.2); World.scene.add(crate);
  const cCol = S.col(0, 2.25, -199.2, 4.5, 4.5, 4.5); cCol.on = true;
  const mech = {
    type: 'crate', solved: false,
    reset() {
      this.solved = false; cCol.on = true; crate.visible = true;
      crate.scale.set(1, 1, 1); crate.position.set(0, 2.25, -199.2); crate.rotation.set(0, 0, 0);
    },
    solve(instant) {
      if (this.solved) return; this.solved = true; cCol.on = false;
      if (instant) { crate.visible = false; return; }
      Audio.play('pop'); World.shake(.2);
      Tweens.add({ dur: 1.3, ease: Ease.outElastic, update: k => { const s = lerp(1, .14, k); crate.scale.set(s, s, s); crate.position.y = lerp(2.25, 1.2, k) + Math.sin(k * PI) * 1.2; crate.rotation.y = k * TAU * 1.5; } });
      after(.5, () => Particles.burst(0, 1.6, -199.2, 40, { colors: [0xffd93d, 0xffffff, 0x35d6f0, 0xff7eb6], speed: 6, up: 3, size: .16, life: 1.1 }));
      after(1.25, () => {
        const pl = World.camera.position.clone(); pl.y -= .4;
        const from = crate.position.clone();
        Tweens.add({ dur: .9, ease: Ease.in3, update: k => { crate.position.lerpVectors(from, pl, k); const s = lerp(.14, .02, k); crate.scale.set(s, s, s); }, done: () => { crate.visible = false; Audio.play('pearl'); } });
      });
    },
    update() { }
  };
  World.mechs[3] = mech; World.addUpd((dt, t) => mech.update(dt, t));
}

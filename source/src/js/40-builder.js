/* =====================================================================
 * 40-builder.js  ·  低多边形几何构建器、碰撞体、文字面片、方块与全息面板
 * ===================================================================== */
const _m4 = new THREE.Matrix4(), _eu = new THREE.Euler(), _col = new THREE.Color();
const _nv = new THREE.Vector3(), _ta = new THREE.Vector3(), _tb = new THREE.Vector3(), _tc = new THREE.Vector3(), _td = new THREE.Vector3();
const _cv = []; for (let i = 0; i < 8; i++) _cv.push(new THREE.Vector3());

const FACES = [
  { c: [5, 1, 2, 6], n: [1, 0, 0],  U: [0, 0, -1], V: [0, 1, 0],  hu: 'd', hv: 'h' },
  { c: [0, 4, 7, 3], n: [-1, 0, 0], U: [0, 0, 1],  V: [0, 1, 0],  hu: 'd', hv: 'h' },
  { c: [7, 6, 2, 3], n: [0, 1, 0],  U: [1, 0, 0],  V: [0, 0, -1], hu: 'w', hv: 'd' },
  { c: [0, 1, 5, 4], n: [0, -1, 0], U: [1, 0, 0],  V: [0, 0, 1],  hu: 'w', hv: 'd' },
  { c: [4, 5, 6, 7], n: [0, 0, 1],  U: [1, 0, 0],  V: [0, 1, 0],  hu: 'w', hv: 'h' },
  { c: [1, 0, 3, 2], n: [0, 0, -1], U: [-1, 0, 0], V: [0, 1, 0],  hu: 'w', hv: 'h' }
];
const LC = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, -1, 1]];
LC[7] = [-1, 1, 1];

class Geo {
  constructor(rnd) { this.p = []; this.n = []; this.u = []; this.c = []; this.rnd = rnd || Math.random; }
  _v(v, nx, ny, nz, u, vv, r, g, b) { this.p.push(v.x, v.y, v.z); this.n.push(nx, ny, nz); this.u.push(u, vv); this.c.push(r, g, b); }
  quad(a, b, c, d, nx, ny, nz, u0, v0, u1, v1, r, g, bl) {
    this._v(a, nx, ny, nz, u0, v0, r, g, bl); this._v(b, nx, ny, nz, u1, v0, r, g, bl); this._v(c, nx, ny, nz, u1, v1, r, g, bl);
    this._v(a, nx, ny, nz, u0, v0, r, g, bl); this._v(c, nx, ny, nz, u1, v1, r, g, bl); this._v(d, nx, ny, nz, u0, v1, r, g, bl);
  }
  box(x, y, z, w, h, d, o) {
    o = o || {};
    const us = o.u || UVS[o.t || 'plain'] || 1;
    _col.set(o.c == null ? 0xffffff : o.c);
    const j = o.j ? 1 - o.j * this.rnd() : 1;
    const r = _col.r * j, g = _col.g * j, bl = _col.b * j;
    let ct = null, cb = null;
    if (o.ct != null) { ct = new THREE.Color(o.ct); }
    if (o.cb != null) { cb = new THREE.Color(o.cb); }
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const rot = o.r || o.p || o.rl;
    if (rot) { _eu.set(o.p || 0, o.r || 0, o.rl || 0, 'YXZ'); _m4.makeRotationFromEuler(_eu); } else _m4.identity();
    for (let i = 0; i < 8; i++) { _cv[i].set(LC[i][0] * hw, LC[i][1] * hh, LC[i][2] * hd).applyMatrix4(_m4); _cv[i].x += x; _cv[i].y += y; _cv[i].z += z; }
    for (let f = 0; f < 6; f++) {
      if (f === 3 && o.nb) continue;
      const F = FACES[f];
      _nv.set(F.n[0], F.n[1], F.n[2]).applyMatrix4(_m4);
      const hu = F.hu === 'w' ? hw : hd, hv = F.hv === 'h' ? hh : hd;
      const cu = x * F.U[0] + y * F.U[1] + z * F.U[2], cvv = x * F.V[0] + y * F.V[1] + z * F.V[2];
      let fr = r, fg = g, fb = bl;
      if (f === 2 && ct) { fr = ct.r * j; fg = ct.g * j; fb = ct.b * j; }
      if (f === 3 && cb) { fr = cb.r * j; fg = cb.g * j; fb = cb.b * j; }
      this.quad(_cv[F.c[0]], _cv[F.c[1]], _cv[F.c[2]], _cv[F.c[3]], _nv.x, _nv.y, _nv.z, (cu - hu) * us, (cvv - hv) * us, (cu + hu) * us, (cvv + hv) * us, fr, fg, fb);
    }
    return this;
  }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz, col, o) {
    o = o || {};
    const us = o.u || UVS[o.t || 'plain'] || 1;
    _col.set(col == null ? 0xffffff : col);
    _ta.set(ax, ay, az); _tb.set(bx, by, bz); _tc.set(cx, cy, cz);
    _nv.subVectors(_tb, _ta);
    _td.subVectors(_tc, _ta);
    _nv.cross(_td).normalize();
    const r = _col.r, g = _col.g, b = _col.b, n = _nv;
    const uv = v => [(v.x + v.z) * us, (v.y + v.x * .5) * us];
    [[_ta, _tb, _tc, 1], [_ta, _tc, _tb, -1]].forEach(t => {
      const A = t[0], B = t[1], C = t[2], s = t[3];
      [[A, uv(A)], [B, uv(B)], [C, uv(C)]].forEach(q => this._v(q[0], n.x * s, n.y * s, n.z * s, q[1][0], q[1][1], r, g, b));
    });
    return this;
  }
  dome(x, y, z, rx, rz, h, col, o) {
    o = o || {};
    const seg = o.seg || 10, rings = o.rings || 4, us = o.u || UVS[o.t || 'grass'] || .5, rnd = this.rnd;
    _col.set(col == null ? 0xffffff : col);
    const base = _col.clone();
    const pts = [];
    for (let k = 0; k <= rings; k++) {
      const a = (k / rings) * (PI / 2), rr = Math.cos(a), hh = Math.sin(a) * h, row = [];
      for (let s = 0; s < seg; s++) {
        const th = (s / seg) * TAU + k * .31;
        const jit = (k > 0 && k < rings) ? 1 + (rnd() - .5) * .2 : 1;
        row.push(new THREE.Vector3(x + Math.cos(th) * rx * rr * jit, y + hh * (1 + (k > 0 && k < rings ? (rnd() - .5) * .14 : 0)), z + Math.sin(th) * rz * rr * jit));
      }
      pts.push(row);
    }
    const tri = (A, B, C, shade) => {
      _nv.subVectors(B, A);
      _td.subVectors(C, A);
      _nv.cross(_td).normalize();
      if (_nv.y < 0) { const t = B; B = C; C = t; _nv.negate(); }
      const c = base.clone().multiplyScalar(shade);
      [A, B, C].forEach(v => this._v(v, _nv.x, _nv.y, _nv.z, v.x * us, v.z * us, c.r, c.g, c.b));
    };
    for (let k = 0; k < rings; k++) for (let s = 0; s < seg; s++) {
      const s2 = (s + 1) % seg, shade = .86 + .22 * (k / rings) + (rnd() - .5) * .08;
      const A = pts[k][s], B = pts[k][s2], C = pts[k + 1][s2], D = pts[k + 1][s];
      if (k === rings - 1) tri(A, B, C, shade);
      else { tri(A, B, C, shade); tri(A, C, D, shade); }
    }
    return this;
  }
  cyl(x, y, z, r0, r1, h, col, o) {
    o = o || {};
    const seg = o.seg || 10, us = o.u || UVS[o.t || 'plain'] || 1;
    _col.set(col == null ? 0xffffff : col);
    const r = _col.r, g = _col.g, b = _col.b, rnd = this.rnd;
    for (let s = 0; s < seg; s++) {
      const a0 = (s / seg) * TAU, a1 = ((s + 1) / seg) * TAU, am = (a0 + a1) / 2;
      const nx = Math.cos(am), nz = Math.sin(am);
      const A = new THREE.Vector3(x + Math.cos(a0) * r0, y, z + Math.sin(a0) * r0), B = new THREE.Vector3(x + Math.cos(a1) * r0, y, z + Math.sin(a1) * r0);
      const C = new THREE.Vector3(x + Math.cos(a1) * r1, y + h, z + Math.sin(a1) * r1), D = new THREE.Vector3(x + Math.cos(a0) * r1, y + h, z + Math.sin(a0) * r1);
      const sh = o.j ? 1 - o.j * rnd() : 1;
      if (r1 > 0.001) this.quad(B, A, D, C, nx, 0, nz, (s + 1) / seg * TAU * r0 * us, y * us, s / seg * TAU * r0 * us, (y + h) * us, r * sh, g * sh, b * sh);
      else { this._v(B, nx, .3, nz, 0, 0, r * sh, g * sh, b * sh); this._v(A, nx, .3, nz, 1, 0, r * sh, g * sh, b * sh); this._v(D, nx, .3, nz, .5, 1, r * sh, g * sh, b * sh); }
      if (!o.nt && r1 > 0.001) {
        const T = new THREE.Vector3(x, y + h, z);
        this._v(T, 0, 1, 0, x * us, z * us, r, g, b); this._v(C, 0, 1, 0, C.x * us, C.z * us, r, g, b); this._v(D, 0, 1, 0, D.x * us, D.z * us, r, g, b);
      }
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/* ---------- 碰撞体 ---------- */
function makeCol(x, y, z, w, h, d, yaw, extra) {
  const c = { x, z, hw: w / 2, hd: d / 2, y0: y - h / 2, y1: y + h / 2, yaw: yaw || 0, s: Math.sin(yaw || 0), c: Math.cos(yaw || 0), on: true, ramp: null, solid: true };
  if (extra) Object.assign(c, extra);
  return c;
}

class Model {
  constructor(seed) { this.geos = {}; this.cols = []; this.rnd = makeRng(seed || 1); }
  _g(t) { return this.geos[t] || (this.geos[t] = new Geo(this.rnd)); }
  box(x, y, z, w, h, d, o) {
    o = o || {};
    this._g(o.t || 'plain').box(x, y, z, w, h, d, o);
    if (o.col) this.cols.push(makeCol(x, y, z, w, h, d, o.r || 0));
    return this;
  }
  bx(x0, x1, y0, y1, z0, z1, o) { return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o); }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz, col, o) { this._g((o && o.t) || 'plain').tri(ax, ay, az, bx, by, bz, cx, cy, cz, col, o); return this; }
  dome(x, y, z, rx, rz, h, col, o) { this._g((o && o.t) || 'grass').dome(x, y, z, rx, rz, h, col, o); return this; }
  cyl(x, y, z, r0, r1, h, col, o) { this._g((o && o.t) || 'plain').cyl(x, y, z, r0, r1, h, col, o); return this; }
  col(x, y, z, w, h, d, yaw, extra) { const c = makeCol(x, y, z, w, h, d, yaw, extra); this.cols.push(c); return c; }
  wall(x0, x1, y0, y1, z0, z1) { return this.col((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0); }
  finish(o) {
    o = o || {};
    const grp = new THREE.Group();
    for (const t in this.geos) {
      const mesh = new THREE.Mesh(this.geos[t].build(), MATS[t] || MATS.plain);
      const noShadow = (t === 'beam' || t === 'glow' || t === 'cloud');
      mesh.castShadow = !noShadow && o.cast !== false;
      mesh.receiveShadow = !noShadow && o.receive !== false;
      if (t === 'beam') mesh.renderOrder = 3;
      mesh.name = t;
      grp.add(mesh);
    }
    this.geos = null;
    return grp;
  }
}

/* ---------- 画布面片 ---------- */
function textPlane(w, h, draw, o) {
  o = o || {};
  const res = o.res || 96;
  const ct = canvasTex(Math.max(8, Math.round(w * res)), Math.max(8, Math.round(h * res)));
  draw(ct.g, ct.c.width, ct.c.height);
  const mat = new THREE.MeshBasicMaterial({ map: ct.t, transparent: o.transparent !== false, depthWrite: o.transparent === false, side: o.side || THREE.FrontSide, toneMapped: false, fog: o.fog !== false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.userData.redraw = fn => { fn(ct.g, ct.c.width, ct.c.height); ct.t.needsUpdate = true; };
  m.userData.canvas = ct;
  return m;
}
function drawSignLines(g, W, H, lines, o) {
  o = o || {};
  g.clearRect(0, 0, W, H);
  if (o.bg !== null) {
    g.fillStyle = o.bg || 'rgba(16,24,38,.92)'; roundRect(g, 4, 4, W - 8, H - 8, o.radius == null ? H * .18 : o.radius); g.fill();
    g.lineWidth = Math.max(3, H * .05); g.strokeStyle = o.border || '#7fe6ff'; g.stroke();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((ln, i) => {
    const txt = typeof ln === 'string' ? ln : ln.t;
    const size = fitText(g, txt, W * .88, (typeof ln === 'object' && ln.s) || (H / n) * .62, (typeof ln === 'object' && ln.w) || 700);
    g.fillStyle = (typeof ln === 'object' && ln.c) || o.color || '#ffffff';
    g.fillText(txt, W / 2, H * (i + .5) / n + size * .04);
  });
}
function signPlane(lines, w, h, o) {
  o = o || {};
  const m = textPlane(w, h, (g, W, H) => drawSignLines(g, W, H, lines, o), { res: o.res || 110, transparent: o.transparent, side: o.side });
  m.userData.setLines = newLines => m.userData.redraw((g, W, H) => drawSignLines(g, W, H, newLines, o));
  return m;
}

/* ---------- 词素 / 单词 / 释义方块（支持多字中文自动双行高清晰排版） ---------- */
function drawBlockFace(g, S, text, color, sub, style) {
  text = String(text == null ? '' : text);
  g.clearRect(0, 0, S, S);
  if (style === 'root') {
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#ffd24a'); gr.addColorStop(1, '#e9a516');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.lineWidth = S * .07; g.strokeStyle = '#8a5d00'; roundRect(g, S * .05, S * .05, S * .9, S * .9, S * .09); g.stroke();
    fitText(g, text, S * .78, S * .44, 700);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = S * .05; g.strokeStyle = '#fff3c0'; g.strokeText(text, S / 2, S / 2 + S * .02);
    g.fillStyle = '#4a2f00'; g.fillText(text, S / 2, S / 2 + S * .02);
    return;
  }
  const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#1d2838'); gr.addColorStop(1, '#101722');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.save();
  g.shadowColor = color; g.shadowBlur = S * .09;
  g.lineWidth = S * .065; g.strokeStyle = color; roundRect(g, S * .07, S * .07, S * .86, S * .86, S * .1); g.stroke();
  g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const maxW = S * .76, maxH = sub ? S * .5 : S * .62;
  const yMid = sub ? S * .44 : S * .51;

  // 若含中文分号或超过 4 个汉字，拆分为上下两行以获得更大字号
  const isCjk = /[\u4e00-\u9fa5]/.test(text);
  let lines = [text];
  if (isCjk && (text.indexOf('；') > 0 || text.indexOf('·') > 0)) {
    const sp = text.split(/[；·]/).filter(Boolean);
    if (sp.length >= 2) lines = [sp[0], sp[1]];
  } else if (isCjk && text.length >= 5) {
    const mid = Math.ceil(text.length / 2);
    lines = [text.slice(0, mid), text.slice(mid)];
  }

  g.save();
  g.shadowColor = color; g.shadowBlur = S * .07; g.fillStyle = color;
  if (lines.length === 2) {
    const sz1 = fitText(g, lines[0], maxW, S * .24, 700);
    const sz2 = fitText(g, lines[1], maxW, S * .24, 700);
    const sz = Math.min(sz1, sz2);
    g.font = '700 ' + sz + 'px ' + FONT;
    g.fillText(lines[0], S / 2, yMid - sz * .62);
    g.fillText(lines[1], S / 2, yMid + sz * .62);
  } else {
    fitText(g, text, maxW, Math.min(S * .54, maxH), 700);
    g.fillText(text, S / 2, yMid);
  }
  g.restore();
  if (sub) { g.font = '600 ' + Math.round(S * .115) + 'px ' + FONT; g.fillStyle = 'rgba(255,255,255,.65)'; g.fillText(sub, S / 2, S * .84); }
}
function makeBlock(text, kind, o) {
  o = o || {};
  const S = 256, ct = canvasTex(S, S);
  const color = o.color || COL[kind] || COL.word;
  drawBlockFace(ct.g, S, text, color, kind === 'root' ? '' : (o.sub != null ? o.sub : (KIND_CN[kind] || '')), (o.style || (kind === 'root' ? 'root' : 'box')));
  ct.t.magFilter = THREE.LinearFilter; ct.t.minFilter = THREE.LinearMipmapLinearFilter; ct.t.generateMipmaps = true;
  const mat = new THREE.MeshLambertMaterial({ map: ct.t, emissive: 0xffffff, emissiveMap: ct.t, emissiveIntensity: .62 });
  const size = o.size || 1.15;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.text = text; mesh.userData.kind = kind;
  mesh.userData.setFace = (txt, col, sub, style) => {
    drawBlockFace(ct.g, S, txt, col, sub, style || 'box'); ct.t.needsUpdate = true;
    mesh.userData.text = txt;
  };
  return mesh;
}

/* ---------- 全息面板 ---------- */
const HOLO_W = 1280;
function drawHolo(g, W, H, s) {
  g.clearRect(0, 0, W, H);
  const pad = 14, R = 38;
  g.save();
  g.shadowColor = 'rgba(63,208,255,.9)'; g.shadowBlur = 26;
  g.fillStyle = s.theme === 'done' ? 'rgba(10,48,44,.9)' : s.theme === 'hint' ? 'rgba(44,34,8,.9)' : 'rgba(11,34,74,.88)';
  roundRect(g, pad, pad, W - pad * 2, H - pad * 2, R); g.fill();
  g.restore();
  g.lineWidth = 8; g.strokeStyle = s.theme === 'done' ? '#6dffb0' : s.theme === 'hint' ? '#ffd76a' : '#7fe6ff';
  roundRect(g, pad, pad, W - pad * 2, H - pad * 2, R); g.stroke();
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.28)';
  roundRect(g, pad + 12, pad + 12, W - pad * 2 - 24, H - pad * 2 - 24, R - 10); g.stroke();
  g.fillStyle = 'rgba(127,230,255,.045)';
  for (let y = pad + 14; y < H - pad - 14; y += 8) g.fillRect(pad + 14, y, W - pad * 2 - 28, 2);

  const cx = W / 2;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  if (s.head) {
    g.font = '600 ' + Math.round(H * .074) + 'px ' + FONT;
    g.fillStyle = s.theme === 'hint' ? '#ffe08a' : '#bfeaff';
    const icon = s.icon || '';
    const iw = icon ? g.measureText(icon).width + 22 : 0;
    const hw = g.measureText(s.head).width + iw;
    g.textAlign = 'center';
    g.fillText(icon, cx - hw / 2 + iw / 2 - 11, H * .135);
    g.fillText(s.head, cx - hw / 2 + iw, H * .135);
    g.fillStyle = 'rgba(127,230,255,.45)'; g.fillRect(pad + 50, H * .205, W - pad * 2 - 100, 3);
  }
  g.textAlign = 'center';
  let y = H * .31;
  if (s.title) {
    const parts = Array.isArray(s.title) ? s.title : [{ t: String(s.title), c: '#ffffff' }];
    const size = Math.round(H * (s.titleSize || .122));
    g.font = '700 ' + size + 'px ' + FONT;
    let tw = 0; parts.forEach(p => { tw += g.measureText(p.t).width; });
    let sc = 1; if (tw > W * .86) sc = Math.max(.46, (W * .86) / tw);
    g.font = '700 ' + Math.round(size * sc) + 'px ' + FONT;
    tw = 0; parts.forEach(p => { tw += g.measureText(p.t).width; });
    let x = cx - tw / 2;
    parts.forEach(p => { g.fillStyle = p.c || '#fff'; g.textAlign = 'left'; g.fillText(p.t, x, y); x += g.measureText(p.t).width; });
    g.textAlign = 'center';
    y += H * .135;
  }
  if (s.sub) {
    const size = Math.round(H * .066);
    g.font = '600 ' + size + 'px ' + FONT;
    g.fillStyle = '#d6f1ff';
    const lines = wrapText(g, String(s.sub), W * .84).slice(0, 3);
    lines.forEach((ln, i) => g.fillText(ln, cx, y + i * size * 1.32));
    y += lines.length * size * 1.32 + H * .02;
  }
  if (s.lines) {
    const size = Math.round(H * .066);
    g.font = '600 ' + size + 'px ' + FONT;
    let rowIdx = 0;
    s.lines.forEach((ln, i) => {
      g.fillStyle = i === 0 ? '#ffe08a' : '#e9f8ff';
      const ls = wrapText(g, String(ln), W * .84).slice(0, 2);
      ls.forEach(l2 => { g.fillText(l2, cx, y + rowIdx * size * 1.35); rowIdx++; });
    });
    y += rowIdx * size * 1.35 + H * .02;
  }
  s.rects = [];
  if (s.chips && s.chips.length) {
    const n = s.chips.length, ch = H * .12, cw = Math.min(W * .26, (W * .86 - (n - 1) * 22) / n);
    const total = n * cw + (n - 1) * 22, x0 = cx - total / 2, cy = Math.min(H * .79, Math.max(y + ch * .65, H * .64));
    s.chips.forEach((c, i) => {
      const x = x0 + i * (cw + 22);
      s.rects.push({ x, y: cy - ch / 2, w: cw, h: ch });
      const gr = g.createLinearGradient(0, cy - ch / 2, 0, cy + ch / 2);
      if (c.done) { gr.addColorStop(0, '#3fd27a'); gr.addColorStop(1, '#1f9a52'); }
      else if (c.bad) { gr.addColorStop(0, '#ff6b6b'); gr.addColorStop(1, '#c53434'); }
      else if (c.hot) { gr.addColorStop(0, '#49b8ff'); gr.addColorStop(1, '#1f7fe6'); }
      else { gr.addColorStop(0, '#2a74e0'); gr.addColorStop(1, '#174fb0'); }
      g.fillStyle = gr; roundRect(g, x, cy - ch / 2, cw, ch, ch * .32); g.fill();
      g.lineWidth = c.hot ? 7 : 5; g.strokeStyle = c.hot ? '#ffffff' : 'rgba(255,255,255,.85)'; g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center';
      const size = fitText(g, c.t, cw * .82, ch * .48, 700);
      g.fillText(c.t, x + cw / 2, cy + size * .04);
    });
  }
  if (s.foot) {
    g.font = '600 ' + Math.round(H * .055) + 'px ' + FONT; g.fillStyle = '#9fd8ff'; g.textAlign = 'center';
    g.fillText(s.foot, cx, H * .91);
  }
}
function makeHolo(w, h) {
  const ct = canvasTex(HOLO_W, Math.round(HOLO_W * h / w));
  const mat = new THREE.MeshBasicMaterial({ map: ct.t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.renderOrder = 5;
  m.userData.spec = null;
  m.userData.set = spec => { m.userData.spec = spec; drawHolo(ct.g, ct.c.width, ct.c.height, spec); ct.t.needsUpdate = true; };
  m.userData.refresh = () => { if (m.userData.spec) { drawHolo(ct.g, ct.c.width, ct.c.height, m.userData.spec); ct.t.needsUpdate = true; } };
  return m;
}

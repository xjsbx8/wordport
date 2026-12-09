/* =====================================================================
 * 30-textures.js  ·  程序化 16×16 像素贴图与材质（MC 风格）
 * ===================================================================== */
const TEX = {}, MATS = {};
const UVS = { pave: 1 / 3, stone: .5, brick: .5, plank: .5, log: .5, crate: 1, gold: 1, grass: .5, dirt: .5, rock: .5, leaves: 1, sail: .5, roof: .5, metal: 1, water: .25, stripe: .5, hazard: .5, door: .5, glass: 1, glow: 1, cloud: 1, plain: 1, beam: .5, dark: 1 };

function makeTex(name, draw) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  draw(g, makeRng(hashStr(name) + 7));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  TEX[name] = t;
  return t;
}
function speck(g, rnd, cols, w) {
  let tot = 0; for (let i = 0; i < w.length; i++) tot += w[i];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let r = rnd() * tot, k = 0;
    while (k < w.length - 1 && r > w[k]) { r -= w[k]; k++; }
    g.fillStyle = cols[k]; g.fillRect(x, y, 1, 1);
  }
}
function row(g, y, h, c) { g.fillStyle = c; g.fillRect(0, y, 16, h); }
function col(g, x, w, c) { g.fillStyle = c; g.fillRect(x, 0, w, 16); }
function px(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }

function buildTextures() {
  makeTex('plain', g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 16, 16); });
  makeTex('dark', (g, r) => { speck(g, r, ['#1c2530', '#202a36', '#18202a'], [5, 3, 3]); });
  makeTex('pave', (g, r) => {
    const base = ['#a8afb8', '#a2a9b2', '#aeb5bd', '#9da4ad'];
    for (let j = 0; j < 4; j++) {
      const off = (j % 2) * 4;
      for (let i = 0; i < 2; i++) {
        const bx = (i * 8 + off) % 16, by = j * 4;
        const c = base[Math.floor(r() * base.length)];
        g.fillStyle = c; g.fillRect(bx, by, 8, 4);
        for (let k = 0; k < 5; k++) px(g, (bx + Math.floor(r() * 8)) % 16, by + Math.floor(r() * 4), r() < .5 ? '#b9c0c8' : '#959ca5');
        px(g, bx, by, '#8d949d'); px(g, (bx + 7) % 16, by, '#8d949d');
      }
      row(g, j * 4, 1, '#8a919a');
    }
    for (let j = 0; j < 4; j++) { const off = (j % 2) * 4; px(g, off, j * 4 + 1, '#868d96'); px(g, (off + 8) % 16, j * 4 + 1, '#868d96'); }
  });
  makeTex('stone', (g, r) => {
    speck(g, r, ['#c6cbd1', '#bfc5cb', '#cdd2d7', '#b8bec5'], [5, 3, 3, 2]);
    for (let j = 0; j < 4; j++) { row(g, j * 4, 1, '#9aa1a9'); const off = (j % 2) * 4; px(g, off, j * 4 + 1, '#9aa1a9'); px(g, (off + 8) % 16, j * 4 + 1, '#9aa1a9'); px(g, off, j * 4 + 2, '#9aa1a9'); px(g, (off + 8) % 16, j * 4 + 2, '#9aa1a9'); px(g, off, j * 4 + 3, '#9aa1a9'); px(g, (off + 8) % 16, j * 4 + 3, '#9aa1a9'); }
  });
  makeTex('brick', (g, r) => {
    const base = ['#b4513e', '#bb5a45', '#a94a39', '#c0604a'];
    for (let j = 0; j < 4; j++) {
      const off = (j % 2) * 4;
      for (let i = 0; i < 2; i++) { const bx = (i * 8 + off) % 16; g.fillStyle = base[Math.floor(r() * base.length)]; g.fillRect(bx, j * 4, 8, 4); for (let k = 0; k < 4; k++) px(g, (bx + Math.floor(r() * 8)) % 16, j * 4 + 1 + Math.floor(r() * 3), r() < .5 ? '#c96b55' : '#9c4333'); }
      row(g, j * 4, 1, '#d9cbbd'); px(g, off, j * 4 + 1, '#d9cbbd'); px(g, (off + 8) % 16, j * 4 + 1, '#d9cbbd'); px(g, off, j * 4 + 2, '#d9cbbd'); px(g, (off + 8) % 16, j * 4 + 2, '#d9cbbd'); px(g, off, j * 4 + 3, '#d9cbbd'); px(g, (off + 8) % 16, j * 4 + 3, '#d9cbbd');
    }
  });
  makeTex('plank', (g, r) => {
    const base = ['#b98a55', '#b3834f', '#c0915b', '#ad7c49'];
    for (let j = 0; j < 4; j++) {
      g.fillStyle = base[Math.floor(r() * base.length)]; g.fillRect(0, j * 4, 16, 4);
      for (let k = 0; k < 6; k++) px(g, Math.floor(r() * 16), j * 4 + 1 + Math.floor(r() * 3), r() < .6 ? '#a87a47' : '#cda36e');
      row(g, j * 4, 1, '#8f6538'); const off = Math.floor(r() * 16); px(g, off, j * 4 + 1, '#8f6538'); px(g, off, j * 4 + 2, '#8f6538'); px(g, off, j * 4 + 3, '#8f6538');
    }
  });
  makeTex('log', (g, r) => {
    for (let x = 0; x < 16; x++) { g.fillStyle = ['#6b4a2b', '#63432a', '#73512f', '#5c3e25'][Math.floor(r() * 4)]; g.fillRect(x, 0, 1, 16); }
    for (let k = 0; k < 14; k++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), '#4f3620');
  });
  makeTex('crate', (g, r) => {
    speck(g, r, ['#c39a5f', '#b98f55', '#cba568'], [5, 3, 3]);
    for (let y = 3; y < 16; y += 4) row(g, y, 1, '#a07a45');
    g.fillStyle = '#7a5330'; g.fillRect(0, 0, 16, 2); g.fillRect(0, 14, 16, 2); g.fillRect(0, 0, 2, 16); g.fillRect(14, 0, 2, 16);
    for (let i = 2; i < 14; i++) { px(g, i, i, '#7a5330'); px(g, i + 1, i, '#7a5330'); }
    px(g, 1, 1, '#5d3d20'); px(g, 14, 1, '#5d3d20'); px(g, 1, 14, '#5d3d20'); px(g, 14, 14, '#5d3d20');
  });
  makeTex('gold', (g, r) => {
    speck(g, r, ['#f2c230', '#f6cd45', '#eab520', '#f8d75a'], [5, 3, 3, 2]);
    for (let i = 0; i < 16; i++) { px(g, i, (15 - i) % 16, '#fff3b0'); if (i % 3 === 0) px(g, (i + 5) % 16, (15 - i) % 16, '#fff8d0'); }
    g.fillStyle = '#c9981a'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16);
  });
  makeTex('grass', (g, r) => { speck(g, r, ['#5fae3a', '#57a335', '#68b843', '#4f9a30', '#7cc64f'], [6, 4, 4, 3, 2]); });
  makeTex('dirt', (g, r) => { speck(g, r, ['#8a6239', '#7d5832', '#946b40', '#6f4d2b'], [6, 4, 3, 2]); });
  makeTex('rock', (g, r) => {
    speck(g, r, ['#7d8590', '#767e89', '#858d98', '#6c7480'], [6, 4, 4, 2]);
    for (let k = 0; k < 5; k++) { let x = Math.floor(r() * 16), y = Math.floor(r() * 16); for (let i = 0; i < 4; i++) { px(g, x % 16, y % 16, '#5f6670'); x += 1; if (r() < .5) y += 1; } }
    for (let k = 0; k < 8; k++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), '#98a0aa');
  });
  makeTex('leaves', (g, r) => { speck(g, r, ['#ffffff', '#f0f0f0', '#e2e2e2', '#d2d2d2', '#9c9c9c'], [6, 5, 4, 3, 2]); });
  makeTex('sail', (g, r) => {
    speck(g, r, ['#f4efe6', '#efe9df', '#f8f4ec'], [6, 3, 4]);
    for (let y = 3; y < 16; y += 4) row(g, y, 1, '#e2dacd');
  });
  makeTex('roof', (g, r) => {
    for (let j = 0; j < 4; j++) {
      const off = (j % 2) * 4;
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#3a4150', '#343b49', '#414958'][Math.floor(r() * 3)]; g.fillRect((i * 4 + off) % 16, j * 4, 4, 4); }
      row(g, j * 4, 1, '#272d39');
      for (let i = 0; i < 4; i++) px(g, (i * 4 + off) % 16, j * 4 + 1, '#272d39');
    }
  });
  makeTex('metal', (g, r) => {
    speck(g, r, ['#2b3440', '#303a47', '#262e39'], [5, 3, 3]);
    [[1, 1], [14, 1], [1, 14], [14, 14], [7, 7], [8, 8]].forEach(p => px(g, p[0], p[1], '#56616f'));
    g.fillStyle = '#1c232c'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16);
  });
  makeTex('water', (g, r) => {
    speck(g, r, ['#2f7fc0', '#2a78b8', '#3588c9', '#2d7bbd'], [6, 3, 3, 3]);
    for (let k = 0; k < 7; k++) { const x = Math.floor(r() * 16), y = Math.floor(r() * 16), len = 2 + Math.floor(r() * 3); for (let i = 0; i < len; i++) px(g, (x + i) % 16, y, i === 0 ? '#8fd0f7' : '#63b3ec'); }
  });
  makeTex('cloud', (g, r) => { speck(g, r, ['#ffffff', '#f6f9ff', '#eef3fb'], [6, 3, 2]); });
  makeTex('stripe', g => { for (let x = 0; x < 16; x += 4) { g.fillStyle = '#d2402f'; g.fillRect(x, 0, 2, 16); g.fillStyle = '#f4efe6'; g.fillRect(x + 2, 0, 2, 16); } });
  makeTex('hazard', g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = ((x + y) >> 2) % 2 ? '#f2c230' : '#22262e'; g.fillRect(x, y, 1, 1); } });
  makeTex('door', (g, r) => {
    for (let x = 0; x < 16; x++) { g.fillStyle = ['#8a5f3a', '#7f5633', '#94683f'][Math.floor(r() * 3)]; g.fillRect(x, 0, 1, 16); }
    for (let x = 0; x < 16; x += 4) col(g, x, 1, '#5f3f25');
    row(g, 3, 2, '#3b3f47'); row(g, 11, 2, '#3b3f47');
    for (let x = 1; x < 16; x += 4) { px(g, x, 3, '#6b717c'); px(g, x, 11, '#6b717c'); }
  });
  makeTex('glass', (g, r) => { speck(g, r, ['#9be6f5', '#86d9ec', '#b4eef9'], [5, 3, 3]); for (let i = 2; i < 8; i++) px(g, i, 9 - i, '#ffffff'); for (let i = 3; i < 6; i++) px(g, i + 5, 13 - i, '#e8fbff'); });
  makeTex('glow', (g, r) => { speck(g, r, ['#ffd870', '#ffe08a', '#ffc94d', '#fff1b8'], [5, 4, 3, 2]); });
  makeTex('beam', (g, r) => { for (let x = 0; x < 16; x++) { g.fillStyle = ['#8fe9ff', '#b9f4ff', '#6fdcf7', '#e4fbff'][Math.floor(r() * 4)]; g.fillRect(x, 0, 1, 16); } for (let k = 0; k < 10; k++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), '#ffffff'); });

  for (const name in TEX) {
    MATS[name] = new THREE.MeshLambertMaterial({ map: TEX[name], vertexColors: true });
  }
  MATS.glow = new THREE.MeshBasicMaterial({ map: TEX.glow, vertexColors: true });
  MATS.beam = new THREE.MeshBasicMaterial({ map: TEX.beam, vertexColors: true, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  MATS.water = new THREE.MeshLambertMaterial({ map: TEX.water, color: 0xffffff, transparent: true, opacity: .9 });
  MATS.cloud = new THREE.MeshLambertMaterial({ map: TEX.cloud, vertexColors: true, emissive: 0x8fa6c8, emissiveIntensity: .55, fog: false });
}

/* ---------- 画布文字工具 ---------- */
const FONT = '"Fredoka","Segoe UI","DejaVu Sans","Microsoft YaHei","PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function fitText(g, text, maxW, size, weight) {
  let s = size;
  do { g.font = (weight || 700) + ' ' + s + 'px ' + FONT; s -= 2; } while (g.measureText(text).width > maxW && s > 8);
  return s + 2;
}
function wrapText(g, text, maxW) {
  const out = []; let line = '';
  for (const ch of text) {
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; } else line += ch;
  }
  if (line) out.push(line);
  return out;
}
function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { c, g: c.getContext('2d'), t };
}

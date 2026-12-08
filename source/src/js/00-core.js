/* =====================================================================
 * 00-core.js  ·  基础工具：数学、缓动、随机数、补间、事件、存档
 * ===================================================================== */
const PI = Math.PI, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sat = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = sat(t); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const Ease = {
  lin: t => t,
  in2: t => t * t,
  out2: t => 1 - (1 - t) * (1 - t),
  io2: t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  in3: t => t * t * t,
  out3: t => 1 - Math.pow(1 - t, 3),
  io3: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: t => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1),
  outBounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
};

/* ---------- DOM ---------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 随机 ---------- */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(str) { let hsh = 2166136261; for (let i = 0; i < str.length; i++) { hsh ^= str.charCodeAt(i); hsh = Math.imul(hsh, 16777619); } return hsh >>> 0; }
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
function shuffle(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

/* ---------- 补间 / 定时 ---------- */
const Tweens = (() => {
  const list = [];
  function add(o) {
    const tw = { t: -(o.delay || 0), dur: Math.max(1e-4, o.dur || 0), ease: o.ease || Ease.lin, update: o.update, done: o.done, dead: false };
    list.push(tw); return tw;
  }
  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const tw = list[i];
      if (tw.dead) { list.splice(i, 1); continue; }
      tw.t += dt;
      if (tw.t < 0) continue;
      const k = tw.t >= tw.dur ? 1 : tw.t / tw.dur;
      if (tw.update) tw.update(tw.ease(k), k);
      if (k >= 1) { tw.dead = true; list.splice(i, 1); if (tw.done) tw.done(); }
    }
  }
  return { add, update, clear() { list.length = 0; }, get count() { return list.length; } };
})();
const after = (sec, fn) => Tweens.add({ dur: 1e-4, delay: sec, done: fn });

/* ---------- 事件总线 ---------- */
const Bus = (() => {
  const map = {};
  return {
    on(evt, fn) { (map[evt] || (map[evt] = [])).push(fn); },
    emit(evt, data) { const l = map[evt]; if (l) for (let i = 0; i < l.length; i++) l[i](data); }
  };
})();

/* ---------- 存档 ---------- */
const Store = (() => {
  const KEY = 'wordport.save.v2';
  const LEGACY_KEY = 'wordport.save.v1';
  function defaults() {
    return {
      v: 2,
      bookId: 'kaoyan',
      mode: 'expedition',
      settings: { sens: 1, invertY: false, fov: 72, master: .8, bgm: .45, sfx: .85, voice: true, sub: true, motion: true, cb: false, quality: 'high', skin: 'white' },
      progress: { tutorial: false, level: 0, solved: {}, pearls: {}, visited: {}, finale: false, playTime: 0, reviewDone: 0 },
      books: {},
      mistakes: {},
      customBook: { name: '自定义导入词库', words: [] },
      srs: {},
      stats: { hits: 0, wrongs: 0, hints: 0, reviews: 0, reviewRight: 0, stormBest: 0, spellDone: 0, sonarDone: 0 },
      ach: {},
      combo: 0,
      bestCombo: 0
    };
  }
  let data = defaults();
  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    for (const k in src) {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && base[k] && typeof base[k] === 'object') merge(base[k], src[k]);
      else base[k] = src[k];
    }
    return base;
  }
  function bookState(id) {
    const bid = id || data.bookId || 'kaoyan';
    if (!data.books[bid]) {
      data.books[bid] = { chapter: 0, order: 'seq', seed: 1, level: 0, solved: {}, finale: false, finaleShown: false, highStorm: 0, bestSpell: 0, bestSonar: 0 };
    }
    return data.books[bid];
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY) || localStorage.getItem(LEGACY_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && (d.v === 2 || d.v === 1)) {
          merge(data, d);
          data.v = 2;
          if (d.v === 1 && d.progress && Object.keys(d.progress.solved || {}).length && !data.books.port) {
            data.books.port = { chapter: 0, order: 'seq', seed: 1, level: d.progress.level || 0, solved: Object.assign({}, d.progress.solved), finale: !!d.progress.finale, finaleShown: !!d.progress.finaleShown, highStorm: 0, bestSpell: 0, bestSonar: 0 };
          }
        }
      }
    } catch (e) { /* 存档损坏或被禁用：使用默认值 */ }
    bookState(data.bookId);
    return data;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 忽略配额或沙箱限制 */ } }
  function reset() {
    data = defaults();
    try { localStorage.removeItem(LEGACY_KEY); } catch (e) { /* 忽略 */ }
    save();
    return data;
  }
  return { get d() { return data; }, bookState, load, save, reset, defaults };
})();

/* ---------- 运行环境 ---------- */
const QS = new URLSearchParams(location.search);
const TEST = QS.has('test');
const IS_TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches);

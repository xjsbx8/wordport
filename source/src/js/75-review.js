/* =====================================================================
 * 75-review.js  ·  潮汐复习（间隔重复 SRS）
 * ===================================================================== */
const SRS = {
  IV: [1, 60, 24 * 60, 3 * 24 * 60, 7 * 24 * 60, 14 * 24 * 60, 30 * 24 * 60],
  get(id) { const s = Store.d.srs; return s[id] || (s[id] = { lv: 0, due: 0, right: 0, wrong: 0, seen: 0 }); },
  touch(id) { const r = this.get(id); if (!r.seen) { r.seen = Date.now(); r.due = Date.now() + 60000; } },
  grade(id, ok) {
    const r = this.get(id);
    if (ok) { r.lv = Math.min(this.IV.length - 1, r.lv + 1); r.right++; } else { r.lv = 0; r.wrong++; }
    r.due = Date.now() + this.IV[r.lv] * 60000;
  },
  dueList(n) {
    const now = Date.now(), learned = WORD_IDS.filter(id => Store.d.progress.solved[id]);
    const due = learned.filter(id => this.get(id).due <= now).sort((a, b) => this.get(a).due - this.get(b).due);
    const rest = learned.filter(id => this.get(id).due > now).sort((a, b) => (this.get(a).lv - this.get(b).lv) || (this.get(a).due - this.get(b).due));
    return due.concat(rest).slice(0, n);
  },
  nextText(id) {
    const m = this.IV[this.get(id).lv];
    return m < 60 ? m + ' 分钟后' : m < 1440 ? Math.round(m / 60) + ' 小时后' : Math.round(m / 1440) + ' 天后';
  }
};

function makeQuestion(id, rnd, kind) {
  const w = WORDS[id], L = LEVELS.find(l => l.word === id);
  const others = shuffle(WORD_IDS.filter(x => x !== id), rnd);
  if (kind === 'affix') {
    const slot = L.slots[Math.floor(rnd() * L.slots.length) % L.slots.length], ans = slot.ans;
    let pool = Object.keys(AFFIX).filter(k => AFFIX[k].kind === slot.kind && k !== ans);
    if (pool.length < 3) pool = pool.concat(shuffle(Object.keys(AFFIX).filter(k => k !== ans && pool.indexOf(k) < 0), rnd));
    const cc = slot.kind === 'pre' ? COL.pre : slot.kind === 'suf' ? COL.suf : COL.word;
    const title = slot.kind === 'suf' ? [{ t: 'port', c: COL.root }, { t: ' + ___', c: cc }] : [{ t: '___', c: cc }, { t: ' + port', c: COL.root }];
    return { id, kind, title, sub: '选出正确的' + KIND_CN[slot.kind] + '，拼出「' + w.cn + '」', opts: shuffle([ans].concat(pool.slice(0, 3)), rnd), ans, explain: w.brk, speak: '' };
  }
  if (kind === 'word') return { id, kind, title: [{ t: w.cn, c: '#ffffff' }], sub: w.pos + ' 选出对应的单词', opts: shuffle([id].concat(others.slice(0, 3)), rnd), ans: id, explain: w.brk, speak: '' };
  if (kind === 'mean') return { id, kind, title: [{ t: w.word, c: '#ffffff' }], sub: '这个单词是什么意思？', opts: shuffle([w.cn].concat(others.slice(0, 3).map(x => WORDS[x].cn)), rnd), ans: w.cn, explain: w.brk, speak: w.word };
  return { id, kind: 'audio', title: [{ t: '🔊 听音辨词', c: COL.cyan }], sub: '听朗读，选出你听到的单词（按 R 重播）', opts: shuffle([id].concat(others.slice(0, 3)), rnd), ans: id, explain: w.brk, speak: w.word };
}
function reviewOpt(t, q) {
  if (q.kind === 'affix') { const a = AFFIX[t], k = a ? a.kind : 'word'; return { t, kind: k, color: COL[k] || COL.word, sub: KIND_CN[k] }; }
  if (q.kind === 'mean') return { t, kind: 'word', color: COL.word, sub: '' };
  return { t, kind: 'word', color: COL.word, sub: q.kind === 'audio' ? '🔊' : WORDS[t].pos };
}
const REV_IDLE = { icon: '🌊', head: '潮汐复习', title: [{ t: '温故知新', c: '#7fe6ff' }], sub: '间隔重复 · 答对越多，下次间隔越长', chips: [{ t: '靠近后按 E 开始' }] };

const Review = {
  active: false, qs: [], i: 0, right: 0, wrong: 0, busy: false, fromTitle: false, results: {},
  start(fromTitle) {
    const learned = WORD_IDS.filter(id => Store.d.progress.solved[id]);
    if (!learned.length) { HUD.toast('先去闯关，学会单词再来复习'); Audio.play('wrong'); return; }
    if (this.active) return;
    const rnd = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
    const kinds = ['affix', 'word', 'mean', 'audio'], ids = SRS.dueList(6), k0 = Store.d.progress.reviewDone || 0;
    this.qs = ids.map((id, k) => makeQuestion(id, rnd, kinds[(k + k0) % kinds.length]));
    this.i = 0; this.right = 0; this.wrong = 0; this.busy = false; this.fromTitle = !!fromTitle; this.results = {}; this.active = true;
    World.reviewAltar.state = 'armed';
    HUD.setWordReview(1, this.qs.length);
    this.show();
    HUD.banner('潮汐复习', this.qs.length + ' 题 · 间隔重复', 2200);
  },
  show() {
    const q = this.qs[this.i], al = World.reviewAltar;
    al.setOptions(q.opts.map(t => reviewOpt(t, q)));
    al.setHolo({ icon: '🌊', head: '潮汐复习 · 第 ' + (this.i + 1) + ' / ' + this.qs.length + ' 题', title: q.title, sub: q.sub, chips: [{ t: '击打正确方块' }] });
    HUD.setWordReview(this.i + 1, this.qs.length);
    if (q.speak) Audio.speak(q.speak);
  },
  hit(idx) {
    if (this.busy || !this.active) return;
    const al = World.reviewAltar, o = al.options[idx], q = this.qs[this.i];
    if (!o || o.state !== 'idle') return;
    if (o.text === q.ans) {
      al.markOk(idx); Audio.play('correct'); this.right++; SRS.grade(q.id, true); this.results[q.id] = true;
      const mp = o.mesh.position;
      Particles.burst(mp.x, mp.y + .8, mp.z, 22, { colors: [0x4be37a, 0xffffff, 0xffd93d], speed: 4, up: 3 });
      this.busy = true;
      after(1.05, () => { this.busy = false; this.i++; if (this.i >= this.qs.length) this.finish(); else this.show(); });
    } else {
      al.markWrong(idx); Audio.play('wrong'); this.wrong++; SRS.grade(q.id, false); this.results[q.id] = false;
      al.setHolo({ icon: '💡', head: '再想一想', theme: 'hint', lines: [q.explain], chips: [{ t: '继续选择' }] });
    }
  },
  finish() {
    const D = Store.d, al = World.reviewAltar;
    this.active = false; al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    D.progress.reviewDone++; D.stats.reviews++; D.stats.reviewRight += this.right;
    Game.unlock('review'); if (this.wrong === 0) Game.unlock('reviewPerfect');
    HUD.setProgress(Game.cur); HUD.setStats(true);
    Store.save();
    const rows = this.qs.map(q => {
      const w = WORDS[q.id], ok = this.results[q.id] !== false;
      return '<div>' + wordHTML(w.parts) + ' <small>' + esc(w.cn) + '</small> ' + (ok ? '<span style="color:#7dffb0">✓ 下次 ' + SRS.nextText(q.id) + '</span>' : '<span style="color:#ff8a8d">✗ 下次 ' + SRS.nextText(q.id) + '</span>') + '</div>';
    }).join('');
    const fromTitle = this.fromTitle;
    Game.summary({
      title: '🌊 潮汐复习完成',
      body: '<div class="big">' + this.right + ' / ' + this.qs.length + ' 正确</div>' + rows,
      btns: [{ t: fromTitle ? '返回标题' : '继续航行', cls: 'primary', fn: () => { Game.closeSummary(); if (fromTitle) Game.toTitle(); } }]
    });
  },
  cancel(silent) {
    if (!this.active) return;
    const al = World.reviewAltar;
    this.active = false; al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    if (!silent) { HUD.say(['复习中断。回到祭坛按 E 可以重新开始。'], { clear: true }); HUD.setWord(Game.cur, Game.solved); }
  }
};

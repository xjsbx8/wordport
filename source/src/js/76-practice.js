/* =====================================================================
 * 76-practice.js  ·  自由练习：五套词库 + 看义/选词/听音/拼写/混合
 * ===================================================================== */
const PRACTICE_MODES = {
  mix: { name: '混合航次', icon: '🎲' },
  mean: { name: '看词选义', icon: '📖' },
  word: { name: '看义选词', icon: '🧠' },
  audio: { name: '听音辨词', icon: '🔊' },
  spell: { name: '字母拼写', icon: '🧱' }
};
function shortMeaning(s) {
  let t = String(s || '').replace(/\s+/g, ' ').split(/[；;]/)[0].trim();
  if (t.length > 15) t = t.slice(0, 14) + '…';
  return t || '未收录释义';
}

const Practice = {
  active: false, qs: [], i: 0, first: 0, attemptsWrong: 0, hints: 0, busy: false,
  wrongEntries: [], rnd: Math.random, spellPos: 0, lastEntries: [],
  start(entries) {
    const cfg = Store.d.practice, book = BOOKS[cfg.book] || BOOKS.junior;
    let pool = book.words;
    if (cfg.mode === 'spell') pool = pool.filter(e => e[0].length <= 12);
    const list = entries || shuffle(pool, this.rnd).slice(0, Math.min(cfg.count, pool.length));
    if (!list.length) { HUD.toast('这本词库暂时没有可用词条'); return; }
    this.begin(list);
  },
  begin(entries) {
    if (Review.active) Review.cancel(true);
    this.rnd = makeRng((Date.now() ^ 0x85ebca6b) >>> 0);
    const cfg = Store.d.practice, kinds = ['mean', 'word', 'audio', 'spell'];
    this.lastEntries = entries.slice();
    this.qs = entries.map((e, i) => this.makeQuestion(e, cfg.mode === 'mix' ? kinds[i % kinds.length] : cfg.mode));
    this.i = 0; this.first = 0; this.attemptsWrong = 0; this.hints = 0; this.busy = false;
    this.wrongEntries = []; this.spellPos = 0; this.active = true;
    Game.state = 'practice'; Game.cardOpen = null; Game.sumOpen = null;
    const pz = window.innerHeight > window.innerWidth ? 4 : -8.5;
    Game.setCP(-17, 0, pz, 0); Player.teleport(-17, 0, pz, 0, 0);
    document.body.classList.add('practice-on');
    UI.closeAll(); UI.show('card', false); UI.show('summary', false);
    World.reviewAltar.state = 'armed';
    UI.show('mobileAnswers', true);
    Game.toPlay(); HUD.setStats(); UI.el.progress.innerHTML = '';
    HUD.say(['自由练习开始。走近全息祭坛，击打方块作答。', '按 H 获取提示；听音题按 R 重播；也可以按数字 1–4 选择。'], { clear: true });
    this.show();
  },
  makeQuestion(e, kind) {
    const cfg = Store.d.practice, all = BOOKS[cfg.book].words;
    const q = { e, kind, mistakes: 0, help: false, done: false, speak: e[0] };
    if (kind === 'spell') return q;
    const samePos = all.filter(x => x !== e && x[0] !== e[0] && (!e[2] || x[2] === e[2]));
    const distract = shuffle(samePos.length >= 4 ? samePos : all.filter(x => x !== e), this.rnd);
    if (kind === 'mean') {
      q.title = [{ t: e[0], c: '#ffffff' }]; q.sub = (e[2] ? e[2] + ' · ' : '') + (e[1] ? '/' + e[1] + '/ · ' : '') + '选择正确释义';
      q.ans = shortMeaning(e[3]); const opts = [q.ans], used = new Set([q.ans.replace(/[\s，,、；;。.!！?？()（）\[\]【】]/g, '')]);
      for (const x of distract) { const m = shortMeaning(x[3]), key = m.replace(/[\s，,、；;。.!！?？()（）\[\]【】]/g, ''); if (!used.has(key)) { used.add(key); opts.push(m); } if (opts.length === 4) break; }
      q.opts = shuffle(opts, this.rnd);
    } else {
      q.ans = e[0]; const opts = [q.ans], used = new Set(opts);
      for (const x of distract) { if (!used.has(x[0])) { used.add(x[0]); opts.push(x[0]); } if (opts.length === 4) break; }
      q.opts = shuffle(opts, this.rnd);
      if (kind === 'audio') { q.title = [{ t: '🔊 听音辨词', c: COL.cyan }]; q.sub = '听朗读，选出你听到的单词（按 R 重播）'; }
      else { q.title = [{ t: shortMeaning(e[3]), c: '#ffffff' }]; q.sub = (e[2] ? e[2] + ' · ' : '') + '选出对应的英文单词'; }
    }
    q.explain = e[0] + '　' + (e[2] ? e[2] + ' ' : '') + e[3];
    return q;
  },
  hud() {
    const cfg = Store.d.practice, e = UI.el, m = PRACTICE_MODES[cfg.mode] || PRACTICE_MODES.mix;
    e.wtIcon.textContent = m.icon; e.wtIcon.classList.remove('ok');
    e.wtWord.innerHTML = '<span class="c-q">' + esc(BOOKS[cfg.book].name) + '</span>';
    e.wtGloss.textContent = Math.min(this.i + 1, this.qs.length) + ' / ' + this.qs.length;
    e.wtSub.innerHTML = esc(m.name) + ' · <span class="tag">自由练习</span>';
    e.wtWord.parentElement.style.fontSize = '3.2em';
  },
  show() {
    const q = this.qs[this.i], al = World.reviewAltar;
    this.busy = false; this.spellPos = 0; this.hud();
    if (q.kind === 'spell') this.showSpell();
    else {
      al.setOptions(q.opts.map(t => ({ t, kind: 'word', color: COL.word, sub: q.kind === 'mean' ? '释义' : '单词' })));
      al.setHolo({ icon: PRACTICE_MODES[q.kind].icon, head: '自由练习 · 第 ' + (this.i + 1) + ' / ' + this.qs.length + ' 题', title: q.title, sub: q.sub, chips: [{ t: '击打正确方块' }], foot: 'H 提示 · 数字 1–4 也可作答' });
      if (q.kind === 'audio' || q.kind === 'mean') Audio.speak(q.e[0]);
    }
    this.syncMobile();
    HUD.obj(PRACTICE_MODES[q.kind].name + ' · 击打方块作答', null);
  },
  syncMobile() {
    const box = UI.el.mobileAnswers, al = World.reviewAltar, q = this.qs[this.i];
    if (!box || !q) return;
    box.innerHTML = '';
    al.options.forEach((o, i) => {
      const text = q.kind === 'spell' ? o.text.toUpperCase() : o.text;
      const b = h('button', '', '<b>' + 'ABCD'[i] + '</b>' + esc(text));
      b.disabled = o.state !== 'idle' || this.busy;
      b.onclick = () => { Audio.unlock(); Player.swing(); this.hit(i); };
      box.appendChild(b);
    });
  },
  showSpell() {
    const q = this.qs[this.i], w = q.e[0], al = World.reviewAltar;
    if (this.spellPos >= w.length) { this.complete(); return; }
    const answer = w[this.spellPos], letters = [answer];
    const rest = w.slice(this.spellPos + 1).split('');
    for (const c of shuffle(rest, this.rnd)) if (!letters.includes(c) && letters.length < 4) letters.push(c);
    while (letters.length < 4) { const c = String.fromCharCode(97 + Math.floor(this.rnd() * 26)); if (!letters.includes(c)) letters.push(c); }
    q.opts = shuffle(letters, this.rnd); q.ans = answer;
    al.setOptions(q.opts.map(t => ({ t: t.toUpperCase(), kind: 'word', color: COL.gold, sub: '字母' })));
    // 选项显示大写，判定统一转小写
    al.options.forEach(o => { o.text = o.text.toLowerCase(); o.mesh.userData.setFace(o.text.toUpperCase(), COL.gold, '字母'); });
    const progress = w.slice(0, this.spellPos).split('').join(' ') + (this.spellPos ? ' ' : '') + '_ ' + w.slice(this.spellPos + 1).split('').join(' ');
    al.setHolo({ icon: '🧱', head: '字母拼写 · 第 ' + (this.i + 1) + ' / ' + this.qs.length + ' 题', title: [{ t: shortMeaning(q.e[3]), c: '#ffffff' }], sub: (q.e[2] ? q.e[2] + ' · ' : '') + '按顺序击打字母，或直接按键盘字母', lines: [progress.trim()], chips: [{ t: '第 ' + (this.spellPos + 1) + ' / ' + w.length + ' 个字母' }] });
    this.syncMobile();
  },
  hit(idx) {
    if (!this.active || this.busy) return;
    const q = this.qs[this.i], al = World.reviewAltar, o = al.options[idx];
    if (!q || !o || o.state !== 'idle') return;
    const value = o.text.toLowerCase();
    if (q.kind === 'spell') {
      if (value === q.ans) {
        al.markOk(idx); Audio.play('sparkle', this.spellPos + 1);
        const mp = o.mesh.position; Particles.burst(mp.x, mp.y + .8, mp.z, 10, { colors: [0xffd93d, 0xffffff], speed: 3, up: 2 });
        this.spellPos++; after(.16, () => { if (this.active && !q.done) this.showSpell(); });
      } else this.wrong(idx);
    } else if (o.text === q.ans) { al.markOk(idx); this.complete(); }
    else this.wrong(idx);
  },
  type(letter) {
    const q = this.qs[this.i]; if (!q || q.kind !== 'spell') return;
    const al = World.reviewAltar;
    for (let i = 0; i < al.options.length; i++) if (al.options[i].state === 'idle' && al.options[i].text.toLowerCase() === letter.toLowerCase()) { this.hit(i); return; }
  },
  wrong(idx) {
    const q = this.qs[this.i], al = World.reviewAltar;
    al.markWrong(idx); Audio.play('wrong'); q.mistakes++; this.attemptsWrong++;
    if (!this.wrongEntries.includes(q.e)) this.wrongEntries.push(q.e);
    al.setHolo({ icon: '💡', head: '再想一想', theme: 'hint', title: q.kind === 'spell' ? [{ t: shortMeaning(q.e[3]), c: '#fff' }] : q.title, lines: [q.kind === 'spell' ? '这个字母不在当前位置，继续按顺序拼写。' : (q.explain || q.e[3])], chips: [{ t: '继续选择' }] });
    this.syncMobile();
  },
  complete() {
    const q = this.qs[this.i]; if (!q || q.done) return;
    q.done = true; this.busy = true; this.syncMobile();
    if (!q.mistakes && !q.help) this.first++;
    if (!this.wrongEntries.includes(q.e) && q.mistakes) this.wrongEntries.push(q.e);
    const key = Store.d.practice.book + ':' + q.e[0], r = SRS.get(key);
    r.seen = r.seen || Date.now();
    if (!q.mistakes && !q.help) { r.lv = Math.min(SRS.IV.length - 1, r.lv + 1); r.right++; }
    else { r.lv = 0; if (q.mistakes) r.wrong++; }
    r.due = Date.now() + SRS.IV[r.lv] * 60000;
    const al = World.reviewAltar;
    al.setHolo({ icon: '✅', head: '回答正确', theme: 'done', title: [{ t: q.e[0], c: '#ffffff' }], sub: (q.e[2] ? q.e[2] + ' ' : '') + q.e[3], lines: q.e[4] ? [q.e[4] + (q.e[5] ? '　' + q.e[5] : '')] : null, foot: '下一题即将开始' });
    Audio.play('correct'); Audio.speak(q.e[0]);
    const mp = al.pos; Particles.burst(mp.x, mp.y + 2, mp.z, 24, { colors: [0x4be37a, 0xffffff, 0xffd93d], speed: 4, up: 3 });
    after(1.25, () => { if (!this.active) return; this.i++; if (this.i >= this.qs.length) this.finish(); else this.show(); });
  },
  hint() {
    if (!this.active || this.busy) return;
    const q = this.qs[this.i], al = World.reviewAltar;
    q.help = true; this.hints++; Store.d.stats.hints++;
    if (q.kind === 'spell') {
      const idx = al.options.findIndex(o => o.state === 'idle' && o.text.toLowerCase() === q.ans);
      HUD.toast('下一个字母是 ' + q.ans.toUpperCase() + '，已为你填入'); Audio.play('hint');
      if (idx >= 0) this.hit(idx);
    } else {
      const cand = al.options.filter(o => o.state === 'idle' && o.text !== q.ans);
      if (cand.length) { al.markOut(cand[0].idx); HUD.toast('已排除一个错误选项'); }
      else HUD.toast('观察剩下的选项再试一次');
      Audio.play('hint');
    }
    this.syncMobile();
    Store.save();
  },
  replayAudio() { const q = this.qs[this.i]; if (q && q.e) Audio.speak(q.e[0]); },
  finish() {
    this.active = false; this.busy = false;
    document.body.classList.remove('practice-on'); UI.show('mobileAnswers', false);
    const al = World.reviewAltar, cfg = Store.d.practice;
    al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    cfg.sessions++; cfg.answered += this.qs.length; cfg.correct += this.first; Store.save();
    const acc = Math.round(this.first / this.qs.length * 100);
    const rows = this.wrongEntries.slice(0, 8).map(e => '<div><b>' + esc(e[0]) + '</b> <small>' + esc(shortMeaning(e[3])) + '</small></div>').join('');
    const btns = [];
    if (this.wrongEntries.length) btns.push({ t: '重练错题（' + this.wrongEntries.length + '）', cls: 'primary', fn: () => { const es = this.wrongEntries.slice(); Game.closeSummary(); this.begin(es); } });
    btns.push({ t: '再来一组', cls: this.wrongEntries.length ? '' : 'primary', fn: () => { Game.closeSummary(); this.start(); } });
    btns.push({ t: '换词库 / 玩法', fn: () => { Game.closeSummary(); Game.toTitle(); UI.open('practiceSetup'); } });
    btns.push({ t: '返回标题', fn: () => { Game.closeSummary(); Game.toTitle(); } });
    Game.summary({ title: '⚓ 本次练习完成', body: '<div class="big">' + this.first + ' / ' + this.qs.length + ' 一次答对 · ' + acc + '%</div><div class="rowx"><span>📚 ' + esc(BOOKS[cfg.book].name) + '</span><span>🎮 ' + esc(PRACTICE_MODES[cfg.mode].name) + '</span><span>💡 提示 ' + this.hints + '</span></div>' + (rows ? '<div style="color:#ffb0b3">本次错词</div>' + rows : '<div style="color:#8dffb5">全部一次答对，顺风满帆！</div>'), btns });
  },
  cancel(silent) {
    document.body.classList.remove('practice-on'); UI.show('mobileAnswers', false);
    if (!this.active) return;
    this.active = false; this.busy = false;
    const al = World.reviewAltar; al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    if (!silent) HUD.say(['练习已结束，可在标题界面重新选择词库与玩法。'], { clear: true });
  },
  update() {
    if (!this.active) return;
    const q = this.qs[this.i];
    if (q && !Game.sumOpen) HUD.obj(PRACTICE_MODES[q.kind].name + ' · 第 ' + (this.i + 1) + ' / ' + this.qs.length + ' 题 · 一次答对 ' + this.first, null);
  }
};

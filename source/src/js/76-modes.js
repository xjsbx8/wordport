/* =====================================================================
 * 76-modes.js  ·  新增三大核心 3D 交互玩法：
 *   1. StormMode  (⚡ 极速风暴 · 60s 限时连击街机赛)
 *   2. SpellMode  (⌨️ 拼写铸造 · 听音看义键盘默写 & 3D 黄金字母方块铸词)
 *   3. SonarMode  (🎧 声呐听辨 · 纯听力辨义与高迷惑近形词猎手)
 * ===================================================================== */

/* =====================================================================
 * 玩法二：⚡ 极速风暴 (60 秒限时连击夺分)
 * ===================================================================== */
const StormMode = {
  active: false, timeLeft: 60, maxTime: 60, score: 0, streak: 0, bestStreak: 0, right: 0, wrong: 0,
  q: null, busy: false, fromTitle: false, bag: [], rnd: null,

  start(fromTitle) {
    this.active = true; this.fromTitle = !!fromTitle;
    this.timeLeft = 60; this.maxTime = 60; this.score = 0; this.streak = 0; this.bestStreak = 0;
    this.right = 0; this.wrong = 0; this.busy = false;
    this.rnd = makeRng((Date.now() ^ 0x517cc1b7) >>> 0);
    this.bag = [];
    Audio.setMood(1);
    World.reviewAltar.state = 'armed';
    const b = Vocab.curBook();
    HUD.banner('⚡ 极速风暴', esc(b.name) + ' · 60 秒限时连击', 2200);
    this.nextQ();
  },

  _drawId() {
    if (!this.bag.length) {
      const pool = Vocab.poolIds.length ? Vocab.poolIds : WORD_IDS;
      this.bag = shuffle(pool.slice(), this.rnd);
    }
    return this.bag.pop();
  },

  nextQ() {
    if (!this.active) return;
    const id = this._drawId();
    const kinds = ['mean', 'word', 'affix'];
    const kind = kinds[(this.right + this.wrong) % kinds.length];
    const q = makeQuestion(id, this.rnd, kind);
    this.q = q;
    const al = World.reviewAltar, b = Vocab.curBook();
    al.setOptions(q.opts.map(t => reviewOpt(t, q)));
    al.setHolo({
      icon: '⚡',
      head: b.short + ' · 分数 ' + this.score + ' · 连击 ×' + this.streak,
      title: q.title,
      sub: q.sub,
      chips: [{ t: '每 3 连击奖励 +3 秒！' }]
    });
    HUD.setWordMode('⚡', '<span class="c-root">' + this.score + '</span>', '分', esc(b.name) + ' · <span class="tag">连击 ×' + this.streak + '</span>');
    this._syncHud();
    if (q.speak) Audio.speak(q.speak);
  },

  _syncHud() {
    if (!this.q) return;
    ArcadeBar.render({
      badge: '⚡ 极速风暴 · ' + this.score + ' 分',
      showTimer: true,
      pct: this.timeLeft / this.maxTime,
      meta: this.timeLeft.toFixed(1) + 's',
      promptHtml: esc(this.q.promptText),
      opts: this.q.opts,
      onPick: idx => this.hit(idx),
      onExit: () => { this.stop(true); Game.toTitle(); }
    });
  },

  hit(idx) {
    if (!this.active || this.busy || !this.q) return;
    const al = World.reviewAltar, o = al.options[idx], q = this.q;
    if (!o || o.state !== 'idle') return;
    if (o.text === q.ans) {
      al.markOk(idx); ArcadeBar.mark(idx, true);
      this.right++; this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      Game.setCombo(this.streak);
      const pts = Math.round(100 * (1 + Math.min(this.streak, 12) * .25));
      this.score += pts;
      SRS.grade(q.id, true);
      Vocab.markSolved(q.id, 3, 5);
      Audio.play('sparkle', this.streak);
      const mp = o.mesh.position;
      Particles.burst(mp.x, mp.y + .9, mp.z, 20, { colors: [0x4be37a, 0xffd93d, 0x35d6f0], speed: 4.5, up: 3.2 });
      if (this.streak % 3 === 0) {
        this.timeLeft = Math.min(this.maxTime, this.timeLeft + 3);
        HUD.toast('🔥 ' + this.streak + ' 连击！时间 +3.0 秒 · +' + pts + ' 分', 1600);
        cheerNpcs(al.pos, 20);
      }
      // 每答对 5 题奖励一颗未收集的珍珠
      if (this.right % 5 === 0) {
        const freeIdx = World.pearls.findIndex((g, pi) => !Store.d.progress.pearls[pi]);
        if (freeIdx >= 0) Game.gotPearl(freeIdx);
      }
      this.busy = true;
      after(.32, () => { this.busy = false; if (this.active) this.nextQ(); });
    } else {
      al.markWrong(idx); ArcadeBar.mark(idx, false);
      Audio.play('wrong');
      this.wrong++; this.streak = 0; Game.setCombo(0);
      this.timeLeft = Math.max(0, this.timeLeft - 2.0);
      SRS.grade(q.id, false);
      HUD.toast('✗ 答错 -2.0s · ' + WORDS[q.id].word + '：' + WORDS[q.id].cn, 1900);
      const mp = o.mesh.position;
      Particles.burst(mp.x, mp.y + .9, mp.z, 12, { colors: [0xff5a5f, 0xffffff], speed: 3, up: 2 });
    }
  },

  update(dt) {
    if (!this.active) return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.finish();
      return;
    }
    const e = UI.el;
    const pctW = clamp((this.timeLeft / this.maxTime) * 100, 0, 100);
    e.arcTimerBar.style.width = pctW.toFixed(1) + '%';
    e.arcTimerBar.classList.toggle('warn', pctW < 35 && pctW >= 16);
    e.arcTimerBar.classList.toggle('crit', pctW < 16);
    e.arcMeta.textContent = this.timeLeft.toFixed(1) + 's';
  },

  finish() {
    const b = Vocab.curBook(), bs = Store.bookState(b.id), al = World.reviewAltar;
    this.active = false;
    al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    ArcadeBar.hide();
    const isRecord = this.score > (bs.highStorm || 0);
    if (isRecord) bs.highStorm = this.score;
    if (this.score > (Store.d.stats.stormBest || 0)) Store.d.stats.stormBest = this.score;
    if (this.score >= 1200) Game.unlock('stormHero');
    Store.save();
    HUD.setStats(true);
    const fromTitle = this.fromTitle;
    Game.summary({
      title: '⚡ 极速风暴结算' + (isRecord ? ' · 新纪录！' : ''),
      body: '<div class="big">' + this.score + ' 分</div>'
        + '<div class="rowx"><span>📚 词库：' + esc(b.name) + '</span><span>✓ 答对 ' + this.right + ' 词</span><span>🔥 最高连击 ×' + this.bestStreak + '</span><span>🏆 本库纪录 ' + bs.highStorm + ' 分</span></div>',
      btns: [
        { t: '⚡ 再战一局', cls: 'primary', fn: () => { Game.closeSummary(); Game.launchMode('storm', fromTitle); } },
        { t: '⌨️ 转战拼写铸造', fn: () => { Game.closeSummary(); Game.launchMode('spell', fromTitle); } },
        { t: fromTitle ? '返回主标题' : '回到海港闯关', fn: () => { Game.closeSummary(); if (fromTitle) Game.toTitle(); else Game.start(); } }
      ]
    });
  },

  stop(silent) {
    if (!this.active) return;
    this.active = false;
    const al = World.reviewAltar;
    al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    ArcadeBar.hide();
    if (!silent) HUD.setWord(Game.cur, Game.solved);
  }
};

/* =====================================================================
 * 玩法三：⌨️ 拼写铸造 (听音看义键盘默写 & 3D 黄金字母方块铸词)
 * ===================================================================== */
const SpellMode = {
  active: false, list: [], idx: 0, pos: 0, errors: 0, wordErrs: 0, perfectCount: 0,
  busy: false, fromTitle: false, group3d: null, cubes: [], bank: [],

  _ensureGroup() {
    if (!this.group3d) {
      this.group3d = new THREE.Group();
      World.scene.add(this.group3d);
    }
  },

  _clearCubes() {
    if (!this.group3d) return;
    while (this.group3d.children.length) {
      const m = this.group3d.children[0];
      this.group3d.remove(m);
      if (m.geometry) m.geometry.dispose();
      if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); }
    }
    this.cubes = [];
  },

  start(fromTitle) {
    this._ensureGroup();
    this.active = true; this.fromTitle = !!fromTitle;
    this.idx = 0; this.errors = 0; this.perfectCount = 0; this.busy = false;
    Player.noAutoLock = true; Input.exitLock();
    UI.show('touch', false);
    const rnd = makeRng((Date.now() ^ 0x27d4eb2d) >>> 0);
    const b = Vocab.curBook();
    // 优先抽取当前章节 8 词 + 2 个错题/词库词组成 10 词铸造工坊
    const chap = Vocab.getChapterIds(b.id);
    const pool = shuffle(b.ids.filter(id => chap.indexOf(id) < 0), rnd);
    this.list = chap.concat(pool).slice(0, Math.min(10, b.ids.length));
    World.reviewAltar.clearOptions();
    World.reviewAltar.state = 'armed';
    Audio.setMood(3);
    this._bindButtons();
    HUD.banner('⌨️ 拼写铸造', esc(b.name) + ' · 键盘敲击铸造 3D 单词', 2200);
    this.loadWord();
  },

  _bindButtons() {
    const e = UI.el;
    e.spSpeak.onclick = () => { const w = this.curWord(); if (w) Audio.speak(w.word); };
    e.spHint.onclick = () => this.giveHint();
    e.spSkip.onclick = () => this.skipWord();
    e.spExit.onclick = () => { this.stop(true); Game.toTitle(); };
  },

  curWord() { return WORDS[this.list[this.idx]] || null; },

  loadWord() {
    this._clearCubes();
    const w = this.curWord(), al = World.reviewAltar, b = Vocab.curBook();
    if (!w) { this.finish(); return; }
    this.pos = 0; this.wordErrs = 0; this.busy = false;
    const chars = w.word.split('');
    const n = chars.length;
    const step = Math.min(.92, 8.2 / Math.max(4, n));
    const size = Math.min(.78, step * .86);
    const ax = al.pos.x, ay = al.pos.y + 2.35, az = al.pos.z + .55;

    for (let i = 0; i < n; i++) {
      const cube = makeBlock('_', 'slot', { color: COL.cyan, sub: String(i + 1), size });
      const x = ax + (i - (n - 1) / 2) * step;
      cube.position.set(x, ay, az);
      cube.userData.baseY = ay;
      this.group3d.add(cube);
      this.cubes.push(cube);
    }

    const cloze = Vocab.maskWordInSentence(w.en, w.word) || w.cn2;
    al.setHolo({
      icon: '⌨️',
      head: b.short + ' · 拼写铸造 ' + (this.idx + 1) + ' / ' + this.list.length,
      title: [{ t: w.pos + ' ' + w.cn, c: '#ffffff' }],
      sub: w.ipa + '　' + cloze,
      foot: '直接敲击键盘字母拼写 · 按 Tab 重播朗读'
    });
    HUD.setWordMode('⌨️', '<span class="c-root">拼写铸造</span>', (this.idx + 1) + ' / ' + this.list.length, esc(b.name) + ' · <span class="tag">' + esc(w.pos + ' ' + w.cn) + '</span>');

    // 生成供触屏/鼠标点击的打乱字母池
    const rnd = makeRng((hashStr(w.word) ^ Date.now()) >>> 0);
    this.bank = shuffle(chars.map((ch, ci) => ({ ch: ch.toLowerCase(), id: ci, used: false })), rnd);

    UI.show('spellHud', true);
    UI.el.spFeedback.classList.add('hidden');
    this._renderDom(false);
    Audio.speak(w.word);
  },

  _renderDom(errFlash) {
    const e = UI.el, w = this.curWord();
    if (!w) return;
    e.spProgress.textContent = '⌨️ 拼写铸造 · ' + (this.idx + 1) + ' / ' + this.list.length;
    e.spMean.textContent = w.pos + ' ' + w.cn;
    e.spIpa.textContent = w.ipa + (w.exactSplit ? ' · 词构提示：' + w.parts.length + ' 段词素' : '');
    e.spCloze.textContent = Vocab.maskWordInSentence(w.en, w.word) || w.brk;

    const chars = w.word.split('');
    const showGhost = this.wordErrs >= 2;
    e.spSlots.innerHTML = chars.map((ch, i) => {
      if (i < this.pos) return '<div class="sp-slot done">' + esc(ch) + '</div>';
      if (i === this.pos) {
        const cls = 'sp-slot cur' + (errFlash ? ' err' : '') + (showGhost ? ' ghost' : '');
        return '<div class="' + cls + '">' + (showGhost ? esc(ch) : '_') + '</div>';
      }
      return '<div class="sp-slot"></div>';
    }).join('');

    e.spBank.innerHTML = '';
    this.bank.forEach(item => {
      const btn = h('button', 'sp-key' + (item.used ? ' used' : ''), esc(item.ch));
      btn.disabled = item.used;
      btn.onclick = () => this._inputChar(item.ch, item);
      e.spBank.appendChild(btn);
    });
  },

  onKey(e) {
    if (!this.active || this.busy) return;
    if (e.code === 'Escape') { Game.pause(); return; }
    if (e.code === 'Tab') { const w = this.curWord(); if (w) Audio.speak(w.word); return; }
    if (e.key && /^[a-zA-Z]$/.test(e.key)) {
      this._inputChar(e.key.toLowerCase(), null);
    }
  },

  _inputChar(ch, clickedItem) {
    if (!this.active || this.busy) return;
    const w = this.curWord();
    if (!w) return;
    const target = w.word[this.pos].toLowerCase();
    if (ch === target) {
      if (clickedItem) clickedItem.used = true;
      else {
        const bItem = this.bank.find(x => !x.used && x.ch === ch);
        if (bItem) bItem.used = true;
      }
      const cube = this.cubes[this.pos];
      if (cube) {
        cube.userData.setFace(w.word[this.pos], '#4a2f00', String(this.pos + 1), 'root');
        const y0 = cube.userData.baseY;
        Tweens.add({ dur: .28, ease: Ease.outBack, update: k => { cube.position.y = y0 + Math.sin(k * PI) * .42; } });
        Particles.burst(cube.position.x, y0 + .4, cube.position.z, 10, { colors: [0xffd93d, 0xffffff, 0x35d6f0], speed: 2.8, up: 2, size: .11 });
      }
      Audio.play('sparkle', this.pos);
      this.pos++;
      this._renderDom(false);
      UI.el.spFeedback.classList.add('hidden');
      if (this.pos >= w.word.length) this._onWordComplete(false);
    } else {
      this.errors++; this.wordErrs++;
      Audio.play('wrong');
      const cube = this.cubes[this.pos];
      if (cube) {
        cube.userData.setFace('?', COL.bad, '重试');
        if (this.wordErrs >= 2) after(.35, () => { if (this.active && cube && this.pos < w.word.length) cube.userData.setFace(w.word[this.pos], '#ffe08a', '提示'); });
      }
      this._renderDom(true);
      UI.el.spFeedback.classList.remove('hidden');
      UI.el.spFeedback.textContent = this.wordErrs >= 2 ? ('提示字母：' + w.word[this.pos].toLowerCase()) : '字母不匹配，再试一次';
    }
  },

  giveHint() {
    if (!this.active || this.busy) return;
    const w = this.curWord();
    if (!w || this.pos >= w.word.length) return;
    this.wordErrs = Math.max(this.wordErrs, 2);
    Audio.play('hint');
    this._inputChar(w.word[this.pos].toLowerCase(), null);
  },

  skipWord() {
    if (!this.active || this.busy) return;
    const w = this.curWord();
    if (!w) return;
    Vocab.recordMistake(w.id);
    this.wordErrs += 3;
    for (let i = this.pos; i < w.word.length; i++) {
      if (this.cubes[i]) this.cubes[i].userData.setFace(w.word[i], '#4a2f00', String(i + 1), 'root');
    }
    this.pos = w.word.length;
    this._renderDom(false);
    this._onWordComplete(true);
  },

  _onWordComplete(skipped) {
    this.busy = true;
    const w = this.curWord(), al = World.reviewAltar;
    const clean = !skipped && this.wordErrs === 0;
    if (clean) { this.perfectCount++; Game.setCombo(Store.d.combo + 1); }
    else { Game.setCombo(0); if (this.wordErrs >= 2) Vocab.recordMistake(w.id); }
    SRS.grade(w.id, !skipped && this.wordErrs <= 1);
    Vocab.markSolved(w.id, clean ? 3 : 2, 12);
    Audio.play('correct'); Audio.speak(w.word);
    al.setHolo({
      icon: '✅', theme: 'done',
      head: w.word + '  ' + w.ipa,
      title: w.parts.map(p => ({ t: p[0], c: COL[p[1]] || '#fff' })),
      sub: w.pos + ' ' + w.cn + ' · ' + w.brk,
      foot: w.en
    });
    UI.el.spFeedback.classList.remove('hidden');
    UI.el.spFeedback.textContent = '✓ ' + w.word + ' · ' + w.cn;
    cheerNpcs(al.pos, 18);
    after(1.35, () => {
      if (!this.active) return;
      this.idx++;
      if (this.idx >= this.list.length) this.finish();
      else this.loadWord();
    });
  },

  update(dt, t) {
    if (!this.active) return;
    for (let i = 0; i < this.cubes.length; i++) {
      const c = this.cubes[i];
      if (i >= this.pos) c.position.y = c.userData.baseY + Math.sin(t * 2.5 + i * .6) * .05;
    }
  },

  finish() {
    const b = Vocab.curBook(), bs = Store.bookState(b.id), al = World.reviewAltar;
    this.active = false;
    this._clearCubes();
    UI.show('spellHud', false);
    al.state = 'idle'; al.setHolo(REV_IDLE);
    Store.d.stats.spellDone = (Store.d.stats.spellDone || 0) + 1;
    bs.bestSpell = Math.max(bs.bestSpell || 0, this.perfectCount);
    Game.unlock('forger');
    Store.save();
    HUD.setStats(true);
    const rows = this.list.map(id => {
      const w = WORDS[id];
      return '<div>' + wordHTML(w.parts) + ' <small>' + esc(w.ipa + ' ' + w.pos + ' ' + w.cn) + '</small></div>';
    }).join('');
    const fromTitle = this.fromTitle;
    Game.summary({
      title: '⌨️ 拼写铸造完成',
      body: '<div class="big">零失误一次铸成 ' + this.perfectCount + ' / ' + this.list.length + ' 词</div>'
        + '<div class="rowx"><span>📚 词库：' + esc(b.name) + '</span><span>⌨️ 累计纠错 ' + this.errors + ' 次</span></div>' + rows,
      btns: [
        { t: '⌨️ 铸造下一组', cls: 'primary', fn: () => { Game.closeSummary(); Game.nextChapter(); } },
        { t: '🎧 转战声呐听辨', fn: () => { Game.closeSummary(); Game.launchMode('sonar', fromTitle); } },
        { t: fromTitle ? '返回主标题' : '回到海港闯关', fn: () => { Game.closeSummary(); if (fromTitle) Game.toTitle(); else Game.start(); } }
      ]
    });
  },

  stop(silent) {
    if (!this.active) return;
    this.active = false;
    this._clearCubes();
    UI.show('spellHud', false);
    World.reviewAltar.state = 'idle';
    World.reviewAltar.setHolo(REV_IDLE);
    if (!silent) HUD.setWord(Game.cur, Game.solved);
  }
};

/* =====================================================================
 * 玩法四：🎧 声呐听辨 (盲听辨义与近形词猎手)
 * ===================================================================== */
const SonarMode = {
  active: false, qs: [], i: 0, right: 0, wrong: 0, busy: false, fromTitle: false, results: {},

  start(fromTitle) {
    this.active = true; this.fromTitle = !!fromTitle;
    this.i = 0; this.right = 0; this.wrong = 0; this.busy = false; this.results = {};
    const rnd = makeRng((Date.now() ^ 0x85ebca6b) >>> 0);
    const b = Vocab.curBook();
    const pool = b.ids.length >= 6 ? b.ids : PORT_WORD_IDS;
    const chap = Vocab.getChapterIds(b.id);
    const ids = chap.concat(shuffle(pool.filter(x => chap.indexOf(x) < 0), rnd)).slice(0, Math.min(10, pool.length));
    const hasSpeech = ('speechSynthesis' in window);

    this.qs = ids.map((id, k) => {
      const w = WORDS[id];
      const sim = Vocab.similarWords(id, pool, 4, rnd);
      if (k % 2 === 0) {
        // 盲听选义
        const meanDist = shuffle(pool.filter(x => x !== id && WORDS[x] && WORDS[x].cn !== w.cn), rnd).slice(0, 3);
        const opts = shuffle([w.cn].concat(meanDist.map(x => WORDS[x].cn)), rnd);
        return {
          id, mode: 'mean', ans: w.cn, opts,
          holoTitle: hasSpeech ? '🔊 声呐脉冲已接收' : ('音标解码 ' + w.ipa),
          sub: hasSpeech ? '听发音选出正确的中文释义（按 R 常速 / 按 G 慢速朗读）' : '当前环境无语音引擎，已自动切换为音标辨义模式'
        };
      }
      // 盲听辨近形词
      const distIds = (sim.length >= 3 ? sim : shuffle(pool.filter(x => x !== id), rnd)).slice(0, 3);
      const opts = shuffle([w.word].concat(distIds.map(x => WORDS[x].word)), rnd);
      return {
        id, mode: 'form', ans: w.word, opts,
        holoTitle: hasSpeech ? '🔊 盲听近形辨词' : ('释义 + 音标：' + w.ipa + ' ' + w.cn),
        sub: hasSpeech ? '听发音，在 4 个近形混淆词中击打你听到的单词' : ('选出音标为 ' + w.ipa + '（' + w.cn + '）的单词')
      };
    });

    Audio.setMood(1);
    World.reviewAltar.state = 'armed';
    HUD.banner('🎧 声呐听辨', esc(b.name) + ' · ' + this.qs.length + ' 轮听力猎词', 2200);
    this.show();
  },

  replay(slow) {
    if (!this.active || !this.qs[this.i]) return;
    const w = WORDS[this.qs[this.i].id];
    if (w) Audio.speak(w.word, slow ? .58 : .88);
  },

  show() {
    const q = this.qs[this.i], al = World.reviewAltar, b = Vocab.curBook();
    al.setOptions(q.opts.map(t => ({ t, kind: 'word', color: COL.cyan, sub: q.mode === 'mean' ? '释义' : '近形词' })));
    al.setHolo({
      icon: '🎧',
      head: b.short + ' · 声呐听辨 ' + (this.i + 1) + ' / ' + this.qs.length,
      title: [{ t: q.holoTitle, c: COL.cyan }],
      sub: q.sub,
      chips: [{ t: '🔊 R 重播' }, { t: '🐢 G 慢速 0.6x' }]
    });
    HUD.setWordMode('🎧', '<span class="c-pre">声呐听辨</span>', (this.i + 1) + ' / ' + this.qs.length, esc(b.name) + ' · <span class="tag">按 R 重播 / G 慢速</span>');
    ArcadeBar.render({
      badge: '🎧 声呐听辨 · ' + (this.i + 1) + '/' + this.qs.length,
      showTimer: false,
      meta: '✓ ' + this.right,
      promptHtml: esc(q.holoTitle),
      opts: q.opts,
      onReplay: () => this.replay(false),
      onSlow: () => this.replay(true),
      onPick: idx => this.hit(idx),
      onExit: () => { this.stop(true); Game.toTitle(); }
    });
    this.replay(false);
  },

  hit(idx) {
    if (!this.active || this.busy) return;
    const al = World.reviewAltar, o = al.options[idx], q = this.qs[this.i], w = WORDS[q.id];
    if (!o || o.state !== 'idle') return;
    if (o.text === q.ans) {
      al.markOk(idx); ArcadeBar.mark(idx, true);
      Audio.play('correct');
      if (this.results[q.id] !== false) { this.right++; this.results[q.id] = true; SRS.grade(q.id, true); Vocab.markSolved(q.id, 3, 8); Game.setCombo(Store.d.combo + 1); }
      al.setHolo({
        icon: '✅', theme: 'done',
        head: w.word + '  ' + w.ipa,
        title: w.parts.map(p => ({ t: p[0], c: COL[p[1]] || '#fff' })),
        sub: w.pos + ' ' + w.cn + ' · ' + w.brk,
        foot: w.en
      });
      const mp = o.mesh.position;
      Particles.burst(mp.x, mp.y + .9, mp.z, 24, { colors: [0x35d6f0, 0x4be37a, 0xffffff], speed: 4.2, up: 3 });
      Audio.speak(w.word);
      this.busy = true;
      after(1.15, () => { this.busy = false; this.i++; if (this.i >= this.qs.length) this.finish(); else this.show(); });
    } else {
      al.markWrong(idx); ArcadeBar.mark(idx, false);
      Audio.play('wrong');
      this.wrong++; this.results[q.id] = false; Game.setCombo(0);
      SRS.grade(q.id, false);
      this.replay(true);
      al.setHolo({
        icon: '💡', theme: 'hint',
        head: '声呐校准提示 · 慢速重播中',
        lines: ['音标线索：' + w.ipa + '（首字母 ' + w.word[0] + '，共 ' + w.word.length + ' 字母）', '语境翻译：' + w.cn2],
        chips: [{ t: '请继续选择其余方块' }]
      });
    }
  },

  finish() {
    const b = Vocab.curBook(), bs = Store.bookState(b.id), al = World.reviewAltar;
    this.active = false;
    al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    ArcadeBar.hide();
    Store.d.stats.sonarDone = (Store.d.stats.sonarDone || 0) + 1;
    bs.bestSonar = Math.max(bs.bestSonar || 0, this.right);
    Game.unlock('sonarEar');
    Store.save();
    HUD.setStats(true);
    const rows = this.qs.map(q => {
      const w = WORDS[q.id], ok = this.results[q.id] !== false;
      return '<div>' + wordHTML(w.parts) + ' <small>' + esc(w.ipa + ' ' + w.cn) + '</small> ' + (ok ? '<span style="color:#7dffb0">✓ 一听即准</span>' : '<span style="color:#ff8a8d">✗ 已入错题本</span>') + '</div>';
    }).join('');
    const fromTitle = this.fromTitle;
    Game.summary({
      title: '🎧 声呐听辨完成',
      body: '<div class="big">一次听准 ' + this.right + ' / ' + this.qs.length + ' 词</div>' + rows,
      btns: [
        { t: '🎧 再练一轮听力', cls: 'primary', fn: () => { Game.closeSummary(); Game.launchMode('sonar', fromTitle); } },
        { t: '🌊 进入潮汐复习', fn: () => { Game.closeSummary(); Game.launchMode('review', fromTitle); } },
        { t: fromTitle ? '返回主标题' : '回到海港闯关', fn: () => { Game.closeSummary(); if (fromTitle) Game.toTitle(); else Game.start(); } }
      ]
    });
  },

  stop(silent) {
    if (!this.active) return;
    this.active = false;
    const al = World.reviewAltar;
    al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    ArcadeBar.hide();
    if (!silent) HUD.setWord(Game.cur, Game.solved);
  }
};

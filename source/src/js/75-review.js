/* =====================================================================
 * 75-review.js  ·  潮汐复习（间隔重复 SRS + 自动错题本攻坚 + 全词库即开即练）
 * ===================================================================== */
const SRS = {
  IV: [1, 60, 24 * 60, 3 * 24 * 60, 7 * 24 * 60, 14 * 24 * 60, 30 * 24 * 60],
  get(id) { const s = Store.d.srs; return s[id] || (s[id] = { lv: 0, due: 0, right: 0, wrong: 0, seen: 0 }); },
  touch(id) { const r = this.get(id); if (!r.seen) { r.seen = Date.now(); r.due = Date.now() + 60000; } },
  grade(id, ok) {
    const r = this.get(id);
    if (!r.seen) r.seen = Date.now();
    if (ok) {
      r.lv = Math.min(this.IV.length - 1, r.lv + 1);
      r.right++;
      if (Store.d.mistakes[id]) {
        Store.d.mistakes[id].count = Math.max(0, Store.d.mistakes[id].count - 1);
        if (Store.d.mistakes[id].count <= 0) delete Store.d.mistakes[id];
      }
    } else {
      r.lv = 0; r.wrong++;
      Vocab.recordMistake(id);
    }
    r.due = Date.now() + this.IV[r.lv] * 60000;
  },
  dueList(n) {
    const now = Date.now();
    const b = Vocab.curBook();
    const pool = b.ids.filter(id => WORDS[id]);
    const mistakes = pool.filter(id => Store.d.mistakes[id] && Store.d.mistakes[id].count > 0)
      .sort((a, b2) => Store.d.mistakes[b2].count - Store.d.mistakes[a].count);
    const learned = pool.filter(id => (Vocab.isSolved(id) || (Store.d.srs[id] && Store.d.srs[id].seen)) && mistakes.indexOf(id) < 0);
    const due = learned.filter(id => this.get(id).due <= now).sort((a, b2) => this.get(a).due - this.get(b2).due);
    const rest = learned.filter(id => this.get(id).due > now).sort((a, b2) => (this.get(a).lv - this.get(b2).lv) || (this.get(a).due - this.get(b2).due));
    let out = mistakes.concat(due, rest);
    if (out.length < n) {
      // 若已学词不足，自动从当前章节与词库补足新词热身，零门槛随时可复习
      const chap = Vocab.getChapterIds(b.id);
      chap.concat(pool).forEach(id => { if (out.length < n && out.indexOf(id) < 0) out.push(id); });
    }
    return out.slice(0, n);
  },
  nextText(id) {
    const m = this.IV[this.get(id).lv];
    return m < 60 ? m + ' 分钟后' : m < 1440 ? Math.round(m / 60) + ' 小时后' : Math.round(m / 1440) + ' 天后';
  }
};

function makeQuestion(id, rnd, kind) {
  const w = WORDS[id];
  const pool = Vocab.poolIds.length >= 6 ? Vocab.poolIds : WORD_IDS;
  const sim = Vocab.similarWords(id, pool, 5, rnd);
  const others = sim.length >= 3 ? sim : shuffle(pool.filter(x => x !== id), rnd);

  // 若要求词缀题但该单词无精确词缀拆分，则自动转为语境挖空题
  if (kind === 'affix') {
    const nonRoot = (w.parts || []).filter(p => p[1] !== 'root');
    if (w.exactSplit && nonRoot.length >= 1) {
      const targetPart = nonRoot[Math.floor(rnd() * nonRoot.length) % nonRoot.length];
      const slotKind = targetPart[1], ans = targetPart[0];
      let pList = Object.keys(AFFIX).filter(k => AFFIX[k].kind === slotKind && k.toLowerCase() !== ans.toLowerCase());
      pList = shuffle(pList, rnd);
      const cc = slotKind === 'pre' ? COL.pre : COL.suf;
      const title = w.parts.map(p => p === targetPart ? { t: ' ___ ', c: cc } : { t: p[0], c: COL[p[1]] || '#fff' });
      return { id, kind: 'affix', title, promptText: w.parts.map(p => p === targetPart ? '___' : p[0]).join(' + ') + ' → ' + w.cn, sub: '选出正确的' + KIND_CN[slotKind] + '，拼出「' + w.cn + '」', opts: shuffle([ans].concat(pList.slice(0, 3)), rnd), ans, explain: w.brk, speak: '' };
    }
    const cloze = Vocab.maskWordInSentence(w.en, w.word);
    if (cloze) {
      return { id, kind: 'word', title: [{ t: cloze, c: '#ffe69b' }], promptText: cloze + '（' + w.cn + '）', sub: '语境填空：' + w.pos + ' ' + w.cn, opts: shuffle([w.word].concat(others.slice(0, 3).map(x => WORDS[x].word)), rnd), ans: w.word, explain: w.brk, speak: '' };
    }
    kind = 'word';
  }
  if (kind === 'word') {
    return { id, kind: 'word', title: [{ t: w.pos + ' ' + w.cn, c: '#ffffff' }], promptText: w.pos + ' ' + w.cn, sub: '在近形干扰词中选出对应的英文单词', opts: shuffle([w.word].concat(others.slice(0, 3).map(x => WORDS[x].word)), rnd), ans: w.word, explain: w.brk, speak: '' };
  }
  if (kind === 'mean') {
    const meanOthers = shuffle(pool.filter(x => x !== id && WORDS[x] && WORDS[x].cn !== w.cn), rnd).slice(0, 3);
    return { id, kind: 'mean', title: [{ t: w.word, c: '#ffffff' }, { t: ' ' + w.ipa, c: '#9fe8ff' }], promptText: w.word + ' ' + w.ipa, sub: '这个单词是什么意思？', opts: shuffle([w.cn].concat(meanOthers.map(x => WORDS[x].cn)), rnd), ans: w.cn, explain: w.brk, speak: w.word };
  }
  return { id, kind: 'audio', title: [{ t: '🔊 听音辨词', c: COL.cyan }], promptText: '🔊 听发音选出你听到的单词（按 R 重播）', sub: '听朗读，在近形词中选出正确的单词（按 R 重播）', opts: shuffle([w.word].concat(others.slice(0, 3).map(x => WORDS[x].word)), rnd), ans: w.word, explain: w.brk, speak: w.word };
}

function reviewOpt(t, q) {
  if (q.kind === 'affix') { const a = AFFIX[t.toLowerCase()], k = a ? a.kind : 'pre'; return { t, kind: k, color: COL[k] || COL.word, sub: KIND_CN[k] }; }
  if (q.kind === 'mean') return { t, kind: 'word', color: COL.word, sub: '释义' };
  const wObj = WORDS[t.toLowerCase()];
  return { t, kind: 'word', color: COL.word, sub: q.kind === 'audio' ? '🔊' : (wObj ? wObj.pos : '') };
}

/* 街机/听力/复习共用底部快捷交互栏渲染器 */
const ArcadeBar = {
  render(cfg) {
    const e = UI.el;
    UI.show('arcadeHud', true);
    e.arcBadge.textContent = cfg.badge || '';
    UI.show('arcTimerWrap', !!cfg.showTimer);
    if (cfg.showTimer) {
      const pctW = clamp((cfg.pct || 0) * 100, 0, 100);
      e.arcTimerBar.style.width = pctW.toFixed(1) + '%';
      e.arcTimerBar.classList.toggle('warn', pctW < 35 && pctW >= 16);
      e.arcTimerBar.classList.toggle('crit', pctW < 16);
    }
    e.arcMeta.textContent = cfg.meta || '';
    UI.show('arcReplay', !!cfg.onReplay);
    UI.show('arcSlow', !!cfg.onSlow);
    e.arcReplay.onclick = cfg.onReplay || null;
    e.arcSlow.onclick = cfg.onSlow || null;
    e.arcExit.onclick = cfg.onExit || (() => Game.toTitle());
    e.arcPrompt.innerHTML = cfg.promptHtml || '';
    e.arcOpts.innerHTML = '';
    (cfg.opts || []).forEach((optText, idx) => {
      const btn = h('button', 'arc-opt', '<span class="k">' + (idx + 1) + '</span><span class="t">' + esc(optText) + '</span>');
      btn.onclick = () => { if (cfg.onPick) cfg.onPick(idx); };
      e.arcOpts.appendChild(btn);
    });
  },
  mark(idx, ok) {
    const btns = UI.el.arcOpts.querySelectorAll('.arc-opt');
    if (btns[idx]) {
      btns[idx].classList.add(ok ? 'ok' : 'bad');
      if (!ok) btns[idx].disabled = true;
    }
  },
  hide() { UI.show('arcadeHud', false); }
};

const REV_IDLE = { icon: '🌊', head: '港口多维挑战台', title: [{ t: '温故知新', c: '#7fe6ff' }], sub: '间隔重复 + 错题本 · 按 E 开始或按 V 切换五大玩法', chips: [{ t: '靠近后按 E 开始' }] };

const Review = {
  active: false, qs: [], i: 0, right: 0, wrong: 0, busy: false, fromTitle: false, results: {},
  start(fromTitle) {
    if (this.active) return;
    const ids = SRS.dueList(8);
    if (!ids.length) { HUD.toast('当前词库暂无可用单词'); return; }
    const rnd = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
    const kinds = ['affix', 'word', 'mean', 'audio'], k0 = Store.d.progress.reviewDone || 0;
    this.qs = ids.map((id, k) => makeQuestion(id, rnd, kinds[(k + k0) % kinds.length]));
    this.i = 0; this.right = 0; this.wrong = 0; this.busy = false; this.fromTitle = !!fromTitle; this.results = {}; this.active = true;
    Player.noAutoLock = true; Input.exitLock();
    World.reviewAltar.state = 'armed';
    HUD.setWordReview(1, this.qs.length);
    this.show();
    const mCount = ids.filter(id => Store.d.mistakes[id]).length;
    HUD.banner('潮汐复习', this.qs.length + ' 题 · ' + (mCount ? ('含 ' + mCount + ' 道错题攻坚') : 'SRS 间隔强化'), 2200);
  },
  show() {
    const q = this.qs[this.i], al = World.reviewAltar, b = Vocab.curBook();
    al.setOptions(q.opts.map(t => reviewOpt(t, q)));
    al.setHolo({ icon: '🌊', head: b.short + ' · 潮汐复习 ' + (this.i + 1) + ' / ' + this.qs.length, title: q.title, sub: q.sub, chips: [{ t: '击打 3D 方块或按 1-4' }] });
    HUD.setWordReview(this.i + 1, this.qs.length);
    ArcadeBar.render({
      badge: '🌊 潮汐复习 · ' + (this.i + 1) + '/' + this.qs.length,
      showTimer: false,
      meta: '✓ ' + this.right,
      promptHtml: esc(q.promptText),
      opts: q.opts,
      onReplay: q.speak ? (() => Audio.speak(q.speak)) : null,
      onPick: idx => this.hit(idx),
      onExit: () => { this.cancel(true); Game.toTitle(); }
    });
    if (q.speak) Audio.speak(q.speak);
  },
  hit(idx) {
    if (this.busy || !this.active) return;
    const al = World.reviewAltar, o = al.options[idx], q = this.qs[this.i];
    if (!o || o.state !== 'idle') return;
    if (o.text === q.ans) {
      al.markOk(idx); ArcadeBar.mark(idx, true);
      Audio.play('correct'); this.right++;
      if (this.results[q.id] !== false) { SRS.grade(q.id, true); this.results[q.id] = true; Vocab.markSolved(q.id, 2, 10); }
      const mp = o.mesh.position;
      Particles.burst(mp.x, mp.y + .8, mp.z, 22, { colors: [0x4be37a, 0xffffff, 0xffd93d], speed: 4, up: 3 });
      Audio.speak(WORDS[q.id].word);
      this.busy = true;
      after(.95, () => { this.busy = false; this.i++; if (this.i >= this.qs.length) this.finish(); else this.show(); });
    } else {
      al.markWrong(idx); ArcadeBar.mark(idx, false);
      Audio.play('wrong'); this.wrong++; SRS.grade(q.id, false); this.results[q.id] = false;
      al.setHolo({ icon: '💡', head: '再想一想', theme: 'hint', lines: [q.explain], chips: [{ t: '继续选择其余选项' }] });
    }
  },
  finish() {
    const D = Store.d, al = World.reviewAltar;
    this.active = false; al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    ArcadeBar.hide();
    D.progress.reviewDone++; D.stats.reviews++; D.stats.reviewRight += this.right;
    Game.unlock('review'); if (this.wrong === 0) Game.unlock('reviewPerfect');
    HUD.setProgress(Game.cur); HUD.setStats(true);
    Store.save();
    const rows = this.qs.map(q => {
      const w = WORDS[q.id], ok = this.results[q.id] !== false;
      return '<div>' + wordHTML(w.parts) + ' <small>' + esc(w.pos + ' ' + w.cn) + '</small> ' + (ok ? '<span style="color:#7dffb0">✓ 下次 ' + SRS.nextText(q.id) + '</span>' : '<span style="color:#ff8a8d">✗ 已加入错题本</span>') + '</div>';
    }).join('');
    const fromTitle = this.fromTitle;
    Game.summary({
      title: '🌊 潮汐复习完成',
      body: '<div class="big">首轮答对 ' + Object.values(this.results).filter(Boolean).length + ' / ' + this.qs.length + ' 题</div>' + rows,
      btns: [
        { t: '再来一轮复习', cls: 'primary', fn: () => { Game.closeSummary(); Game.launchMode('review', fromTitle); } },
        { t: fromTitle ? '返回主标题' : '继续海港闯关', fn: () => { Game.closeSummary(); if (fromTitle) Game.toTitle(); else Game.start(); } }
      ]
    });
  },
  cancel(silent) {
    if (!this.active) return;
    const al = World.reviewAltar;
    this.active = false; al.state = 'idle'; al.clearOptions(); al.setHolo(REV_IDLE);
    ArcadeBar.hide();
    if (!silent) { HUD.say(['复习已结束。按 E 可重新开始，或按 V 切换其他玩法。'], { clear: true }); HUD.setWord(Game.cur, Game.solved); }
  }
};

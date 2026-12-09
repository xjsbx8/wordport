/* =====================================================================
 * 70-game.js  ·  DOM 缓存、HUD、游戏流程（关卡 / 提示 / 连击 / 星级 / 珍珠 / 知识卡 / 终章）
 * ===================================================================== */
const UI = {
  el: {}, screen: null, stack: [],
  ids: ['gl', 'hud', 'wtIcon', 'wtWord', 'wtGloss', 'wtSub', 'objective', 'routeAction', 'objArrow', 'objText', 'objDist', 'statCombo', 'comboNum', 'statStar', 'starNum', 'statPearl', 'pearlNum',
    'progress', 'crosshair', 'prompt', 'subtitle', 'subText', 'toast', 'banner', 'mobileAnswers', 'btnHint', 'btnBook', 'btnPause', 'touch', 'joy', 'tJump', 'tHit',
    'card', 'cardStars', 'cardWord', 'cardIpa', 'cardSpeak', 'cardMean', 'cardBreak', 'cardEx', 'cardExLabel', 'cardEn', 'cardCn', 'cardFamily', 'cardTags', 'cardTip', 'cardFrog', 'cardFrogLine',
    'summary', 'sumTitle', 'sumBody', 'sumBtns', 'sumFrog', 'title', 'btnQuest', 'btnPractice', 'btnContinue', 'btnStart', 'btnReview', 'btnBook2', 'btnAch', 'btnSet', 'titleSave', 'titleFrog', 'titleFrogSay',
    'practiceSetup', 'bookGrid', 'modeGrid', 'countSeg', 'setupSummary', 'practiceBack', 'practiceGo', 'questGo', 'portStory', 'subFrog', 'toastFrog', 'toastText',
    'pause', 'pResume', 'pLevels', 'pBook', 'pAch', 'pSet', 'pTitle', 'levelGrid', 'settings', 'setBody', 'setBack', 'book', 'bookTabs', 'bookBody', 'bookBack',
    'ach', 'achBody', 'achBack', 'resume', 'fade', 'fatal'],
  init() {
    this.ids.forEach(id => { this.el[id] = document.getElementById(id); });
    const e = this.el;
    e.titleFrog.src = FROG_IMG.wave; e.subFrog.src = FROG_IMG.wave; e.toastFrog.src = FROG_IMG.point; e.sumFrog.src = FROG_IMG.laugh; e.cardFrog.src = FROG_IMG.wave;
  },
  show(id, on) { const e = this.el[id]; if (e) e.classList.toggle('hidden', !on); if (id === 'hud') document.body.classList.toggle('in-game', !!on); },
  fade(v, dark) { const f = this.el.fade; if (dark != null) f.style.background = dark ? '#071428' : '#fff'; f.style.opacity = v; },
  open(name) { if (this.screen) this.stack.push(this.screen); this.setScreen(name); },
  back() {
    const prev = this.stack.pop();
    if (prev) this.setScreen(prev);
    else if (this.screen) { this.setScreen(null); Game.toPlay(); }
  },
  closeAll() { this.stack.length = 0; this.setScreen(null); },
  setScreen(name) {
    ['title', 'practiceSetup', 'pause', 'settings', 'book', 'ach'].forEach(s => this.show(s, s === name));
    this.screen = name;
    if (!name) return;
    Player.playing = false; Input.exitLock();
    Audio.play('click');
    if (name === 'settings') this.renderSettings();
    else if (name === 'book') this.renderBook();
    else if (name === 'ach') this.renderAch();
    else if (name === 'pause') this.renderLevels();
    else if (name === 'title') this.renderTitle();
    else if (name === 'practiceSetup') this.renderPracticeSetup();
  }
};

const wordHTML = (parts, q) => parts.map(p => '<span class="c-' + (p[1] === 'root' ? 'root' : p[1] === 'pre' ? 'pre' : p[1] === 'suf' ? 'suf' : 'q') + '">' + esc(p[0]) + '</span>').join('');
const starHTML = n => { let s = ''; for (let i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>'; return s; };

const HUD = {
  subQ: [], subT: 0, subOn: false, toastT: 0, bannerT: 0, objPos: null, objText: '',
  setWord(i, solved) {
    const e = UI.el, L = LEVELS[i], w = WORDS[L.word];
    if (solved) {
      e.wtIcon.textContent = '✓'; e.wtIcon.classList.add('ok');
      e.wtWord.innerHTML = wordHTML(w.parts); e.wtGloss.textContent = w.gloss;
    } else {
      e.wtIcon.textContent = '?'; e.wtIcon.classList.remove('ok');
      const q = L.slots.map(s => ['?', s.kind === 'pre' ? 'pre' : s.kind === 'suf' ? 'suf' : 'q']);
      const parts = []; let k = 0;
      w.parts.forEach(p => { if (p[1] === 'root') parts.push(p); else parts.push(q[k++]); });
      e.wtWord.innerHTML = wordHTML(parts); e.wtGloss.textContent = '待解锁';
    }
    e.wtSub.innerHTML = '第 ' + L.n + ' 关 · ' + esc(L.name);
    // 长单词 / 长释义时缩小字号，避免与顶部目标条重叠
    const est = (e.wtWord.textContent.length * .6 + w.gloss.length * .92 + 1.2) * 70;
    e.wtWord.parentElement.style.fontSize = (4.4 * clamp(Math.max(360, window.innerWidth * .5 - 190) / est, .5, 1)).toFixed(2) + 'em';
  },
  setWordFinale() {
    const e = UI.el;
    e.wtIcon.textContent = '★'; e.wtIcon.classList.add('ok');
    e.wtWord.innerHTML = '<span class="c-root">' + (QUEST_ACTIVE ? esc(BOOKS[QUEST_BOOK].name) : 'port') + '</span>'; e.wtGloss.textContent = QUEST_ACTIVE ? '第 ' + QUEST_VOYAGE + ' 航线 · 八词总览' : '八词通关总览';
    e.wtSub.innerHTML = QUEST_ACTIVE ? '词库剧情 · <span class="tag">航线完成</span>' : '核心词根 · <span class="tag">搬运 · 港口</span>';
    e.wtWord.parentElement.style.fontSize = QUEST_ACTIVE ? '3.0em' : (4.4 * clamp(440 / ((4 * .6 + 6 + 1.3) * 70), .5, 1)).toFixed(2) + 'em';
  },
  setWordReview(i, n) {
    const e = UI.el;
    e.wtIcon.textContent = '🌊'; e.wtIcon.classList.remove('ok');
    e.wtWord.innerHTML = '<span class="c-q">潮汐复习</span>'; e.wtGloss.textContent = i + ' / ' + n;
    e.wtSub.innerHTML = '间隔重复 · <span class="tag">温故知新</span>';
    e.wtWord.parentElement.style.fontSize = '3.4em';
  },
  setProgress(cur, done) {
    const P = Store.d.progress;
    let h = '';
    for (let i = 0; i < 8; i++) {
      const st = P.solved[LEVELS[i].word];
      h += '<div class="pg' + (st ? ' done' : '') + (i === cur ? ' cur' : '') + '">' + (i + 1) + (st ? '<span class="st">' + '★'.repeat(st.stars) + '</span>' : '') + '</div>';
    }
    UI.el.progress.innerHTML = h;
    void done;
  },
  setStats(pop) {
    const D = Store.d, e = UI.el;
    let stars = 0; for (const k in D.progress.solved) stars += D.progress.solved[k].stars;
    const pearls = Object.keys(D.progress.pearls).length;
    e.comboNum.textContent = '×' + D.combo; e.starNum.textContent = stars; e.pearlNum.textContent = pearls + '/' + World.pearls.length;
    e.statCombo.classList.toggle('on', D.combo > 0);
    if (pop) { [e.statCombo, e.statStar, e.statPearl].forEach(x => { x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop'); }); }
  },
  toast(msg, ms) {
    const e = UI.el.toast; UI.el.toastText.textContent = msg; e.classList.add('on'); this.toastT = (ms || 2600) / 1000;
  },
  banner(b1, b2, ms) {
    const e = UI.el.banner; e.innerHTML = '<div class="b1">' + esc(b1) + '</div><div class="b2">' + b2 + '</div>'; e.classList.add('on'); this.bannerT = (ms || 2600) / 1000;
  },
  say(lines, o) {
    o = o || {};
    if (o.clear) { this.subQ.length = 0; this.subOn = false; UI.el.subtitle.classList.remove('on'); this.subT = 0; }
    (Array.isArray(lines) ? lines : [lines]).forEach(t => this.subQ.push({ t, chip: o.chip || '向导', npc: o.chip === 'npc' }));
  },
  clearSub() { this.subQ.length = 0; this.subOn = false; UI.el.subtitle.classList.remove('on'); },
  obj(text, pos) { this.objText = text; this.objPos = pos || null; UI.el.objText.textContent = text; },
  prompt(html) {
    const e = UI.el.prompt;
    if (html) { if (e._h !== html) { e.innerHTML = html; e._h = html; } e.classList.add('on'); }
    else e.classList.remove('on');
    UI.el.crosshair.classList.toggle('hot', !!html);
  },
  update(dt) {
    const e = UI.el;
    // 字幕队列
    if (this.subT > 0) this.subT -= dt;
    if (this.subT <= 0) {
      if (this.subOn) { this.subOn = false; e.subtitle.classList.remove('on'); this.subT = .28; }
      else if (this.subQ.length) {
        const s = this.subQ.shift();
        if (Store.d.settings.sub) {
          e.subText.textContent = s.t;
          const chip = e.subtitle.querySelector('.chip'); chip.textContent = s.chip; chip.classList.toggle('npc', !!s.npc);
          e.subtitle.classList.add('on'); this.subOn = true;
        }
        this.subT = clamp(1.5 + s.t.length * .13, 2.2, 6.5);
      }
    }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) e.toast.classList.remove('on'); }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) e.banner.classList.remove('on'); }
    // 终章后返回港口：常驻下一航线按钮，桌面也可按 N
    const routeOn = Game.state === 'play' && !Practice.active && !Review.active && !Game.cardOpen && Store.d.progress.finale && Game.voyageDone();
    UI.show('routeAction', routeOn); document.body.classList.toggle('route-done', routeOn);
    if (routeOn) e.routeAction.innerHTML = QUEST_ACTIVE ? (IS_TOUCH ? '🚢 开启下一航线 · 8 个新词' : '🚢 开启下一航线 <kbd>N</kbd>') : (IS_TOUCH ? '🧭 选择词库航线 · 开启新八关' : '🧭 选择词库航线 <kbd>N</kbd>');
    // 目标指示
    if (this.objPos) {
      const p = Player.pos, dx = this.objPos.x - p.x, dz = this.objPos.z - p.z;
      const f = -Math.sin(Player.yaw) * dx - Math.cos(Player.yaw) * dz, r = Math.cos(Player.yaw) * dx - Math.sin(Player.yaw) * dz;
      e.objArrow.style.transform = 'rotate(' + (Math.atan2(r, f) * 180 / PI - 90).toFixed(1) + 'deg)';
      const d = Math.round(Math.hypot(dx, dz));
      e.objDist.textContent = d > 2 ? d + ' m' : '';
    } else { e.objArrow.style.transform = 'rotate(-90deg)'; e.objDist.textContent = ''; }
  }
};

/* =====================================================================
 * 游戏主状态
 * ===================================================================== */
const MOOD = [0, 0, 1, 2, 2, 2, 3, 3];
const Game = {
  state: 'boot', cur: 0, L: null, altar: null, armed: false, solved: false, started: false, busy: false, replay: false,
  wrongs: 0, hints: 0, enterT: 0, zoneIn: false, tutIn: false, falling: false, cardOpen: null, sumOpen: null, t: 0, finaleT: 0,
  cp: { x: 0, y: 0, z: 6, yaw: 0 },

  /* ---------- 存档 → 世界状态 ---------- */
  applySave() {
    const P = Store.d.progress;
    if (P.tutorial) World.tut.open(true); else World.tut.reset();
    for (let i = 0; i < 8; i++) {
      const lv = LEVELS[i], al = World.altars[i];
      al.reset();
      if (P.solved[lv.word]) { al.setSolvedInstant(); World.mechs[i].solve(true); if (al.frog) al.frog.setPose(frogPoseFor(WORDS[lv.word])); }
      else if (al.frog) al.frog.setIdle();
    }
    World.pearls.forEach((g, i) => { g.visible = !P.pearls[i]; });
    World.portal.used = false; // 传送门可反复使用；used 仅在传送过渡期间锁定
    this.refreshGate();
    Player.setSkin(Store.d.settings.skin);
  },
  setCP(x, y, z, yaw) { this.cp = { x, y, z, yaw: yaw || 0 }; },
  /* 当前八个单词是否全部完成；port 序章与词库航线都适用 */
  voyageDone() { return WORD_IDS.every(id => Store.d.progress.solved[id]); },
  /* 通关后，闸门面板提供下一航线入口 */
  refreshGate() {
    const tut = World.tut; if (!tut || !Store.d.progress.tutorial) return;
    if (this.voyageDone() && !Store.d.progress.finale) {
      tut.setSpec({ icon: '✅', head: '八词已完成', theme: 'done', title: [{ t: QUEST_ACTIVE ? BOOKS[QUEST_BOOK].name : 'port 家族 · 八词全解锁', c: COL.root }], sub: '下一步：走进第 8 关的终极传送门，查看八词总览', foot: '跟着顶部目标箭头前进' });
    } else if (this.voyageDone()) {
      if (QUEST_ACTIVE) tut.setSpec({ icon: '🏁', head: '航线完成', theme: 'done', title: [{ t: BOOKS[QUEST_BOOK].name, c: COL.root }], sub: '第 ' + QUEST_VOYAGE + ' 航线 · 八词全部通关', chips: [{ t: '🚢 开启下一航线 · 8 个新词' }] });
      else tut.setSpec({ icon: '🎓', head: 'port 序章完成', theme: 'done', title: [{ t: 'port 家族 · 八词全解锁', c: COL.root }], sub: '下一步：选择一套词库，开启新的八关剧情', chips: [{ t: '🧭 选择词库航线 · 开启新八关' }] });
    } else tut.setDone();
  },
  nextVoyage() {
    if (this.nextT || !this.voyageDone()) return; this.nextT = true;
    Store.save(); Player.frozen = true; Audio.play('portal'); UI.fade(1);
    HUD.banner('航线完成', '正在开启下一航线 · 8 个新词', 1600);
    after(1.1, () => BookQuest.next());
  },
  /* 常驻按钮、N 键与闸门面板共用的下一航线入口 */
  openNextRoute() {
    if (!this.voyageDone() || !Store.d.progress.finale) { HUD.toast('先完成八关，并走进终极传送门查看总览'); return; }
    if (QUEST_ACTIVE) this.nextVoyage();
    else { Audio.play('click'); UI.open('practiceSetup'); }
  },
  setLevel(i) {
    this.cur = i; this.L = LEVELS[i]; this.altar = World.altars[i];
    this.armed = false; this.solved = !!Store.d.progress.solved[this.L.word]; this.started = false; this.busy = false; this.replay = false;
    this.wrongs = 0; this.hints = 0; this.zoneIn = false;
    HUD.setWord(i, this.solved); HUD.setProgress(i);
    Audio.setMood(MOOD[i]);
    UI.el.btnHint.classList.remove('used');
  },
  unlock(id) {
    const D = Store.d; if (D.ach[id]) return;
    const a = ACH.find(x => x.id === id); if (!a) return;
    D.ach[id] = Date.now(); HUD.toast(a.icon + ' 成就解锁：' + a.name, 3200); Audio.play('star', 2); Store.save();
  },
  setCombo(n) {
    const D = Store.d; D.combo = n; if (n > D.bestCombo) D.bestCombo = n;
    if (n >= 5) this.unlock('combo5'); if (n >= 8) this.unlock('combo8');
    HUD.setStats(true);
  },

  /* ---------- 进入 / 暂停 ---------- */
  start() {
    if (Practice.active) Practice.cancel(true);
    const P = Store.d.progress;
    this.applySave();
    this.setLevel(Math.min(P.level, 7));
    const hub = P.level === 0 && !P.tutorial;
    const c = hub ? [0, 0, 6] : this.L.cp;
    this.setCP(c[0], c[1], c[2], 0); Player.teleport(c[0], c[1], c[2], 0, 0);
    this.state = 'play';
    UI.closeAll(); this.toPlay();
    HUD.setStats();
    HUD.say(hub ? LINES.intro : LINES.welcome, { clear: true });
    if (!hub && this.voyageDone()) {
      if (!P.finale) HUD.say('八个单词已经完成。跟着顶部箭头走进终极传送门，查看八词总览。');
      else if (QUEST_ACTIVE) HUD.say('这条航线已经通关。点击上方「开启下一航线」或按 N，就能抽取 8 个新词；也可以到闸门面板操作。');
      else HUD.say('port 序章已经完成。点击上方「选择词库航线」或按 N，就能开启新的八关剧情。');
    }
    if (!hub && !this.solved) HUD.banner('第 ' + this.L.n + ' 关', this.L.name, 2400);
  },
  goto(i) {
    if (Practice.active) Practice.cancel(true);
    UI.closeAll();
    this.applySave();
    if (i === -1) {
      this.setLevel(Math.min(Store.d.progress.level, 7));
      this.setCP(0, 0, 6, 0); Player.teleport(0, 0, 6, 0, 0);
    } else if (i === 8) {
      const f = World.finalePos; this.setLevel(7); this.state = 'finale';
      this.setCP(f.x, f.y, f.z, 0); Player.teleport(f.x, f.y, f.z, 0, 0); HUD.setWordFinale();
    } else {
      this.setLevel(i);
      const c = LEVELS[i].cp; this.setCP(c[0], c[1], c[2], 0); Player.teleport(c[0], c[1], c[2], 0, 0);
      HUD.banner('第 ' + LEVELS[i].n + ' 关', LEVELS[i].name, 2200);
    }
    this.toPlay(); HUD.setStats();
  },
  replay(i) {
    this.goto(i);
    if (!this.solved) return;
    this.solved = false; this.armed = false; this.started = false; this.replay = true; this.zoneIn = true;
    this.altar.arm(); HUD.setWord(i, false);
    if (this.altar.frog) this.altar.frog.setIdle();
    HUD.say(['重练第 ' + this.L.n + ' 关：再选一次，争取三星。'], { clear: true });
  },
  toPlay() {
    Player.playing = true; Player.frozen = false;
    UI.show('hud', true); if (IS_TOUCH) UI.show('touch', true);
    UI.show('resume', false);
    Audio.unlock(); if (!Audio.bgmOn) Audio.startBgm();
    Input.requestLock();
  },
  pause() { if (UI.screen || (this.state !== 'play' && this.state !== 'finale' && this.state !== 'practice')) return; UI.open('pause'); },

  /* ---------- 每帧 ---------- */
  update(dt) {
    this.t += dt;
    if (this.state === 'practice') { Practice.update(dt); HUD.update(dt); return; }
    const p = Player.pos, P = Store.d.progress;
    if (this.state === 'play') {
      // 教学闸门
      if (!P.tutorial) {
        const d = Math.hypot(p.x, p.z + 26.4);
        if (d < 14 && !this.tutIn) { this.tutIn = true; World.tut.state = 'sync'; World.tut.refreshTargets(); HUD.say(LINES.tutorial.enter, { clear: true }); }
        else if (d >= 16 && this.tutIn) this.tutIn = false;
      }
      // 祭坛区域
      if (this.altar && !Review.active) {
        const al = this.altar, dx = p.x - al.pos.x, dz = p.z - al.pos.z;
        const inZone = dx * dx + dz * dz < al.zoneR * al.zoneR && Math.abs(p.y - al.pos.y) < 3.5;
        if (inZone && !this.zoneIn) {
          this.zoneIn = true;
          if (!this.solved) this.arm();
        } else if (!inZone && this.zoneIn) { this.zoneIn = false; if (!this.solved) this.altar.state = 'idle'; }
      }
      // 终点检查点
      if (this.solved && this.cur < 7) {
        const c = this.L.cpEnd;
        if (Math.hypot(p.x - c[0], p.z - c[2]) < 4.2 && Math.abs(p.y - c[1]) < 3.2) this.reachEnd();
      }
      // 传送门
      const pt = World.portal;
      if (pt.active && !pt.used && p.x > pt.zone.x0 && p.x < pt.zone.x1 && p.z > pt.zone.z0 && p.z < pt.zone.z1 && p.y > pt.zone.y0 && p.y < pt.zone.y1) this.toFinale();
      this.updateObjective();
    } else if (this.state === 'finale') {
      this.finaleT += dt;
      if (this.finaleT > 9 && !this.sumOpen && !this.cardOpen && !P.finaleShown) { P.finaleShown = true; Store.save(); this.showFinaleSummary(); }
    }
    // 珍珠
    const cy = p.y + .9;
    for (let i = 0; i < World.pearls.length; i++) {
      const g = World.pearls[i]; if (!g.visible) continue;
      const dx = g.position.x - p.x, dy = g.position.y - cy, dz = g.position.z - p.z;
      if (dx * dx + dy * dy + dz * dz < 1.9) this.gotPearl(i);
    }
    // 复习中断
    if (Review.active && Math.hypot(p.x - World.reviewAltar.pos.x, p.z - World.reviewAltar.pos.z) > 17) Review.cancel();
    FrogStory.update(dt, this);
    HUD.update(dt);
  },
  updateObjective() {
    const P = Store.d.progress;
    if (Review.active) { HUD.obj('复习中 · 读全息任务并击打正确方块', null); return; }
    if (!P.tutorial) {
      const n = World.tut.done.filter(Boolean).length;
      if (World.tut.state === 'sync') {
        const next = World.tut.done.findIndex(v => !v), label = next >= 0 ? World.tut.label(next) : '';
        HUD.obj(n < 2 ? '规则同步 ' + n + ' / 2 · 击打金色描边「' + label + '」（还剩 ' + (2 - n) + ' 个）' : '同步完成 · 等待闸门开启', { x: 0, z: -26.2 });
      }
      else HUD.obj('第 1 步 · 走到前方闸门，同步两个规则按钮', { x: 0, z: -26.2 });
      return;
    }
    if (!this.solved) {
      if (this.armed) HUD.obj('第 ' + this.L.n + ' 关 · 读全息任务，击打正确方块（H 提示）', this.altar.pos);
      else HUD.obj('第 ' + this.L.n + ' 关 · 走到祭坛蓝色光环内，读取全息任务', this.altar.pos);
      return;
    }
    if (this.voyageDone()) {
      if (!P.finale) { HUD.obj('八词完成 · 走进终极传送门，查看八词总览', { x: 0, z: -370 }); return; }
      if (QUEST_ACTIVE) HUD.obj(IS_TOUCH ? '航线完成 · 点击上方「开启下一航线」，或到闸门面板' : '航线完成 · 按 N 开启下一航线，或点击上方按钮 / 闸门面板', { x: 0, z: -26.2 });
      else HUD.obj(IS_TOUCH ? 'port 序章完成 · 点击上方「选择词库航线」开启新八关' : 'port 序章完成 · 按 N 选择词库航线，或点击上方按钮 / 闸门面板', { x: 0, z: -26.2 });
      return;
    }
    if (this.cur < 7) { HUD.obj('第 ' + this.L.n + ' 关完成 · 穿过修好的机关，前往第 ' + (this.cur + 2) + ' 关祭坛', World.altars[this.cur + 1].pos); return; }
    if (!P.finale) { HUD.obj('八词完成 · 走进终极传送门，查看八词总览', { x: 0, z: -370 }); return; }
    HUD.obj('自由探索 · 复习祭坛在码头左侧广场', World.reviewAltar.pos);
  },
  arm() {
    const al = this.altar;
    if (!this.started) { this.started = true; this.wrongs = 0; this.hints = 0; this.enterT = this.t; al.arm(); UI.el.btnHint.classList.remove('used'); }
    al.state = 'armed'; this.armed = true;
    HUD.say(this.L.lines.enter, { clear: true });
    FrogStory.onArm(this);
    HUD.banner('第 ' + this.L.n + ' 关', this.L.name, 2400);
    Audio.play('whoosh');
    if (this.L.audio) Audio.speak(WORDS[this.L.word].word);
  },
  reachEnd() {
    const i = this.cur, c = LEVELS[i + 1].cp;
    Store.d.progress.visited[LEVELS[i].word] = true;
    this.setCP(c[0], c[1], c[2], 0);
    this.setLevel(i + 1);
    HUD.banner('第 ' + this.L.n + ' 关', this.L.name, 2200);
    HUD.say(this.L.lines.enter, { clear: true });
    Store.save();
  },

  /* ---------- 交互 ---------- */
  hit(tgt) {
    if (tgt && tgt.type === 'frog' && !Practice.active) { FrogStory.chat(tgt.frog, tgt.role, tgt.index); return; }
    Player.swing(); Audio.play('hit');
    const D = Store.d; D.stats.hits++;
    if (tgt) this.unlock('first');
    if (tgt && tgt.type === 'option') {
      if (Practice.active && tgt.altar.kind === 'review') { Practice.hit(tgt.idx); return; }
      if (tgt.altar.kind === 'review') { if (!Review.active) Review.start(false); else Review.hit(tgt.idx); return; }
      if (tgt.altar !== this.altar || !this.armed || this.solved) return;
      this.choose(tgt.idx);
    } else if (tgt && tgt.type === 'tutbtn') {
      const tut = World.tut;
      if (this.voyageDone()) { if (tgt.idx === 0 && tut.state === 'open') this.openNextRoute(); return; }
      if (tut.state !== 'sync' || tut.done[tgt.idx]) return;
      const next = tut.done.findIndex(v => !v);
      if (tgt.idx !== next) { HUD.toast('请先击打金色描边的「' + tut.label(next) + '」'); Audio.play('click'); return; }
      tut.hit(tgt.idx); Audio.play('click');
      if (tut.done[0] && tut.done[1]) {
        tut.state = 'opening';
        after(.45, () => {
          tut.setDone(); tut.open(false); D.progress.tutorial = true; Store.save();
          Audio.play('correct'); HUD.say(LINES.tutorial.done, { clear: true });
        });
      }
    } else if (tgt && tgt.type === 'card') {
      const st = D.progress.solved[tgt.id]; this.showCard(tgt.id, st ? st.stars : 0);
    } else if (tgt && tgt.type === 'home') {
      this.goHome();
    } else if (!tgt && this.state === 'play' && !Review.active) {
      const ra = World.reviewAltar;
      if (Math.hypot(Player.pos.x - ra.pos.x, Player.pos.z - ra.pos.z) < 11) Review.start(false);
    }
  },
  choose(idx) {
    const L = this.L, al = this.altar, o = al.options[idx], D = Store.d;
    if (o.state !== 'idle') { Audio.play('wrong'); return; }
    const slot = L.slots[o.group];
    if (o.text === slot.ans) {
      if (al.slots[o.group].filled) return; // 该槽位已填入
      this.busy = true;
      al.markOk(idx); Audio.play('sparkle', this.cur + 2);
      const remaining = al.slots.length - al.slots.filter(s => s.filled).length - 1;
      if (remaining > 0) FrogStory.onProgress(this, remaining);
      al.fill(idx, o.group, () => { if (al.slots.every(s => s.filled)) { this.busy = false; this.onSolved(); } });
    } else {
      al.markWrong(idx); Audio.play('wrong');
      if (al.frog) al.frog.nope();
      this.wrongs++; D.stats.wrongs++; this.setCombo(0);
      HUD.say([L.wrong[o.text] || '这个方块不对，再想想。'], { clear: true });
      FrogStory.onWrong(this);
      const mp = o.mesh.position;
      Particles.burst(mp.x, mp.y + .9, mp.z, 12, { colors: [0xff5a5f, 0xffffff], speed: 2.6, up: 2.2, size: .14 });
    }
  },
  onSolved() {
    const L = this.L, w = WORDS[L.word], D = Store.d, P = D.progress;
    this.solved = true; this.armed = false; this.altar.state = 'done'; this.altar.setDone();
    if (this.altar.frog) { this.altar.frog.setPose(frogPoseFor(w)); this.altar.frog.cheer(); }
    const el = Math.max(1, Math.round(this.t - this.enterT));
    const stars = (this.wrongs === 0 && this.hints === 0) ? 3 : ((this.wrongs === 0 && this.hints === 1) || (this.wrongs === 1 && this.hints === 0)) ? 2 : 1;
    const prev = P.solved[L.word];
    P.solved[L.word] = { stars: Math.max(stars, prev ? prev.stars : 0), time: prev ? Math.min(prev.time, el) : el };
    P.level = Math.max(P.level, L.n);
    if (this.wrongs === 0 && this.hints === 0) { this.setCombo(D.combo + 1); this.unlock('flawless'); }
    if (L.n === 1) this.unlock('l1');
    if (el <= 20) this.unlock('speed');
    if (WORD_IDS.every(id => P.solved[id]) && D.stats.hints === 0) this.unlock('nohint');
    SRS.touch(L.word);
    HUD.setWord(this.cur, true); HUD.setProgress(this.cur); HUD.setStats(true);
    HUD.banner('第 ' + L.n + ' 关 · 通关', wordHTML(w.parts), 3000);
    Audio.play('correct'); Audio.speak(w.word);
    cheerNpcs(this.altar.pos, 18);
    HUD.say(L.lines.solve, { clear: true });
    FrogStory.onSolved(this);
    if (this.voyageDone()) this.refreshGate();
    Store.save();
    after(1.5, () => { World.mechs[this.cur].solve(false); this.showCard(L.word, stars, () => { HUD.say(L.lines.after, { clear: true }); this.updateObjective(); }); });
  },
  hint() {
    if (Practice.active) { Practice.hint(); return; }
    if (this.state !== 'play' || !this.armed || this.solved) return;
    const L = this.L, al = this.altar;
    if (this.hints >= L.hints.length) { HUD.toast('提示已用完 · 观察全息面板再试一次'); return; }
    this.hints++; Store.d.stats.hints++; this.setCombo(0);
    al.setHint(this.hints - 1); Audio.play('hint');
    if (al.frog) al.frog.flash('point', 3);
    UI.el.btnHint.classList.toggle('used', this.hints >= L.hints.length);
    if (this.hints === L.hints.length) {
      const cand = al.options.filter(o => o.state === 'idle' && o.text !== L.slots[o.group].ans);
      if (cand.length) { al.markOut(cand[0].idx); HUD.toast('已为你排除一个错误方块'); }
    } else HUD.toast('提示 ' + this.hints + ' / ' + L.hints.length);
  },
  gotPearl(i) {
    const D = Store.d, g = World.pearls[i];
    g.visible = false; D.progress.pearls[i] = 1;
    Audio.play('pearl');
    Particles.burst(g.position.x, g.position.y, g.position.z, 18, { colors: [0xffffff, 0xffb6e0, 0x9fefff], speed: 3, up: 2, size: .12, grav: 2 });
    const n = Object.keys(D.progress.pearls).length;
    HUD.toast('🦪 珍珠 +1（' + n + ' / ' + World.pearls.length + '）'); HUD.setStats(true);
    FrogStory.onPearl(n);
    if (n >= 8) this.unlock('pearl8'); if (n >= World.pearls.length) this.unlock('pearlAll');
    const sk = SKINS.find(s => s.need === n && s.need > 0);
    if (sk) after(2.8, () => HUD.toast('🎨 解锁手部外观「' + sk.name + '」· 在设置中更换', 4200));
    Store.save();
  },
  fall() {
    if (this.falling) return;
    this.falling = true; Player.frozen = true;
    Audio.play('splash');
    Particles.burst(Player.pos.x, World.seaY + .1, Player.pos.z, 34, { colors: [0xffffff, 0xbfefff], speed: 4, up: 5, size: .2 });
    UI.fade(1, true);
    after(.55, () => {
      const c = this.cp; Player.teleport(c.x, c.y + .05, c.z, c.yaw, 0);
      UI.fade(0); Player.frozen = false; this.falling = false;
      Audio.play('respawn'); HUD.say(LINES.fall, { clear: true }); FrogStory.onFall(this);
    });
  },

  /* ---------- 知识卡 ---------- */
  showCard(id, stars, onClose) {
    const w = WORDS[id], e = UI.el;
    this.cardOpen = { id, onClose };
    Player.playing = false; Input.exitLock();
    e.cardStars.innerHTML = starHTML(stars);
    e.cardWord.innerHTML = wordHTML(w.parts);
    e.cardIpa.textContent = w.ipa; e.cardMean.textContent = w.pos + ' ' + w.cn;
    e.cardBreak.textContent = w.brk;
    e.cardEn.textContent = w.en; e.cardCn.textContent = w.cn2;
    // 向导按词义摆姿势，并给出一句话点评
    const pose = frogPoseFor(w);
    e.card.classList.toggle('quest', QUEST_ACTIVE);
    e.cardFrog.src = FROG_IMG[pose] || FROG_IMG.wave;
    e.cardFrogLine.textContent = FROG_LINES[pose];
    e.cardExLabel.textContent = QUEST_ACTIVE ? '常用搭配' : '例句';
    e.cardEx.classList.toggle('hidden', !w.en);
    e.cardFamily.innerHTML = '<b>' + (QUEST_ACTIVE ? '词库拓展' : '派生词') + '</b>　' + w.family.map(esc).join(' · ');
    e.cardTags.innerHTML = w.tags.map(t => '<span>' + esc(t) + '</span>').join('');
    e.cardTip.innerHTML = this.state === 'play' && this.solved && id === this.L.word
      ? (this.cur < 7 ? '按 <kbd>E</kbd> 或点击关闭词卡 → 前往第 ' + (this.cur + 2) + ' 关' : '按 <kbd>E</kbd> 或点击关闭词卡 → 走进终极传送门')
      : '按 <kbd>E</kbd> 或点击关闭词卡继续探索';
    UI.show('card', true);
    Audio.speak(w.word);
    for (let i = 0; i < stars; i++) after(.25 + i * .22, () => Audio.play('star', i));
  },
  closeCard() {
    if (!this.cardOpen) return;
    const c = this.cardOpen; this.cardOpen = null;
    UI.show('card', false);
    this.toPlay();
    if (c.onClose) c.onClose();
    if (this.solved && c.id === this.L.word) FrogStory.afterCard(this);
  },

  /* ---------- 终章 ---------- */
  toFinale() {
    World.portal.used = true; Player.frozen = true;
    Audio.play('portal'); UI.fade(1, false);
    after(.75, () => {
      const f = World.finalePos;
      Player.teleport(f.x, f.y, f.z, 0, 0); this.setCP(f.x, f.y, f.z, 0);
      this.state = 'finale'; this.finaleT = 0; World.portal.used = false;
      UI.fade(0); Player.frozen = false; Player.playing = true;
      this.finale();
    });
  },
  finale() {
    const D = Store.d, P = D.progress;
    P.finale = true; P.level = 8;
    this.unlock('graduate');
    HUD.setWordFinale(); HUD.setProgress(-1); HUD.setStats(true);
    Audio.setMood(4); Audio.play('fanfare');
    HUD.banner(QUEST_ACTIVE ? '第 ' + QUEST_VOYAGE + ' 航线通关' : '八词通关', QUEST_ACTIVE ? BOOKS[QUEST_BOOK].name + ' · 八词全解锁' : 'port 家族 · 全部解锁', 3600);
    HUD.say(LINES.finale, { clear: true });
    FrogStory.onFinale(this);
    HUD.obj('查看八词卡 · 左侧传送门返回港口后可开启新航线', null);
    for (let k = 0; k < 7; k++) after(.3 + k * .55, () => {
      const x = (Math.random() - .5) * 40, z = -470 + (Math.random() - .5) * 26;
      Particles.burst(x, 52 + Math.random() * 4, z, 46, { colors: [0xff5a5f, 0xffd93d, 0x35d6f0, 0x6ddc6d, 0xff7eb6, 0xb07cff], speed: 5, up: 2, size: .2, life: 2.4, grav: 2.2, spread: 2 });
      if (k % 2) Audio.play('sparkle', k * 2);
    });
    cheerNpcs({ x: 0, z: -466 }, 60);
    if (World.finaleFrog) { World.finaleFrog.setPose('laugh'); World.finaleFrog.cheer(); }
    Store.save();
  },
  showFinaleSummary() {
    const D = Store.d, P = D.progress;
    let stars = 0; for (const k in P.solved) stars += P.solved[k].stars;
    const pearls = Object.keys(P.pearls).length;
    const rows = WORD_IDS.map(id => { const w = WORDS[id]; return '<div>' + wordHTML(w.parts) + ' <small>' + esc(w.cn) + '</small> ' + '<span style="color:#ffc928">' + '★'.repeat(P.solved[id].stars) + '</span></div>'; }).join('');
    this.summary({
      title: QUEST_ACTIVE ? '⚓ 第 ' + QUEST_VOYAGE + ' 航线通关' : '🎓 八词通关',
      body: '<div class="big">' + (QUEST_ACTIVE ? '你已完成「' + esc(BOOKS[QUEST_BOOK].name) + '」的八个剧情单词' : '你已掌握 port 家族的 8 个核心单词') + '</div><div class="rowx"><span>⭐ ' + stars + ' / 24</span><span>🦪 ' + pearls + ' / ' + World.pearls.length + '</span><span>⏱ ' + fmtTime(P.playTime) + '</span><span>🔥 最高连击 ' + D.bestCombo + '</span></div>' + rows,
      btns: [
        { t: '继续探索', fn: () => this.closeSummary() }
      ].concat(QUEST_ACTIVE
        ? [{ t: '下一航线 · 8 个新词', cls: 'primary', fn: () => BookQuest.next() }]
        : [{ t: '选择词库航线 · 新八关', cls: 'primary', fn: () => { this.closeSummary(); UI.open('practiceSetup'); } }]
      ).concat([{ t: '回港口（有下一步指引）', fn: () => { this.closeSummary(); this.goHome(); } }])
    });
  },
  goHome() {
    Player.frozen = true; UI.fade(1); Audio.play('portal');
    after(.6, () => {
      this.state = 'play'; this.setLevel(7);
      this.setCP(0, 0, 6, 0); Player.teleport(0, 0, 6, 0, 0);
      UI.fade(0); Player.frozen = false; Player.playing = true;
      HUD.say([QUEST_ACTIVE ? '回到了港口。点击上方「开启下一航线」或按 N 继续；也可以跟着箭头到闸门面板操作。' : '回到了港口。点击上方「选择词库航线」或按 N，就能开始新的八关剧情。'], { clear: true });
    });
  },
  summary(o) {
    const e = UI.el;
    this.sumOpen = o;
    Player.playing = false; Input.exitLock();
    e.sumTitle.textContent = o.title; e.sumBody.innerHTML = o.body;
    e.sumBtns.innerHTML = '';
    o.btns.forEach(b => { const x = h('button', 'btn ' + (b.cls || ''), esc(b.t)); x.onclick = b.fn; e.sumBtns.appendChild(x); });
    UI.show('summary', true);
    Audio.play('fanfare');
  },
  closeSummary() { if (!this.sumOpen) return; this.sumOpen = null; UI.show('summary', false); this.toPlay(); }
};

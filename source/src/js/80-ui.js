/* =====================================================================
 * 80-ui.js  ·  菜单：标题 / 暂停 / 关卡选择 / 设置 / 图鉴 / 成就，按键路由
 * ===================================================================== */
function applySettings() {
  const S = Store.d.settings;
  Audio.setVolumes({ master: S.master, bgm: S.bgm, sfx: S.sfx });
  document.body.classList.toggle('cb', !!S.cb);
  if (!S.voice) Audio.stopSpeak();
  if (World.renderer) {
    const hi = S.quality !== 'low';
    World.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 2 : 1));
    if (World.sun) World.sun.castShadow = hi;
  }
  if (Player.hand) Player.setSkin(S.skin);
}
const pct = v => Math.round(v * 100) + '%';

Object.assign(UI, {
  bookTab: 'words',
  renderTitle() {
    const D = Store.d, P = D.progress, e = this.el;
    const any = P.level > 0 || P.tutorial, n = Object.keys(P.solved).length;
    e.btnContinue.classList.toggle('hidden', !any); e.btnStart.classList.toggle('hidden', any);
    e.btnStart.textContent = QUEST_ACTIVE ? '开始 ' + BOOKS[QUEST_BOOK].name + '剧情' : 'port 词根序章 · 8 关';
    e.btnContinue.textContent = QUEST_ACTIVE ? '继续第 ' + QUEST_VOYAGE + ' 航线' : '继续 port 词根序章';
    e.btnQuest.textContent = QUEST_ACTIVE ? '更换词库 / 新航线' : '词库剧情 · 选词库出航';
    e.titleFrogSay.textContent = QUEST_ACTIVE ? '这条航线我陪你闯完，通关后可以再开一条新的！' : '嗨！选一套词库，我带你闯八关！';
    const sub = document.querySelector('.logo-sub'), foot = document.querySelector('.title-foot');
    if (QUEST_ACTIVE) {
      sub.innerHTML = '<b>' + esc(BOOKS[QUEST_BOOK].name) + '</b><i></i>第 ' + QUEST_VOYAGE + ' 航线 · 8 个剧情任务 · 8 种机关';
      foot.textContent = '当前词库 ' + BOOKS[QUEST_BOOK].words.length.toLocaleString() + ' 词 · 每条航线 8 个新任务 · 进度独立保存';
    }
    let stars = 0; for (const k in P.solved) stars += P.solved[k].stars;
    e.titleSave.textContent = (any ? '剧情 ' + n + ' / 8 关 · ★ ' + stars + ' / 24 · 🦪 ' + Object.keys(P.pearls).length + ' / ' + World.pearls.length : '词根剧情 · 8 个 port 家族单词')
      + '　｜　自由练习 ' + Store.d.practice.sessions + ' 组 · 一次答对 ' + Store.d.practice.correct + ' / ' + Store.d.practice.answered;
    e.btnReview.disabled = !n;
  },
  renderPracticeSetup() {
    const cfg = Store.d.practice, e = this.el;
    if (!BOOKS[cfg.book]) cfg.book = 'junior';
    if (!PRACTICE_MODES[cfg.mode]) cfg.mode = 'mix';
    if (![5, 10, 20].includes(cfg.count)) cfg.count = 10;
    e.bookGrid.innerHTML = Object.keys(BOOKS).map(id => {
      const b = BOOKS[id];
      return '<button data-book="' + id + '"><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span><small>' + b.words.length.toLocaleString() + ' 词</small></button>';
    }).join('');
    const refresh = () => {
      e.bookGrid.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.book === cfg.book));
      e.modeGrid.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.mode === cfg.mode));
      e.countSeg.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.count === cfg.count));
      e.setupSummary.innerHTML = '<b>' + esc(BOOKS[cfg.book].name) + '</b> · ' + esc(PRACTICE_MODES[cfg.mode].name) + '<br>' + cfg.count + ' 个单词 · 进度保存在本机';
      Store.save();
    };
    e.bookGrid.querySelectorAll('button').forEach(x => { x.onclick = () => { cfg.book = x.dataset.book; Audio.play('click'); refresh(); }; });
    e.modeGrid.querySelectorAll('button').forEach(x => { x.onclick = () => { cfg.mode = x.dataset.mode; Audio.play('click'); refresh(); }; });
    e.countSeg.querySelectorAll('button').forEach(x => { x.onclick = () => { cfg.count = +x.dataset.count; Audio.play('click'); refresh(); }; });
    refresh();
  },
  renderLevels() {
    const P = Store.d.progress, g = this.el.levelGrid;
    g.classList.add('hidden');
    let s = '';
    for (let i = 0; i < 8; i++) {
      const L = LEVELS[i], st = P.solved[L.word], open = i <= P.level;
      s += '<button class="lv' + (i === Game.cur ? ' cur' : '') + '" data-i="' + i + '"' + (open ? '' : ' disabled') + '><b>第 ' + L.n + ' 关</b><span>' + (st ? L.word : (open ? '待解锁' : '🔒')) + '</span><small>' + L.name + (st ? ' ' + '★'.repeat(st.stars) : '') + '</small></button>';
    }
    s += '<button class="lv" data-i="-1"><b>港口广场</b><span>起点</span><small>复习祭坛</small></button>';
    s += '<button class="lv" data-i="8"' + (P.finale ? '' : ' disabled') + '><b>总览岛</b><span>' + (P.finale ? '八词通关' : '🔒') + '</span><small>终章</small></button>';
    s += '<button class="lv" data-replay="' + Game.cur + '"><b>重练本关</b><span>↻</span><small>刷新星级</small></button>';
    g.innerHTML = s;
    g.querySelectorAll('button[data-i]').forEach(b => { b.onclick = () => Game.goto(+b.dataset.i); });
    const rp = g.querySelector('button[data-replay]'); if (rp) rp.onclick = () => Game.replay(+rp.dataset.replay);
  },
  renderSettings() {
    const S = Store.d.settings, e = this.el, pearls = Object.keys(Store.d.progress.pearls).length;
    const F = { sens: v => (+v).toFixed(1), fov: v => v + '°', master: pct, bgm: pct, sfx: pct };
    const rng = (k, label, min, max, step) => '<div class="set-row"><label><span>' + label + '</span><span id="sv-' + k + '">' + F[k](S[k]) + '</span></label><input type="range" data-k="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + S[k] + '"></div>';
    const tog = (k, label) => '<div class="set-row"><label><span>' + label + '</span></label><div class="seg"><button data-t="' + k + '" data-v="1" class="' + (S[k] ? 'on' : '') + '">开</button><button data-t="' + k + '" data-v="0" class="' + (S[k] ? '' : 'on') + '">关</button></div></div>';
    const b = e.setBody;
    b.innerHTML = rng('sens', '鼠标灵敏度', .4, 2, .1) + rng('fov', '视野 FOV', 60, 90, 1)
      + rng('master', '主音量', 0, 1, .05) + rng('bgm', '背景音乐', 0, 1, .05) + rng('sfx', '音效', 0, 1, .05)
      + tog('voice', '单词朗读') + tog('sub', '字幕') + tog('motion', '镜头晃动') + tog('cb', '色盲友好配色')
      + '<div class="set-row"><label><span>画质</span></label><div class="seg"><button data-q="high" class="' + (S.quality !== 'low' ? 'on' : '') + '">高</button><button data-q="low" class="' + (S.quality === 'low' ? 'on' : '') + '">低</button></div></div>'
      + '<div class="set-row"><label><span>存档</span></label><div class="seg"><button id="btnReset">重置全部进度</button></div></div>'
      + '<div class="set-row" style="grid-column:1/-1"><label><span>手部外观（收集珍珠解锁）</span></label><div class="seg">'
      + SKINS.map(s => '<button data-skin="' + s.id + '" class="' + (S.skin === s.id ? 'on' : '') + '"' + (pearls >= s.need ? '' : ' disabled') + '><i class="swatch" style="background:#' + s.hand.toString(16).padStart(6, '0') + '"></i>' + s.name + (pearls >= s.need ? '' : ' 🔒' + s.need) + '</button>').join('')
      + '</div></div>';
    b.querySelectorAll('input[type=range]').forEach(inp => { inp.oninput = () => { const k = inp.dataset.k; S[k] = +inp.value; b.querySelector('#sv-' + k).textContent = F[k](S[k]); applySettings(); Store.save(); }; });
    b.querySelectorAll('button[data-t]').forEach(x => { x.onclick = () => { const k = x.dataset.t; S[k] = x.dataset.v === '1'; b.querySelectorAll('button[data-t="' + k + '"]').forEach(y => y.classList.toggle('on', y === x)); applySettings(); Store.save(); Audio.play('click'); }; });
    b.querySelectorAll('button[data-q]').forEach(x => { x.onclick = () => { S.quality = x.dataset.q; b.querySelectorAll('button[data-q]').forEach(y => y.classList.toggle('on', y === x)); applySettings(); Store.save(); }; });
    b.querySelectorAll('button[data-skin]').forEach(x => { x.onclick = () => { S.skin = x.dataset.skin; b.querySelectorAll('button[data-skin]').forEach(y => y.classList.toggle('on', y === x)); applySettings(); Store.save(); Audio.play('sparkle', 5); }; });
    const rs = b.querySelector('#btnReset');
    rs.onclick = () => {
      if (rs.dataset.sure) { Store.reset(); try { location.reload(); } catch (err) { UI.setScreen('title'); } return; }
      rs.dataset.sure = '1'; rs.textContent = '再点一次确认重置'; rs.style.borderColor = '#ff5a5f';
    };
  },
  renderBook() {
    const D = Store.d, P = D.progress, b = this.el.bookBody;
    this.el.bookTabs.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === this.bookTab));
    let s = '';
    if (this.bookTab === 'words') {
      s = '<div class="wgrid">';
      WORD_IDS.forEach((id, i) => {
        const w = WORDS[id], st = P.solved[id], r = SRS.get(id);
        if (st) {
          s += '<div class="wcard"><img class="w-frog" src="' + (FROG_IMG[frogPoseFor(w)] || FROG_IMG.wave) + '" alt=""><div class="w">' + wordHTML(w.parts) + '<button data-say="' + id + '" title="朗读">🔊</button><span class="pips">' + [0, 1, 2].map(k => '<i class="' + (k < st.stars ? 'on' : '') + '"></i>').join('') + '</span></div>'
            + '<div class="m">' + esc(w.pos + ' ' + w.cn) + '　<span style="color:#bfe9ff">' + esc(w.ipa) + '</span></div><div class="b">' + esc(w.brk) + '</div><div class="e">' + esc(w.en) + '<br>' + esc(w.cn2) + '</div><div class="f">派生：' + w.family.map(esc).join(' · ') + '</div>'
            + (r.seen ? '<div class="f">复习 ✓ ' + r.right + ' · ✗ ' + r.wrong + ' · 下次 ' + SRS.nextText(id) + '</div>' : '') + '</div>';
        } else s += '<div class="wcard locked"><div class="w"><span class="c-q">?</span><span class="c-root">port</span></div><div class="m">第 ' + (i + 1) + ' 关解锁 · ' + esc(LEVELS[i].name) + '</div><div class="b">' + esc(LEVELS[i].clue.title) + '</div></div>';
      });
      s += '</div>';
    } else if (this.bookTab === 'affix') {
      s = '<div class="agrid">';
      for (const k in AFFIX) {
        const a = AFFIX[k];
        s += '<div class="acard"><b class="c-' + (a.kind === 'pre' ? 'pre' : a.kind === 'suf' ? 'suf' : 'q') + '">' + esc(a.t) + '</b><span class="k">' + KIND_CN[a.kind] + '</span> <span>' + esc(a.cn) + '</span><div class="x">' + esc(a.note) + '</div><div class="x">' + a.eg.map(esc).join(' / ') + '</div></div>';
      }
      s += '</div>';
    } else {
      s = '<div class="rootbox"><h3>port = 搬运 · 港口</h3><div>词根 port 来自拉丁语 <b>portare</b>（拿、运、携带）与 <b>porta</b>（门、城门）。货物经由城门进出，港口因此得名。</div>'
        + '<div style="margin-top:.4em">记忆口诀：<b>前缀定方向，port 管搬运，后缀定词性。</b> im 向内 · ex 向外 · trans 跨越 · re 往回 · sup 在下面 · op 朝向 · -able 能…的 · -unity 状态。</div>'
        + '<h3 style="margin-top:.8em">port 家族拓展词</h3><div class="fam">' + PORT_FAMILY.map(f => '<div><b>' + esc(f[0]) + '</b> ' + esc(f[1]) + '<br><small style="color:#bfe9ff">' + esc(f[2]) + '</small></div>').join('') + '</div></div>';
    }
    b.innerHTML = s;
    b.querySelectorAll('button[data-say]').forEach(x => { x.onclick = () => Audio.speak(WORDS[x.dataset.say].word); });
  },
  renderAch() {
    const A = Store.d.ach;
    this.el.achBody.innerHTML = ACH.map(a => '<div class="ach' + (A[a.id] ? ' on' : '') + '"><div class="ai">' + a.icon + '</div><div><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + (A[a.id] ? ' · 已解锁' : '') + '</span></div></div>').join('');
  },
  bind() {
    const e = this.el;
    const on = (id, fn) => { e[id].addEventListener('click', ev => { Audio.unlock(); fn(ev); }); };
    on('btnStart', () => Game.start()); on('btnContinue', () => Game.start());
    on('btnQuest', () => this.open('practiceSetup'));
    on('btnPractice', () => this.open('practiceSetup'));
    on('practiceBack', () => this.back()); on('practiceGo', () => Practice.start());
    on('questGo', () => BookQuest.go(Store.d.practice.book, 1));
    on('portStory', () => BookQuest.port());
    on('btnReview', () => Game.reviewFromTitle());
    on('btnBook2', () => this.open('book')); on('btnAch', () => this.open('ach')); on('btnSet', () => this.open('settings'));
    on('pResume', () => { this.closeAll(); Game.toPlay(); });
    on('pLevels', () => e.levelGrid.classList.toggle('hidden'));
    on('pBook', () => this.open('book')); on('pAch', () => this.open('ach')); on('pSet', () => this.open('settings'));
    on('pTitle', () => Game.toTitle());
    on('setBack', () => this.back()); on('bookBack', () => this.back()); on('achBack', () => this.back());
    on('btnHint', () => Game.hint()); on('btnBook', () => this.open('book')); on('btnPause', () => Game.pause());
    on('routeAction', () => Game.openNextRoute());
    on('cardSpeak', ev => { ev.stopPropagation(); if (Game.cardOpen) Audio.speak(WORDS[Game.cardOpen.id].word); });
    on('card', () => Game.closeCard());
    on('resume', () => Game.toPlay());
    e.bookTabs.querySelectorAll('.tab').forEach(t => { t.addEventListener('click', () => { this.bookTab = t.dataset.tab; Audio.play('click'); this.renderBook(); }); });
    window.addEventListener('pointerdown', () => Audio.unlock(), { passive: true });
    window.addEventListener('keydown', () => Audio.unlock());
  }
});

Object.assign(Game, {
  toTitle() {
    UI.closeAll();
    if (Practice.active) Practice.cancel(true);
    if (Review.active) Review.cancel(true);
    this.state = 'title'; this.cardOpen = null; this.sumOpen = null;
    Player.playing = false; Player.frozen = false;
    UI.show('hud', false); UI.show('touch', false); UI.show('card', false); UI.show('summary', false);
    UI.setScreen('title');
  },
  reviewFromTitle() {
    if (Practice.active) Practice.cancel(true);
    if (!Object.keys(Store.d.progress.solved).length) return;
    UI.closeAll(); this.applySave();
    this.setLevel(Math.min(Store.d.progress.level, 7)); this.state = 'play';
    this.setCP(-17, 0, -8.5, 0); Player.teleport(-17, 0, -8.5, 0, 0);
    this.toPlay(); HUD.setStats();
    Review.start(true);
  },
  updatePrompt() {
    const t = Player.target, key = IS_TOUCH ? '击打' : '<kbd>左键</kbd> 击打';
    let s = null;
    if (t && t.type === 'option') {
      const o = t.altar.options[t.idx], label = '<b style="color:' + o.color + '">' + esc(o.text) + '</b>';
      if (t.altar.kind === 'review') {
        if (Practice.active || Review.active) s = key + ' 作答 ' + label;
        else s = (IS_TOUCH ? '点击' : '<kbd>E</kbd> ') + '开始潮汐复习';
      } else if (this.armed && !this.solved) {
        if (o.state === 'idle') s = this.L.slots.length > 1 ? key + ' 将 ' + label + ' 放入第 ' + (o.group + 1) + ' / ' + this.L.slots.length + ' 段' : key + ' 选择 ' + label + ' 作为答案';
        else s = o.state === 'wrong' ? '「' + esc(o.text) + '」已排除 · 请选择其他方块' : '「' + esc(o.text) + '」已填入';
      } else if (!this.solved) s = '先走进祭坛蓝色光环，再选择「' + esc(o.text) + '」';
    } else if (t && t.type === 'tutbtn') {
      const tut = World.tut;
      if (Game.voyageDone()) s = (IS_TOUCH ? '点击' : '<kbd>左键</kbd> 点击') + (QUEST_ACTIVE ? '「开启下一航线 · 8 个新词」' : '「选择词库航线 · 开启新八关」');
      else if (tut.state === 'sync' && !tut.done[t.idx]) {
        const next = tut.done.findIndex(v => !v), left = tut.done.filter(v => !v).length;
        s = t.idx === next ? key + '「' + esc(tut.label(t.idx)) + '」按钮 · 还剩 ' + left + ' 个' : '请先完成金色描边的「' + esc(tut.label(next)) + '」';
      }
    }
    else if (t && t.type === 'card') s = (IS_TOUCH ? '点击' : '<kbd>左键</kbd> ') + '查看「' + esc(WORDS[t.id].word) + '」单词卡并朗读';
    else if (t && t.type === 'home') s = (IS_TOUCH ? '点击' : '<kbd>左键</kbd> ') + '返回港口 · 查看下一步指引';
    else if (t && t.type === 'frog' && !Practice.active) {
      const action = t.role === 'altar' && this.armed && !this.solved ? '询问本关诀窍' : t.role === 'guide' && this.voyageDone() ? '询问下一航线' : '剧情聊天 / 击掌';
      s = (IS_TOUCH ? '点击' : '<kbd>E</kbd> ') + '和向导聊聊 · ' + action;
    }
    else if (this.state === 'play' && !Review.active) {
      const ra = World.reviewAltar;
      if (Math.hypot(Player.pos.x - ra.pos.x, Player.pos.z - ra.pos.z) < 11) s = (IS_TOUCH ? '点击' : '<kbd>E</kbd> ') + '开始潮汐复习';
    }
    HUD.prompt(s);
  }
});

/* ---------- 玩家钩子与按键路由 ---------- */
Player.hooks.hit = tgt => Game.hit(tgt);
Player.hooks.fell = () => Game.fall();
Player.hooks.lockLost = () => { if (!UI.screen && !Game.cardOpen && !Game.sumOpen) Game.pause(); };
Player.hooks.lockFail = () => HUD.toast('当前环境无法锁定鼠标：按住鼠标拖动可转动视角，或用 ← → 键转向', 5200);
Player.hooks.key = code => {
  if (code === 'Escape' || code === 'KeyP') {
    if (Game.cardOpen) Game.closeCard();
    else if (UI.screen) UI.back();
    else Game.pause();
    return;
  }
  if (Game.cardOpen) { if (code === 'KeyE' || code === 'Enter' || code === 'Space' || code === 'KeyF') Game.closeCard(); return; }
  if (Game.sumOpen || UI.screen) return;
  if (Game.state !== 'play' && Game.state !== 'finale' && Game.state !== 'practice') return;
  if (Practice.active) {
    if (/^Digit[1-4]$/.test(code)) { Practice.hit(+code.slice(-1) - 1); return; }
    if (/^Key[A-Z]$/.test(code) && Practice.qs[Practice.i] && Practice.qs[Practice.i].kind === 'spell' && !['KeyH', 'KeyM', 'KeyR', 'KeyB'].includes(code)) { Practice.type(code.slice(-1).toLowerCase()); return; }
  }
  switch (code) {
    case 'KeyE': case 'KeyF': case 'Enter': Game.hit(Player.target); break;
    case 'KeyN': Game.openNextRoute(); break;
    case 'KeyH': Game.hint(); break;
    case 'Tab': case 'KeyB': UI.open('book'); break;
    case 'KeyM': {
      const S = Store.d.settings; S.master = S.master > 0 ? 0 : .8; applySettings(); Store.save();
      HUD.toast(S.master > 0 ? '🔊 声音已开启' : '🔇 已静音'); break;
    }
    case 'KeyR': if (Practice.active) Practice.replayAudio(); else if (Review.active) { const q = Review.qs[Review.i]; if (q && q.speak) Audio.speak(q.speak); } else if (Game.L && Game.L.audio) Audio.speak(WORDS[Game.L.word].word); break;
    default: break;
  }
};

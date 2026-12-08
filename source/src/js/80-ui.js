/* =====================================================================
 * 80-ui.js  ·  菜单：标题（词库+五玩法选择） / 开源词库中心 / 暂停 / 设置 / 图鉴 / 成就 / 按键路由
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
  bookPage: 0,
  bookQuery: '',
  bookScope: 'all',

  renderTitle() {
    const D = Store.d, P = D.progress, e = this.el;
    const curB = Vocab.curBook(), bs = Store.bookState(curB.id);
    const curModeId = D.mode || 'expedition';
    const curMode = MODES.find(m => m.id === curModeId) || MODES[0];

        // 章节控制条
    const isPort = curB.id === 'port';
    const chapTotal = Vocab.chapterCount(curB.id);
    e.btnPrevChap.disabled = isPort || bs.order === 'rnd';
    e.btnNextChap.disabled = isPort;
    e.titleChapText.textContent = isPort ? '固定 8 词' : (bs.order === 'rnd' ? '🎲 随机 8 词' : ('第 ' + (bs.chapter + 1) + ' / ' + chapTotal + ' 组'));
    e.btnOrderToggle.textContent = bs.order === 'rnd' ? '🎲 随机组' : '📑 顺序组';
    e.btnOrderToggle.classList.toggle('rnd', bs.order === 'rnd');
    e.btnOrderToggle.disabled = isPort;

    // 词库胶囊栏
    const books = Vocab.listBooks();
    e.titleBookPills.innerHTML = books.map(bk => {
      const bState = Store.bookState(bk.id);
      const solvedN = Object.keys(bState.solved || {}).length;
      return '<button class="bpill' + (bk.id === curB.id ? ' on' : '') + '" data-bid="' + esc(bk.id) + '">'
        + '<span class="bn">' + bk.icon + ' ' + esc(bk.short) + '</span>'
        + '<span class="bm">' + bk.ids.length + '词' + (solvedN ? ' · 已学' + solvedN : '') + '</span>'
        + '</button>';
    }).join('');
    e.titleBookPills.querySelectorAll('button[data-bid]').forEach(btn => {
      btn.onclick = () => {
        Audio.play('click');
        Vocab.activate(btn.dataset.bid);
        this.renderTitle();
      };
    });

    // 5 大玩法卡片
    e.titleModeGrid.innerHTML = MODES.map(m =>
      '<button class="mcard' + (m.id === curModeId ? ' on' : '') + '" data-mid="' + m.id + '">'
      + '<span class="mn">' + m.icon + ' ' + esc(m.name) + '</span>'
      + '<span class="mt">' + esc(m.tag) + '</span>'
      + '</button>'
    ).join('');
    e.titleModeGrid.querySelectorAll('button[data-mid]').forEach(btn => {
      btn.onclick = () => {
        Audio.play('click');
        D.mode = btn.dataset.mid;
        Store.save();
        this.renderTitle();
      };
    });

    // 启动按钮与进度摘要
    const chapSolved = WORD_IDS.filter(id => Vocab.isSolved(id)).length;
    const totalSolvedAll = Object.keys(D.books || {}).reduce((acc, k) => acc + Object.keys((D.books[k] && D.books[k].solved) || {}).length, 0);
    const mistakeCount = Object.keys(D.mistakes || {}).filter(k => D.mistakes[k] && D.mistakes[k].count > 0).length;

    e.btnContinue.classList.add('hidden');
    e.btnStart.classList.remove('hidden');
    if (curModeId === 'expedition') {
      e.btnStart.textContent = (chapSolved > 0 && chapSolved < 8 ? '⚓ 继续闯关' : '⚓ 开始闯关') + ' · ' + curB.short;
    } else {
      e.btnStart.textContent = curMode.icon + ' ' + curMode.name + ' · ' + curB.short;
    }

    const metaParts = [];
    if (totalSolvedAll) metaParts.push('已学 ' + totalSolvedAll + ' 词');
    if (bs.highStorm) metaParts.push('⚡ ' + bs.highStorm + '分');
    if (mistakeCount) metaParts.push('错题 ' + mistakeCount);
    if (Object.keys(P.pearls).length) metaParts.push('🦪 ' + Object.keys(P.pearls).length + '/' + World.pearls.length);
    e.titleSave.textContent = metaParts.join(' · ');
  },

  renderVocabModal() {
    const e = this.el, curB = Vocab.curBook();
    const list = Vocab.listBooks();
    e.vocabBookList.innerHTML = list.map(bk => {
      const bs = Store.bookState(bk.id);
      const solvedN = Object.keys(bs.solved || {}).length;
      const chapN = Vocab.chapterCount(bk.id);
      const isCur = bk.id === curB.id;
      const loading = Vocab.isLoading(bk.id);
      let optsHtml = '';
      if (bk.id !== 'port') {
        const maxOpt = Math.min(chapN, 200);
        for (let c = 0; c < maxOpt; c++) {
          optsHtml += '<option value="' + c + '"' + (bs.order !== 'rnd' && bs.chapter === c ? ' selected' : '') + '>第 ' + (c + 1) + ' 组（词 ' + (c * 8 + 1) + '-' + Math.min(bk.ids.length, (c + 1) * 8) + '）</option>';
        }
        optsHtml += '<option value="rnd"' + (bs.order === 'rnd' ? ' selected' : '') + '>🎲 随机抽取 8 词组</option>';
      }
      return '<div class="vcard' + (isCur ? ' on' : '') + '">'
        + '<div>'
        + '<div class="vcard-top"><span class="vcard-title">' + bk.icon + ' ' + esc(bk.name) + '</span><span class="vcard-tag">' + esc(bk.tag) + '</span></div>'
        + '<div class="vcard-stats" style="margin-top:.4em">'
        + '<span>📦 已载入 ' + bk.ids.length + ' 词</span>'
        + (bk.totalFull > bk.ids.length ? '<span>☁️ GitHub 全量 ' + bk.totalFull + ' 词</span>' : '')
        + '<span>✓ 已学 ' + solvedN + '</span>'
        + (bs.highStorm ? '<span>⚡ ' + bs.highStorm + '分</span>' : '')
        + '</div>'
        + '</div>'
        + '<div>'
        + (bk.id !== 'port' ? '<div class="vcard-chap" style="margin-bottom:.45em"><select data-chap-bid="' + esc(bk.id) + '">' + optsHtml + '</select></div>' : '')
        + '<div class="vcard-btns">'
        + '<button class="btn small ' + (isCur ? 'primary' : '') + '" data-pick-bid="' + esc(bk.id) + '">' + (isCur ? '✓ 当前词库' : '选用此词库') + '</button>'
        + (bk.cdnCore ? '<button class="btn small ghost" data-cloud-bid="' + esc(bk.id) + '" data-tier="core"' + (loading || bk.tierLoaded === 'core' || bk.tierLoaded === 'full' ? ' disabled' : '') + '>' + (bk.tierLoaded === 'core' || bk.tierLoaded === 'full' ? '✓ 核心已载' : '☁️ 核心 ' + bk.totalCore + '词') + '</button>' : '')
        + (bk.cdnFull ? '<button class="btn small ghost" data-cloud-bid="' + esc(bk.id) + '" data-tier="full"' + (loading || bk.tierLoaded === 'full' ? ' disabled' : '') + '>' + (bk.tierLoaded === 'full' ? '✓ 全量已载' : '☁️ 全量 ' + bk.totalFull + '词') + '</button>' : '')
        + '</div>'
        + '</div>'
        + '</div>';
    }).join('');

    e.vocabBookList.querySelectorAll('select[data-chap-bid]').forEach(sel => {
      sel.onchange = () => {
        const bid = sel.dataset.chapBid;
        if (sel.value === 'rnd') Vocab.activate(bid, { order: 'rnd', reshuffle: true });
        else Vocab.activate(bid, { order: 'seq', chapter: +sel.value });
        Audio.play('click');
        this.renderVocabModal();
      };
    });
    e.vocabBookList.querySelectorAll('button[data-pick-bid]').forEach(btn => {
      btn.onclick = () => {
        Audio.play('click');
        Vocab.activate(btn.dataset.pickBid);
        this.renderVocabModal();
      };
    });
    e.vocabBookList.querySelectorAll('button[data-cloud-bid]').forEach(btn => {
      btn.onclick = async () => {
        const bid = btn.dataset.cloudBid, tier = btn.dataset.tier;
        Audio.play('click');
        btn.disabled = true; btn.textContent = '⏳ 拉取中…';
        await Vocab.loadFromGithub(bid, tier, msg => { e.vocabStatus.classList.remove('hidden'); e.vocabStatus.textContent = msg; });
        this.renderVocabModal();
      };
    });
  },

  renderLevels() {
    const e = this.el, g = e.levelGrid, curB = Vocab.curBook(), bs = Store.bookState(curB.id);
    const curModeId = Store.d.mode || 'expedition';
    const chapStr = curB.id === 'port' ? '经典 8 词' : (bs.order === 'rnd' ? '随机抽词组' : '第 ' + (bs.chapter + 1) + ' / ' + Vocab.chapterCount(curB.id) + ' 组');
    e.pauseInfo.innerHTML = '当前词库：<b>' + curB.icon + ' ' + esc(curB.name) + '</b>（' + chapStr + '，已载入 ' + curB.ids.length + ' 词）';

    e.pauseModeBar.innerHTML = MODES.map(m =>
      '<button class="pm-btn' + (m.id === curModeId ? ' on' : '') + '" data-pmid="' + m.id + '">' + m.icon + ' ' + esc(m.name) + '</button>'
    ).join('');
    e.pauseModeBar.querySelectorAll('button[data-pmid]').forEach(btn => {
      btn.onclick = () => {
        Audio.play('click');
        Game.launchMode(btn.dataset.pmid, false);
      };
    });

    g.classList.add('hidden');
    let s = '';
    for (let i = 0; i < 8; i++) {
      const L = LEVELS[i], st = Vocab.isSolved(L.word);
      s += '<button class="lv' + (i === Game.cur ? ' cur' : '') + '" data-i="' + i + '"><b>第 ' + L.n + ' 关</b><span>' + (st ? esc(WORDS[L.word].word) : '点击前往') + '</span><small>' + esc(L.name) + (st ? ' ' + '★'.repeat(st.stars) : '') + '</small></button>';
    }
    s += '<button class="lv" data-i="-1"><b>港口广场</b><span>起点</span><small>多维挑战台</small></button>';
    s += '<button class="lv" data-i="8"' + (bs.finale ? '' : ' disabled') + '><b>总览岛</b><span>' + (bs.finale ? '本组通关' : '🔒') + '</span><small>终章纪念碑</small></button>';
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
      if (rs.dataset.sure) { Store.reset(); Vocab.activate('kaoyan', { chapter: 0 }); UI.setScreen('title'); return; }
      rs.dataset.sure = '1'; rs.textContent = '再点一次确认重置'; rs.style.borderColor = '#ff5a5f';
    };
  },

  renderBook() {
    const e = this.el, b = e.bookBody, curB = Vocab.curBook();
    e.bookTabs.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === this.bookTab));

    // 顶部筛选栏（仅在单词与错题页展示搜索与范围切换）
    if (this.bookTab === 'words') {
      e.bookFilterBar.innerHTML = '<select id="bfScope">'
        + '<option value="all"' + (this.bookScope === 'all' ? ' selected' : '') + '>全部 ' + esc(curB.short) + ' (' + curB.ids.length + ')</option>'
        + '<option value="chap"' + (this.bookScope === 'chap' ? ' selected' : '') + '>当前本组 8 词</option>'
        + '<option value="done"' + (this.bookScope === 'done' ? ' selected' : '') + '>已掌握单词</option>'
        + '</select>'
        + '<input type="search" id="bfQuery" placeholder="搜索单词或中文释义…" value="' + esc(this.bookQuery) + '">';
      const scEl = $('#bfScope'), qEl = $('#bfQuery');
      scEl.onchange = () => { this.bookScope = scEl.value; this.bookPage = 0; this.renderBook(); };
      qEl.oninput = () => { this.bookQuery = qEl.value.trim(); this.bookPage = 0; this._renderBookWordsOnly(); };
      this._renderBookWordsOnly();
      return;
    }

    e.bookFilterBar.innerHTML = '';
    if (this.bookTab === 'mistakes') {
      const mKeys = Object.keys(Store.d.mistakes || {}).filter(k => Store.d.mistakes[k] && Store.d.mistakes[k].count > 0);
      if (!mKeys.length) {
        b.innerHTML = '<div class="rootbox"><h3>🎉 错题本目前为空</h3><div>你在海港闯关、极速风暴、拼写铸造、声呐听辨或潮汐复习中答错的单词会自动收录到这里，方便考前集中消灭盲区。</div></div>';
        return;
      }
      let s = '<div style="margin-bottom:.7em;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5em">'
        + '<span>共收录 <b>' + mKeys.length + '</b> 个待强化词汇</span>'
        + '<button class="btn small primary" id="btnPracticeMistakes">🌊 立即用潮汐复习攻坚错题</button></div><div class="wgrid">';
      mKeys.forEach(id => {
        const mInfo = Store.d.mistakes[id];
        const bkObj = Vocab.getBook(mInfo.bookId);
        const w = WORDS[id] || (bkObj && bkObj.map[id]);
        if (!w) return;
        s += '<div class="wcard bad"><div class="w">' + wordHTML(w.parts) + '<button data-say-w="' + esc(w.word) + '" title="朗读">🔊</button>'
          + '<button data-del-m="' + esc(id) + '" title="移出错题本" style="margin-left:auto">✓ 已掌握</button></div>'
          + '<div class="m">' + esc(w.pos + ' ' + w.cn) + '　<span style="color:#bfe9ff">' + esc(w.ipa) + '</span></div>'
          + '<div class="b">' + esc(w.brk) + '</div>'
          + '<div class="e">' + esc(w.en) + '<br>' + esc(w.cn2) + '</div>'
          + '<div class="f">来源：' + esc(bkObj ? bkObj.name : '') + ' · 累计答错 ' + mInfo.count + ' 次</div></div>';
      });
      s += '</div>';
      b.innerHTML = s;
      const pmBtn = $('#btnPracticeMistakes');
      if (pmBtn) pmBtn.onclick = () => Game.launchMode('review', Game.state === 'title');
      b.querySelectorAll('button[data-say-w]').forEach(x => { x.onclick = () => Audio.speak(x.dataset.sayW); });
      b.querySelectorAll('button[data-del-m]').forEach(x => {
        x.onclick = () => { delete Store.d.mistakes[x.dataset.delM]; Store.save(); Audio.play('click'); this.renderBook(); };
      });
      return;
    }

    if (this.bookTab === 'affix') {
      let s = '<div class="agrid">';
      for (const k in AFFIX) {
        const a = AFFIX[k];
        s += '<div class="acard"><b class="c-' + (a.kind === 'pre' ? 'pre' : a.kind === 'suf' ? 'suf' : 'q') + '">' + esc(a.t) + '</b><span class="k">' + KIND_CN[a.kind] + '</span> <span>' + esc(a.cn) + '</span><div class="x">' + esc(a.note) + '</div><div class="x">' + a.eg.map(esc).join(' / ') + '</div></div>';
      }
      s += '</div>';
      b.innerHTML = s;
      return;
    }

    // 开源词库源与 port 词根说明
    b.innerHTML = '<div class="rootbox">'
      + '<h3>GitHub 开源词库致谢与格式兼容</h3>'
      + '<div>本游戏集成并兼容以下 GitHub 开源英语词库项目，涵盖<b>初中、高中、四级 (CET-4)、六级 (CET-6) 与考研英语</b>全阶段词汇：</div>'
      + '<div class="fam" style="margin-top:.6em">'
      + OPEN_REPO_REFS.map(r => '<div><b>' + esc(r.name) + '</b> <small style="color:#ffd95a">[' + esc(r.license) + ']</small><br><small style="color:#cfe6ff">' + esc(r.desc) + '</small><br><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url) + '</a></div>').join('')
      + '</div>'
      + '<h3 style="margin-top:1em">经典词根：port = 搬运 · 港口</h3>'
      + '<div>词根 port 来自拉丁语 <b>portare</b>（拿、运、携带）与 <b>porta</b>（城门、港口）。记忆口诀：<b>前缀定方向，词根定核心，后缀定词性。</b></div>'
      + '<div class="fam">' + PORT_FAMILY.map(f => '<div><b>' + esc(f[0]) + '</b> ' + esc(f[1]) + '<br><small style="color:#bfe9ff">' + esc(f[2]) + '</small></div>').join('') + '</div>'
      + '</div>';
  },

  _renderBookWordsOnly() {
    const b = this.el.bookBody, curB = Vocab.curBook();
    let ids = this.bookScope === 'chap' ? WORD_IDS.slice() : curB.ids.slice();
    if (this.bookScope === 'done') ids = ids.filter(id => Vocab.isSolved(id));
    if (this.bookQuery) {
      const q = this.bookQuery.toLowerCase();
      ids = ids.filter(id => {
        const w = curB.map[id] || WORDS[id];
        return w && (w.word.toLowerCase().indexOf(q) >= 0 || w.cn.indexOf(q) >= 0 || (w.brk && w.brk.toLowerCase().indexOf(q) >= 0));
      });
    }
    const PAGE = 24;
    const totalPages = Math.max(1, Math.ceil(ids.length / PAGE));
    this.bookPage = clamp(this.bookPage, 0, totalPages - 1);
    const slice = ids.slice(this.bookPage * PAGE, (this.bookPage + 1) * PAGE);

    let s = '<div class="wgrid">';
    if (!slice.length) {
      s += '<div class="wcard">未找到匹配的词条。可在「开源词库中心」拉取 GitHub 全量词库或切换筛选条件。</div>';
    } else {
      slice.forEach(id => {
        const w = curB.map[id] || WORDS[id], st = Vocab.isSolved(id), r = SRS.get(id);
        s += '<div class="wcard' + (st ? ' done' : '') + '"><div class="w">' + wordHTML(w.parts)
          + '<button data-say-w="' + esc(w.word) + '" title="朗读">🔊</button>'
          + '<span class="pips">' + [0, 1, 2].map(k => '<i class="' + (st && k < st.stars ? 'on' : '') + '"></i>').join('') + '</span></div>'
          + '<div class="m">' + esc(w.pos + ' ' + w.cn) + '　<span style="color:#bfe9ff">' + esc(w.ipa) + '</span></div>'
          + '<div class="b">' + esc(w.brk) + '</div>'
          + '<div class="e">' + esc(w.en) + '<br>' + esc(w.cn2) + '</div>'
          + (w.family && w.family.length ? '<div class="f">同族/短语：' + w.family.map(esc).join(' · ') + '</div>' : '')
          + (r.seen ? '<div class="f">SRS ✓ ' + r.right + ' · ✗ ' + r.wrong + ' · 下次 ' + SRS.nextText(id) + '</div>' : '')
          + '</div>';
      });
    }
    s += '</div>';
    if (totalPages > 1) {
      s += '<div class="pager">'
        + '<button class="btn small ghost" id="pgPrev"' + (this.bookPage <= 0 ? ' disabled' : '') + '>◀ 上一页</button>'
        + '<span>第 ' + (this.bookPage + 1) + ' / ' + totalPages + ' 页（共 ' + ids.length + ' 词）</span>'
        + '<button class="btn small ghost" id="pgNext"' + (this.bookPage >= totalPages - 1 ? ' disabled' : '') + '>下一页 ▶</button>'
        + '</div>';
    }
    b.innerHTML = s;
    b.querySelectorAll('button[data-say-w]').forEach(x => { x.onclick = () => Audio.speak(x.dataset.sayW); });
    const prev = $('#pgPrev'), next = $('#pgNext');
    if (prev) prev.onclick = () => { this.bookPage--; Audio.play('click'); this._renderBookWordsOnly(); b.scrollTop = 0; };
    if (next) next.onclick = () => { this.bookPage++; Audio.play('click'); this._renderBookWordsOnly(); b.scrollTop = 0; };
  },

  renderAch() {
    const A = Store.d.ach;
    this.el.achBody.innerHTML = ACH.map(a => '<div class="ach' + (A[a.id] ? ' on' : '') + '"><div class="ai">' + a.icon + '</div><div><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + (A[a.id] ? ' · 已解锁' : '') + '</span></div></div>').join('');
  },

  bind() {
    const e = this.el;
    const on = (id, fn) => { if (e[id]) e[id].addEventListener('click', ev => { Audio.unlock(); fn(ev); }); };
    on('btnStart', () => Game.launchMode(Store.d.mode || 'expedition', true));
    on('btnContinue', () => Game.launchMode(Store.d.mode || 'expedition', true));
    on('btnPrevChap', () => {
      const b = Vocab.curBook(), bs = Store.bookState(b.id), tot = Vocab.chapterCount(b.id);
      Vocab.activate(b.id, { order: 'seq', chapter: (bs.chapter - 1 + tot) % tot });
      Audio.play('click'); this.renderTitle();
    });
    on('btnNextChap', () => {
      const b = Vocab.curBook(), bs = Store.bookState(b.id), tot = Vocab.chapterCount(b.id);
      if (bs.order === 'rnd') Vocab.activate(b.id, { reshuffle: true });
      else Vocab.activate(b.id, { order: 'seq', chapter: (bs.chapter + 1) % tot });
      Audio.play('click'); this.renderTitle();
    });
    on('btnOrderToggle', () => {
      const b = Vocab.curBook(), bs = Store.bookState(b.id);
      Vocab.activate(b.id, { order: bs.order === 'rnd' ? 'seq' : 'rnd', reshuffle: true });
      Audio.play('click'); this.renderTitle();
    });
    on('btnOpenVocab', () => this.open('vocabModal'));
    on('btnVocab2', () => this.open('vocabModal'));
    on('vocabBack', () => this.back());
    on('vocabStartNow', () => Game.launchMode(Store.d.mode || 'expedition', Game.state === 'title'));

    if (e.vocabFileInput) {
      e.vocabFileInput.addEventListener('change', ev => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = Vocab.importText(f.name, reader.result);
          e.vocabStatus.classList.remove('hidden');
          e.vocabStatus.textContent = res.msg;
          Audio.play(res.ok ? 'correct' : 'wrong');
          this.renderVocabModal();
        };
        reader.readAsText(f, 'utf-8');
        ev.target.value = '';
      });
    }

    on('btnBook2', () => this.open('book'));
    on('btnAch', () => this.open('ach'));
    on('btnSet', () => this.open('settings'));
    on('pResume', () => { this.closeAll(); Game.toPlay(); });
    on('pVocab', () => this.open('vocabModal'));
    on('pNextChap', () => Game.nextChapter());
    on('pLevels', () => e.levelGrid.classList.toggle('hidden'));
    on('pBook', () => this.open('book'));
    on('pAch', () => this.open('ach'));
    on('pSet', () => this.open('settings'));
    on('pTitle', () => Game.toTitle());
    on('setBack', () => this.back());
    on('bookBack', () => this.back());
    on('achBack', () => this.back());
    on('btnQuickVocab', () => this.open('vocabModal'));
    on('btnModeSwitch', () => Game.pause());
    on('btnHint', () => Game.hint());
    on('btnBook', () => this.open('book'));
    on('btnPause', () => Game.pause());
    on('cardSpeak', ev => { ev.stopPropagation(); if (Game.cardOpen && WORDS[Game.cardOpen.id]) Audio.speak(WORDS[Game.cardOpen.id].word); });
    on('card', () => Game.closeCard());
    on('resume', () => Game.toPlay());
    e.bookTabs.querySelectorAll('.tab').forEach(t => {
      t.addEventListener('click', () => { this.bookTab = t.dataset.tab; this.bookPage = 0; Audio.play('click'); this.renderBook(); });
    });
    window.addEventListener('pointerdown', () => Audio.unlock(), { passive: true });
    window.addEventListener('keydown', () => Audio.unlock());
  }
});

Object.assign(Game, {
  toTitle() {
    UI.closeAll();
    this.stopSubModes(true);
    this.state = 'title'; this.cardOpen = null; this.sumOpen = null;
    Player.playing = false; Player.frozen = false;
    UI.show('hud', false); UI.show('touch', false); UI.show('card', false); UI.show('summary', false);
    UI.setScreen('title');
  },
  reviewFromTitle() {
    this.launchMode('review', true);
  },
  updatePrompt() {
    if (typeof SpellMode !== 'undefined' && SpellMode.active) { HUD.prompt(null); return; }
    const t = Player.target, key = IS_TOUCH ? '击打' : '<kbd>左键</kbd> 击打';
    let s = null;
    if (t && t.type === 'option') {
      const o = t.altar.options[t.idx];
      if (!o) s = null;
      else if (t.altar.kind === 'review') s = (Review.active || StormMode.active || SonarMode.active) ? (key + ' <b style="color:' + o.color + '">[' + (t.idx + 1) + '] ' + esc(o.text) + '</b>') : null;
      else if (this.armed && !this.solved) s = o.state === 'idle' ? (key + ' <b style="color:' + o.color + '">[' + (t.idx + 1) + '] ' + esc(o.text) + '</b> 方块') : (o.state === 'wrong' ? '这个方块已排除' : '已排除');
      else if (!this.solved) s = '走近祭坛后再击打';
    } else if (t && t.type === 'tutbtn') s = World.tut.state === 'sync' && !World.tut.done[t.idx] ? (IS_TOUCH ? '点击' : '<kbd>左键</kbd> 点击') + '同步规则按钮' : null;
    else if (t && t.type === 'card') { const w = WORDS[t.id]; s = w ? ((IS_TOUCH ? '点击' : '<kbd>左键</kbd> ') + '查看 ' + esc(w.word) + ' 知识卡') : null; }
    else if (t && t.type === 'home') s = (IS_TOUCH ? '点击' : '<kbd>左键</kbd> ') + '返回港口广场';
    else if (this.state === 'play' && !this.inSubMode()) {
      const ra = World.reviewAltar;
      if (Math.hypot(Player.pos.x - ra.pos.x, Player.pos.z - ra.pos.z) < 11) s = '<kbd>E</kbd> 开启潮汐复习 · <kbd>V</kbd> 切换五大玩法';
    }
    HUD.prompt(s);
  }
});

/* ---------- 玩家钩子与按键路由 ---------- */
Player.hooks.hit = tgt => Game.hit(tgt);
Player.hooks.fell = () => Game.fall();
Player.hooks.lockLost = () => { if (!UI.screen && !Game.cardOpen && !Game.sumOpen && !Player.noAutoLock) Game.pause(); };
Player.hooks.lockFail = () => HUD.toast('提示：可直接点击 3D 方块或按数字键 1-4 选词，按住鼠标拖动可转向', 4600);
Player.hooks.key = code => {
  if (code === 'Escape' || code === 'KeyP') {
    if (Game.cardOpen) Game.closeCard();
    else if (UI.screen) UI.back();
    else Game.pause();
    return;
  }
  if (Game.cardOpen) { if (code === 'KeyE' || code === 'Enter' || code === 'Space' || code === 'KeyF') Game.closeCard(); return; }
  if (Game.sumOpen || UI.screen) return;
  if (Game.state !== 'play' && Game.state !== 'finale') return;

  // 数字键 1-6 快速击打对应选项方块
  const dm = code.match(/^(?:Digit|Numpad)([1-6])$/);
  if (dm) { Game.quickPick(+dm[1] - 1); return; }

  switch (code) {
    case 'KeyE': case 'KeyF': case 'Enter': Game.hit(Player.target); break;
    case 'KeyH': Game.hint(); break;
    case 'KeyV': Game.pause(); break;
    case 'Tab': case 'KeyB': UI.open('book'); break;
    case 'KeyM': {
      const S = Store.d.settings; S.master = S.master > 0 ? 0 : .8; applySettings(); Store.save();
      HUD.toast(S.master > 0 ? '🔊 声音已开启' : '🔇 已静音'); break;
    }
    case 'KeyR':
      if (Review.active) { const q = Review.qs[Review.i]; if (q && q.speak) Audio.speak(q.speak); }
      else if (SonarMode.active) SonarMode.replay(false);
      break;
    case 'KeyG':
      if (SonarMode.active) SonarMode.replay(true);
      break;
    default: break;
  }
};

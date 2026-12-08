/* =====================================================================
 * 12-vocab-engine.js  ·  开源词库管理、GitHub 云端拉取、本地导入、动态 3D 关卡与迷惑项引擎
 * ===================================================================== */
const MODES = [
  { id: 'expedition', icon: '⚓', name: '海港闯关', tag: '8关 3D 机关', desc: '漫游 8 座港口关卡，词根拼装、例句挖空与释义配对解锁水闸、虹桥与传送门' },
  { id: 'storm',      icon: '⚡', name: '极速风暴', tag: '60s 限时连击', desc: '60 秒街机快节奏击打方块！3 连击奖励 +3 秒，冲击各词库最高分榜' },
  { id: 'spell',      icon: '⌨️', name: '拼写铸造', tag: '听音键盘默写', desc: '听发音看释义与语境线索，敲击键盘将 3D 黄金字母方块铸造成词' },
  { id: 'sonar',      icon: '🎧', name: '声呐听辨', tag: '盲听近形辨析', desc: '纯听朗读辨别词义与高迷惑近形词方块，专攻中高考、四六级与考研听力' },
  { id: 'review',     icon: '🌊', name: '潮汐复习', tag: 'SRS + 错题本', desc: '艾宾浩斯间隔重复结合自动错题本，多题型滚动消灭薄弱词汇' }
];

const Vocab = (() => {
  const books = {};
  let activeBookId = 'kaoyan';
  let activePoolIds = [];
  const loadingMap = {};

  function heuristicSplit(word) {
    const wl = word.toLowerCase();
    const pres = ['trans', 'inter', 'super', 'under', 'over', 'anti', 'auto', 'post', 'con', 'com', 'sub', 'sup', 'pre', 'pro', 'per', 'dis', 'mis', 'non', 'out', 're', 'in', 'im', 'ex', 'de', 'un', 'en', 'ad', 'ac', 'op'];
    const sufs = ['ation', 'ition', 'unity', 'ment', 'able', 'ible', 'ness', 'less', 'tion', 'sion', 'ance', 'ence', 'ency', 'ful', 'ous', 'ive', 'ity', 'ist', 'ism', 'ize', 'ate', 'ent', 'ant', 'er', 'or', 'al', 'ic', 'ly'];
    let pHit = '';
    for (let i = 0; i < pres.length; i++) {
      const p = pres[i];
      if (wl.indexOf(p) === 0 && wl.length - p.length >= 4) { pHit = p; break; }
    }
    const rest = pHit ? wl.slice(pHit.length) : wl;
    let sHit = '';
    for (let i = 0; i < sufs.length; i++) {
      const s = sufs[i];
      if (rest.length - s.length >= 3 && rest.slice(-s.length) === s) { sHit = s; break; }
    }
    if (!pHit && !sHit) return [[word, 'root']];
    const out = [];
    let idx = 0;
    if (pHit) { out.push([word.slice(0, pHit.length), 'pre']); idx += pHit.length; }
    const rEnd = word.length - (sHit ? sHit.length : 0);
    out.push([word.slice(idx, rEnd), 'root']);
    if (sHit) out.push([word.slice(rEnd), 'suf']);
    return out;
  }

  function tupleToWord(rec, bookMeta) {
    const w = String(rec[0] || '').trim();
    const id = w.toLowerCase();
    const ipa = rec[1] || '';
    const pos = rec[2] || 'n.';
    const cn = rec[3] || '';
    const rem = rec[4] || '';
    const en = rec[5] || '';
    const cn2 = rec[6] || '';
    const rels = Array.isArray(rec[7]) ? rec[7] : [];
    const exactParts = Array.isArray(rec[8]) && rec[8].length > 1 ? rec[8] : null;
    const parts = exactParts || heuristicSplit(w);
    const gloss = cn.replace(/[；;]/g, '·').slice(0, 12);
    let brk = rem;
    if (!brk) {
      if (parts.length > 1) {
        brk = parts.map(p => p[0] + '（' + (AFFIX[p[0].toLowerCase()] ? AFFIX[p[0].toLowerCase()].cn : KIND_CN[p[1]]) + '）').join(' + ') + ' → ' + cn;
      } else {
        brk = pos + ' ' + cn + (ipa ? ' · 音标 ' + ipa : '');
      }
    }
    return {
      id,
      word: w,
      parts,
      exactSplit: !!exactParts,
      ipa: ipa || '/-/',
      pos,
      cn,
      gloss: gloss || cn,
      brk,
      en: en || ('Remember the key word "' + w + '" in context.'),
      cn2: cn2 || ('在语境中掌握核心词汇：' + w + '（' + cn + '）。'),
      family: rels.length ? rels : [w + ' 核心词'],
      tags: [bookMeta.short, bookMeta.tag, 'GitHub开源词库'],
      bookId: bookMeta.id
    };
  }

  function init() {
    // 1. 经典 port 专项
    books.port = {
      id: 'port', name: 'port 词根专项', short: 'port词根', icon: '⚓', tag: '经典词根家族',
      totalFull: 8, totalCore: 8, builtinCount: 8, tierLoaded: 'full',
      repoUrl: 'https://github.com/KyleBing/english-vocabulary',
      desc: '原版 8 词词根拆解教学线（import / export / transport / portable / support / report / passport / opportunity）',
      map: Object.assign({}, PORT_WORDS),
      ids: PORT_WORD_IDS.slice()
    };
    // 2. 五大 GitHub 开源词库
    BOOK_CATALOG.forEach(meta => {
      const map = {}, ids = [];
      const rawList = BUILTIN_PACKS[meta.id] || [];
      rawList.forEach(rec => {
        const w = tupleToWord(rec, meta);
        if (w.id && !map[w.id]) { map[w.id] = w; ids.push(w.id); }
      });
      books[meta.id] = Object.assign({}, meta, { tierLoaded: 'builtin', map, ids });
    });
    // 3. 自定义词库
    rebuildCustomBook();
  }

  function rebuildCustomBook() {
    const cb = Store.d.customBook || { name: '自定义导入词库', words: [] };
    const meta = { id: 'custom', name: cb.name || '自定义导入词库', short: '自定义', icon: '📂', tag: '本地导入' };
    const map = {}, ids = [];
    (cb.words || []).forEach(rec => {
      const w = tupleToWord(rec, meta);
      if (w.id && !map[w.id]) { map[w.id] = w; ids.push(w.id); }
    });
    books.custom = {
      id: 'custom', name: meta.name, short: '自定义', icon: '📂', tag: '本地词表导入',
      totalFull: ids.length, totalCore: ids.length, builtinCount: ids.length, tierLoaded: 'custom',
      repoUrl: 'https://github.com/KyleBing/english-vocabulary',
      desc: ids.length ? ('已从本地导入 ' + ids.length + ' 个自定义词条') : '支持导入 GitHub 开源词库 JSON / JSONL / TXT / TSV 文件',
      map, ids
    };
  }

  function listBooks() {
    const arr = ['chuzhong', 'gaozhong', 'cet4', 'cet6', 'kaoyan', 'port'].map(k => books[k]).filter(Boolean);
    if (books.custom && books.custom.ids.length > 0) arr.push(books.custom);
    return arr;
  }

  function getBook(id) { return books[id] || books.kaoyan || books.port; }
  function curBook() { return getBook(activeBookId); }

  function chapterCount(bookId) {
    const b = getBook(bookId || activeBookId);
    return Math.max(1, Math.ceil(b.ids.length / 8));
  }

  function getChapterIds(bookId) {
    const b = getBook(bookId || activeBookId);
    if (b.id === 'port') return PORT_WORD_IDS.slice();
    const bs = Store.bookState(b.id);
    const total = b.ids.length;
    if (!total) return PORT_WORD_IDS.slice();
    if (bs.order === 'rnd') {
      const rnd = makeRng((hashStr(b.id) ^ (bs.seed || 1) ^ ((bs.chapter + 1) * 2654435761)) >>> 0);
      return shuffle(b.ids, rnd).slice(0, 8);
    }
    const maxChap = Math.max(1, Math.ceil(total / 8));
    bs.chapter = clamp(bs.chapter | 0, 0, maxChap - 1);
    const start = bs.chapter * 8;
    const slice = b.ids.slice(start, start + 8);
    if (slice.length < 8) {
      for (let i = 0; slice.length < 8 && i < total; i++) {
        if (slice.indexOf(b.ids[i]) < 0) slice.push(b.ids[i]);
      }
    }
    return slice;
  }

  /* 近形/近音高迷惑干扰词挑选 */
  function similarWords(targetId, poolIds, count, rnd) {
    const b = curBook(), tw = b.map[targetId] || WORDS[targetId];
    if (!tw) return [];
    const s = tw.word.toLowerCase();
    const cands = poolIds.filter(id => id !== targetId && (b.map[id] || WORDS[id]));
    const scored = cands.map(id => {
      const ow = (b.map[id] || WORDS[id]).word.toLowerCase();
      let sc = 0;
      if (ow[0] === s[0]) sc += 4;
      if (ow.slice(0, 2) === s.slice(0, 2)) sc += 5;
      if (ow.slice(-2) === s.slice(-2)) sc += 4;
      if (Math.abs(ow.length - s.length) <= 1) sc += 3;
      else if (Math.abs(ow.length - s.length) <= 2) sc += 1;
      for (let i = 0; i < s.length - 1; i++) {
        if (ow.indexOf(s.slice(i, i + 2)) >= 0) sc += 1.5;
      }
      sc += rnd() * 1.2;
      return { id, sc };
    });
    scored.sort((a, b2) => b2.sc - a.sc);
    return scored.slice(0, count).map(x => x.id);
  }

  function maskWordInSentence(en, word) {
    if (!en || !word) return '';
    const stem = word.length >= 5 ? word.slice(0, word.length - 1) : word;
    const re = new RegExp('\\b' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-zA-Z]*\\b', 'gi');
    if (!re.test(en)) return '';
    return en.replace(re, '______');
  }

  /* 为任意 8 个开源词动态生成 8 座海港 3D 祭坛关卡 */
  function buildDynamicLevels(ids, book) {
    const pool = book.ids.length >= 8 ? book.ids : PORT_WORD_IDS;
    return STAGE_ANCHORS.map((anc, idx) => {
      const wid = ids[idx % ids.length];
      const w = book.map[wid] || WORDS[wid];
      const rnd = makeRng((hashStr(book.id + ':' + wid) ^ ((idx + 1) * 0x9e3779b9)) >>> 0);
      const simIds = similarWords(wid, pool, 6, rnd);
      const wrong = {};

      // 题型 1：拥有精确词根/词缀拆分的单词 → 3D 词缀方块拼装
      const nonRootSlots = w.parts.map((p, pi) => ({ t: p[0], kind: p[1], pi })).filter(x => x.kind !== 'root');
      if (w.exactSplit && nonRootSlots.length >= 1 && nonRootSlots.length <= 2 && idx % 3 !== 2) {
        const chosen = nonRootSlots.slice(0, 2);
        const slots = chosen.map(s => ({ kind: s.kind, ans: s.t, partIdx: s.pi }));
        const options = chosen.map(s => {
          const sameKind = Object.keys(AFFIX).filter(k => AFFIX[k].kind === s.kind && k.toLowerCase() !== s.t.toLowerCase());
          const picks = shuffle(sameKind, rnd).slice(0, chosen.length === 2 ? 2 : 3);
          picks.forEach(pk => {
            const af = AFFIX[pk];
            wrong[pk] = pk + ' 表示「' + (af ? af.cn : '') + '」，拼不出「' + w.cn + '」（目标词：' + w.word + '）。';
          });
          return shuffle([s.t].concat(picks), rnd);
        });
        return {
          n: anc.n, word: wid, name: anc.stageName + ' · 词素拼装', mech: anc.mech,
          pos: anc.pos, cp: anc.cp, cpEnd: anc.cpEnd, puzzleKind: 'affix',
          clue: {
            icon: anc.icon,
            title: w.pos + ' ' + w.cn,
            sub: '补全缺失的词缀方块，拼出对应单词启动' + anc.stageName
          },
          slots,
          options,
          hints: [
            '词根助记：' + w.brk,
            '音标线索：' + w.ipa + (w.family && w.family[0] ? ' · 同族/搭配：' + w.family[0] : ''),
            '观察全息释义「' + w.cn + '」，已为你排除一个干扰词缀方块'
          ],
          wrong,
          lines: {
            enter: ['第 ' + anc.n + ' 关 · ' + anc.stageName + '（' + book.short + '）', '目标释义：「' + w.pos + ' ' + w.cn + '」——击打正确的词缀方块！'],
            solve: [w.word + '（' + w.cn + '）拼装成功！', anc.actText],
            after: ['助记：' + w.brk]
          }
        };
      }

      // 题型 2：英文例句语境挖空 → 击打正确的英文单词方块
      const cloze = maskWordInSentence(w.en, w.word);
      if (cloze && idx % 2 === 0) {
        const distWords = simIds.slice(0, 3).map(id => (book.map[id] || WORDS[id]));
        const opts = shuffle([w.word].concat(distWords.map(d => d.word)), rnd);
        distWords.forEach(d => { wrong[d.word] = d.word + ' 意为「' + d.pos + ' ' + d.cn + '」，不符合本句语境。'; });
        return {
          n: anc.n, word: wid, name: anc.stageName + ' · 语境填空', mech: anc.mech,
          pos: anc.pos, cp: anc.cp, cpEnd: anc.cpEnd, puzzleKind: 'cloze',
          stageSeq: [{ t: '?', kind: 'word', slot: true, ans: w.word }],
          clue: {
            icon: anc.icon,
            title: cloze.length > 54 ? (w.pos + ' ' + w.cn) : cloze,
            sub: (cloze.length > 54 ? cloze + ' ' : '') + '（' + w.pos + ' ' + w.cn + '）'
          },
          slots: [{ kind: 'word', ans: w.word }],
          options: [opts],
          hints: [
            '首尾字母与音标提示：' + w.word[0] + '...' + w.word.slice(-1) + '（' + w.ipa + '）',
            '助记拆解：' + w.brk,
            '例句译文：' + w.cn2
          ],
          wrong,
          lines: {
            enter: ['第 ' + anc.n + ' 关 · ' + anc.stageName + ' · 语境破题', '根据例句与释义「' + w.cn + '」，击打正确的单词方块！'],
            solve: [w.word + ' —— ' + w.pos + ' ' + w.cn + '！', anc.actText],
            after: [w.en + ' ' + w.cn2]
          }
        };
      }

      // 题型 3：交替「看词选义」与「看义选词」
      if (idx % 2 === 1) {
        // 看英文单词 → 击打中文释义方块
        const distWords = shuffle(pool.filter(id => id !== wid), rnd).slice(0, 5).map(id => book.map[id] || WORDS[id]).filter(d => d && d.cn !== w.cn).slice(0, 3);
        const opts = shuffle([w.cn].concat(distWords.map(d => d.cn)), rnd);
        distWords.forEach(d => { wrong[d.cn] = '「' + d.cn + '」对应的英文是 ' + d.word + '。再仔细看看 ' + w.word + '！'; });
        return {
          n: anc.n, word: wid, name: anc.stageName + ' · 辨词识义', mech: anc.mech,
          pos: anc.pos, cp: anc.cp, cpEnd: anc.cpEnd, puzzleKind: 'mean',
          stageSeq: [{ t: w.word, kind: 'root', slot: false }, { t: '?', kind: 'suf', slot: true, ans: w.cn }],
          clue: {
            icon: anc.icon,
            title: w.word + '  ' + w.ipa,
            sub: '词性 ' + w.pos + ' · 请击打该单词对应的中文释义方块'
          },
          slots: [{ kind: 'word', ans: w.cn }],
          options: [opts],
          optSub: '释义',
          hints: [
            '助记线索：' + w.brk,
            '语境例句：' + w.en,
            '派生/搭配：' + (w.family || []).join(' · ')
          ],
          wrong,
          lines: {
            enter: ['第 ' + anc.n + ' 关 · 辨词识义：' + w.word, '击打代表「' + w.word + '」正确释义的方块，开启' + anc.stageName + '！'],
            solve: [w.word + ' = ' + w.cn + '！', anc.actText],
            after: ['助记：' + w.brk]
          }
        };
      } else {
        // 看中文释义 → 击打英文近形词方块
        const distWords = simIds.slice(0, 3).map(id => book.map[id] || WORDS[id]);
        const opts = shuffle([w.word].concat(distWords.map(d => d.word)), rnd);
        distWords.forEach(d => { wrong[d.word] = d.word + ' 意为「' + d.pos + ' ' + d.cn + '」，不是「' + w.cn + '」。'; });
        return {
          n: anc.n, word: wid, name: anc.stageName + ' · 猎词解锁', mech: anc.mech,
          pos: anc.pos, cp: anc.cp, cpEnd: anc.cpEnd, puzzleKind: 'word',
          stageSeq: [{ t: '?', kind: 'pre', slot: true, ans: w.word }],
          clue: {
            icon: anc.icon,
            title: w.pos + ' ' + w.cn,
            sub: '在近形干扰词中击打正确的英文单词方块'
          },
          slots: [{ kind: 'word', ans: w.word }],
          options: [opts],
          hints: [
            '首字母与音标：' + w.word[0] + '...（共 ' + w.word.length + ' 字母）· ' + w.ipa,
            '助记拆解：' + w.brk,
            '语境线索：' + (cloze || w.cn2)
          ],
          wrong,
          lines: {
            enter: ['第 ' + anc.n + ' 关 · 猎词解锁', '哪一个英文方块表示「' + w.pos + ' ' + w.cn + '」？'],
            solve: [w.word + ' —— ' + w.cn + '！', anc.actText],
            after: [w.en]
          }
        };
      }
    });
  }

  /* 激活指定词库与章节，实时同步 WORDS / WORD_IDS / LEVELS 与 3D 场景 */
  function activate(bookId, opts) {
    opts = opts || {};
    if (!books[bookId] || !books[bookId].ids.length) bookId = 'kaoyan';
    activeBookId = bookId;
    Store.d.bookId = bookId;
    const b = books[bookId];
    const bs = Store.bookState(bookId);
    if (opts.chapter != null) bs.chapter = clamp(opts.chapter | 0, 0, chapterCount(bookId) - 1);
    if (opts.order) bs.order = opts.order;
    if (opts.reshuffle) bs.seed = ((bs.seed || 1) + 1) >>> 0;

    // 同步全局 WORDS 字典（保证全词库单词在任意模式下均可查可读）
    for (const k in WORDS) delete WORDS[k];
    Object.assign(WORDS, PORT_WORDS, b.map);

    activePoolIds = b.ids.slice();
    const chapIds = getChapterIds(bookId);
    WORD_IDS.length = 0;
    chapIds.forEach(id => WORD_IDS.push(id));

    // 构建当前 8 关数据
    const newLevels = bookId === 'port' ? PORT_LEVELS.map(l => Object.assign({}, l)) : buildDynamicLevels(chapIds, b);
    LEVELS.length = 0;
    newLevels.forEach(l => LEVELS.push(l));

    // 同步当前词库进度镜像至 Store.d.progress.solved（保持兼容）
    Store.d.progress.level = bs.level || 0;
    Store.d.progress.finale = !!bs.finale;
    Store.d.progress.finaleShown = !!bs.finaleShown;

    // 统计体验过的不同开源词库数量，解锁「博览词海」成就
    const triedCount = Object.keys(Store.d.books || {}).filter(k => Object.keys((Store.d.books[k] && Store.d.books[k].solved) || {}).length > 0).length;
    if (triedCount >= 2 && typeof Game !== 'undefined' && Game.unlock) Game.unlock('polyglot');

    Store.save();
    if (typeof World !== 'undefined' && World.altars && World.altars.length === 8 && World.rebuildCampaign) {
      World.rebuildCampaign();
    }
    return b;
  }

  function markSolved(wordId, stars, elSec) {
    const bs = Store.bookState(activeBookId);
    const prev = bs.solved[wordId];
    const rec = { stars: Math.max(stars, prev ? prev.stars : 0), time: prev ? Math.min(prev.time, elSec) : elSec };
    bs.solved[wordId] = rec;
    Store.d.progress.solved[wordId] = rec;
    // 计算当前章节已通关进度
    let chapLevel = 0;
    for (let i = 0; i < WORD_IDS.length; i++) {
      if (bs.solved[WORD_IDS[i]]) chapLevel = i + 1;
    }
    bs.level = Math.max(bs.level || 0, chapLevel);
    Store.d.progress.level = bs.level;
    // 若在错题本中且连续答对则减轻错题权重
    if (stars >= 2 && Store.d.mistakes[wordId]) {
      Store.d.mistakes[wordId].count = Math.max(0, Store.d.mistakes[wordId].count - 1);
      if (Store.d.mistakes[wordId].count === 0) delete Store.d.mistakes[wordId];
    }
    Store.save();
  }

  function isSolved(wordId) {
    const bs = Store.bookState(activeBookId);
    return bs.solved[wordId] || (activeBookId === 'port' ? Store.d.progress.solved[wordId] : null) || null;
  }

  function recordMistake(wordId) {
    if (!wordId) return;
    const m = Store.d.mistakes[wordId] || { count: 0, bookId: activeBookId, last: 0 };
    m.count++;
    m.bookId = activeBookId;
    m.last = Date.now();
    Store.d.mistakes[wordId] = m;
    Store.save();
  }

  /* 解析单行 KyleBing sentence.jsonl / simple.jsonl / full.jsonl */
  function parseKyleJsonObj(obj, meta) {
    if (!obj || typeof obj !== 'object') return null;
    // sentence / simple / json 格式
    if (obj.word && (obj.translations || obj.trans)) {
      const w = String(obj.word).trim();
      if (!/^[a-zA-Z]{2,18}$/.test(w)) return null;
      const trs = obj.translations || [];
      let pos = 'n.', cn = '';
      if (trs.length) {
        pos = (trs[0].type || 'n').replace(/\.$/, '') + '.';
        cn = trs.slice(0, 2).map(x => String(x.translation || '').split(/[；;，,]/)[0].trim()).filter(Boolean).join('；');
      } else if (Array.isArray(obj.trans)) {
        cn = String(obj.trans[0] || '').split(/[；;，,]/)[0].trim();
      }
      if (!cn) return null;
      const ipa = obj.us ? '/' + String(obj.us).replace(/^\/|\/$/g, '') + '/' : (obj.uk ? '/' + String(obj.uk).replace(/^\/|\/$/g, '') + '/' : '');
      const s0 = (obj.sentences && obj.sentences[0]) || null;
      const en = s0 ? String(s0.sentence || '').trim() : '';
      const cn2 = s0 ? String(s0.translation || '').trim() : '';
      const rels = (obj.phrases || []).slice(0, 3).map(p => (p.phrase + ' ' + String(p.translation || '').split(/[；;]/)[0]).trim());
      return tupleToWord([w, ipa, pos, cn.slice(0, 18), '', en, cn2, rels, null], meta);
    }
    // RealKai42/qwerty-learner 格式: { name: "cancel", trans: ["取消"], usphone: "...", ukphone: "..." }
    if (obj.name && obj.trans) {
      const w = String(obj.name).trim();
      if (!/^[a-zA-Z]{2,18}$/.test(w)) return null;
      const trStr = Array.isArray(obj.trans) ? obj.trans.join('；') : String(obj.trans);
      const cn = trStr.split(/[；;，,]/).slice(0, 2).join('；').slice(0, 18).trim();
      if (!cn) return null;
      const ph = obj.usphone || obj.ukphone || '';
      const ipa = ph ? '/' + String(ph).replace(/^\/|\/$/g, '') + '/' : '';
      return tupleToWord([w, ipa, '', cn, '', '', '', [], null], meta);
    }
    // kajweb / full.jsonl 格式
    if (obj.headWord && obj.content && obj.content.word) {
      const w = String(obj.headWord).trim();
      if (!/^[a-zA-Z]{2,18}$/.test(w)) return null;
      const c = obj.content.word.content || {};
      const tr = (c.trans && c.trans[0]) || {};
      const cn = String(tr.tranCn || '').split(/[；;，,]/).slice(0, 2).join('；').slice(0, 18).trim();
      if (!cn) return null;
      const pos = tr.pos ? (tr.pos.replace(/\.$/, '') + '.') : 'n.';
      const ph = c.usphone || c.ukphone || '';
      const ipa = ph ? '/' + String(ph).replace(/^\/|\/$/g, '') + '/' : '';
      const s0 = (c.sentence && c.sentence.sentences && c.sentence.sentences[0]) || null;
      const rem = (c.remMethod && c.remMethod.val) || '';
      return tupleToWord([w, ipa, pos, cn, rem, s0 ? s0.sContent : '', s0 ? s0.sCn : '', [], null], meta);
    }
    return null;
  }

  /* 从 GitHub (jsDelivr CDN) 在线拉取全量/乱序核心开源词库 */
  async function loadFromGithub(bookId, tier, onStatus) {
    const b = books[bookId];
    if (!b || (!b.cdnCore && !b.cdnFull)) return { ok: false, msg: '该词库已包含完整数据' };
    if (loadingMap[bookId]) return { ok: false, msg: '正在下载中，请稍候…' };
    const url = tier === 'full' ? b.cdnFull : b.cdnCore;
    loadingMap[bookId] = true;
    if (onStatus) onStatus('正在从 GitHub 开源仓库拉取 ' + b.name + '（' + (tier === 'full' ? b.totalFull : b.totalCore) + ' 词）…');
    try {
      const resp = await fetch(url, { cache: 'force-cache' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const text = await resp.text();
      const lines = text.split(/\r?\n/);
      let added = 0;
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i].trim();
        if (!ln || ln[0] !== '{') continue;
        try {
          const obj = JSON.parse(ln);
          const w = parseKyleJsonObj(obj, b);
          if (w && !b.map[w.id]) {
            b.map[w.id] = w;
            b.ids.push(w.id);
            added++;
          } else if (w && b.map[w.id]) {
            if (!b.map[w.id].en && w.en) b.map[w.id].en = w.en;
            if (b.map[w.id].ipa === '/-/' && w.ipa) b.map[w.id].ipa = w.ipa;
          }
        } catch (err) { /* 跳过格式异常单行 */ }
      }
      b.tierLoaded = tier === 'full' ? 'full' : (b.tierLoaded === 'full' ? 'full' : 'core');
      loadingMap[bookId] = false;
      if (activeBookId === bookId) activate(bookId);
      const msg = '✅ 成功载入 ' + b.name + '：共 ' + b.ids.length + ' 词（新增 ' + added + ' 词，共 ' + chapterCount(bookId) + ' 组）';
      if (onStatus) onStatus(msg);
      return { ok: true, count: b.ids.length, added, msg };
    } catch (e) {
      loadingMap[bookId] = false;
      const msg = '⚠️ 在线拉取未成功（当前网络可能受限），已自动使用内置的 ' + b.ids.length + ' 个高频离线核心词。';
      if (onStatus) onStatus(msg);
      return { ok: false, msg };
    }
  }

  /* 导入用户本地 JSON / JSONL / TXT / TSV 词表 */
  function importText(filename, rawText) {
    const cleanName = String(filename || '自定义词库').replace(/\.[^.]+$/, '').slice(0, 24) || '自定义词库';
    const meta = { id: 'custom', name: cleanName, short: '自定义', icon: '📂', tag: '本地导入' };
    const tuples = [];
    const seen = {};
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return { ok: false, msg: '文件内容为空' };

    const pushWord = wObj => {
      if (!wObj || !wObj.id || seen[wObj.id]) return;
      seen[wObj.id] = 1;
      tuples.push([wObj.word, wObj.ipa === '/-/' ? '' : wObj.ipa, wObj.pos, wObj.cn, wObj.brk, wObj.en, wObj.cn2, wObj.family || [], wObj.exactSplit ? wObj.parts : null]);
    };

    if (trimmed[0] === '[') {
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr)) arr.forEach(item => pushWord(parseKyleJsonObj(item, meta)));
      } catch (e) { return { ok: false, msg: 'JSON 解析失败：' + e.message }; }
    } else {
      const lines = trimmed.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i].trim();
        if (!ln) continue;
        if (ln[0] === '{') {
          try { pushWord(parseKyleJsonObj(JSON.parse(ln), meta)); } catch (e) { /* ignore */ }
          continue;
        }
        // TSV 或 TXT: word [ipa] pos. meaning  或  word \t meaning
        if (ln.indexOf('\t') > 0) {
          const cols = ln.split('\t').map(s => s.trim());
          if (/^[a-zA-Z]{2,18}$/.test(cols[0]) && cols[1]) {
            const hasIpa = cols.length >= 3 && /^[/\[]/.test(cols[1]);
            const ipa = hasIpa ? '/' + cols[1].replace(/^[/\[]|[/\]]$/g, '') + '/' : '';
            const cn = (hasIpa ? cols[2] : cols[1]).split(/[；;，,]/).slice(0, 2).join('；').slice(0, 18);
            const en = cols[3] || '', cn2 = cols[4] || '';
            if (cn) pushWord(tupleToWord([cols[0], ipa, '', cn, '', en, cn2, [], null], meta));
          }
        } else {
          const m = ln.match(/^([a-zA-Z]{2,18})\s+(?:\[([^\]]+)\]\s+|\/([^/]+)\/\s+)?(?:([a-z]{1,5}\.)\s*)?(.+)$/);
          if (m) {
            const w = m[1], ipa = (m[2] || m[3]) ? '/' + (m[2] || m[3]) + '/' : '', pos = m[4] || '', cn = m[5].split(/[；;，,]/).slice(0, 2).join('；').slice(0, 18).trim();
            if (cn && /[\u4e00-\u9fa5]/.test(cn)) pushWord(tupleToWord([w, ipa, pos, cn, '', '', '', [], null], meta));
          }
        }
      }
    }

    if (tuples.length < 4) {
      return { ok: false, msg: '未能识别到足够的词条（至少需要 4 个含中文释义的单词）。支持 KyleBing JSON/JSONL/TXT、Qwerty-Learner JSON 与 mahavivo TXT 格式。' };
    }
    // 存入 Store（限制本地持久化最多 1500 词以防 localStorage 超配额，内存中全量保留）
    Store.d.customBook = { name: cleanName, words: tuples.slice(0, 1500) };
    Store.bookState('custom').chapter = 0;
    Store.bookState('custom').level = 0;
    Store.save();
    // 内存全量写入
    books.custom = {
      id: 'custom', name: cleanName, short: '自定义', icon: '📂', tag: '本地词表导入',
      totalFull: tuples.length, totalCore: tuples.length, builtinCount: tuples.length, tierLoaded: 'custom',
      repoUrl: 'https://github.com/KyleBing/english-vocabulary',
      desc: '已导入本地词表「' + cleanName + '」共 ' + tuples.length + ' 词',
      map: {}, ids: []
    };
    tuples.forEach(rec => {
      const w = tupleToWord(rec, meta);
      books.custom.map[w.id] = w;
      books.custom.ids.push(w.id);
    });
    activate('custom', { chapter: 0 });
    return { ok: true, count: tuples.length, msg: '✅ 成功导入词库「' + cleanName + '」共 ' + tuples.length + ' 个单词！' };
  }

  return {
    init, books, listBooks, getBook, curBook,
    get bookId() { return activeBookId; },
    get poolIds() { return activePoolIds; },
    chapterCount, getChapterIds, similarWords, maskWordInSentence,
    activate, markSolved, isSolved, recordMistake,
    loadFromGithub, importText,
    isLoading(id) { return !!loadingMap[id]; }
  };
})();

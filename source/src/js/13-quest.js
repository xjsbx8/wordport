/* =====================================================================
 * 13-quest.js  ·  词库剧情生成器：把所选词库变成真正的八关航线
 * 在 buildWorld 前执行，动态替换 WORDS / WORD_IDS / LEVELS；世界与机关完全复用。
 * ===================================================================== */
const QUEST_BOOK = QS.get('quest') || '';
const QUEST_ACTIVE = !!BOOKS[QUEST_BOOK];
const QUEST_VOYAGE = Math.max(1, Math.min(9999, parseInt(QS.get('voyage') || '1', 10) || 1));
function questShort(s) { let t = String(s || '').split(/[；;]/)[0].trim(); return t.length > 18 ? t.slice(0, 17) + '…' : t; }

const BookQuest = {
  active: QUEST_ACTIVE, book: QUEST_ACTIVE ? QUEST_BOOK : 'junior', voyage: QUEST_VOYAGE,
  go(book, voyage) {
    const q = new URLSearchParams(); q.set('quest', book); q.set('voyage', String(voyage || 1));
    if (QS.has('test')) q.set('test', '');
    location.assign(location.pathname + '?' + q.toString());
  },
  next() { this.go(this.book, this.voyage + 1); },
  port() { location.assign(location.pathname + (QS.has('test') ? '?test' : '')); }
};

if (QUEST_ACTIVE) {
  const questBook = BOOKS[QUEST_BOOK], questRnd = makeRng(hashStr(QUEST_BOOK + ':voyage:' + QUEST_VOYAGE));
  const questPool = questBook.words.filter(e => e[0].length >= 3 && e[0].length <= 14 && e[3]);
  const questEntries = shuffle(questPool, questRnd).slice(0, 8).sort((a, b) => a[0].length - b[0].length || a[0].localeCompare(b[0]));
  const questOldLevels = LEVELS.slice();
  const questNames = ['进港报关', '出口单证', '彩虹词桥', '矿洞补字', '悬索桥抢修', '云端听音', '海关拼词', '终极传送门'];
  const questDone = ['水闸开启，货船进港。', '吊桥放下，出口畅通。', '彩虹桥架设完成。', '货箱缩小，可以穿过矿洞。', '桥墩升起，悬索桥修复。', '水柱启动，前往云端。', '海关放行。', '传送门已开启。'];
  function questDistractors(entry, n) {
    const out = [], used = new Set([entry[0]]);
    const same = shuffle(questPool.filter(e => e !== entry && e[2] === entry[2]), questRnd);
    const rest = shuffle(questPool.filter(e => e !== entry), questRnd);
    for (const e of same.concat(rest)) { if (!used.has(e[0])) { used.add(e[0]); out.push(e); } if (out.length >= n) break; }
    return out;
  }
  function questUnique(base, values, n) {
    const out = [base], seen = new Set([String(base).replace(/[\s，,、；;。.!！?？]/g, '')]);
    for (const v of values) { const k = String(v).replace(/[\s，,、；;。.!！?？]/g, ''); if (!seen.has(k)) { seen.add(k); out.push(v); } if (out.length >= n) break; }
    return shuffle(out, questRnd);
  }
  function questSegments(word, count) {
    if (count === 2) { const k = Math.ceil(word.length / 2); return [word.slice(0, k), word.slice(k)]; }
    const a = Math.max(1, Math.floor(word.length / 3)), b = Math.max(a + 1, Math.floor(word.length * 2 / 3));
    return [word.slice(0, a), word.slice(a, b), word.slice(b)];
  }
  function questOptionSegments(entry, idx, count) {
    const own = questSegments(entry[0], count)[idx];
    const others = questDistractors(entry, 12).map(e => questSegments(e[0], Math.min(count, Math.max(2, e[0].length >= 6 ? count : 2)))[idx] || e[0].slice(0, 2));
    return questUnique(own, others, 3);
  }
  function questData(entry, idx) {
    const w = entry[0], type = ['word', 'mean', 'assemble2', 'complete', 'word', 'audio', 'assemble2', 'assemble3'][idx];
    const data = {
      id: 'quest_' + w, word: w, parts: [[w, 'word']], ipa: entry[1] ? '/' + entry[1] + '/' : '', pos: entry[2] || '', cn: entry[3], gloss: questShort(entry[3]),
      brk: '本关目标来自「' + questBook.name + '」· 第 ' + QUEST_VOYAGE + ' 航线', en: entry[4] || '', cn2: entry[5] || '',
      family: entry[4] ? ['常用搭配：' + entry[4] + '　' + entry[5]] : ['词库：' + questBook.name, '航线：第 ' + QUEST_VOYAGE + ' 航次'], tags: [questBook.name, '第 ' + QUEST_VOYAGE + ' 航线']
    };
    const others = questDistractors(entry, 12);
    let opts, ans, title, sub, hints;
    if (type === 'word' || type === 'audio') {
      ans = w; opts = questUnique(w, others.map(e => e[0]), idx === 0 ? 2 : idx === 5 ? 4 : 3);
      title = type === 'audio' ? '🔊 听音辨词' : questShort(entry[3]);
      sub = type === 'audio' ? '听朗读，选出单词，启动间歇泉（按 R 重播）' : '选出对应英文单词，为货船办理通行手续';
      hints = [(entry[2] || '无词性标注') + (entry[1] ? ' · /' + entry[1] + '/' : ''), '目标词以 ' + w[0].toUpperCase() + ' 开头，共 ' + w.length + ' 个字母', '排除一个错误选项'];
    } else if (type === 'mean') {
      ans = questShort(entry[3]); opts = questUnique(ans, others.map(e => questShort(e[3])), 3);
      title = w; sub = (entry[2] ? entry[2] + ' · ' : '') + '选择正确释义，完成出口报关';
      hints = ['核心释义：' + questShort(entry[3]), '这个单词共 ' + w.length + ' 个字母，以 ' + w[0].toUpperCase() + ' 开头', '排除一个错误选项'];
    } else if (type === 'complete') {
      const cut = 1 + Math.floor(questRnd() * (w.length - 2)), before = w.slice(0, cut), letter = w[cut], after = w.slice(cut + 1);
      data.parts = []; if (before) data.parts.push([before, 'root']); data.parts.push([letter, 'pre']); if (after) data.parts.push([after, 'root']);
      ans = letter; opts = questUnique(letter, 'abcdefghijklmnopqrstuvwxyz'.split('').filter(x => x !== letter), 3);
      title = before + '＿' + after; sub = '补全缺失字母，让 oversized 货箱缩小（目标：' + questShort(entry[3]) + '）';
      hints = ['缺失的是第 ' + (cut + 1) + ' 个字母', (entry[2] || '') + (entry[1] ? ' · /' + entry[1] + '/' : '') + ' · ' + questShort(entry[3]), '排除一个错误字母'];
      data.brk = before + ' [ ' + letter + ' ] ' + after + ' · 补全字母训练';
    } else {
      const count = type === 'assemble3' ? 3 : 2, seg = questSegments(w, count);
      data.parts = count === 2 ? [[seg[0], 'pre'], [seg[1], 'suf']] : [[seg[0], 'pre'], [seg[1], 'root'], [seg[2], 'suf']];
      const a = questOptionSegments(entry, 0, count), b = questOptionSegments(entry, count - 1, count);
      opts = [a, b];
      title = questShort(entry[3]); sub = count === 2 ? '分别选择词首与词尾方块，拼成完整单词' : '选择词首与词尾，保留中间词段，完成终极拼词';
      hints = ['词首以 ' + seg[0][0].toUpperCase() + ' 开头，词尾以 ' + seg[count - 1].slice(-1).toUpperCase() + ' 结尾', '完整单词共 ' + w.length + ' 个字母 · ' + (entry[2] || ''), '排除一个错误词段'];
      data.brk = seg.join(' + ') + ' = ' + w + '（词段拼接仅用于拼写训练，不代表严格词源）';
    }
    const L = Object.assign({}, questOldLevels[idx]);
    L.word = data.id; L.name = questNames[idx]; L.audio = type === 'audio'; L.questType = type;
    L.clue = { icon: ['⚓', '📤', '🌈', '📦', '🏛️', '🔊', '🛂', '🌀'][idx], title, sub };
    L.options = Array.isArray(opts[0]) ? opts : [opts];
    if (type === 'assemble2' || type === 'assemble3') {
      const count = type === 'assemble3' ? 3 : 2, seg = questSegments(w, count);
      L.slots = [{ kind: 'pre', ans: seg[0] }, { kind: 'suf', ans: seg[count - 1] }];
    } else L.slots = [{ kind: type === 'complete' ? 'pre' : 'word', ans }];
    L.hints = hints; L.wrong = {};
    L.lines = {
      enter: ['第 ' + (idx + 1) + ' 关 · ' + questNames[idx] + '。', type === 'audio' ? '仔细听朗读，选出对应单词。' : '读全息任务，击打正确方块，启动港口机关。'],
      solve: [w + ' = ' + questShort(entry[3]), questDone[idx]],
      after: [idx === 5 ? '站到泉眼中央，让水柱把你送上云端。' : idx === 7 ? '走进传送门，查看本航线八个单词。' : '机关已经启动，继续前进到下一关。']
    };
    return { data, L };
  }
  const questMade = questEntries.map(questData);
  Object.keys(WORDS).forEach(k => delete WORDS[k]);
  questMade.forEach(x => { WORDS[x.data.id] = x.data; });
  WORD_IDS.splice(0, WORD_IDS.length, ...questMade.map(x => x.data.id));
  LEVELS.splice(0, LEVELS.length, ...questMade.map(x => x.L));
  LINES.intro = ['欢迎登上「' + questBook.name + '」第 ' + QUEST_VOYAGE + ' 航线。', '这条航线的八个任务单词，全部来自你选择的词库。', '先同步规则，再依次修复八种港口机关。'];
  LINES.tutorial = { enter: ['前方是词库航线海关，先同步本次航行规则。'], done: ['同步完成：词义、拼写和听音都会成为机关钥匙。', '闸门开了，前往第 1 关。'] };
  LINES.finale = ['第 ' + QUEST_VOYAGE + ' 航线八个单词全部通关！', '点击单词卡可以朗读与复习。', '下一航线会从同一词库抽取八个新单词。'];
  const grad = ACH.find(a => a.id === 'graduate'); if (grad) { grad.name = '航线通关'; grad.desc = '完成一条词库剧情航线'; }
}

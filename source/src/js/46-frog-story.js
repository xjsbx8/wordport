/* =====================================================================
 * 46-frog-story.js  ·  向导剧情导演： proximity 问候、多轮聊天与关卡反应
 * 台词同时适配 port 序章和动态词库航线；界面统一使用“向导”。
 * ===================================================================== */
const FROG_STORY_PORT = [
  { intro: '货船已经到了，我帮你盯着船单。选“向内”，可别让它又把货搬回去！', mid: '我还在核对船单：进口是把货物搬进来。你负责选，我负责给你打气。', solve: '开仓！这批货和我的肚子一起安全进港了。', after: '船舱已经空了，走上甲板吧。下一关我帮你看出港方向。', chat: '我刚数过船上的箱子，没少一个。你找出“向内”的前缀，这票就圆满了。' },
  { intro: '这次货物要出城。我站到吊桥这边接你，先找出“向外”的方块吧！', mid: '吊桥绳索有点紧，不过别急。出口是往外走，和上一关方向正好相反。', solve: '吊桥放下来了！你选得比我划船还稳。', after: '桥这边交给我，你继续往前。下一关要跨海峡，记得看清方向。', chat: '进口刚搬进来，现在又要搬出去。港口的一天就是这样忙，不过我会陪你。' },
  { intro: '海峡对面就是下一座岛。我等你拼出“跨越”，再把彩虹桥叫出来！', mid: '彩虹桥还在等口令。想想 transfer：从这里到那里，就是跨过去。', solve: '彩虹桥出现了！这次连海风都在给你鼓掌。', after: '过桥时别只低头看单词，也看看海。前面矿洞有个大箱子要处理。', chat: '我本来想把彩虹当桥用，可惜我不会飞。还好你会 transport。' },
  { intro: '这个箱子比我还圆！给它加上“能携带”的后缀，就能缩小带进矿洞。', mid: '别被箱子的个头吓到。能随身带走，才是 portable 的关键。', solve: '箱子缩小成功！现在它看起来比我的午餐还好拿。', after: '矿洞里路有点窄，我在这边守着。你带上小箱子继续前进。', chat: '我试过把大箱子塞进口袋，口袋不同意。还是你的后缀办法靠谱。' },
  { intro: '桥面在晃！别慌，我陪你找“在下面”的前缀，把它稳稳托住。', mid: '支撑不是往回搬，也不是跨过去，而是从下面顶住。我在桥下给你数节奏。', solve: '桥墩升起来了！这一下，整座桥都踏实了。', after: '放心过桥，我会把桥墩看牢。下一关要把消息送回云端。', chat: '我圆是圆了点，但托东西很稳。你找出 sup，我和桥墩一起使劲。' },
  { intro: '情报要送回云端。你找“往回”的前缀，我守着泉眼等水柱！', mid: '听不清就按 R 再听一次。送回、返回、复习，re 都有“往回”的感觉。', solve: '水柱来了！抓紧我给你的勇气，云端见。', after: '站泉眼中央就能上去。我随后就到，海关那一关也陪你。', chat: '我已经把情报背下来了，不过水柱只认正确答案。你来启动它吧。' },
  { intro: '海关要看“通过港口”的凭证。你拼通行证，我负责让队伍保持安静。', mid: '不是停止，也不是错过。我们要的是能顺利通过的那本证件。', solve: '证件有效，海关放行！你这套拼词手续比我盖章还快。', after: '最后一座传送门就在前面。我带八个词的故事，在那里等你。', chat: '海关问我有没有护照，我说我有肚子。他们让我先来复习单词。' },
  { intro: '最后两块都要选对。先词首再词尾，我陪你把机会的大门打开！', mid: '已经完成一块的话，别停下来。第二块选对，传送门就会亮。', solve: '传送门亮了！你抓住了 opportunity，也学完了整条航线。', after: '门后就是总览岛。去那里看看八个词，也看看我为你准备的庆祝。', chat: '机会不是从天上掉下来的，是你一块一块拼出来的。最后这一步，我陪你。' }
];

const FrogStory = {
  session: '', midDone: false, wrongCount: 0, greetT: -99,
  register(frog, role, index) {
    frog.story = { role, index: index == null ? -1 : index, chat: 0, near: false, lastGreet: -99 };
    if (frog.hitMesh) World.interact.push({ mesh: frog.hitMesh, type: 'frog', frog, role: frog.story.role, index: frog.story.index });
  },
  levelLines(game, index) {
    const i = index == null ? game.cur : index, L = LEVELS[i], w = WORDS[L.word];
    if (!QUEST_ACTIVE) return FROG_STORY_PORT[i];
    const word = w.word, cn = w.gloss || w.cn, type = L.questType || ['word', 'mean', 'assemble2', 'complete', 'word', 'audio', 'assemble2', 'assemble3'][i];
    let intro, mid, chat;
    if (type === 'mean') {
      intro = '我认出 ' + word + ' 了！你帮它找到正确释义，我去把出口单证拿来。';
      mid = '别把词形相近的选项混在一起。回想你在词库里见过它的意思。';
      chat = '这一站考的是词义。我看着 ' + word + ' 总觉得眼熟，你肯定也能想起来。';
    } else if (type === 'complete') {
      intro = '货箱上的单词缺了一个字母！我已经找到空位，你把它补完整。';
      mid = '先从头读一遍，再从头尾想想发音。缺的那个字母还在选项里等你。';
      chat = '我差点用胶带把空位粘住，还好你来了。补字母比补箱子简单多了。';
    } else if (type === 'assemble2' || type === 'assemble3') {
      intro = '词段已经搬到码头了。先选词首，再选词尾，我们一起把 ' + word + ' 拼回来。';
      mid = '第一块放好以后还有第二块。按顺序读一遍，别被相似的词段骗了。';
      chat = '我负责扶稳中间词段，你负责首尾。配合好了，这单词一下就完整了。';
    } else if (type === 'audio') {
      intro = '我替你守着泉眼。仔细听发音，拿不准就按 R，我不催你。';
      mid = '需要再听就按 R。先抓住重音和首尾音，再看选项，会容易很多。';
      chat = '我刚才也听了一遍。别急着拼写，先让耳朵认出它。';
    } else {
      intro = '船单上写的是“' + cn + '”。你找出对应英文，我陪你办理通行手续。';
      mid = '目标是“' + cn + '”，单词共 ' + word.length + ' 个字母。先排除读起来完全不像的。';
      chat = '我看过这张船单了，关键词就是“' + cn + '”。你一定能把它和英文对上。';
    }
    return {
      intro, mid, chat,
      solve: word + '！答对了。你记住单词，我去启动机关。',
      after: i === 7 ? '八个词都到齐了，去总览岛参加我们的庆功会吧。' : '下一段路我也帮你看着，卡关了就过来找我聊。'
    };
  },
  onArm(game) {
    if (!game.altar || !game.altar.frog) return;
    this.session = QUEST_BOOK + ':' + QUEST_VOYAGE + ':' + game.cur; this.midDone = false; this.wrongCount = 0;
    const lines = this.levelLines(game), f = game.altar.frog;
    f.flash(game.L.audio ? 'calm' : 'point', 3.4); HUD.say(lines.intro);
  },
  onProgress(game, remaining) {
    const f = game.altar.frog; if (f) f.flash('wave', 2.5);
    HUD.say(remaining === 1 ? '第一块放好了，还剩一块！我扶着词根，你继续。' : '这部分已经拼好，继续！');
  },
  onWrong(game) {
    this.wrongCount++;
    const lines = [
      '这块先放回去吧。我也有看反方向的时候，再核对一次任务就好。',
      '别着急，错误方块已经排除了。你离正确答案更近了。',
      '我陪你从头读一遍任务。先想意思，再看词形，不会被它绕进去。'
    ];
    HUD.say(lines[Math.min(this.wrongCount - 1, 2)]);
    if (this.wrongCount === 2 && game.altar.frog) game.altar.frog.flash('sad', 1.6);
  },
  onSolved(game) { HUD.say(this.levelLines(game).solve); },
  afterCard(game) { HUD.say(this.levelLines(game).after); },
  onFinale() {
    const f = World.finaleFrog; if (f) { f.flash('laugh', 5); f.cheer(); }
    HUD.say('这条航线你真的走完了！点单词卡能复习，点我还能聊天和击掌。庆功会现在开场！');
  },
  onFall(game) {
    const f = this.nearest(); if (f) f.flash('scream', 2.2);
    HUD.say('没事，检查点我帮你记着呢！缓一下再走，这次我先不笑你。'); void game;
  },
  onPearl(n) {
    if (![1, 4, 8, World.pearls.length].includes(n)) return;
    const f = this.nearest(); if (f) f.flash('laugh', 2.8);
    HUD.say(n === 1 ? '你发现第一颗珍珠了！眼光不错，我替你保密它有多亮。' : n === World.pearls.length ? '全部珍珠都找到了！这趟航行你真的没有白来。' : '又一颗珍珠！我的收藏盒正在羡慕你的口袋。');
  },
  nearest() {
    let best = null, bd = 1e9, p = Player.pos;
    (World.frogs || []).forEach(f => { const d = Math.hypot(p.x - f.group.position.x, p.z - f.group.position.z); if (d < bd) { bd = d; best = f; } });
    return best;
  },
  greeting(game, f) {
    const role = f.story.role;
    if (role === 'guide') {
      if (!Store.d.progress.tutorial) return '你来啦！先穿过前面的同步闸门，我随后带你去第一关。';
      return '航线还在等你。想聊剧情、问下一步，或者击个掌，都可以点我。';
    }
    if (role === 'finale') return '总览岛到了！八个词都在这儿，今天的庆功会你可是主角。';
    const L = LEVELS[f.story.index], solved = L && Store.d.progress.solved[L.word];
    if (solved) return '这关已经拿下啦！再点我，可以复习单词，也可以来击掌。';
    return '你来了！这关我陪你。先读任务，需要聊天或诀窍就点我。';
  },
  update(dt, game) {
    if ((game.state !== 'play' && game.state !== 'finale') || game.cardOpen || game.sumOpen || UI.screen) return;
    if (game.state === 'play' && game.armed && !game.solved && game.altar && game.altar.frog) {
      const key = QUEST_BOOK + ':' + QUEST_VOYAGE + ':' + game.cur;
      if (this.session !== key) { this.session = key; this.midDone = false; }
      if (!this.midDone && game.t - game.enterT > 12) {
        this.midDone = true; game.altar.frog.flash('point', 3); HUD.say(this.levelLines(game).mid);
      }
    }
    if (game.t - this.greetT < 7) return;
    const p = Player.pos;
    for (const f of World.frogs || []) {
      if (!f.story) continue;
      const d = Math.hypot(p.x - f.group.position.x, p.z - f.group.position.z);
      if (d > 4.2) { f.story.near = false; continue; }
      if (d < 2.85 && !f.story.near && game.t - f.story.lastGreet > 45) {
        f.story.near = true; f.story.lastGreet = game.t; this.greetT = game.t;
        if (!(game.state === 'play' && f === game.altar.frog && game.armed)) { f.flash('wave', 2.6); HUD.say(this.greeting(game, f)); }
        break;
      }
    }
    void dt;
  },
  chat(f, role, index) {
    if (!f || !f.story) return;
    const s = f.story, n = ++s.chat, phase = (n - 1) % 3, game = Game;
    const L = role === 'altar' ? LEVELS[index] : game.L, w = L ? WORDS[L.word] : null;
    const solved = role === 'altar' ? !!Store.d.progress.solved[L.word] : game.solved;
    Store.d.stats.guideChats = (Store.d.stats.guideChats || 0) + 1;
    if (Store.d.stats.guideChats === 1) game.unlock('guideChat'); if (Store.d.stats.guideChats >= 8) game.unlock('guideBuddy');
    if (phase === 0) {
      let line;
      if (role === 'guide') {
        const done = Object.keys(Store.d.progress.solved).length;
        line = !Store.d.progress.tutorial ? '先去前面的闸门同步规则。别担心，第一关我会站在祭坛边等你。' : done >= 8 ? (QUEST_ACTIVE ? '八关都完成了！点击上方「开启下一航线」或按 N，就能抽取 8 个新词；闸门面板也有同样入口。' : 'port 序章完成了！点击上方「选择词库航线」或按 N，就能开启新的八关剧情。') : '你已经完成 ' + done + ' / 8 关。跟着顶部目标箭头，到下一处祭坛找我吧。';
      } else if (role === 'finale') line = QUEST_ACTIVE ? '这条航线的八个词都到齐了。想开新航线，通关总结里就能继续抽取下一组。' : '八个 port 家族单词都到齐了。点单词卡能朗读，点我还能听点幕后故事。';
      else line = this.levelLines(game, index).chat;
      f.flash('wave', 3); HUD.say(line, { clear: true });
    } else if (phase === 1) {
      if (role === 'altar' && game.altar && game.altar.frog === f && game.armed && !game.solved) {
        HUD.say('这关有什么诀窍？', { chip: '你', clear: true });
        if (game.hints < L.hints.length) { HUD.say('我给你一个正式提示，和按 H 一样会记录一次：' + L.hints[game.hints]); game.hint(); }
        else HUD.say('正式提示已经用完了。再读一遍任务：' + L.clue.sub);
        f.flash('point', 3);
      } else {
        HUD.say(role === 'finale' ? '接下来还能做什么？' : '接下来该去哪？', { chip: '你', clear: true });
        if (role === 'guide') HUD.say(game.voyageDone() ? (QUEST_ACTIVE ? '点击上方「开启下一航线」或按 N 继续；前方闸门面板也有同样入口。' : '点击上方「选择词库航线」或按 N，选好词库后点开始词库剧情。') : Store.d.progress.finale ? '可以从标题选择新词库航线，也可以做自由练习巩固。' : '跟着顶部目标箭头走。祭坛答词，机关开路，最后去总览岛。');
        else if (role === 'finale') HUD.say('可以返回港口，也可以在标题开启下一条航线。不同航线会从同一词库抽取新单词。');
        else HUD.say(solved ? '这关已经完成，词卡里的 ' + w.word + ' 可以随时点开复习。继续跟目标箭头探索吧。' : '这关要先读全息任务，再击打正确方块。到本关祭坛旁找我，还能获得正式提示。');
        f.flash('point', 3);
      }
    } else {
      HUD.say('击掌！', { chip: '你', clear: true });
      HUD.say(['这一下配合满分！下关还做搭档。', '啪！好运已经传给你了。', '默契 +1！你负责记单词，我负责把气氛拉满。'][Math.floor(n / 3) % 3]);
      f.flash('laugh', 3.4); f.cheer();
      const p = f.group.position; Particles.burst(p.x, p.y + 1.3, p.z, 24, { colors: [0xffd93d, 0xff8fb1, 0x7fe6ff, 0xffffff], speed: 2.4, up: 2.8, size: .13, life: 1.5 });
      Audio.play('correct');
    }
    Store.save();
  }
};

/* =====================================================================
 * 10-data.js  ·  词库、词缀、关卡、成就、台词
 * ===================================================================== */
const COL = { pre: '#35d6f0', root: '#ffc928', suf: '#ff7eb6', word: '#ffffff', ok: '#4be37a', bad: '#ff5a5f', cyan: '#7fe6ff', gold: '#ffc928' };
const KIND_CN = { pre: '前缀', suf: '后缀', root: '词根', word: '单词' };

/* ---------- 词缀表 ---------- */
const AFFIX = {
  im:    { t: 'im',    kind: 'pre',  cn: '向内',         note: 'in- 在 b / m / p 前的变形', eg: ['import 进口', 'immigrate 移入', 'impress 印入→印象'] },
  ex:    { t: 'ex',    kind: 'pre',  cn: '向外',         note: '拉丁语 ex（出、向外）',     eg: ['exit 出口', 'export 出口', 'express 表达'] },
  trans: { t: 'trans', kind: 'pre',  cn: '跨越',         note: '拉丁语 trans（横过、越过）', eg: ['transfer 转移', 'translate 翻译', 'transform 转变'] },
  able:  { t: 'able',  kind: 'suf',  cn: '能…的',        note: '-able（可…的、能…的）',      eg: ['readable 可读的', 'washable 可洗的', 'portable 便携的'] },
  less:  { t: 'less',  kind: 'suf',  cn: '无…的',        note: '-less（没有…的）',           eg: ['useless 无用的', 'careless 粗心的', 'endless 无尽的'] },
  ment:  { t: 'ment',  kind: 'suf',  cn: '…的行为/结果', note: '-ment（名词后缀）',          eg: ['movement 运动', 'payment 付款', 'judgement 判断'] },
  sup:   { t: 'sup',   kind: 'pre',  cn: '在下面',       note: 'sub- 在 p 前同化为 sup-',    eg: ['support 支撑', 'supply 供应', 'suppress 压制'] },
  sub:   { t: 'sub',   kind: 'pre',  cn: '在下面',       note: '拉丁语 sub（在下面）',       eg: ['subway 地铁', 'submarine 潜艇', 'suburb 郊区'] },
  stop:  { t: 'stop',  kind: 'word', cn: '停止',         note: '独立单词 stop（停止）',      eg: ['stop 停止', 'stoplight 红绿灯', 'non-stop 直达'] },
  miss:  { t: 'miss',  kind: 'word', cn: '错过',         note: '独立单词 miss（错过）',      eg: ['miss 错过', 'missing 失踪的', 'missile 导弹'] },
  re:    { t: 're',    kind: 'pre',  cn: '往回；再次',   note: '拉丁语 re（回、再）',        eg: ['return 返回', 'review 复习', 'recycle 回收'] },
  de:    { t: 'de',    kind: 'pre',  cn: '向下；离开',   note: '拉丁语 de（向下、离开）',    eg: ['deport 驱逐出境', 'descend 下降', 'delay 推迟'] },
  pass:  { t: 'pass',  kind: 'word', cn: '通过',         note: '独立单词 pass（经过、通过）', eg: ['pass 通过', 'passenger 乘客', 'passage 通道'] },
  op:    { t: 'op',    kind: 'pre',  cn: '朝向；相对',   note: 'ob- 在 p 前同化为 op-',      eg: ['opportunity 机会', 'oppose 反对', 'offer 提供'] },
  dis:   { t: 'dis',   kind: 'pre',  cn: '分开；否定',   note: '拉丁语 dis（分开）',         eg: ['dislike 不喜欢', 'display 展示', 'disport 嬉戏'] },
  unity: { t: 'unity', kind: 'suf',  cn: '状态；统一',   note: '-unity（来自 unitas，状态）', eg: ['unity 团结', 'community 社区', 'opportunity 机会'] },
  ity:   { t: 'ity',   kind: 'suf',  cn: '性质；状态',   note: '-ity（抽象名词后缀）',       eg: ['ability 能力', 'quality 质量', 'purity 纯净'] },
  ion:   { t: 'ion',   kind: 'suf',  cn: '动作；结果',   note: '-ion（名词后缀）',           eg: ['action 行动', 'vision 视野', 'decision 决定'] }
};

/* ---------- 8 个核心单词 ---------- */
const WORDS = {
  import: {
    id: 'import', word: 'import', parts: [['im', 'pre'], ['port', 'root']], ipa: '/ˈɪmpɔːrt/', pos: 'n. / v.', cn: '进口；输入', gloss: '进口·输入',
    brk: 'im（向内）+ port（搬运）→ 把货物搬进来',
    en: 'The harbor imports coffee and tea from abroad.', cn2: '这座港口从海外进口咖啡和茶叶。',
    family: ['importance 重要性', 'important 重要的', 'importer 进口商', 'import duty 进口关税'], tags: ['高中', 'CET-4', 'CET-6', '考研']
  },
  export: {
    id: 'export', word: 'export', parts: [['ex', 'pre'], ['port', 'root']], ipa: '/ˈekspɔːrt/', pos: 'n. / v.', cn: '出口；输出', gloss: '出口·输出',
    brk: 'ex（向外）+ port（搬运）→ 把货物搬出去',
    en: 'Ships export tea and silk to many countries.', cn2: '船只把茶叶和丝绸出口到许多国家。',
    family: ['exporter 出口商', 'exportation 出口', 're-export 再出口', 'import 进口（反义）'], tags: ['高中', 'CET-4', 'CET-6', '考研']
  },
  transport: {
    id: 'transport', word: 'transport', parts: [['trans', 'pre'], ['port', 'root']], ipa: '/ˈtrænspɔːrt/', pos: 'n. / v.', cn: '运输；交通', gloss: '运输·交通',
    brk: 'trans（跨越）+ port（搬运）→ 运过海峡',
    en: 'Ships transport goods across the sea.', cn2: '船只把货物运过大海。',
    family: ['transportation 运输', 'transporter 运输者', 'transfer 转移', 'translate 翻译'], tags: ['高中', 'CET-4', 'CET-6', '考研']
  },
  portable: {
    id: 'portable', word: 'portable', parts: [['port', 'root'], ['able', 'suf']], ipa: '/ˈpɔːrtəbl/', pos: 'adj.', cn: '便携式的；手提的', gloss: '轻便的·便携式的',
    brk: 'port（搬运）+ able（能…的）→ 能随身带着走的',
    en: 'This portable speaker fits in my pocket.', cn2: '这个便携音箱能装进口袋。',
    family: ['portability 便携性', 'readable 可读的', 'washable 可洗的', 'port 港口（名词）'], tags: ['CET-4', 'CET-6', '考研']
  },
  support: {
    id: 'support', word: 'support', parts: [['sup', 'pre'], ['port', 'root']], ipa: '/səˈpɔːrt/', pos: 'v. / n.', cn: '支撑；支持；赡养', gloss: '支撑·支持',
    brk: 'sup（在下面）+ port（搬运）→ 在底下托着',
    en: 'Four pillars support the old bridge.', cn2: '四根柱子支撑着这座老桥。',
    family: ['supportive 支持的', 'supporter 支持者', 'subway 地铁（sub 在下面）', 'supply 供应'], tags: ['高中', 'CET-4', 'CET-6', '考研']
  },
  report: {
    id: 'report', word: 'report', parts: [['re', 'pre'], ['port', 'root']], ipa: '/rɪˈpɔːrt/', pos: 'v. / n.', cn: '汇报；报告；报道', gloss: '汇报·报告',
    brk: 're（往回）+ port（搬运）→ 把消息带回来',
    en: 'The scout reports the news back to headquarters.', cn2: '侦察员把消息汇报回司令部。',
    family: ['reporter 记者', 'reportedly 据报道', 'return 返回', 'review 复习'], tags: ['高中', 'CET-4', 'CET-6', '考研']
  },
  passport: {
    id: 'passport', word: 'passport', parts: [['pass', 'word'], ['port', 'root']], ipa: '/ˈpæspɔːrt/', pos: 'n.', cn: '护照；通行证', gloss: '护照·通行证',
    brk: 'pass（通过）+ port（港口）→ 准许通过港口的凭证',
    en: 'Please show your passport at the gate.', cn2: '请在闸口出示护照。',
    family: ['pass 通过', 'passenger 乘客', 'passage 通道', 'visa 签证'], tags: ['高中', 'CET-4', 'CET-6']
  },
  opportunity: {
    id: 'opportunity', word: 'opportunity', parts: [['op', 'pre'], ['port', 'root'], ['unity', 'suf']], ipa: '/ˌɒpəˈtjuːnəti/', pos: 'n.', cn: '机会；良机', gloss: '机会·良机',
    brk: 'op（朝向）+ port（港口）+ unity（状态）→ 朝着港口出发的好时机',
    en: 'This is a golden opportunity to learn.', cn2: '这是个学习的黄金机会。',
    family: ['opportune 恰好的', 'opportunist 机会主义者', 'oppose 反对', 'unity 团结'], tags: ['高中', 'CET-4', 'CET-6', '考研']
  }
};
const WORD_IDS = ['import', 'export', 'transport', 'portable', 'support', 'report', 'passport', 'opportunity'];

/* ---------- port 家族（拓展） ---------- */
const PORT_FAMILY = [
  ['porter', '搬运工；行李员', 'port（搬运）+ -er（人）'],
  ['portfolio', '作品集；投资组合', 'port（携带）+ folio（纸页）→ 随身带的纸张'],
  ['deport', '驱逐出境', 'de-（离开）+ port（运送）→ 把人送走'],
  ['deportment', '举止；风度', 'de- + port + -ment → 表现出来的行为'],
  ['rapport', '融洽关系', 're-（回）+ ap-（朝向）+ port → 彼此呼应'],
  ['sport', '体育运动', 'disport（嬉戏）的缩写：dis- + port'],
  ['portage', '搬运；陆上运输', 'port（搬运）+ -age（行为）'],
  ['purport', '主旨；声称', 'pur-（向前）+ port → 呈现出来的意思'],
  ['comport', '举止；相称', 'com-（共同）+ port → 共同遵守的仪态'],
  ['opportune', '恰好的；及时的', 'op-（朝向）+ port（港口）→ 顺风进港的好时机'],
  ['importune', '强求；纠缠', 'in-（不）+ port（港口）→ 不宜进港的天气'],
  ['exportable', '可出口的', 'export + -able']
];

/* ---------- 8 关 ---------- */
const LEVELS = [
  {
    n: 1, word: 'import', name: '进港搬运', mech: 'lock', pos: [0, 0, -50], cp: [0, 0, -40], cpEnd: [0, 0, -80],
    clue: { icon: '⚓', title: '把货船货物“运进”城内仓库', sub: '请选择表示“向内”的正确前缀方块' },
    slots: [{ kind: 'pre', ans: 'im' }], options: [['im', 'ex']],
    hints: ['im- 就是 in-（向内）：in + port → im + port', '熟词联想：inside 里面 / income 收入 / indoor 室内的', '排除法：ex 是“向外”，与“运进”相反'],
    wrong: { ex: 'ex = 向外 → export（出口）。这里要“向内”。' },
    lines: { enter: ['第 1 关 · 进港搬运。', '货船的货物要“运进”城里——该用哪个前缀？'], solve: ['im + port = import，进口！', '闸门打开，货船进港了。'], after: ['走上甲板继续前进。这就是“进口”：把东西运进来。'] }
  },
  {
    n: 2, word: 'export', name: '运出城外', mech: 'bridge', pos: [0, 0, -92], cp: [0, 0, -82], cpEnd: [0, 0, -120],
    clue: { icon: '📤', title: '将货物“运出”城外', sub: '思考熟词 exit（出口）对应的前缀' },
    slots: [{ kind: 'pre', ans: 'ex' }], options: [['ex', 're', 'sub']],
    hints: ['ex- = 向外：exit 出口 / express 表达', '熟词联想：exit 出口 → ex + port', '排除法：re 是“往回”，sub 是“在下面”'],
    wrong: { re: 're = 往回 → report（汇报）。出口要用 ex。', sub: 'sub = 在下面 → support（支撑）。出口要用 ex。' },
    lines: { enter: ['第 2 关 · 运出城外。', '货物要“运出”城外——找找表示“向外”的前缀。'], solve: ['ex + port = export，出口！', '吊桥放下，货物出港。'], after: ['“出口”就是把东西运出去。过了桥继续走。'] }
  },
  {
    n: 3, word: 'transport', name: '跨越海峡', mech: 'rainbow', pos: [0, 0, -130], cp: [0, 0, -122], cpEnd: [0, 0, -176],
    clue: { icon: '🌈', title: '需“跨越”大海将货物运至对岸', sub: '请选择表示“跨越”的接轨前缀方块' },
    slots: [{ kind: 'pre', ans: 'trans' }], options: [['trans', 'sup', 're']],
    hints: ['trans- = 跨越：transfer 转移 / translate 翻译', '熟词联想：transform 转变 / transplant 移植', '排除法：sup 是“在下面”，re 是“往回”'],
    wrong: { sup: 'sup = 在下面 → support（支撑）。跨越要用 trans。', re: 're = 往回 → report（汇报）。跨越要用 trans。' },
    lines: { enter: ['第 3 关 · 跨越海峡。', '要把货物“跨越”大海运到对岸。'], solve: ['trans + port = transport，运输！', '彩虹桥出现了。'], after: ['trans 是“跨越”——桥把你送过去，词把货物运过去。'] }
  },
  {
    n: 4, word: 'portable', name: '缩小带走', mech: 'crate', pos: [0, 0, -186], cp: [0, 0, -178], cpEnd: [0, 6, -232],
    clue: { icon: '📦', title: '为 port 添加“可随身携带”后缀', sub: '缩小巨型货箱，顺利通过前方限高矿洞' },
    slots: [{ kind: 'suf', ans: 'able' }], options: [['able', 'less', 'ment']],
    hints: ['-able = 能…的：readable 可读的 / washable 可洗的', '熟词联想：port（搬运）+ able → 能搬运的', '排除法：-less 是“无…的”，-ment 构成名词'],
    wrong: { less: '-less = 无…的：portless？“无港口的”，不通。', ment: '-ment = …的行为/结果：portment 不是单词。' },
    lines: { enter: ['第 4 关 · 缩小带走。', '巨型货箱堵住了矿洞。给 port 加上后缀，让它“能随身携带”。'], solve: ['port + able = portable，便携式的！', '货箱缩小了，带走。'], after: ['-able = 能…的。带着小货箱穿过矿洞吧。'] }
  },
  {
    n: 5, word: 'support', name: '底下托举', mech: 'pillars', pos: [0, 6, -242], cp: [0, 6, -234], cpEnd: [0, 6, -286],
    clue: { icon: '🏛️', title: '悬索桥正在崩塌', sub: '选择表示“在下面”的前缀，从底下托住桥面' },
    slots: [{ kind: 'pre', ans: 'sup' }], options: [['sup', 're', 'trans']],
    hints: ['sup- = sub-（在下面）：sub + port → sup + port', '熟词联想：subway 地铁（sub 在下面）/ supply 供应', '排除法：re 是“往回”，trans 是“跨越”'],
    wrong: { re: 're = 往回 → report（汇报）。托举要用 sup。', trans: 'trans = 跨越 → transport（运输）。托举要用 sup。' },
    lines: { enter: ['第 5 关 · 底下托举。', '悬索桥正在崩塌！需要从“下面”把桥托住。'], solve: ['sup + port = support，支撑！', '四根柱子顶住了桥。'], after: ['sup 是 sub（在下面）在 p 前的变形。放心过桥。'] }
  },
  {
    n: 6, word: 'report', name: '情报带回', mech: 'geyser', pos: [0, 6, -298], cp: [0, 6, -288], cpEnd: [0, 30, -318],
    clue: { icon: '💧', title: '选择代表“往回”的前缀启动水柱', sub: '把矿洞情报一路带回云端司令部' },
    slots: [{ kind: 'pre', ans: 're' }], options: [['re', 'de', 'im', 'ex']],
    hints: ['re- = 往回：return 返回 / review 复习', '熟词联想：recycle 回收 / rebuild 重建', '排除法：de 是“离开”，im 是“向内”，ex 是“向外”'],
    wrong: { de: 'de = 离开、向下 → deport（驱逐出境）。往回要用 re。', im: 'im = 向内 → import（进口）。往回要用 re。', ex: 'ex = 向外 → export（出口）。往回要用 re。' },
    lines: { enter: ['第 6 关 · 情报带回。', '把矿洞情报“带回”云端司令部。'], solve: ['re + port = report，汇报！', '水柱升起来了——站上去。'], after: ['re 是“往回”。水柱会把你送回云端。'] }
  },
  {
    n: 7, word: 'passport', name: '通过暗卡', mech: 'customs', pos: [0, 30, -330], cp: [0, 30, -320], cpEnd: [0, 30, -350],
    clue: { icon: '🛂', title: '拼出准许“通过”港口的通关凭证', sub: '出示与“通过 + 港口”匹配的凭证方可放行' },
    slots: [{ kind: 'word', ans: 'pass' }], options: [['pass', 'stop', 'miss']],
    hints: ['pass = 通过：passenger 乘客 / passage 通道', '熟词联想：pass（通过）+ port（港口）', '排除法：stop 是“停止”，miss 是“错过”'],
    wrong: { stop: 'stop = 停止：stop + port？“停止港口”，不通。', miss: 'miss = 错过：miss + port？“错过港口”，不通。' },
    lines: { enter: ['第 7 关 · 通过暗卡。', '云端海关要凭证才放行。什么词是“通过 + 港口”？'], solve: ['pass + port = passport，护照 · 通行证！', '暗卡放行。'], after: ['passport：让你“通过港口”的凭证。'] }
  },
  {
    n: 8, word: 'opportunity', name: '传送门', mech: 'portal', pos: [0, 30, -360], cp: [0, 30, -352], cpEnd: [0, 44, -455],
    clue: { icon: '🌀', title: '什么样的时机，才算“机会”？', sub: '为 port 选出正确的前缀与后缀，开启传送门' },
    slots: [{ kind: 'pre', ans: 'op' }, { kind: 'suf', ans: 'unity' }], options: [['op', 'dis', 'sup'], ['unity', 'ity', 'ion']],
    hints: ['op- = ob-（朝向）：ob + port → op + port', '熟词联想：oppose 反对 / offer 提供；unity 团结 / community 社区', '排除法：dis 是“分开”，-ity 少了 n，-ion 表示动作'],
    wrong: {
      dis: 'dis = 分开 → disport（嬉戏，古语）。朝向要用 op。', sup: 'sup = 在下面 → support（支撑）。朝向要用 op。',
      ity: 'op + port + ity：少了一个 n，要用 -unity。', ion: '-ion = 动作/结果：op + port + ion 不成词。'
    },
    lines: { enter: ['第 8 关 · 传送门。', '最后一步：拼出“机会”。前缀和后缀都要选对。'], solve: ['op + port + unity = opportunity，机会 · 良机！', '传送门开启了。'], after: ['op = 朝向，-unity = 状态：朝着港口出发的好时机。走进传送门。'] }
  }
];

const LINES = {
  intro: ['欢迎来到单词海港。这里没有枯燥的单词表——', '每一道闸门，都是一个由词根拼成的单词。', '今天的主角是 port：搬运 · 港口。', '先用 W A S D 走动，移动鼠标环顾四周。'],
  tutorial: { enter: ['靠近全息面板，依次击打金色描边的①、②两个按钮。', '按钮上会显示“点我”，完成后闸门就会开启。'], done: ['规则同步完成！记住：port = 搬运 · 港口。', '闸门开了。走到前方的祭坛，击打你认为正确的方块。'] },
  finale: ['八词通关！回头看看，port 家族的八个单词。', '每个前缀都是方向，每个后缀都是能力。', '背单词，也可以像逛港口一样轻松。'],
  fall: ['扑通！无人机把你捞了回来。'],
  welcome: ['欢迎回来，水手。', '按 Tab 打开词根图鉴，按 H 获取提示。']
};

/* ---------- 成就 ---------- */
const ACH = [
  { id: 'first', icon: '✊', name: '初次击打', desc: '第一次击打方块' },
  { id: 'guideChat', icon: '💬', name: '航线搭档', desc: '第一次和向导聊天' },
  { id: 'guideBuddy', icon: '🙌', name: '最佳拍档', desc: '和向导聊天 8 次' },
  { id: 'l1', icon: '⚓', name: '启航', desc: '通过第 1 关' },
  { id: 'flawless', icon: '🎯', name: '一击即中', desc: '某一关一次击打成功且未用提示' },
  { id: 'combo5', icon: '🌬️', name: '顺风 5 连', desc: '连续 5 关一击即中' },
  { id: 'combo8', icon: '🌪️', name: '顺风 8 连', desc: '连续 8 关一击即中' },
  { id: 'nohint', icon: '🧠', name: '独立思考', desc: '通关 8 关且从未使用提示' },
  { id: 'speed', icon: '⚡', name: '闪电水手', desc: '进入祭坛后 20 秒内解谜成功' },
  { id: 'pearl8', icon: '🦪', name: '拾贝者', desc: '收集 8 颗珍珠' },
  { id: 'pearlAll', icon: '👑', name: '满载而归', desc: '收集全部珍珠' },
  { id: 'review', icon: '🌊', name: '温故知新', desc: '完成一次潮汐复习' },
  { id: 'reviewPerfect', icon: '💯', name: '潮汐满星', desc: '一次潮汐复习全部答对' },
  { id: 'graduate', icon: '🎓', name: '八词通关', desc: '穿过传送门，抵达总览岛' }
];

/* ---------- 手部外观（珍珠解锁） ---------- */
const SKINS = [
  { id: 'white', name: '默认', need: 0, hand: 0xf2f2ee, sleeve: 0x1c1f26 },
  { id: 'sailor', name: '水手蓝', need: 4, hand: 0x8fc7ff, sleeve: 0x16335e },
  { id: 'sakura', name: '樱花粉', need: 8, hand: 0xffc4dc, sleeve: 0x5a2440 },
  { id: 'gold', name: '黄金手', need: 12, hand: 0xffd24a, sleeve: 0x5b3d05 },
  { id: 'aurora', name: '极光青', need: 16, hand: 0x7dffd8, sleeve: 0x0e3b3a }
];

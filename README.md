# 单词海港 · WordPort

Minecraft 风格低多边形第一人称 3D 英语背单词游戏

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-blue)](LICENSE)

🎮 **在线试玩**：<https://xjsbx8.github.io/wordport/> ｜ 也可以直接双击 `wordport.html`，用最新版 Chrome / Edge / Firefox 打开。

单文件自包含：3D 引擎、字体、音效与五套词库全部内联，不需要联网，不需要安装。

![单词海港 · WordPort 标题界面](docs/screenshots/01-title.jpg)

---

## 三种玩法

### 1. port 词根序章

`port` 家族 8 个单词、8 关、8 种港口机关：`import` / `export` / `transport` / `portable` / `support` / `report` / `passport` / `opportunity`，另有终章总览岛与潮汐复习。

### 2. 词库剧情航线（核心玩法）

标题界面点「词库剧情 · 选词库出航」，选择词库后点「开始词库剧情」。所选词库会直接生成完整的八关剧情，而不是只进入独立练习菜单：

| 关卡 | 题型 | 机关 |
| --- | --- | --- |
| 第 1 关 | 看义选词 | 开启进港水闸 |
| 第 2 关 | 看词选义 | 放下出口吊桥 |
| 第 3 关 | 双词段拼装 | 架设彩虹桥 |
| 第 4 关 | 补全缺失字母 | 缩小矿洞货箱 |
| 第 5 关 | 看义选词 | 修复悬索桥 |
| 第 6 关 | 听音辨词 | 启动云端水柱 |
| 第 7 关 | 双词段拼装 | 通过海关 |
| 第 8 关 | 三段式拼词 | 开启终极传送门 |

每关均有全息任务、三级提示、知识卡、星级、检查点与机关动画；终章展示本航线八张词卡。通关后点「下一航线 · 8 个新词」，会从同一词库生成一条新的八关航线。

错过结算也不影响：从终章返回港口后，顶部常驻黄色「开启下一航线」按钮，桌面按 `N`，手机直接点击；闸门面板与向导聊天也提供同样的入口。

规则同步按 ①→② 顺序进行：当前按钮有金色描边与「点我」标签，顶部与准星会写出按钮名称和剩余数量，点错顺序会提示先完成哪一个。全流程指引覆盖闸门规则同步（0/2、1/2）、祭坛读题、击打方块、关闭词卡、前往下一关、第八关进入终极传送门，以及终章后返港开启新航线。

词段拼接仅用于拼写训练，不代表严格词源。每本词库、每条航线使用独立 `localStorage` 存档，不会覆盖 port 序章或其他航线。

![词库剧情关卡与港口向导](docs/screenshots/03-level-guide.jpg)

### 3. 自由练习

混合航次 / 看词选义 / 看义选词 / 听音辨词 / 字母拼写。每组可选 5 / 10 / 20 词，支持提示排除、错词重练、结算统计。

![词库航线与自由练习](docs/screenshots/02-routes.jpg)

---

## 港口向导

一只不具名的黄色向导从标题页陪到终章：

- **单词卡**：白底双栏版式，左侧向导按词义摆姿势（挥手 / 大笑 / 哈欠 / 指人 / 拥抱 / 得意 / 尖叫 / 安静 / 哭泣），姿势由中文释义自动判定，并配一句短评
- **港口**：出生点右前方的「港口向导」，负责选词库、闯八关
- **祭坛**：每关祭坛前站着一位向导，通关前头顶问号原地发呆；答错摇头，答对跳起转圈并摆出本关单词的姿势；走开 9 秒会打哈欠，靠近会被吓醒
- **剧情互动**：靠近会主动打招呼，瞄准后按 `E`（触屏点「击打」）可聊天。对话按「当前剧情 → 下一步 / 本关诀窍 → 击掌庆祝」三轮循环；祭坛诀窍与 `H` 共用正式提示次数，不能无成本刷提示
- **情境反应**：开场、关卡中途、部分拼对、答错、通关、关闭词卡、落水、收集珍珠都有对应台词，同时适配 port 序章与五套词库的动态题型
- **成就**：「航线搭档」「最佳拍档」两项聊天成就

---

## 五套开源词库

| 词库 | 可练习词条数 |
| --- | ---: |
| 初中英语 | 1,929 |
| 高中英语 | 3,638 |
| 大学英语四级 CET-4 | 4,479 |
| 大学英语六级 CET-6 | 3,974 |
| 考研英语 | 5,038 |
| **合计** | **19,058** |

词数为本游戏清洗、去重并剔除短语/大写词后的实际可练习词条数，全部以精简数据内联在游戏中。

---

## 操作

| 按键 | 功能 |
| --- | --- |
| `W` `A` `S` `D` | 移动 |
| 鼠标 | 视角 |
| 左键 / `E` / `F` / `Enter` | 击打 |
| `1`–`4` | 快速选择 |
| `空格` / `Shift` | 跳跃 / 冲刺 |
| `H` | 提示 |
| `N` | 终章后开启下一航线 |
| `R` | 重播剧情听音题 |
| `Tab` / `Esc` / `M` | 图鉴 / 暂停 / 静音 |

触屏设备提供虚拟摇杆、视角拖动、击打、跳跃与大按钮答案区。右上角的圆形 GitHub 按钮只在标题与词库选择页显示，进入关卡后自动隐藏，不占用游戏 HUD。听音使用浏览器自带英文语音合成，离线时能否朗读取决于系统语音。

---

## 源码与构建

```
.
├── wordport.html                     # 构建产物：单文件成品游戏
├── index.html                        # GitHub Pages 入口（跳转到 wordport.html）
├── docs/screenshots/                 # README 截图
├── source/
│   ├── build.py                      # python3 build.py → source/wordport.html
│   ├── src/
│   │   ├── template.html             # 页面结构骨架
│   │   ├── style.css                 # 响应式界面样式
│   │   └── js/
│   │       ├── 00-core.js            # 核心
│   │       ├── 10-data.js            # port 词根与关卡数据
│   │       ├── 12-books.js           # 五套词库精简数据及完整 BSD 许可证
│   │       ├── 13-quest.js           # 词库剧情航线生成器
│   │       ├── 14-frog-assets.js     # 向导九张姿势图（透明 WebP，内联）
│   │       ├── 15-frog-models.js     # 向导曲面轮廓与侧壁颜色数据
│   │       ├── 20-audio.js           # 语音合成与音效
│   │       ├── 30-textures.js        # 程序化贴图
│   │       ├── 40-builder.js         # 场景构建
│   │       ├── 45-frog.js            # 向导 3D 模型、姿势、反应与词义判定
│   │       ├── 46-frog-story.js      # 三轮聊天、关卡台词、剧情事件与成就
│   │       ├── 50-world-base.js
│   │       ├── 51-world-levels.js
│   │       ├── 52-world-levels2.js
│   │       ├── 60-player.js          # 玩家控制
│   │       ├── 70-game.js            # 主流程
│   │       ├── 75-review.js          # 潮汐复习
│   │       ├── 76-practice.js        # 自由练习与五种航次
│   │       ├── 80-ui.js              # UI
│   │       └── 90-main.js            # 入口
│   ├── assets/frog/ref/              # 向导姿势参考图（透明 WebP，构建素材）
│   ├── tools/
│   │   ├── lib/                      # three.js r160 与 Fredoka 字体
│   │   ├── extract_reference_frogs.py  # 由参考形象生成透明素材
│   │   ├── build_frog_assets.py      # assets/frog/ref → 14-frog-assets.js
│   │   ├── build_frog_models.py      # → 15-frog-models.js
│   │   └── test/                     # Playwright 回归测试（剧情 / 移动端 / 自由练习 / 向导 / 指引）
│   └── licenses/                     # 第三方许可证全文
├── LICENSE
└── NOTICE
```

重新构建（构建脚本输出 `source/wordport.html`，发布时复制到仓库根目录）：

```bash
cd source
python3 build.py
```

`source/assets/frog/clean/` 是 `extract_reference_frogs.py` 自动下载的原图缓存（约 12 MB），已通过 `.gitignore` 排除；脚本首次运行会按需重新拉取。

---

## 许可

本项目原创代码与素材采用 **PolyForm Noncommercial License 1.0.0**（见 [LICENSE](LICENSE)，署名与 Required Notice 见 [NOTICE](NOTICE)）：

- ✅ 允许：个人学习、研究、实验、私人娱乐、爱好项目，以及慈善机构、教育机构、公共研究机构、政府机构等非商业场景的使用、修改与分发
- ❌ 禁止：任何商业用途，包括但不限于售卖、付费产品或服务、企业内部商业部署、以本项目为基础的商业发行
- 商业授权请另行联系作者

第三方组件与数据不适用上述条款，各自保留原许可证：

- **three.js** — MIT License，见 `source/licenses/three-MIT.txt`
- **Fredoka** 字体 — SIL Open Font License 1.1，见 `source/licenses/fredoka-OFL.txt`
- **词库** — 来源 [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)，BSD 3-Clause，Copyright (c) 2022-2026 KyleBing，见 `source/licenses/english-vocabulary-BSD-3-Clause.txt`

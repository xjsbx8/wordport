# 词根海港 · WordPort

Minecraft 风格低多边形第一人称 3D 背单词游戏。

🎮 **在线试玩**：<https://xjsbx8.github.io/wordport/>

![词根海港 · WordPort 标题界面](docs/screenshots/01-title.jpg)

| 自由练习：选词库 / 选玩法 | 游戏内答题 |
| --- | --- |
| ![自由练习](docs/screenshots/02-practice.jpg) | ![游戏内答题](docs/screenshots/03-gameplay.jpg) |

---

## 直接玩

双击 `wordport.html`，用最新版 Chrome / Edge / Firefox 打开。

单文件自包含：3D 引擎、字体、音效与五套词库全部内联；不需要联网，不需要安装。

---

## 两条主线

### 1. 词根剧情（原来版）

`port` 家族 8 个单词、8 关、8 种港口机关：

`import` / `export` / `transport` / `portable` / `support` / `report` / `passport` / `opportunity`

另有终章总览岛与潮汐复习。

### 2. 自由练习（新增）

标题界面点「自由练习 · 选词库 / 选玩法」，分别选择词库与玩法。

| 词库 | 可练习词条数 |
| --- | ---: |
| 初中英语 | 1,929 |
| 高中英语 | 3,638 |
| 大学英语四级 | 4,479 |
| 大学英语六级 | 3,974 |
| 考研英语 | 5,038 |
| **合计** | **19,058** |

词数为本游戏清洗、去重并剔除短语/大写词后的实际可练习词条数。

---

## 五种练习航次

- **混合航次**：四种题型轮换
- **看词选义**：读英文，击打正确中文释义方块
- **看义选词**：读中文，击打正确英文单词方块
- **听音辨词**：听浏览器英文朗读，击打听到的单词
- **字母拼写**：按顺序击打字母方块，也可直接敲键盘字母

每组可选 5 / 10 / 20 词；支持答错后排错重试、`H` 提示、练习结算、错词重练。

练习选择与统计保存在本机 `localStorage`；换浏览器或清除网站数据会丢失。

听音使用浏览器自带语音合成，声音效果取决于系统安装的英文语音。

---

## 操作

| 按键 | 功能 |
| --- | --- |
| `W` `A` `S` `D` | 移动 |
| 鼠标 | 视角 |
| 左键 / `E` / `F` / `Enter` | 击打 |
| `1`–`4` | 快速选择 |
| `空格` | 跳跃 |
| `Shift` | 冲刺 |
| `H` | 提示 |
| `R` | 重播朗读 |
| `Tab` | 图鉴 |
| `Esc` | 暂停 |
| `M` | 静音 |

触屏设备提供虚拟摇杆、视角拖动、击打和跳跃按钮。

---

## 源码

```
.
├── wordport.html              # 构建产物：单文件游戏
├── index.html                 # GitHub Pages 入口（跳转到 wordport.html）
├── docs/screenshots/          # README 截图
├── source/
│   ├── build.py               # 在 source 目录运行 python3 build.py，生成 wordport.html
│   ├── src/
│   │   ├── template.html      # 页面结构
│   │   ├── style.css          # 样式
│   │   └── js/
│   │       ├── 00-core.js     # 核心
│   │       ├── 10-data.js     # 词根剧情数据
│   │       ├── 12-books.js    # 五套词库的精简内联数据及完整 BSD 许可证
│   │       ├── 20-audio.js    # 音效与语音
│   │       ├── 30-textures.js # 程序化贴图
│   │       ├── 40-builder.js  # 场景构建
│   │       ├── 50-world-base.js
│   │       ├── 51-world-levels.js
│   │       ├── 52-world-levels2.js
│   │       ├── 60-player.js   # 玩家控制
│   │       ├── 70-game.js     # 主线流程
│   │       ├── 75-review.js   # 潮汐复习
│   │       ├── 76-practice.js # 自由练习与五种航次
│   │       ├── 80-ui.js       # UI
│   │       └── 90-main.js     # 入口
│   ├── tools/
│   │   ├── lib/               # three.js r160 与 Fredoka 字体
│   │   └── test/test_practice.py  # Playwright 自动化回归测试
│   └── licenses/              # 第三方许可证全文
└── README.md
```

重新构建：

```bash
cd source
python3 build.py
```

---

## 第三方数据与许可

- **词库**：[KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) — BSD 3-Clause，Copyright (c) 2022-2026 KyleBing。
  完整许可证见 `source/licenses/english-vocabulary-BSD-3-Clause.txt`，亦已内嵌进游戏。
  本游戏仅保留小写英文单词、音标、释义和首个短语，未改动原仓库。
- **three.js** — MIT License，见 `source/licenses/three-MIT.txt`。
- **Fredoka** — SIL Open Font License，见 `source/licenses/fredoka-OFL.txt`。

# 单词海港 · WordPort

Minecraft 风格低多边形第一人称 3D 英语背单词游戏 · 多维玩法 × GitHub 开源词库版

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-blue)](LICENSE)

🎮 **在线试玩**：<https://xjsbx8.github.io/wordport/> ｜ 也可以直接双击 `wordport.html`，无需安装、无需联网（内置 1,208 个高频词）。

![单词海港 · WordPort 标题界面](docs/screenshots/01-title.jpg)

---

## 五大 3D 玩法

| 玩法 | 说明 |
| --- | --- |
| ⚓ 海港闯关 | 8 座 3D 港口机关：水闸、吊桥、彩虹桥、缩小巨箱、悬索桥、间歇泉、云端海关、传送门。随所选词库动态生成词素拼装、语境例句挖空与辨词识义谜题，通关后可一键进入下一组 8 词 |
| ⚡ 极速风暴 | 60 秒街机限时挑战。击打方块或按数字键 `1`–`4` 连击夺分，每 3 连击奖励 +3 秒 |
| ⌨️ 拼写铸造 | 听发音、看释义与例句线索，敲击键盘字母把 3D 黄金方块逐一铸造成词，强化肌肉记忆 |
| 🎧 声呐听辨 | 隐藏词形纯听朗读（`R` 重播 / `G` 0.6× 慢速），在中文释义与高迷惑近形词方块中精准猎词 |
| 🌊 潮汐复习 | 艾宾浩斯 SRS 间隔重复 + 自动错题本攻坚，五大题型混合滚动巩固 |

![海港闯关关卡画面](docs/screenshots/03-level.jpg)

---

## 词库

内置 1,208 个离线高频词，联网时可一键从 GitHub（jsDelivr CDN）拉取核心词与全量词条。

| 词库 | 内置 | 核心（乱序） | 全量 |
| --- | ---: | ---: | ---: |
| 初中英语 | 240 | 1,420 | 3,223 |
| 高中英语 | 240 | 3,668 | 6,008 |
| 大学英语四级 CET-4 | 240 | 4,901 | 7,508 |
| 大学英语六级 CET-6 | 240 | 1,228 | 5,651 |
| 考研英语 | 240 | 1,341 | 9,602 |
| port 词根专项 | 8 | — | — |

- 支持按章节 / 顺序组切换，或随机抽词
- 本地自定义词库导入，兼容 KyleBing/english-vocabulary（JSON / JSONL / TSV / TXT）、RealKai42/qwerty-learner（JSON）、mahavivo/english-wordlists（TXT）

![词库中心](docs/screenshots/02-vocab-center.jpg)

---

## 操作

| 按键 | 功能 |
| --- | --- |
| `W` `A` `S` `D` | 移动 |
| 鼠标 | 转动视角（未锁定鼠标时可直接点击画面中的 3D 方块，或按住左键拖动转向） |
| 鼠标左键 / `1`–`4` / `E` | 击打选项方块 |
| `空格` / `Shift` | 跳跃 / 冲刺 |
| `V` | 快速切换玩法模式或开源词库 |
| `H` / `R` / `G` | 提示 / 重播朗读 / 0.6× 慢速 |
| `B` / `Tab` / `M` / `Esc` | 词库图鉴与错题本 / 图鉴 / 静音 / 暂停 |

手机、平板内置虚拟摇杆与触屏快捷选项栏。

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
│   │       ├── 10-data.js            # 词根与关卡数据
│   │       ├── 11-vocab.js           # 开源离线词包（1,208 词）
│   │       ├── 12-vocab-engine.js    # 词库引擎：云端拉取 / 导入 / 分组
│   │       ├── 20-audio.js           # 语音合成与音效
│   │       ├── 30-textures.js        # 程序化贴图
│   │       ├── 40-builder.js         # 场景构建
│   │       ├── 50-world-base.js
│   │       ├── 51-world-levels.js
│   │       ├── 52-world-levels2.js
│   │       ├── 60-player.js          # 玩家控制
│   │       ├── 70-game.js            # 主流程
│   │       ├── 75-review.js          # 潮汐复习 / SRS
│   │       ├── 76-modes.js           # 极速风暴、拼写铸造、声呐听辨
│   │       ├── 80-ui.js              # UI
│   │       └── 90-main.js            # 入口
│   ├── tools/
│   │   ├── lib/                      # three.js r160（module 版）与 Fredoka 字体
│   │   └── *.js                      # puppeteer 调试与冒烟脚本
│   └── licenses/                     # 第三方许可证全文
└── LICENSE
```

重新构建（构建脚本输出 `source/wordport.html`，发布时复制到仓库根目录）：

```bash
cd source
python3 build.py
```

---

## 许可

本项目原创代码与素材采用 **PolyForm Noncommercial License 1.0.0**（见 [LICENSE](LICENSE)，署名与 Required Notice 见 [NOTICE](NOTICE)）：

- ✅ 允许：个人学习、研究、实验、私人娱乐、爱好项目，以及慈善机构、教育机构、公共研究机构、政府机构等非商业场景的使用、修改与分发
- ❌ 禁止：任何商业用途，包括但不限于售卖、付费产品或服务、企业内部商业部署、以本项目为基础的商业发行
- 商业授权请另行联系作者

第三方组件不适用上述条款，各自保留原许可证：

- **three.js** — MIT License，见 `source/licenses/three-MIT.txt`
- **Fredoka** 字体 — SIL Open Font License 1.1，见 `source/licenses/fredoka-OFL.txt`
- **词库数据** — 版权归各开源词库作者所有，联网时按需从 GitHub 拉取，详见 `source/licenses/english-vocabulary-BSD-3-Clause.txt` 与游戏内「词库中心」标注

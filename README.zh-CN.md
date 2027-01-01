# 流体汉字 · Flux

[English](README.md) | **简体中文** | [繁體中文](README.zh-TW.md)

> 汉字解构、多音字释义与动态笔顺可视化

**流体汉字（Flux）** 是一个纯静态的汉字学习与可视化网页应用。输入任意汉字，即可查看标准书写动画、逐笔分解图、准确部首与结构、多音字读音及分读音释义，以及按读音归类的常用组词。

## 在线体验

- GitHub Pages：<https://leoy2020.github.io/flux/>
- Netlify：<https://flux-leoy.netlify.app/>
- Vercel：<https://flux-leoy.vercel.app/>

## 功能特性

### 书写与笔顺

- **动态书写动画**：基于 HanziWriter 矢量路径数据，循环演示标准笔顺与书写节奏。
- **笔顺虚影分解**：逐笔生成步骤缩略图——已写笔画为白色，当前笔画高亮，未写笔画以虚影衬托，便于观察每一笔的位置与间架结构。

### 字典与语言学数据

- **真实部首与结构**：部首、汉字结构、部首笔画数来自 `cnchar-radical`，笔画数来自 `cnchar`，不再根据字符编码随机推测。
- **内置大容量字库**：由开源字典数据批量生成，覆盖 12,000+ 汉字，包含读音、释义、字源及部首兜底数据。
- **多音字完整适配**：
  - 展示汉字全部读音，可通过标签自由切换；
  - 每个读音对应各自的释义；
  - 组词按该词中的实际读音自动归类，例如“行”：
    - `xíng` → 步行、进行、旅行
    - `háng` → 银行、行业、行列
- **优雅降级**：字库或字形数据缺失时给出明确提示，不会展示编造内容。

### 界面

- 毛玻璃信息面板、粒子汇聚过渡与流体粒子背景。
- 全矢量渲染，适配桌面与移动端。

## 快速开始

项目无需构建，属于纯静态站点。

```powershell
git clone https://github.com/LeoY2020/Flux.git
cd Flux
```

直接打开 `index.html` 即可，或启动本地静态服务器（推荐）：

```powershell
python -m http.server 8080
```

然后访问 <http://localhost:8080>。

> 书写动画与笔顺分解所需的字形路径 JSON 从 CDN 加载（jsDelivr / fastly / unpkg 自动回退），首次查看某个字时需要联网；字典、拼音、部首、结构、笔画与组词数据均已内置在本地。

## 字库说明

字库并非手工维护，而是由脚本从开源字典数据清洗生成：

| 数据 | 来源 | 说明 |
| --- | --- | --- |
| 读音、释义、字源、部首兜底 | [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)（MIT） | 构建时清洗 `data/word.json` 生成 `data/dict.js` |
| 多音字与词语读音 | [pinyin-pro](https://github.com/zh-lx/pinyin-pro)（MIT） | 构建时与运行时使用 |
| 部首、结构、笔画 | [cnchar](https://github.com/theajack/cnchar)（MIT） | 含 `cnchar-radical`、`cnchar-words` 插件 |
| 笔顺路径数据 | [HanziWriter](https://github.com/chanind/hanzi-writer) / Make Me a Hanzi | 运行时按字从 CDN 加载 |

### 更新字库

将 `chinese-xinhua` 的 `data/word.json` 下载到本地后执行：

```powershell
npm install
node scripts/build-dict.mjs path/to/word.json
```

脚本会重新生成 `data/dict.js`。请勿手动编辑该文件。

## 目录结构

```text
.
├── index.html              # 页面入口
├── css/
│   └── style.css           # 界面样式
├── js/
│   └── app.js              # 搜索流程、数据解析、面板与笔顺渲染
├── data/
│   └── dict.js             # 脚本生成的内置字库（请勿手改）
├── scripts/
│   └── build-dict.mjs      # 字库生成脚本
├── vendor/                 # 本地化第三方库及许可证
├── README.md               # 英文（默认）
├── README.zh-CN.md         # 简体中文
├── README.zh-TW.md         # 繁体中文
├── package.json            # 仅用于字库生成脚本
└── LICENSE
```

## 技术实现

- **书写动画**：HanziWriter 驱动 SVG 路径书写；`charDataLoader` 实现多 CDN 自动回退与内存缓存。
- **静态笔顺图**：直接使用字形路径渲染 SVG，按笔画索引切换 `done / current / ghost` 三种状态，避免为每个步骤创建独立动画实例。
- **界面动效**：GSAP 负责面板过渡、粒子爆发与搜索栏动画。
- **数据解析**：`pinyin-pro` 提供多音字与词语读音；`cnchar` 系列提供部首、结构、笔画与组词。
- **字典生成**：`scripts/build-dict.mjs` 提取简明释义与字源，过滤截断或残缺内容，按读音拆分并压缩体积。

## 开源协议

本项目采用 [MIT License](LICENSE)。

第三方资源声明：

- [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) — MIT License
- [cnchar](https://github.com/theajack/cnchar) / cnchar-radical / cnchar-words — MIT License
- [pinyin-pro](https://github.com/zh-lx/pinyin-pro) — MIT License
- [HanziWriter](https://github.com/chanind/hanzi-writer) — MIT License；字形数据来自 Make Me a Hanzi，遵循 Arphic Public License
- [GSAP](https://gsap.com/) — GSAP Standard License

相关许可证文件位于 `vendor/licenses/`。

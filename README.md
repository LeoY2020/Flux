# 流体汉字 | Flux

**流体汉字 (Flux)** 是一款基于 Web 技术的汉字解构与动态可视化交互应用。它展示汉字的标准书写轨迹，提供“笔顺虚影对比”的逐笔分解图，并内置由开源字典数据生成的字库，支持真实部首、汉字结构、多音字分读音释义与组词。

## ✨ 核心特性

- **动态书写仿真**：使用 HanziWriter 与矢量路径数据模拟真实笔顺与书写节奏。

- **笔顺虚影对比**：逐笔生成静态步骤图，已写笔画高亮、当前笔画强调、未写笔画以虚影衬托。

- **真实字典数据**：不再使用字符编码推测部首或手写少量字库。字库由 `chinese-xinhua`（16,000+ 字条）清洗生成，内置 12,000+ 汉字的读音、释义、字源与部首兜底数据。

- **准确的部首与结构**：通过 `cnchar-radical` 获取部首、汉字结构与部首笔画数；笔画数由 `cnchar` 提供。

- **多音字适配**：
  - 展示汉字的全部读音，可点击读音标签切换。
  - 每个读音分别展示对应释义。
  - 组词按该词中的实际读音自动分组（如“行”：`xíng` → 步行、进行；`háng` → 银行、行业）。

- **沉浸式视觉设计**：毛玻璃交互界面、流体粒子背景与全矢量路径渲染。

## 📚 字库数据来源

字库**不是手写维护的**，而是由脚本从开源字典数据批量生成：

- 数据源：[chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)（MIT License）的 `data/word.json`
- 生成脚本：[scripts/build-dict.mjs](scripts/build-dict.mjs)
- 生成结果：[data/dict.js](data/dict.js)（约 1 MB，已随仓库提交，开箱即用）
- 读音与多音字：构建时与运行时使用 `pinyin-pro`
- 部首 / 结构 / 笔画 / 组词：使用 `cnchar` 及 `cnchar-radical`、`cnchar-words` 插件

如需更新字库，将 `word.json` 下载到本地后执行：

```powershell
npm install
node scripts/build-dict.mjs path/to/word.json
```

## 🗂️ 目录结构

```text
.
├── index.html              # 页面入口
├── css/style.css           # 界面样式
├── js/app.js               # 交互、数据解析与渲染逻辑
├── data/dict.js            # 脚本生成的内置字库（请勿手改）
├── scripts/build-dict.mjs  # 字库生成脚本
├── vendor/                 # 本地化第三方库（GSAP、HanziWriter、pinyin-pro、cnchar 系列）
├── package.json
└── LICENSE
```

## 🛠️ 本地运行

页面为纯静态站点。推荐在项目目录启动一个静态服务器：

```powershell
python -m http.server 8080
```

然后访问 `http://localhost:8080`。

> 书写动画与笔顺分解所需的字形路径 JSON 会从 CDN 加载（jsDelivr / fastly / unpkg 自动回退），因此首次查看某个字的动画时需要联网；其余字典、拼音、部首、组词数据均已本地内置。

## 🧩 技术实现

- **路径解析与动画**：HanziWriter 驱动矢量笔顺数据，GSAP 负责界面过渡与粒子动画。
- **静态步骤图**：直接使用字形路径 SVG 渲染，按笔画索引区分已写、当前与虚影状态，避免为每一步创建独立动画实例。
- **语言学处理**：`pinyin-pro` 处理多音字与词语读音；`cnchar` 系列提供部首、结构、笔画与组词数据。
- **数据生成**：`scripts/build-dict.mjs` 清洗 `chinese-xinhua` 的释义与字源，按读音拆分并压缩体积。

## 📄 开源协议

本项目采用 MIT License。

第三方资源声明：

- `chinese-xinhua` — MIT License
- `cnchar` / `cnchar-radical` / `cnchar-words` — MIT License
- `pinyin-pro` — MIT License
- `HanziWriter` — MIT License；字形数据来自 Make Me a Hanzi，遵循 Arphic Public License
- `GSAP` — 遵循 GSAP Standard License

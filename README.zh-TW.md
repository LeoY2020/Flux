# 流體漢字 · Flux

[English](README.md) | [简体中文](README.zh-CN.md) | **繁體中文**

> 漢字解構、多音字釋義與動態筆順視覺化

**流體漢字（Flux）** 是一個純靜態的漢字學習與視覺化網頁應用。輸入任意漢字，即可檢視標準書寫動畫、逐筆分解圖、準確部首與結構、多音字讀音及分讀音釋義，以及依讀音歸類的常用組詞。

## 線上體驗

- GitHub Pages：<https://leoy2020.github.io/flux/>
- Netlify：<https://flux-leoy.netlify.app/>
- Vercel：<https://flux-leoy.vercel.app/>

## 功能特色

### 書寫與筆順

- **動態書寫動畫**：基於 HanziWriter 向量路徑資料，循環演示標準筆順與書寫節奏。
- **筆順虛影分解**：逐筆產生步驟縮圖——已寫筆畫為白色，目前筆畫高亮，未寫筆畫以虛影襯托，便於觀察每一筆的位置與間架結構。

### 字典與語言學資料

- **真實部首與結構**：部首、漢字結構、部首筆畫數來自 `cnchar-radical`，筆畫數來自 `cnchar`，不再依字元編碼隨機推測。
- **內建大容量字庫**：由開源字典資料批次產生，涵蓋 12,000+ 漢字，包含讀音、釋義、字源及部首備援資料。
- **多音字完整支援**：
  - 顯示漢字全部讀音，可透過標籤自由切換；
  - 每個讀音對應各自的釋義；
  - 組詞依該詞中的實際讀音自動歸類，例如「行」：
    - `xíng` → 步行、進行、旅行
    - `háng` → 銀行、行業、行列
- **優雅降級**：字庫或字形資料缺失時給出明確提示，不會顯示編造內容。

### 介面

- 毛玻璃資訊面板、粒子匯聚過渡與流體粒子背景。
- 全向量渲染，適配桌面與行動裝置。

## 快速開始

專案無需建置，屬於純靜態網站。

```powershell
git clone https://github.com/LeoY2020/Flux.git
cd Flux
```

直接開啟 `index.html` 即可，或啟動本機靜態伺服器（推薦）：

```powershell
python -m http.server 8080
```

然後造訪 <http://localhost:8080>。

> 書寫動畫與筆順分解所需的字形路徑 JSON 從 CDN 載入（jsDelivr / fastly / unpkg 自動回退），首次檢視某個字時需要網路連線；字典、拼音、部首、結構、筆畫與組詞資料均已內建於本機。

## 字庫說明

字庫並非手工維護，而是由指令碼從開源字典資料清洗產生：

| 資料 | 來源 | 說明 |
| --- | --- | --- |
| 讀音、釋義、字源、部首備援 | [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)（MIT） | 建置時清洗 `data/word.json` 產生 `data/dict.js` |
| 多音字與詞語讀音 | [pinyin-pro](https://github.com/zh-lx/pinyin-pro)（MIT） | 建置時與執行時使用 |
| 部首、結構、筆畫 | [cnchar](https://github.com/theajack/cnchar)（MIT） | 含 `cnchar-radical`、`cnchar-words` 外掛 |
| 筆順路徑資料 | [HanziWriter](https://github.com/chanind/hanzi-writer) / Make Me a Hanzi | 執行時按字從 CDN 載入 |

### 更新字庫

將 `chinese-xinhua` 的 `data/word.json` 下載到本機後執行：

```powershell
npm install
node scripts/build-dict.mjs path/to/word.json
```

指令碼會重新產生 `data/dict.js`。請勿手動編輯該檔案。

## 目錄結構

```text
.
├── index.html              # 頁面入口
├── css/
│   └── style.css           # 介面樣式
├── js/
│   └── app.js              # 搜尋流程、資料解析、面板與筆順渲染
├── data/
│   └── dict.js             # 指令碼產生的內建字庫（請勿手改）
├── scripts/
│   └── build-dict.mjs      # 字庫產生指令碼
├── vendor/                 # 本機化第三方函式庫及授權條款
├── README.md               # 英文（預設）
├── README.zh-CN.md         # 簡體中文
├── README.zh-TW.md         # 繁體中文
├── package.json            # 僅用於字庫產生指令碼
└── LICENSE
```

## 技術實作

- **書寫動畫**：HanziWriter 驅動 SVG 路徑書寫；`charDataLoader` 實作多 CDN 自動回退與記憶體快取。
- **靜態筆順圖**：直接使用字形路徑渲染 SVG，依筆畫索引切換 `done / current / ghost` 三種狀態，避免為每個步驟建立獨立動畫實例。
- **介面動效**：GSAP 負責面板過渡、粒子爆發與搜尋列動畫。
- **資料解析**：`pinyin-pro` 提供多音字與詞語讀音；`cnchar` 系列提供部首、結構、筆畫與組詞。
- **字典產生**：`scripts/build-dict.mjs` 擷取簡明釋義與字源，過濾截斷或殘缺內容，依讀音拆分並壓縮體積。

## 開源授權

本專案採用 [MIT License](LICENSE)。

第三方資源聲明：

- [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) — MIT License
- [cnchar](https://github.com/theajack/cnchar) / cnchar-radical / cnchar-words — MIT License
- [pinyin-pro](https://github.com/zh-lx/pinyin-pro) — MIT License
- [HanziWriter](https://github.com/chanind/hanzi-writer) — MIT License；字形資料來自 Make Me a Hanzi，遵循 Arphic Public License
- [GSAP](https://gsap.com/) — GSAP Standard License

相關授權條款檔案位於 `vendor/licenses/`。

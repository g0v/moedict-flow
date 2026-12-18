# 萌典字流：專案指引

**盤點日期：** 2026-12-18

**基準 commit：** `1c723c7`（`main`）

## 專案概況

繁體中文的 Vue／TypeScript 單頁應用：從萌典國語索引探索字詞，以車流播放、收藏和翻卡複習。沒有自建後端，瀏覽器直接存取萌典與本機儲存。

## 目錄

```text
src/                  應用程式、資料庫與辭典介面
├── components/       車流、軌道、字卡和翻卡元件
├── pages/            字流、收藏與關於頁
├── router/           三個歷史模式路由
└── __tests__/        jsdom 與純探索順序測試
e2e/                  Playwright 瀏覽器流程及萌典替身資料
public/               robots、manifest、favicon 與主畫面圖示
index.html            靜態搜尋／社群分享標籤
```

## 去哪裡找

| 工作                     | 入口                                                                       | 注意                                  |
| ------------------------ | -------------------------------------------------------------------------- | ------------------------------------- |
| 三頁導覽與全域色彩       | `src/App.vue`、`src/router/index.ts`、`src/style.css`                      | 只有車流掛載時才接管空白鍵            |
| 辭典索引、詳細資料與快取 | `src/moedict.ts`、`src/exploration.ts`                                     | 索引與詳情使用不同格式的公開端點      |
| 續播、重洗、收藏         | `src/pages/FlowPage.vue`、`src/exploration-storage.ts`、`src/favorites.ts` | 探索走 IndexedDB，收藏走 localStorage |
| 分享與安裝資產           | `index.html`、`vite.config.ts`、`public/manifest.json`                     | 預設使用 `https://flow.moedict.tw/`   |
| 回歸測試                 | `src/__tests__/`、`e2e/vue.spec.ts`                                        | 一般套件測試不呼叫正式萌典            |

## 程式入口

| 符號                         | 位置                         | 職責                                    |
| ---------------------------- | ---------------------------- | --------------------------------------- |
| `ExplorationRound`           | `src/exploration.ts`         | 已分配、待完成與已探索卡片的唯一來源    |
| `restoreRound` / `saveRound` | `src/exploration-storage.ts` | 讀取或原子寫入每個模式的 IndexedDB 資料 |
| `loadIndex` / `loadEntry`    | `src/moedict.ts`             | 外部 API 邊界、詳情併發與快取           |
| `toggleFavorite`             | `src/favorites.ts`           | 更新可離線複習的收藏快照                |
| `publicSiteMetadata`         | `vite.config.ts`             | 產物中的 canonical 與 `og:url`          |

## 維護重點

- 顯示的是教育部辭典原文；可以抽取純文字或在車流中截短顯示，不在資料層重寫釋義。關於頁保留來源與授權。
- `../moedict.tw` 是資產／API 參考，不是這個專案的建置依賴；需要時唯讀查閱。
- 不把演示或測試用的固定字卡加回首頁索引；同樣不要在測試改用正式萌典。
- 不把 `dist/`、`node_modules/`、Playwright 產物或本機環境檔納入提交。
- 靜態主機要把 `/favorites`、`/about` 等前端路由回退到 `index.html`；`robots.txt` 和 manifest 仍應回傳原本檔案。
- canonical 與 `og:url` 預設指向 `https://flow.moedict.tw/`；改用其他公開部署點時，設定 `VITE_SITE_URL` 為實際公開首頁，不能使用萌典原站或推測的網域。主畫面捷徑不等於離線應用。
- iOS 的 180px touch icon 由 `index.html` 引用；Android 的 192／512px 圖示由 manifest 引用。社群分享圖用萌典的公開 512px PNG。

## 指令

```sh
bun install
bun run dev
bun run build
bun run test:unit --run
bunx playwright install chromium
bun run test:e2e --project=chromium
bunx --no-install oxlint .
bunx --no-install eslint .
```

`bun run build` 同時做型別檢查及產物建置。`bun run lint` 和 `bun run format` 會改檔；只驗證時用上面的唯讀命令。兩個 Vite build 不要在同一工作樹並行啟動。

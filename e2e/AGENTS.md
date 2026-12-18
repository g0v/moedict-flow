# `e2e/`：瀏覽器驗收

Playwright 驅動真正的 SPA；萌典 API 用測試 fixture 攔截，不把正式服務的網路狀況當成回歸結果。

## 測試入口

| 檢查                               | 位置                                |
| ---------------------------------- | ----------------------------------- |
| 模擬萌典索引及字詞詳情             | `vue.spec.ts` 的 `mockDictionary`   |
| 速度、暫停、續播與空白鍵           | `vue.spec.ts` 的車流測試            |
| 重開續播、字詞分流與隔離           | `vue.spec.ts` 的 IndexedDB 使用流程 |
| 一般／CI 伺服器與 browser projects | 根目錄 `playwright.config.ts`       |
| 測試專屬 TypeScript 設定           | `tsconfig.json`                     |

## Fixture 契約

- 模擬回覆要有跨來源許可，並區分 `/a/index.json` 與 `/api/a/{詞目}.json`。詳情應包含真實格式的 `heteronyms` 與有連結的 `def`。
- `mockDictionary` 固定 `Math.random` 讓 fixture 順序可預測；亂數交換本身由純單元測試驗證。
- 新開的 `BrowserContext` 不會接到另一個 context 的攔截；手機測試要對自己的 context 安裝 fixture。
- 檢查不在固定卡表的詞應用明確的新 fixture，不能讓舊卡表意外兜底令測試通過。
- 測試跨頁續播時，在同一個 context 內關閉頁面再開，保留 IndexedDB；不要另建乾淨 context。

## 執行與量測

- 開發模式可重用 Vite；`CI=1` 則走 preview，先產生 `dist/`。
- 車流速度用 scrollLeft 與幀間時間量測，不用固定等待猜卡片是否已經移動。
- 同屏檢查最後一軌的 viewport 交集；`toBeVisible` 不能證明它沒被推出視窗。
- 鍵盤回歸至少涵蓋星星仍有焦點時空白鍵只切燈，並保留 Enter 收藏。
- 手機布局同時檢查文件寬度：只有軌道能橫向捲動，整頁不能被字卡撐寬。
- 要核對正式萌典是否改了格式，另外用瀏覽器做 live smoke，不改成每次 E2E 都查遠端。

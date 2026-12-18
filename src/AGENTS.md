# `src/`：探索與儲存

這裡是瀏覽器狀態與萌典資料的邊界；元件不要自行產生第二份探索進度。

## 去哪裡找

| 需求                 | 檔案                      | 資料                          |
| -------------------- | ------------------------- | ----------------------------- |
| 字／詞判定、洗牌     | `exploration.ts`          | 去重後按 Unicode 碼點數分流   |
| 分配與完成字卡       | `exploration.ts`          | `order`、`next`、`pending`    |
| 保存與恢復           | `exploration-storage.ts`  | 每模式各自的排列和 checkpoint |
| 選擇模式、輪次切換   | `pages/FlowPage.vue`      | 每頁工作階段與非同步回應      |
| 索引、詳情與快取     | `moedict.ts`              | 限並行詳情請求，記憶體快取    |
| 收藏資料與舊資料相容 | `favorites.ts`、`deck.ts` | 不依賴重新查詢可供複習        |

## 探索契約

- `splitIndex` 先去重，再依 Unicode 碼點數分流；不能直接用 JavaScript 字串的 `.length` 判定單字。
- `shuffle` 是不改輸入的 Fisher–Yates。同一輪的 `order` 不會因變更燈號、速度、頁面或軌數重洗。
- `next` 是尚未分配的索引，`pending` 是已分配但尚未離開軌道的索引；`explored = next - pending.size`。
- 各軌可以先後交錯完成，所以 reload 時要重排未完成卡，不可只持久化單一遊標或把整段緩衝當作已探索。
- 變更軌數會回收未走完的卡再分配；完成整輪才用同一份詞目集合產生新排列。
- IndexedDB 分開儲存排列及小型進度。建立新輪時同一交易寫入，後續只寫 checkpoint。
- IndexedDB 無法使用時顯示警告並保留當次工作階段，不能假裝已儲存。

## 外部與本機資料

- `/a/index.json` 是字串陣列，`/api/a/{編碼詞目}.json` 才提供轉換後的 `heteronyms`；不要換成回傳壓縮欄位的 `/a/{詞目}.json`。
- 詳情是逐張載入；HTML 標記只在惰性模板中抽成純文字，不可把外部 HTML 送進 Vue 的 `v-html`。
- 收藏 `moedict-flow:favorites:v2` 保存足以複習的卡片快照。`v1` 只有標題，靠 `deck.ts` 讀回；不可在遷移後丟掉原有收藏。
- 用 `src/__tests__/exploration.spec.ts` 保護純探索契約；測試另一軌先完成時，重開不會重看該卡或跳過前面的卡。

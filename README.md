# 萌典字流

讓漢字沿著軌道流動，遇到想記住的字就收藏。

- **字流 `/`**：1～5 軌，軌道越多字卡越緊湊。速度滑桿有 1～5 級，預設第 2 級。紅燈原地暫停、黃燈是所選速度的一半、綠燈按所選速度續播。車流顯示時，空白鍵只切燈：綠燈先轉黃、1 秒後轉紅；黃燈直接轉紅，紅燈直接轉綠。星號可用點擊或 Enter 操作。暫停時可手動橫向捲動；開啟系統「減少動態效果」時預設紅燈。
- **收藏 `/favorites`**：星號切換收藏；「看詞猜義」、「看義猜詞」可翻卡複習，「只播放收藏」使用同一套車流控制。收藏保存在目前的瀏覽器，不會跨裝置同步。
- **關於 `/about`**：原始專案連結、辭典來源與授權。

## 本機開發與檢查

```sh
bun install
bun run dev
bun run test:unit --run
bun run build
bun run test:e2e --project=chromium
```

第一次跑瀏覽器測試前，執行 `bunx playwright install chromium`。若部署到靜態主機，請將 `/favorites` 和 `/about` 等 SPA 網址回退到 `index.html`。

## 辭典資料

國語詞目索引：[a/index.json](https://www.moedict.tw/a/index.json)（字串陣列）。單筆詞條（例如 [萌.json](https://www.moedict.tw/%E8%90%8C.json)）的音讀與義項位於 `heteronyms[].bopomofo`、`heteronyms[].definitions[].def`；釋義欄位可能含有連結等 HTML 標記。

MVP 從教育部《重編國語辭典修訂本》選錄 18 張，保留所選義項的原文，在 `src/deck.ts` 隨站交付，執行時不向萌典請求索引或詞條。辭典內容經[萌典](https://www.moedict.tw/)取得，採 [CC BY-ND 3.0 TW](https://creativecommons.org/licenses/by-nd/3.0/tw/) 授權。

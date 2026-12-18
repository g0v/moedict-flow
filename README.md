# 萌典字流

讓漢字沿著軌道流動，遇到想記住的字就收藏。

專案原始碼：[g0v/moedict-flow](https://github.com/g0v/moedict-flow)。

- **字流 `/`**：1～4 軌，軌道越多字卡越緊湊。速度滑桿有 1～10 級，預設第 2 級。可切換「字」（一個字）或「詞」（兩個字以上）；兩種模式獨立保存探索順序與進度。紅燈原地暫停、黃燈是所選速度的一半、綠燈按所選速度續播。車流顯示時，空白鍵只切燈：綠燈先轉黃、1 秒後轉紅；黃燈直接轉紅，紅燈直接轉綠。星號可用點擊、Enter，或車卡右下角標示的快捷鍵操作。四軌從上到下分別使用 `1234567890`、`qwertyuiop`、`asdfghjkl`、`zxcvbnm`，各軌由左至右依可見車卡重新分配。暫停時可手動橫向捲動；開啟系統「減少動態效果」時預設紅燈。
- **收藏 `/favorites`**：星號切換收藏；「看詞猜義」、「看義猜詞」可翻卡複習，「只播放收藏」使用同一套車流控制。收藏保存在目前的瀏覽器，不會跨裝置同步。
- **關於 `/about`**：原始專案連結、辭典來源與授權。

右上角的「分享」會分享目前頁面的網址與選項，不包含收藏內容或探索進度。例如：

- `/?mode=terms&lanes=2&speed=4&signal=red`：開啟二軌的詞車流，速度第 4 級，紅燈暫停。
- `/favorites?mode=definition`：直接開啟「看義猜詞」，使用接收者自己瀏覽器裡的收藏。

## 本機開發與檢查

```sh
bun install
bun run dev
bun run test:unit --run
bun run build
bun run test:e2e --project=chromium
```

第一次跑瀏覽器測試前，執行 `bunx playwright install chromium`。若部署到靜態主機，請將 `/favorites` 和 `/about` 等 SPA 網址回退到 `index.html`。

正式部署網址是 [flow.moedict.tw](https://flow.moedict.tw/)。建置預設會以此網址寫入 canonical 與 `og:url`；若部署到不同的公開網址，可在建置環境設定 `VITE_SITE_URL` 為該站首頁的完整 HTTPS 網址。

favicon 和 iOS／Android 圖示沿用萌典公開資產；安裝設定見 `public/manifest.json`。主畫面捷徑不代表整站可以離線使用，新詞目的詳情仍需連線。

## 辭典資料

國語詞目索引：[a/index.json](https://www.moedict.tw/a/index.json)（字串陣列）。單筆詞條使用 `/api/a/{詞目}.json`（例如 [萌.json](https://www.moedict.tw/api/a/%E8%90%8C.json)），音讀與義項位於 `heteronyms[].bopomofo`、`heteronyms[].definitions[].def`；釋義欄位可能含有連結等 HTML 標記。

首次探索時載入完整索引、去重，再用 Fisher–Yates 洗牌。接近入場時才請求字卡詳情；字卡離開軌道才算完成。IndexedDB 保存字、詞各自的排列與進度，全部流完才洗下一輪。新詞目會在建立新的索引快照時納入；既有探索維持原排列，不會因上游更新重置。字卡能收藏後離線複習；新字卡的詳情仍需連線。

辭典內容取自教育部《重編國語辭典修訂本》，經[萌典](https://www.moedict.tw/)取得，採 [CC BY-ND 3.0 TW](https://creativecommons.org/licenses/by-nd/3.0/tw/) 授權。`src/deck.ts` 的固定字卡只用於讀取舊版收藏。

## 專案授權

萌典字流的作者為 **Bestian Tang**。本專案的原創程式碼採 [CC0 1.0 Universal](LICENSE)。

第三方內容不在本專案的 CC0 聲明範圍內。辭典內容維持上述 CC BY-ND 3.0 TW 授權；沿用的萌典圖示等資產依其來源的授權條款。

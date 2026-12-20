<template>
  <header class="hero">
    <h1>關於萌典字流</h1>
    <p>在移動的字卡裡遇見漢字，把想記住的字留下來。</p>
  </header>
  <div class="about-grid">
    <section class="panel stack">
      <h2>專案原始碼</h2>
      <p class="muted">萌典字流由 Bestian Tang 開發，原創程式碼以 CC0 1.0 Universal 釋出。</p>
      <a class="button primary" href="https://github.com/g0v/moedict-flow">前往 GitHub ↗</a>
    </section>
    <section class="panel stack">
      <h2>辭典資料與授權</h2>
      <p>
        字卡取自教育部<a href="https://dict.revised.moe.edu.tw/">《重編國語辭典修訂本》</a>，由
        <a href="https://www.moedict.tw/">萌典</a
        >取得。字卡顯示所選義項，保留原文；點字詞可查看完整辭典。 辭典內容採
        <a href="https://creativecommons.org/licenses/by-nd/3.0/tw/">CC BY-ND 3.0 TW</a> 授權。
      </p>
      <p class="muted">
        簡易版詞目參考<a href="https://coct.naer.edu.tw/page.jsp?ID=41">國家教育研究院</a
        >的漢字表、TBCL 華語文詞表 2026 修訂版及通用詞頻表（CC BY），從萌典索引中選出常用字詞。
      </p>
      <p class="muted">收藏與探索進度僅儲存在目前的瀏覽器，不需登入，也不會跨裝置同步。</p>
    </section>
    <section class="panel stack">
      <h2>錯誤回報與功能許願</h2>
      <p class="muted">
        遇到問題，或有想要的新功能？歡迎到 GitHub 留言。回報錯誤時，可以附上操作步驟和你看到的結果。
      </p>
      <a class="button" href="https://github.com/g0v/moedict-flow/issues">前往 GitHub Issues ↗</a>
    </section>
  </div>
</template>

<style scoped>
.about-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 1rem;
  align-items: start;
}
</style>

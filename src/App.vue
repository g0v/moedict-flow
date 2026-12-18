<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import ShareButton from './components/ShareButton.vue'
import { storageUnavailable } from './favorites'
import './style.css'
</script>

<template>
  <a class="skip" href="#main">跳至主要內容</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <RouterLink class="brand" to="/">
        <img src="/flow.svg" alt="" width="40" height="40" />
        <span>萌典字流<small lang="en">MOEDICT FLOW</small></span>
      </RouterLink>
      <div class="header-actions">
        <nav aria-label="主導覽">
          <RouterLink to="/">字流</RouterLink>
          <RouterLink to="/favorites">收藏</RouterLink>
          <RouterLink to="/about">關於</RouterLink>
        </nav>
        <ShareButton />
      </div>
    </div>
  </header>
  <main id="main" class="wrap content" tabindex="-1">
    <p v-if="storageUnavailable" class="storage-notice" role="status">
      這個瀏覽器目前無法儲存收藏；重新整理後可能會失去本次變更。
    </p>
    <RouterView />
  </main>
  <footer class="wrap site-footer">
    <span>萌典字流</span>
    <span>讓漢字流動起來。</span>
  </footer>
</template>

<script setup lang="ts">
import FlowBoard from '../components/FlowBoard.vue'
import { deck } from '../deck'
</script>

<template>
  <header class="hero">
    <h1>讓漢字流動起來。</h1>
    <p>點亮星星，就能收藏字卡。</p>
  </header>
  <FlowBoard :words="deck" />
</template>

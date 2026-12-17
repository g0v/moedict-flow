<script setup lang="ts">
import FlowBoard from '../components/FlowBoard.vue'
import { deck } from '../deck'
</script>

<template>
  <header class="hero">
    <h1>讓漢字流動起來。</h1>
    <p>看著字卡穿過軌道。遇見想記住的字，就點亮卡片上的星星。</p>
  </header>
  <FlowBoard :words="deck" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { favoriteWords } from '../favorites'
import FlowBoard from '../components/FlowBoard.vue'
import ReviewDeck from '../components/ReviewDeck.vue'
import WordCard from '../components/WordCard.vue'
import { useViewQuery } from '../view-query'

const modes = [
  { id: 'list', label: '收藏列表' },
  { id: 'word', label: '看詞猜義' },
  { id: 'definition', label: '看義猜詞' },
  { id: 'flow', label: '只播放收藏' },
] as const
type FavoritesMode = (typeof modes)[number]['id']
const { options, updateOptions } = useViewQuery({
  modes: modes.map(({ id }) => id),
  fallbackMode: ref<FavoritesMode>('list'),
  flowMode: 'flow',
})
const mode = computed(() => options.value.mode ?? 'list')
</script>

<template>
  <header class="hero">
    <h1>我的收藏</h1>
    <p>把喜歡的字留在這裡。翻卡複習，或讓收藏的字再跑一次。</p>
  </header>
  <section v-if="favoriteWords.length === 0" class="panel stack">
    <h2>還沒有收藏</h2>
    <p class="muted">回到字流，點一下字卡上的星星，就能把它帶到這裡。</p>
    <RouterLink class="button primary" to="/">前往字流</RouterLink>
  </section>
  <div v-else class="stack">
    <div class="actions" role="group" aria-label="收藏模式">
      <button
        v-for="option in modes"
        :key="option.id"
        type="button"
        class="button"
        :aria-pressed="mode === option.id"
        @click="updateOptions({ mode: option.id })"
      >
        {{ option.label }}
      </button>
    </div>
    <section v-if="mode === 'list'" class="stack">
      <h2>已收藏 {{ favoriteWords.length }} 張</h2>
      <div class="saved-grid">
        <WordCard v-for="word in favoriteWords" :key="word.title" :word="word" />
      </div>
    </section>
    <FlowBoard
      v-else-if="mode === 'flow'"
      :words="favoriteWords"
      :settings="options"
      @change="updateOptions"
    />
    <ReviewDeck v-else :key="mode" :words="favoriteWords" :mode="mode" />
  </div>
</template>

<style scoped>
.saved-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 0.65rem;
}
</style>

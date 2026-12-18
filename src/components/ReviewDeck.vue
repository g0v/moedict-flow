<script setup lang="ts">
import { computed, ref } from 'vue'
import ZhuyinTitle from './ZhuyinTitle.vue'
import type { Word } from '../deck'

const props = defineProps<{ words: readonly Word[]; mode: 'word' | 'definition' }>()
const index = ref(0)
const revealed = ref(false)
const current = computed(() => props.words[index.value])

function next() {
  index.value += 1
  revealed.value = false
}

function restart() {
  index.value = 0
  revealed.value = false
}
</script>

<template>
  <section class="panel study stack" aria-labelledby="review-heading">
    <h2 id="review-heading">{{ mode === 'word' ? '看詞猜義' : '看義猜詞' }}</h2>
    <div v-if="current" class="stack">
      <div class="prompt stack" aria-live="polite">
        <p class="muted">第 {{ index + 1 }} / {{ words.length }} 張</p>
        <p v-if="mode === 'word'" class="word">
          <ZhuyinTitle :title="current.title" :reading="current.bopomofo" />
        </p>
        <p v-else class="clue definition-excerpt">{{ current.definition }}</p>
        <div v-if="revealed" class="answer stack">
          <p class="muted">答案</p>
          <p v-if="mode === 'word'" class="clue definition-excerpt">{{ current.definition }}</p>
          <p v-else class="word">
            <ZhuyinTitle :title="current.title" :reading="current.bopomofo" />
          </p>
        </div>
      </div>
      <div class="actions">
        <button
          type="button"
          class="button primary"
          :aria-expanded="revealed"
          @click="revealed = !revealed"
        >
          {{ revealed ? '隱藏答案' : '顯示答案' }}
        </button>
        <button type="button" class="button" @click="next">
          {{ index + 1 === words.length ? '完成這輪' : '下一張' }}
        </button>
      </div>
    </div>
    <div v-else class="stack">
      <p role="status">複習完成！這一輪共看了 {{ words.length }} 張字卡。</p>
      <button type="button" class="button primary" @click="restart">再複習一次</button>
    </div>
  </section>
</template>

<style scoped>
.study {
  max-inline-size: 42rem;
}
.prompt {
  background: var(--tint);
  padding: 1rem;
  border-radius: 0.65rem;
}
.prompt .muted {
  font-size: 0.85rem;
  font-weight: 650;
}
.word {
  font-size: 2rem;
  font-weight: 700;
}
.clue {
  font-size: 1.12rem;
}
.answer {
  padding-block-start: 0.75rem;
  border-top: 1px solid var(--line);
}
.answer p + p {
  margin-block-start: 0.15rem;
}
</style>

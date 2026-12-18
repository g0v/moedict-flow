<script setup lang="ts">
import { computed, ref } from 'vue'
import ZhuyinTitle from './ZhuyinTitle.vue'
import type { Word } from '../deck'

const props = defineProps<{ words: readonly Word[]; mode: 'word' | 'definition' }>()
type ReviewStep = { wordIndex: number; position: number }

const history = ref<ReviewStep[]>([randomStart()])
const cursor = ref(0)
const nextButton = ref<HTMLButtonElement>()
const revealed = ref(false)
const step = computed(() => history.value[cursor.value])
const current = computed(() => step.value && props.words[step.value.wordIndex])
const hasForward = computed(() => cursor.value + 1 < history.value.length)
const canFinish = computed(() => !hasForward.value && step.value?.position === props.words.length)

function randomStart(): ReviewStep {
  return { wordIndex: Math.floor(Math.random() * props.words.length), position: 1 }
}

function moveTo(index: number) {
  cursor.value = index
  revealed.value = false
}

function appendStep(nextStep: ReviewStep) {
  history.value.splice(cursor.value + 1, history.value.length, nextStep)
  moveTo(cursor.value + 1)
}

function previous() {
  moveTo(cursor.value - 1)
  if (cursor.value === 0) nextButton.value?.focus()
}

function next() {
  if (hasForward.value || canFinish.value) {
    moveTo(cursor.value + 1)
  } else if (step.value) {
    appendStep({
      wordIndex: (step.value.wordIndex + 1) % props.words.length,
      position: step.value.position + 1,
    })
  }
}

function drawRandom() {
  const count = props.words.length
  if (count < 2 || !step.value) return
  const offset = 1 + Math.floor(Math.random() * (count - 1))
  appendStep({ wordIndex: (step.value.wordIndex + offset) % count, position: 1 })
}

function restart() {
  history.value = [randomStart()]
  moveTo(0)
}
</script>

<template>
  <section class="panel study stack" aria-labelledby="review-heading">
    <h2 id="review-heading">{{ mode === 'word' ? '看詞猜義' : '看義猜詞' }}</h2>
    <div v-if="current && step" class="stack">
      <div class="prompt stack" aria-live="polite">
        <p class="muted">第 {{ step.wordIndex + 1 }} / {{ words.length }} 張</p>
        <p v-if="mode === 'word'" class="word">
          <ZhuyinTitle :title="current.title" :reading="current.bopomofo" />
        </p>
        <p v-else class="clue">{{ current.definition }}</p>
        <div v-if="revealed" class="answer stack">
          <p class="muted">答案</p>
          <p v-if="mode === 'word'" class="clue">{{ current.definition }}</p>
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
        <div class="actions navigation">
          <button v-if="cursor > 0" type="button" class="button" @click="previous">前一張</button>
          <button ref="nextButton" type="button" class="button" @click="next">
            {{ canFinish ? '完成這輪' : '下一張' }}
          </button>
          <button type="button" class="button" :disabled="words.length < 2" @click="drawRandom">
            隨機一張
          </button>
        </div>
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
.navigation .button {
  padding-inline: 0.55rem;
}
.navigation .button:disabled {
  color: var(--muted);
  background: var(--surface);
  cursor: default;
}
</style>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import WordCard from './WordCard.vue'
import type { Word } from '../deck'

const props = defineProps<{
  number: number
  compact: boolean
  speed: number
  words: readonly Word[]
}>()
const viewport = ref<HTMLElement>()
const groups = ref<HTMLElement[]>([])
const visible = ref(false)
const keyboardFocus = ref(false)
const wordsOnLoop = computed(() =>
  Array.from({ length: Math.max(1, Math.ceil(8 / props.words.length)) }, () => props.words).flat(),
)
const moving = computed(() => props.speed > 0 && visible.value && !keyboardFocus.value)
let frame = 0
let lastTime: number | undefined
let position = 0
let lastScroll = 0
let observer: IntersectionObserver | undefined

function advance(now: number) {
  const lane = viewport.value
  const loopWidth = groups.value[0]?.offsetWidth
  if (!lane || !loopWidth) return
  // Keep subpixel progress between frames: scrollLeft can round on some displays.
  if (lastTime === undefined || lane.scrollLeft !== lastScroll) position = lane.scrollLeft
  const elapsed = lastTime === undefined ? 0 : Math.min(now - lastTime, 50)
  position = (position + (elapsed * (25 + props.number * 3) * props.speed) / 1000) % loopWidth
  lane.scrollLeft = position
  lastScroll = lane.scrollLeft
  lastTime = now
  frame = requestAnimationFrame(advance)
}

watch(moving, (active) => {
  if (active) frame = requestAnimationFrame(advance)
  else {
    cancelAnimationFrame(frame)
    lastTime = undefined
  }
})

watch(
  () => props.speed,
  (speed) => {
    if (speed > 0) keyboardFocus.value = false
  },
)

onMounted(() => {
  if (!viewport.value) return
  observer = new IntersectionObserver(([entry]) => {
    visible.value = entry?.isIntersecting ?? false
  })
  observer.observe(viewport.value)
})

onUnmounted(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})

function trackFocus(event: FocusEvent) {
  keyboardFocus.value =
    event.target instanceof HTMLElement && event.target.matches(':focus-visible')
}
</script>

<template>
  <section class="lane" :class="{ compact }" :aria-label="`第 ${number} 軌`">
    <div class="lane-label" aria-hidden="true">
      <span>{{ String(number).padStart(2, '0') }}</span><span class="direction">←</span>
    </div>
    <div ref="viewport" class="viewport" @focusin="trackFocus" @focusout="keyboardFocus = false">
      <div class="track">
        <div
          v-for="copy in 2"
          :key="copy"
          ref="groups"
          class="group"
          :aria-hidden="copy === 2 || undefined"
        >
          <WordCard
            v-for="(word, index) in wordsOnLoop"
            :key="`${word.title}-${index}`"
            :word="word"
            :compact="compact"
            :mirror="copy === 2 || index >= words.length"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lane {
  padding-block: 0.65rem 0.35rem;
}
.lane + .lane {
  border-top: 1px dashed var(--road-line);
}
.lane-label {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding-inline: clamp(0.65rem, 3vw, 1.35rem);
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.lane-label span:first-child {
  background: var(--surface);
  border-radius: 0.3rem;
  padding: 0.16rem 0.37rem;
}
.viewport {
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--road-line) transparent;
}
.track,
.group {
  display: flex;
  inline-size: max-content;
}
.group {
  gap: 0.65rem;
  padding: 0.45rem 0.65rem 0.55rem 0;
}
.track {
  padding-inline-start: 0.65rem;
}
.group :deep(.word-card) {
  inline-size: calc(11.25rem - (var(--lane-count) - 1) * 0.4rem);
  flex: none;
}
.lane.compact {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  padding-block: 0;
}
.compact .lane-label {
  padding-inline: 0.25rem 0;
}
.compact .direction {
  display: none;
}
.compact .group {
  gap: 0.4rem;
  padding: 0.2rem 0.4rem 0.2rem 0;
}
.compact .track {
  padding-inline-start: 0.3rem;
}
.compact .viewport {
  scrollbar-width: none;
}
</style>

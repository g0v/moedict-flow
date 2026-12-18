<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import ExploreEntry from './ExploreEntry.vue'
import WordCard from './WordCard.vue'
import type { Word } from '../deck'
import type { Ticket } from '../exploration'
import { provideLaneShortcuts } from './flow-shortcuts'

const props = defineProps<{
  number: number
  compact: boolean
  speed: number
  words?: readonly Word[]
  entries?: readonly Ticket[]
}>()
const emit = defineEmits<{ pass: [ticket: Ticket] }>()
provideLaneShortcuts(props.number)
const viewport = ref<HTMLElement>()
const groups = ref<HTMLElement[]>([])
const stream = ref<HTMLElement>()
const visible = ref(false)
const keyboardFocus = ref(false)
const wordsOnLoop = computed(() => {
  const words = props.words ?? []
  return words.length ? Array.from({ length: Math.ceil(8 / words.length) }, () => words).flat() : []
})
const moving = computed(() => props.speed > 0 && visible.value && !keyboardFocus.value)
let frame = 0
let lastTime: number | undefined
let position = 0
let lastScroll = 0
let observer: IntersectionObserver | undefined
let retiring = false

function advance(now: number) {
  const lane = viewport.value
  if (!lane) return
  const ticket = props.entries?.[0]
  const firstCard = stream.value?.firstElementChild
  const stride =
    ticket && firstCard && stream.value
      ? firstCard.getBoundingClientRect().width +
        parseFloat(getComputedStyle(stream.value).columnGap)
      : 0
  const loopWidth = groups.value[0]?.offsetWidth ?? 0
  // Keep subpixel progress between frames: scrollLeft can round on some displays.
  if (lastTime === undefined || lane.scrollLeft !== lastScroll) {
    // A manual preview must not count unseen cards as passed when playing resumes.
    position = stride ? Math.min(lane.scrollLeft, stride - 1) : lane.scrollLeft
  }
  const elapsed = lastTime === undefined ? 0 : Math.min(now - lastTime, 50)
  const distance = (elapsed * (25 + props.number * 3) * props.speed) / 1000
  lastTime = now
  if (ticket && stride) {
    if (firstCard?.getAttribute('aria-busy') !== 'true') position += distance
    if (position >= stride) {
      retiring = true
      position -= stride
      emit('pass', ticket)
      nextTick(() => {
        lane.scrollLeft = position
        lastScroll = lane.scrollLeft
        retiring = false
        if (moving.value) frame = requestAnimationFrame(advance)
      })
      return
    }
  } else if (loopWidth) {
    position = (position + distance) % loopWidth
  } else return
  lane.scrollLeft = position
  lastScroll = lane.scrollLeft
  frame = requestAnimationFrame(advance)
}

watch(moving, (active) => {
  if (active && !retiring) frame = requestAnimationFrame(advance)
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
    <div
      ref="viewport"
      class="viewport"
      :class="{ exploring: entries }"
      @focusin="trackFocus"
      @focusout="keyboardFocus = false"
    >
      <div v-if="entries" class="track">
        <div ref="stream" class="group stream">
          <ExploreEntry
            v-for="ticket in entries"
            :key="ticket.index"
            :title="ticket.title"
            :compact="compact"
            :viewport="viewport"
            :visible="visible"
          />
        </div>
      </div>
      <div v-else class="track">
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
            :mirror="copy === 2 || index >= (words?.length ?? 0)"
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
.group > :deep(.word-card),
.group > :deep(.entry) {
  inline-size: calc(11.25rem - (var(--lane-count) - 1) * 0.4rem);
  flex: none;
}
.exploring {
  container-type: inline-size;
  overflow-anchor: none;
}
.stream::after {
  content: '';
  flex: 0 0 100cqw;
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

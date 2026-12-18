<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref } from 'vue'
import ZhuyinTitle from './ZhuyinTitle.vue'
import type { Word } from '../deck'
import { favoriteTitles, toggleFavorite } from '../favorites'
import { registerShortcutCard } from './flow-shortcuts'

const props = defineProps<{
  word: Word
  compact?: boolean
  mirror?: boolean
  source?: string
  pending?: boolean
}>()
const titleLength = computed(() => Array.from(props.word.title).length)
const longTerm = computed(() => titleLength.value >= 4)
const titleScale = computed(() => Math.max(0.7, 1 - Math.max(0, titleLength.value - 2) * 0.05))
const register = inject(registerShortcutCard, undefined)
const element = ref<HTMLElement>()
const shortcut = ref<string>()
let unregister: (() => void) | undefined

function toggleStar() {
  if (!props.pending) toggleFavorite(props.word)
}

onMounted(() => {
  if (element.value) unregister = register?.(element.value, { key: shortcut, toggle: toggleStar })
})
onUnmounted(() => unregister?.())
</script>

<template>
  <article
    ref="element"
    class="word-card"
    :class="{
      compact,
      term: titleLength > 1,
      'long-term': longTerm,
      vehicle: register,
    }"
    :style="
      titleLength > 1
        ? {
            '--title-scale': titleScale,
            '--title-max-size': longTerm
              ? 'min(29cqi, 45cqi - 0.75rem)'
              : 'min(58cqi, 90cqi - 0.75rem)',
          }
        : undefined
    "
    :aria-hidden="mirror || undefined"
  >
    <div class="word-head">
      <button
        type="button"
        class="star"
        :aria-label="`收藏「${word.title}」`"
        :aria-pressed="favoriteTitles.has(word.title)"
        :aria-keyshortcuts="pending ? undefined : shortcut"
        :tabindex="mirror ? -1 : undefined"
        :disabled="pending"
        @click="toggleStar"
      >
        <span aria-hidden="true">{{ favoriteTitles.has(word.title) ? '★' : '☆' }}</span>
      </button>
      <div class="word-title">
        <h3 :aria-label="word.title">
          <component
            :is="source ? 'a' : 'span'"
            :href="source"
            :target="source ? '_blank' : undefined"
            :rel="source ? 'noopener' : undefined"
            :aria-label="source ? word.title : undefined"
          >
            <ZhuyinTitle
              :title="word.title"
              :reading="word.bopomofo"
              :vertical="titleLength > 1"
              :stagger="Boolean(source)"
            />
          </component>
        </h3>
      </div>
    </div>
    <p class="definition-excerpt">{{ word.definition }}</p>
    <kbd v-if="shortcut" class="vehicle-key" aria-hidden="true">{{ shortcut }}</kbd>
  </article>
</template>

<style scoped>
.word-card {
  display: flow-root;
  min-inline-size: 0;
  padding: 0.7rem;
  border: 1px solid var(--line);
  border-radius: 0.7rem;
  background: var(--surface);
}
.word-head {
  display: flex;
  justify-content: space-between;
  gap: 0.4rem;
}
.word-title {
  order: -1;
}
h3 {
  --heading-size: calc((2.1rem - (var(--lane-count, 1) - 1) * 0.225rem) * var(--title-scale, 1));
  margin: 0;
  font-family: 'Songti TC', 'Noto Serif CJK TC', 'PMingLiU', serif;
  font-size: var(--heading-size);
  line-height: 1.12;
}
h3 a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--road-line);
  text-underline-offset: 0.16em;
  text-decoration-thickness: 1px;
}
.star {
  flex: none;
  display: grid;
  place-items: center;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 0.55rem;
  background: var(--surface);
  color: var(--muted);
  font-size: 1.45rem;
  cursor: pointer;
}
.star:hover {
  background: var(--tint);
  color: var(--accent);
}
.star[aria-pressed='true'] {
  background: var(--gold-bg);
  color: var(--gold);
  border-color: transparent;
}
p {
  margin-block-start: 0.5rem;
  font-size: calc(0.9rem - (var(--lane-count, 1) - 1) * 0.035rem);
}
.word-card.compact {
  padding: 0.25rem 0.35rem;
}
.compact .word-head {
  display: block;
}
.compact .star {
  float: right;
  inline-size: 2rem;
  block-size: 2rem;
  margin-inline-start: 0.25rem;
  font-size: 1.05rem;
}
.compact p {
  margin-block-start: 0.1rem;
  line-height: 1.35;
}
.word-card.term {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  column-gap: 0.4rem;
  --card-inset: 0.7rem;
  --star-size: 2.75rem;
}
.word-card.long-term {
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
}
.word-card.term.compact {
  --card-inset: 0.35rem;
  --star-size: 2rem;
}
.term .star {
  position: absolute;
  inset-block-start: var(--card-inset);
  inset-inline-end: var(--card-inset);
  margin: 0;
}
.term .word-head {
  display: block;
}
.term .word-title {
  /* Keep the star outside the query container so it stays anchored to the card. */
  container-type: inline-size;
}
.term h3 {
  /* Column widths include the annotation's minimum font size, not just the headword. */
  font-size: min(var(--heading-size), var(--title-max-size));
}
.term h3 > * {
  display: block;
}
.term p {
  align-self: start;
  margin-block-start: calc(var(--star-size) + 0.25rem);
}
.word-card.vehicle {
  position: relative;
  padding-block-end: 0.95rem;
}
.vehicle-key {
  position: absolute;
  inset-block-end: 0.15rem;
  inset-inline-end: 0.35rem;
  color: var(--muted);
  font-size: 0.7rem;
  line-height: 1;
}
</style>

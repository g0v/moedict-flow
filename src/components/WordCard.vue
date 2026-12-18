<script setup lang="ts">
import { computed } from 'vue'
import type { Word } from '../deck'
import { favoriteTitles, toggleFavorite } from '../favorites'

const props = defineProps<{
  word: Word
  compact?: boolean
  mirror?: boolean
  source?: string
  pending?: boolean
}>()
const titleLength = computed(() => Array.from(props.word.title).length)
const titleScale = computed(() => Math.max(0.7, 1 - Math.max(0, titleLength.value - 2) * 0.05))
</script>

<template>
  <article
    class="word-card"
    :class="{ compact, live: source, term: titleLength > 1 }"
    :style="titleLength > 1 ? { '--title-scale': titleScale } : undefined"
    :aria-hidden="mirror || undefined"
  >
    <div class="word-head">
      <button
        type="button"
        class="star"
        :aria-label="`收藏「${word.title}」`"
        :aria-pressed="favoriteTitles.has(word.title)"
        :tabindex="mirror ? -1 : undefined"
        :disabled="pending"
        @click="toggleFavorite(word)"
      >
        <span aria-hidden="true">{{ favoriteTitles.has(word.title) ? '★' : '☆' }}</span>
      </button>
      <div>
        <h3>
          <a v-if="source" :href="source" target="_blank" rel="noopener">{{ word.title }}</a>
          <template v-else>{{ word.title }}</template>
        </h3>
        <span v-if="word.bopomofo" class="reading">{{ word.bopomofo }}</span>
      </div>
    </div>
    <p>{{ word.definition }}</p>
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
.word-head > div {
  order: -1;
}
h3 {
  margin: 0;
  font-family: 'Songti TC', 'Noto Serif CJK TC', 'PMingLiU', serif;
  font-size: calc((2.1rem - (var(--lane-count, 1) - 1) * 0.225rem) * var(--title-scale, 1));
  line-height: 1.12;
}
h3 a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--road-line);
  text-underline-offset: 0.16em;
  text-decoration-thickness: 1px;
}
.reading {
  color: var(--accent);
  font-size: calc(0.9rem - (var(--lane-count, 1) - 1) * 0.035rem);
  font-weight: 650;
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
.compact .word-head > div {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.3rem;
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
.live :is(h3, p) {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.live h3 {
  -webkit-line-clamp: 2;
}
.live p {
  -webkit-line-clamp: 3;
}
.live .reading {
  max-inline-size: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.word-card.term {
  position: relative;
  --card-inset: 0.7rem;
  --star-size: 2.75rem;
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
  min-block-size: var(--star-size);
  padding-inline-end: calc(var(--star-size) + 0.4rem);
}
.term .word-head > div {
  display: block;
}
.term h3 {
  display: block;
  overflow-wrap: anywhere;
}
.term .reading {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

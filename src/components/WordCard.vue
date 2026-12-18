<script setup lang="ts">
import type { Word } from '../deck'
import { favoriteTitles, toggleFavorite } from '../favorites'

defineProps<{ word: Word; compact?: boolean; mirror?: boolean }>()
</script>

<template>
  <article class="word-card" :class="{ compact }" :aria-hidden="mirror || undefined">
    <div class="word-head">
      <button
        type="button"
        class="star"
        :aria-label="`收藏「${word.title}」`"
        :aria-pressed="favoriteTitles.has(word.title)"
        :tabindex="mirror ? -1 : undefined"
        @click="toggleFavorite(word.title)"
      >
        <span aria-hidden="true">{{ favoriteTitles.has(word.title) ? '★' : '☆' }}</span>
      </button>
      <div>
        <h3>{{ word.title }}</h3>
        <span class="reading">{{ word.bopomofo }}</span>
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
  font-size: calc(2.1rem - (var(--lane-count, 1) - 1) * 0.225rem);
  line-height: 1.12;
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
</style>

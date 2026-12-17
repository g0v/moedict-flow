<script setup lang="ts">
import type { Word } from '../deck'
import { favoriteTitles, toggleFavorite } from '../favorites'

defineProps<{ word: Word; mirror?: boolean }>()
</script>

<template>
  <article class="word-card" :aria-hidden="mirror || undefined">
    <div class="word-head">
      <div>
        <h3>{{ word.title }}</h3>
        <span class="reading">{{ word.bopomofo }}</span>
      </div>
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
    </div>
    <p>{{ word.definition }}</p>
  </article>
</template>

<style scoped>
.word-card {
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
h3 {
  margin: 0;
  font-family: 'Songti TC', 'Noto Serif CJK TC', 'PMingLiU', serif;
  font-size: 2.1rem;
  line-height: 1.12;
}
.reading {
  color: var(--accent);
  font-size: 0.9rem;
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
  font-size: 0.9rem;
}
</style>

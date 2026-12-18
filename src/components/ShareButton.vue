<script setup lang="ts">
import { nextTick, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const button = ref<HTMLButtonElement>()
const manualLink = ref<HTMLInputElement>()
const status = ref('')
const manualUrl = ref('')
let feedbackTimer: number | undefined

function clearFeedback() {
  window.clearTimeout(feedbackTimer)
  status.value = ''
  manualUrl.value = ''
}

function dismissFeedback() {
  if (manualUrl.value) button.value?.focus()
  clearFeedback()
}

watch(() => route.fullPath, clearFeedback)
onUnmounted(clearFeedback)

async function sharePage() {
  clearFeedback()
  const url = window.location.href

  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      // Sharing can be unavailable even when the browser exposes the API.
    }
  }

  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(url)
      if (window.location.href !== url) return
      status.value = '已複製分享連結'
      feedbackTimer = window.setTimeout(clearFeedback, 3000)
      return
    } catch {
      // Leave the link selectable if the browser denies clipboard access.
    }
  }

  if (window.location.href !== url) return
  status.value = '請手動複製分享連結'
  manualUrl.value = url
  await nextTick()
  manualLink.value?.focus()
  manualLink.value?.select()
}
</script>

<template>
  <div class="share-control" @keydown.esc="dismissFeedback">
    <button
      ref="button"
      type="button"
      class="button share"
      aria-label="分享目前頁面"
      title="分享目前頁面"
      @keydown.space.stop
      @click="sharePage"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M8.6 13.5l6.8 4m0-11-6.8 4" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="5" r="3" />
        <circle cx="18" cy="19" r="3" />
      </svg>
      <span class="share-label">分享</span>
    </button>
    <div :class="status ? 'share-feedback' : 'visually-hidden'">
      <p role="status">{{ status }}</p>
      <input
        v-if="manualUrl"
        ref="manualLink"
        type="text"
        readonly
        aria-label="目前頁面的分享連結"
        :value="manualUrl"
        @keydown.space.stop
      />
    </div>
  </div>
</template>

<style scoped>
.share-control {
  position: relative;
}
.share {
  gap: 0.35rem;
  min-inline-size: 2.75rem;
}
.share svg {
  inline-size: 1.15rem;
  block-size: 1.15rem;
  flex: none;
}
.share-feedback {
  position: absolute;
  z-index: 2;
  inset-block-start: calc(100% + 0.35rem);
  inset-inline-end: 0;
  inline-size: max-content;
  max-inline-size: min(18rem, calc(100vw - 2rem));
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--line);
  border-radius: 0.55rem;
  background: var(--surface);
  font-size: 0.85rem;
}
.share-feedback input {
  inline-size: 100%;
  margin-block-start: 0.35rem;
  padding: 0.3rem;
  border: 1px solid var(--line);
  border-radius: 0.25rem;
  background: var(--paper);
  color: var(--ink);
  font: inherit;
}
@media (max-width: 28rem) {
  .share {
    padding-inline: 0;
  }
  .share-label {
    display: none;
  }
}
</style>

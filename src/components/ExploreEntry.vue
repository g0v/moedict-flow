<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue'
import WordCard from './WordCard.vue'
import type { Word } from '../deck'
import { entryUrl, loadEntry } from '../moedict'

const props = defineProps<{
  title: string
  compact: boolean
  viewport?: HTMLElement
  visible: boolean
}>()
const element = ref<HTMLElement>()
const detail = shallowRef<Word | null>()
const card = computed<Word>(
  () =>
    detail.value ?? {
      title: props.title,
      bopomofo: '',
      definition: detail.value === null ? '暫時無法取得釋義，點詞目可前往萌典。' : '載入釋義中…',
    },
)
let observer: IntersectionObserver | undefined
let loading = false

watch([element, () => props.viewport, () => props.visible], ([target, root, visible]) => {
  observer?.disconnect()
  if (!target || !root || !visible || loading) return
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting || loading) return
      observer?.disconnect()
      loading = true
      loadEntry(props.title).then((word) => {
        detail.value = word ?? null
      })
    },
    { root, rootMargin: '0px 210px' },
  )
  observer.observe(target)
})

onUnmounted(() => observer?.disconnect())
</script>

<template>
  <div ref="element" :aria-busy="detail === undefined" class="entry">
    <WordCard
      :word="card"
      :compact="compact"
      :source="entryUrl(title)"
      :pending="detail === undefined"
    />
  </div>
</template>

<style scoped>
.entry {
  display: flex;
}
.entry :deep(.word-card) {
  inline-size: 100%;
}
</style>

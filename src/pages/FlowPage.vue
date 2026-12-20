<script setup lang="ts">
import { onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import ExploreRoad from '../components/ExploreRoad.vue'
import FlowBoard from '../components/FlowBoard.vue'
import { ExplorationRound, shuffle, type ExploreMode, type IndexSource } from '../exploration'
import { restoreMode, restoreRound, saveMode, saveRound } from '../exploration-storage'
import { gradeOptions } from '../flow-settings'
import { loadIndex } from '../moedict'
import { useViewQuery } from '../view-query'

type View = { kind: 'loading' | 'error' } | { kind: 'ready'; round: ExplorationRound }
const modes = [
  { value: 'characters', label: '字' },
  { value: 'terms', label: '詞' },
] as const
const fallbackMode = ref<ExploreMode>()
const { options, updateOptions } = useViewQuery({
  modes: modes.map(({ value }) => value),
  fallbackMode,
  simpleEdition: true,
})
const mode = ref<ExploreMode>('characters')
const view = shallowRef<View>({ kind: 'loading' })
const explored = ref(0)
const storageError = ref(false)
const sessions = new Map<ExploreMode, ExplorationRound>()
let selection = 0
let source: IndexSource = 'full'
let restoreSaved = true

function warnStorage() {
  storageError.value = true
}

function show(round: ExplorationRound, newOrder: boolean) {
  sessions.set(mode.value, round)
  if (newOrder) saveRound({ mode: mode.value, source }, round, true).catch(warnStorage)
  explored.value = round.explored
  view.value = { kind: 'ready', round }
}

async function activate(next: ExploreMode, nextSource = source) {
  const changedSource = selection > 0 && source !== nextSource
  if (changedSource) {
    sessions.clear()
    restoreSaved = false
  }
  const request = ++selection
  mode.value = next
  source = nextSource
  view.value = { kind: 'loading' }
  try {
    const round =
      sessions.get(next) ??
      (restoreSaved
        ? await restoreRound(next, nextSource).catch(() => {
            warnStorage()
            return undefined
          })
        : undefined)
    if (request !== selection) return
    if (round && !round.complete) {
      show(round, false)
      return
    }
    const titles = round?.order ?? (await loadIndex(nextSource, changedSource))[next]
    if (request !== selection) return
    if (!titles.length) throw new Error('萌典索引沒有這類詞目')
    show(new ExplorationRound(shuffle(titles), round ? round.number + 1 : 1), true)
  } catch (error) {
    if (!(error instanceof Error)) throw error
    if (request === selection) view.value = { kind: 'error' }
  }
}

function selectMode(next: ExploreMode) {
  if (options.value.mode === next) return
  fallbackMode.value = next
  saveMode(next).catch(warnStorage)
  updateOptions({ mode: next })
}

function selectEdition(event: Event) {
  if (event.currentTarget instanceof HTMLInputElement) {
    updateOptions({ simple: event.currentTarget.checked })
  }
}

function selectGrade(event: Event) {
  if (!(event.currentTarget instanceof HTMLSelectElement)) return
  const grade = Number(event.currentTarget.value)
  const option = gradeOptions.find(({ value }) => value === grade)
  if (option) updateOptions({ grade: option.value })
}

function checkpoint() {
  if (view.value.kind !== 'ready') return
  const round = view.value.round
  explored.value = round.explored
  if (round.complete) {
    show(new ExplorationRound(shuffle(round.order), round.number + 1), true)
  } else {
    saveRound({ mode: mode.value, source }, round, false).catch(warnStorage)
  }
}

onMounted(async () => {
  const lastMode = await restoreMode().catch(() => {
    warnStorage()
    return mode.value
  })
  fallbackMode.value ??= lastMode
})
watch(
  [() => options.value.mode, () => options.value.simple, () => options.value.grade],
  ([next, simple, grade]) => {
    const nextSource: IndexSource = !simple ? 'full' : grade === 0 ? 'simple' : `simple-${grade}`
    if (next && (selection === 0 || next !== mode.value || source !== nextSource)) {
      void activate(next, nextSource)
    }
  },
  { immediate: true },
)
onUnmounted(() => {
  selection += 1
})
</script>

<template>
  <header class="hero flow-header" :class="{ 'has-grade': options.simple }">
    <h1>字卡車流</h1>
    <div class="actions" role="group" aria-label="探索類型">
      <select
        v-if="options.simple"
        class="button grade"
        aria-label="簡易版年級"
        :value="options.grade"
        @change="selectGrade"
        @keydown.space.stop
      >
        <option v-for="grade in gradeOptions" :key="grade.value" :value="grade.value">
          {{ grade.label }}
        </option>
      </select>
      <label class="simple-edition">
        <input
          type="checkbox"
          aria-keyshortcuts="Enter"
          :checked="options.simple"
          @change="selectEdition"
          @keyup.enter.prevent="updateOptions({ simple: !options.simple })"
        />
        簡易版
      </label>
      <button
        v-for="option in modes"
        :key="option.value"
        type="button"
        class="button kind"
        :aria-pressed="mode === option.value"
        @click="selectMode(option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </header>
  <FlowBoard :settings="options" @change="updateOptions">
    <template #road="{ count, speed }">
      <ExploreRoad
        v-if="view.kind === 'ready'"
        :key="`${mode}-${view.round.number}`"
        :round="view.round"
        :count="count"
        :speed="speed"
        @checkpoint="checkpoint"
      />
      <p v-else-if="view.kind === 'loading'" class="road-message" role="status">
        正在準備萌典索引…
      </p>
      <div v-else class="road-message stack">
        <p role="status">目前無法載入萌典索引，請檢查網路後重試。</p>
        <button class="button" type="button" @click="activate(mode)">重新載入</button>
      </div>
    </template>
  </FlowBoard>
  <p v-if="view.kind === 'ready'" class="progress">
    第 {{ view.round.number }} 輪 · {{ explored.toLocaleString('zh-TW') }} /
    {{ view.round.order.length.toLocaleString('zh-TW') }} 已探索
  </p>
  <p v-if="storageError" class="progress" role="status">
    瀏覽器目前無法儲存探索進度；關閉或重整後可能無法接續。
  </p>
</template>

<style scoped>
.flow-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.kind {
  min-inline-size: 2.75rem;
}
.grade {
  display: inline-block;
  font: inherit;
  font-weight: 650;
  padding-inline: 0.55rem;
}
.simple-edition {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-block-size: 2.75rem;
  padding-inline: 0.35rem;
  font-weight: 650;
  white-space: nowrap;
  cursor: pointer;
}
.simple-edition input {
  inline-size: 1.1rem;
  block-size: 1.1rem;
  margin: 0;
  accent-color: var(--accent);
}
.road-message {
  padding: 1rem;
}
.progress {
  margin-block-start: 0.55rem;
  font-size: 0.85rem;
  color: var(--muted);
}
@media (max-width: 28rem) {
  .has-grade h1 {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .has-grade .actions {
    inline-size: 100%;
  }
  .grade {
    margin-inline-end: auto;
  }
}
</style>

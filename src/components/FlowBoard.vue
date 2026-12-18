<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import FlowLane from './FlowLane.vue'
import type { Word } from '../deck'
import { maxSpeedLevel, saveSetting, type FlowSettings } from '../flow-settings'
import { maxLaneCount } from './flow-shortcuts'

const signals = [
  { color: 'red', label: '紅燈', action: '暫停', speed: 0 },
  { color: 'yellow', label: '黃燈', action: '減速', speed: 0.5 },
  { color: 'green', label: '綠燈', action: '播放', speed: 1 },
] as const
type Signal = (typeof signals)[number]

const [red, yellow, green] = signals
const brakingDuration = 1000
const props = defineProps<{ words?: readonly Word[]; settings: FlowSettings }>()
const emit = defineEmits<{ change: [patch: Partial<FlowSettings>] }>()
const laneCount = computed(() => props.settings.laneCount)
const speedLevel = computed(() => props.settings.speedLevel)
const signal = computed(
  () => signals.find((choice) => choice.color === props.settings.signal) ?? green,
)
let stopTimer: number | undefined

function setSignal(next: Signal) {
  window.clearTimeout(stopTimer)
  emit('change', { signal: next.color })
}

function changeSpeed(event: Event) {
  if (event.currentTarget instanceof HTMLInputElement) {
    const speedLevel = event.currentTarget.valueAsNumber
    saveSetting('speed-level', speedLevel)
    emit('change', { speedLevel })
  }
}

function changeLaneCount(count: number) {
  saveSetting('lane-count', count)
  emit('change', { laneCount: count })
}

function handleSpace(event: KeyboardEvent) {
  if (
    event.key !== ' ' ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing
  )
    return
  event.preventDefault()
  if (event.repeat) return
  switch (signal.value.color) {
    case 'red':
      setSignal(green)
      break
    case 'yellow':
      setSignal(red)
      break
    case 'green':
      setSignal(yellow)
      stopTimer = window.setTimeout(() => setSignal(red), brakingDuration)
      break
  }
}

watch(
  () => props.settings.signal,
  (color) => {
    if (color !== 'yellow') window.clearTimeout(stopTimer)
  },
)

onMounted(() => window.addEventListener('keydown', handleSpace))
onUnmounted(() => {
  window.removeEventListener('keydown', handleSpace)
  window.clearTimeout(stopTimer)
})

const lanes = computed(() =>
  Array.from({ length: laneCount.value }, (_, index) => {
    const source = props.words ?? []
    const words = source.filter((_, wordIndex) => wordIndex % laneCount.value === index)
    return words.length > 0 ? words : source.slice(0, 1)
  }),
)
</script>

<template>
  <section class="flow-board" aria-labelledby="flow-heading" aria-keyshortcuts="Space">
    <h2 id="flow-heading" class="visually-hidden">字卡車流</h2>
    <div class="toolbar">
      <fieldset>
        <legend>紅綠燈</legend>
        <div class="actions">
          <button
            v-for="choice in signals"
            :key="choice.color"
            type="button"
            class="button signal"
            :aria-pressed="signal.color === choice.color"
            @click="setSignal(choice)"
          >
            <span class="lamp" :class="choice.color" aria-hidden="true"></span>
            {{ choice.label }}<span class="signal-extra">・{{ choice.action }}</span>
          </button>
        </div>
        <span class="visually-hidden" role="status">{{ signal.label }}，{{ signal.action }}</span>
      </fieldset>
      <div class="pace">
        <label for="flow-speed">速度</label>
        <input
          id="flow-speed"
          type="range"
          min="1"
          :max="maxSpeedLevel"
          step="1"
          :value="speedLevel"
          :aria-valuetext="`第 ${speedLevel} 級`"
          @input="changeSpeed"
        />
        <span aria-hidden="true">第 {{ speedLevel }} 級</span>
      </div>
      <fieldset class="lane-count">
        <legend>軌道數</legend>
        <div class="actions lanes">
          <button
            v-for="number in maxLaneCount"
            :key="number"
            type="button"
            class="button"
            :aria-label="`${number} 軌`"
            :aria-pressed="laneCount === number"
            @click="changeLaneCount(number)"
          >
            {{ number }}
          </button>
        </div>
      </fieldset>
    </div>
    <div class="road" :style="{ '--lane-count': laneCount }">
      <slot name="road" :count="laneCount" :speed="(signal.speed * speedLevel) / 2">
        <FlowLane
          v-for="(wordsOnLane, index) in lanes"
          :key="`${laneCount}-${index}`"
          :number="index + 1"
          :compact="laneCount >= 3"
          :speed="(signal.speed * speedLevel) / 2"
          :words="wordsOnLane"
        />
      </slot>
    </div>
    <p class="flow-caption">
      紅燈暫停、黃燈半速、綠燈全速。按空白鍵可減速後停下，或從紅燈直接恢復播放。黃燈時再按會立即停下。暫停時可橫向捲動看字。按車卡右下角標示的鍵，可收藏或取消收藏。
    </p>
  </section>
</template>

<style scoped>
.flow-board {
  border-block: 1px solid var(--line);
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 0.45rem 1rem;
  flex-wrap: wrap;
  padding: 0.55rem clamp(0.45rem, 2vw, 1rem);
}
fieldset {
  padding: 0;
  margin: 0;
  min-inline-size: 0;
  border: 0;
}
legend {
  margin-block-end: 0.2rem;
  padding: 0;
  color: var(--muted);
  font-size: 0.86rem;
  font-weight: 700;
}
.signal {
  gap: 0.25rem;
}
.lamp {
  block-size: 0.65rem;
  inline-size: 0.65rem;
  border-radius: 50%;
  margin-inline-end: 0.2rem;
}
.red {
  background: var(--danger);
}
.yellow {
  background: var(--caution);
}
.green {
  background: var(--go);
}
.lanes .button {
  min-inline-size: 2.75rem;
  padding-inline: 0.6rem;
}
.pace {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.86rem;
  color: var(--muted);
  font-weight: 700;
  min-block-size: 2.75rem;
}
.pace input {
  inline-size: clamp(6rem, 12vw, 9rem);
  min-block-size: 2.75rem;
  accent-color: var(--accent);
  cursor: pointer;
}
.pace span {
  min-inline-size: 3rem;
  font-variant-numeric: tabular-nums;
}
.road {
  background: var(--road);
  border-block: 1px solid var(--line);
}
.flow-caption {
  padding: 0.8rem clamp(0.65rem, 3vw, 1.35rem);
  color: var(--muted);
  font-size: 0.85rem;
}
@media (max-width: 25rem) {
  .toolbar {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 0.55rem;
  }
  .lane-count {
    grid-column: 1 / -1;
  }
  .toolbar .actions {
    gap: 0.25rem;
  }
  .signal {
    padding-inline: 0.35rem;
    font-size: 0.875rem;
  }
  .signal-extra {
    display: none;
  }
  .pace {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.25rem;
  }
  .pace input {
    grid-area: 2 / 1 / auto / -1;
    inline-size: 100%;
    margin: 0;
  }
  .pace span {
    min-inline-size: 0;
    white-space: nowrap;
    text-align: end;
  }
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import FlowLane from './FlowLane.vue'
import type { Word } from '../deck'

const props = defineProps<{ words: readonly Word[] }>()
const laneCount = ref(1)
const playing = ref(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
const lanes = computed(() =>
  Array.from({ length: laneCount.value }, (_, index) => {
    const words = props.words.filter((_, wordIndex) => wordIndex % laneCount.value === index)
    return words.length > 0 ? words : props.words.slice(0, 1)
  }),
)
</script>

<template>
  <section class="flow-board" aria-labelledby="flow-heading">
    <h2 id="flow-heading" class="visually-hidden">字卡車流</h2>
    <div class="toolbar">
      <fieldset>
        <legend>紅綠燈</legend>
        <div class="actions">
          <button
            type="button"
            class="button signal"
            :aria-pressed="!playing"
            @click="playing = false"
          >
            <span class="lamp stop" aria-hidden="true"></span> 紅燈<span class="signal-extra"
              >・暫停</span
            >
          </button>
          <button
            type="button"
            class="button signal"
            :aria-pressed="playing"
            @click="playing = true"
          >
            <span class="lamp go" aria-hidden="true"></span> 綠燈<span class="signal-extra"
              >・播放</span
            >
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>軌道數</legend>
        <div class="actions lanes">
          <button
            v-for="number in 5"
            :key="number"
            type="button"
            class="button"
            :aria-label="`${number} 軌`"
            :aria-pressed="laneCount === number"
            @click="laneCount = number"
          >
            {{ number }}
          </button>
        </div>
      </fieldset>
    </div>
    <div class="road">
      <FlowLane
        v-for="(wordsOnLane, index) in lanes"
        :key="`${laneCount}-${index}`"
        :number="index + 1"
        :playing="playing"
        :words="wordsOnLane"
      />
    </div>
    <p class="flow-caption">紅燈會停在原地；綠燈會從原處接著走。暫停時也能橫向捲動看字。</p>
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
  gap: 1rem;
  flex-wrap: wrap;
  padding: 1rem clamp(0.65rem, 3vw, 1.35rem);
}
fieldset {
  padding: 0;
  margin: 0;
  min-inline-size: 0;
  border: 0;
}
legend {
  margin-block-end: 0.45rem;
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
.stop {
  background: var(--danger);
}
.go {
  background: var(--go);
}
.lanes .button {
  min-inline-size: 2.75rem;
  padding-inline: 0.6rem;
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
  .lanes {
    gap: 0.25rem;
  }
  .signal {
    padding-inline: 0.55rem;
  }
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { alignZhuyin } from '../zhuyin'

const props = defineProps<{ title: string; reading: string; vertical?: boolean }>()
const segments = computed(() => alignZhuyin(props.title, props.reading))
const rows = computed(() =>
  segments.value.length > 3 ? Math.ceil(segments.value.length / 2) : segments.value.length,
)
</script>

<template>
  <span
    class="annotated"
    :class="{ vertical }"
    :style="vertical ? { '--title-rows': rows } : undefined"
    ><span
      v-for="(segment, index) in segments"
      :key="index"
      class="segment"
      :class="{ pronounced: segment.symbols }"
      ><span class="letter">{{ segment.letter }}</span
      ><span
        v-if="segment.symbols"
        class="annotation"
        :title="segment.symbols + segment.tone"
        aria-hidden="true"
        ><span v-if="segment.tone === '˙'" class="neutral"></span
        ><span
          v-for="(symbol, position) in segment.symbols"
          :key="position"
          class="symbol"
          :class="{ medial: symbol === 'ㄧ' }"
          :data-symbol="symbol"
        ></span
        ><svg
          v-if="segment.tone && segment.tone !== '˙'"
          class="tone"
          viewBox="0 0 10 10"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path v-if="segment.tone === 'ˊ'" d="M2 7l6-4" />
          <path v-else-if="segment.tone === 'ˇ'" d="m1 3 4 4 4-4" />
          <path v-else d="m2 3 6 4" /></svg></span></span
  ></span>
</template>

<style scoped>
.annotated {
  display: inline-flex;
  flex-wrap: wrap;
  max-inline-size: 100%;
  vertical-align: middle;
  white-space: pre-wrap;
}
.segment {
  display: inline-flex;
  align-items: center;
}
.vertical {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(var(--title-rows), auto);
  justify-content: start;
  justify-items: end;
  direction: rtl;
  row-gap: 0.08em;
}
.vertical .segment {
  direction: ltr;
}
.pronounced {
  padding-inline-end: 0.07em;
  gap: 0.04em;
}
.annotation {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-inline-end: 0.65em;
  color: var(--accent);
  font:
    600 max(0.36em, 0.5rem) / 1 system-ui,
    'PingFang TC',
    'Microsoft JhengHei',
    sans-serif;
}
.symbol {
  display: grid;
  place-items: center;
  inline-size: 1em;
  block-size: 0.94em;
}
.symbol::before {
  content: attr(data-symbol);
}
.medial::before {
  content: '';
  position: absolute;
  inline-size: 0.67em;
  block-size: max(1px, 0.08em);
  background: var(--accent);
}
.neutral {
  inline-size: 0.2em;
  block-size: 0.2em;
  margin-block-end: 0.12em;
  border-radius: 50%;
  background: currentColor;
}
.tone {
  position: absolute;
  inset-inline-end: 0;
  inset-block-end: 0.39em;
  inline-size: 0.62em;
  block-size: 0.62em;
}
</style>

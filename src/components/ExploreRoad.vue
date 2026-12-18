<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import FlowLane from './FlowLane.vue'
import type { ExplorationRound, Ticket } from '../exploration'

const props = defineProps<{ round: ExplorationRound; count: number; speed: number }>()
const emit = defineEmits<{ checkpoint: [] }>()
const lanes = shallowRef<Ticket[][]>([])
const buffer = 9

watch(
  () => props.count,
  (count) => {
    props.round.reclaim()
    const next = Array.from({ length: count }, (): Ticket[] => [])
    for (let column = 0; column < buffer; column++) {
      for (const lane of next) {
        const ticket = props.round.take()
        if (ticket) lane.push(ticket)
      }
    }
    lanes.value = next
    emit('checkpoint')
  },
  { immediate: true },
)

function pass(laneIndex: number, ticket: Ticket) {
  props.round.pass(ticket)
  lanes.value = lanes.value.map((lane, index) => {
    if (index !== laneIndex) return lane
    const tail = lane.slice(1)
    const next = props.round.take()
    if (next) tail.push(next)
    return tail
  })
  emit('checkpoint')
}
</script>

<template>
  <FlowLane
    v-for="(entries, index) in lanes"
    :key="`${count}-${index}`"
    :number="index + 1"
    :compact="count >= 3"
    :speed="speed"
    :entries="entries"
    @pass="pass(index, $event)"
  />
</template>

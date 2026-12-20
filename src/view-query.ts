import { computed, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { maxLaneCount } from './components/flow-shortcuts'
import {
  gradeOptions,
  maxSpeedLevel,
  readSetting,
  saveSetting,
  type FlowSettings,
  type Grade,
} from './flow-settings'

type ViewOptions<Mode extends string> = FlowSettings & {
  mode: Mode | undefined
  simple: boolean
  grade: Grade
}

function optionNumber(value: unknown, max: number) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return undefined
  const number = Number(value)
  return number >= 1 && number <= max ? number : undefined
}

export function useViewQuery<Mode extends string>({
  modes,
  fallbackMode,
  flowMode,
  simpleEdition = false,
}: {
  modes: readonly Mode[]
  fallbackMode: Ref<Mode | undefined>
  flowMode?: Mode
  simpleEdition?: boolean
}) {
  const route = useRoute()
  const router = useRouter()
  const page = route.name
  const options = computed<ViewOptions<Mode>>(() => {
    const { mode, lanes, speed, signal, simple, grade } = route.query
    const simpleEnabled =
      simpleEdition &&
      (simple === '1' || (simple !== '0' && readSetting('simple-edition', 0, 1) === 1))
    const savedGrade = simpleEdition ? readSetting('simple-grade', 0, 6) : 0
    const queryGrade = simpleEnabled ? (grade === 'all' ? 0 : optionNumber(grade, 6)) : undefined
    return {
      mode: modes.find((candidate) => candidate === mode) ?? fallbackMode.value,
      simple: simpleEnabled,
      grade: gradeOptions.find(({ value }) => value === (queryGrade ?? savedGrade))?.value ?? 0,
      laneCount:
        optionNumber(lanes, maxLaneCount) ??
        Math.min(maxLaneCount, readSetting('lane-count', 1, 5)),
      speedLevel:
        optionNumber(speed, maxSpeedLevel) ?? readSetting('speed-level', 2, maxSpeedLevel),
      signal:
        signal === 'red' || signal === 'yellow' || signal === 'green'
          ? signal
          : window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'red'
            : 'green',
    }
  })
  let pending: ViewOptions<Mode> | undefined

  function updateOptions(patch: Partial<ViewOptions<Mode>> = {}) {
    if (route.name !== page) return
    if (simpleEdition && patch.simple !== undefined) {
      saveSetting('simple-edition', Number(patch.simple))
    }
    if (simpleEdition && patch.grade !== undefined) {
      saveSetting('simple-grade', patch.grade)
    }
    // Merge edits made before the previous router replacement settles.
    const next = { ...(pending ?? options.value), ...patch }
    const includeFlow = flowMode === undefined || next.mode === flowMode
    const location = {
      path: route.path,
      hash: route.hash,
      query: {
        ...route.query,
        mode: next.mode,
        lanes: includeFlow ? String(next.laneCount) : undefined,
        speed: includeFlow ? String(next.speedLevel) : undefined,
        signal: includeFlow ? next.signal : undefined,
        ...(simpleEdition
          ? {
              simple: next.simple ? '1' : '0',
              grade: next.simple ? (next.grade === 0 ? 'all' : String(next.grade)) : undefined,
            }
          : {}),
      },
    }
    if (!pending && router.resolve(location).fullPath === route.fullPath) return
    pending = next
    void router.replace(location).finally(() => {
      if (pending === next) pending = undefined
    })
  }

  watch(
    [() => route.query, fallbackMode],
    () => {
      if (!pending && options.value.mode) updateOptions()
    },
    { immediate: true },
  )

  return { options, updateOptions }
}

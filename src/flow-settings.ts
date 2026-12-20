type Setting = 'lane-count' | 'speed-level' | 'simple-edition' | 'simple-grade'

export const maxSpeedLevel = 10
export const gradeOptions = [
  { value: 0, label: '全年級' },
  { value: 1, label: '一年級' },
  { value: 2, label: '二年級' },
  { value: 3, label: '三年級' },
  { value: 4, label: '四年級' },
  { value: 5, label: '五年級' },
  { value: 6, label: '六年級' },
] as const
export type Grade = (typeof gradeOptions)[number]['value']

export type FlowSettings = {
  laneCount: number
  speedLevel: number
  signal: 'red' | 'yellow' | 'green'
}

export function readSetting(setting: Setting, fallback: number, max: number) {
  try {
    const value = Number(window.localStorage.getItem(`moedict-flow:${setting}`))
    return Number.isInteger(value) && value >= 1 && value <= max ? value : fallback
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    return fallback
  }
}

export function saveSetting(setting: Setting, value: number) {
  try {
    window.localStorage.setItem(`moedict-flow:${setting}`, String(value))
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    // The current session can still use the setting when storage is unavailable.
  }
}

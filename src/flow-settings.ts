type Setting = 'lane-count' | 'speed-level' | 'simple-edition'

export const maxSpeedLevel = 10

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

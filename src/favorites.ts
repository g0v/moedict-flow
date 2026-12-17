import { computed, ref } from 'vue'
import { deck } from './deck'

const storageKey = 'moedict-flow:favorites:v1'
const knownTitles = new Set(deck.map(({ title }) => title))
export const storageUnavailable = ref(false)

export function readFavoriteTitles(raw: string | null): ReadonlySet<string> {
  if (raw === null) return new Set()
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return new Set()
    return new Set(
      value.filter((item): item is string => typeof item === 'string' && knownTitles.has(item)),
    )
  } catch (error) {
    if (error instanceof SyntaxError) return new Set()
    throw error
  }
}

function loadFavorites() {
  try {
    return readFavoriteTitles(window.localStorage.getItem(storageKey))
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    storageUnavailable.value = true
    return new Set<string>()
  }
}

export const favoriteTitles = ref<ReadonlySet<string>>(loadFavorites())
export const favoriteWords = computed(() =>
  deck.filter(({ title }) => favoriteTitles.value.has(title)),
)

export function toggleFavorite(title: string) {
  const next = new Set(favoriteTitles.value)
  if (next.has(title)) next.delete(title)
  else next.add(title)
  favoriteTitles.value = next
  try {
    window.localStorage.setItem(storageKey, JSON.stringify([...next]))
    storageUnavailable.value = false
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    storageUnavailable.value = true
  }
}

import { computed, ref } from 'vue'
import { deck, type Word } from './deck'

const storageKey = 'moedict-flow:favorites:v2'
const legacyKey = 'moedict-flow:favorites:v1'
export const storageUnavailable = ref(false)

function readArray(raw: string | null): readonly unknown[] {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value : []
  } catch (error) {
    if (error instanceof SyntaxError) return []
    throw error
  }
}

function isWord(value: unknown): value is Word {
  return (
    typeof value === 'object' &&
    value !== null &&
    'title' in value &&
    typeof value.title === 'string' &&
    'bopomofo' in value &&
    typeof value.bopomofo === 'string' &&
    'definition' in value &&
    typeof value.definition === 'string'
  )
}

function loadFavorites() {
  try {
    const saved = window.localStorage.getItem(storageKey)
    if (saved !== null) {
      return [
        ...new Map(
          readArray(saved)
            .filter(isWord)
            .map((word) => [word.title, word]),
        ).values(),
      ]
    }
    const legacy = new Set(readArray(window.localStorage.getItem(legacyKey)))
    return deck.filter(({ title }) => legacy.has(title))
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    storageUnavailable.value = true
    return []
  }
}

export const favoriteWords = ref<readonly Word[]>(loadFavorites())
export const favoriteTitles = computed(() => new Set(favoriteWords.value.map(({ title }) => title)))

export function toggleFavorite(word: Word) {
  const next = favoriteTitles.value.has(word.title)
    ? favoriteWords.value.filter(({ title }) => title !== word.title)
    : [...favoriteWords.value, word]
  favoriteWords.value = next
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next))
    storageUnavailable.value = false
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
    storageUnavailable.value = true
  }
}

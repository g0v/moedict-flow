import { onMounted, onUnmounted, provide, type InjectionKey, type Ref } from 'vue'

const keyRows = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
export const maxLaneCount = keyRows.length

type ShortcutCard = {
  key: Ref<string | undefined>
  toggle: () => void
}

export const registerShortcutCard: InjectionKey<
  (element: HTMLElement, card: ShortcutCard) => () => void
> = Symbol('registerShortcutCard')

export function provideLaneShortcuts(number: number) {
  const keys = keyRows[number - 1] ?? ''
  const cards = new Map<Element, ShortcutCard>()
  const visible = new Set<Element>()
  const active = new Map<string, ShortcutCard>()

  function assignKeys() {
    for (const card of active.values()) card.key.value = undefined
    active.clear()

    const ordered = Array.from(visible).sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )
    for (const [index, element] of ordered.entries()) {
      const key = keys[index]
      const card = cards.get(element)
      if (!key || !card) break
      card.key.value = key
      active.set(key, card)
    }
  }

  // The implicit root accounts for both the lane's clipping and vertical page scrolling.
  // A positive threshold distinguishes an edge touching the viewport from a visible card.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio > 0 && cards.has(entry.target)) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      assignKeys()
    },
    { threshold: Number.EPSILON },
  )

  provide(registerShortcutCard, (element, card) => {
    cards.set(element, card)
    observer.observe(element)
    return () => {
      observer.unobserve(element)
      cards.delete(element)
      if (visible.delete(element)) assignKeys()
    }
  })

  function handleKey(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    const card = active.get(event.key.toLowerCase())
    if (!card) return
    const target = event.target
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.matches('input:not([type="range"]), textarea, select'))
    )
      return
    event.preventDefault()
    card.toggle()
  }

  onMounted(() => window.addEventListener('keydown', handleKey))
  onUnmounted(() => {
    window.removeEventListener('keydown', handleKey)
    observer.disconnect()
  })
}

import type { Word } from './deck'
import { splitIndex } from './exploration'

const origin = 'https://www.moedict.tw'
const detailCache = new Map<string, Promise<Word | undefined>>()
const maxCachedEntries = 192
const maxConcurrentDetails = 6
const waiting: (() => void)[] = []
let active = 0
let indexRequest: ReturnType<typeof fetchIndex> | undefined

export function entryUrl(title: string) {
  return `${origin}/${encodeURIComponent(title)}`
}

async function requestJson(path: string): Promise<unknown> {
  const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`萌典 HTTP ${response.status}`)
  return response.json()
}

async function fetchIndex() {
  const data = await requestJson('/a/index.json')
  if (!Array.isArray(data) || !data.every((title): title is string => typeof title === 'string')) {
    throw new Error('萌典索引格式不正確')
  }
  return splitIndex(data)
}

export function loadIndex() {
  indexRequest ??= fetchIndex().catch((error: unknown) => {
    indexRequest = undefined
    throw error
  })
  return indexRequest
}

function field(value: unknown, name: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, name) : undefined
}

function firstDefinition(title: string, data: unknown): Word | undefined {
  const readings = field(data, 'heteronyms')
  if (!Array.isArray(readings)) return undefined
  for (const reading of readings) {
    const definitions = field(reading, 'definitions')
    if (!Array.isArray(definitions)) continue
    for (const item of definitions) {
      const html = field(item, 'def')
      if (typeof html !== 'string') continue
      // Decode the API's linked text in an inert template; never inject its markup into the page.
      const template = document.createElement('template')
      template.innerHTML = html
      template.content.querySelectorAll('script, style').forEach((node) => node.remove())
      const definition = template.content.textContent?.trim()
      if (!definition) continue
      const bopomofo = field(reading, 'bopomofo')
      return { title, bopomofo: typeof bopomofo === 'string' ? bopomofo : '', definition }
    }
  }
  return undefined
}

async function fetchEntry(title: string) {
  if (active >= maxConcurrentDetails) await new Promise<void>((resolve) => waiting.push(resolve))
  else active += 1
  try {
    return firstDefinition(title, await requestJson(`/api/a/${encodeURIComponent(title)}.json`))
  } finally {
    const next = waiting.shift()
    if (next) next()
    else active -= 1
  }
}

export function loadEntry(title: string) {
  const cached = detailCache.get(title)
  if (cached) return cached
  const pending = fetchEntry(title).catch((error: unknown) => {
    if (!(error instanceof Error)) throw error
    detailCache.delete(title)
    return undefined
  })
  detailCache.set(title, pending)
  if (detailCache.size > maxCachedEntries) {
    const oldest = detailCache.keys().next().value
    if (oldest !== undefined) detailCache.delete(oldest)
  }
  return pending
}

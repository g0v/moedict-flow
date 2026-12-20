import { ExplorationRound, type ExploreMode, type IndexSource } from './exploration'

const storeName = 'exploration'
let connection: Promise<IDBDatabase> | undefined

function database() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('moedict-flow', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('探索資料庫正由另一個分頁鎖定'))
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => {
        db.close()
        connection = undefined
      }
      resolve(db)
    }
  }).catch((error: unknown) => {
    connection = undefined
    throw error
  })
  return connection
}

function read(store: IDBObjectStore, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function write(db: IDBDatabase, entries: Readonly<Record<string, unknown>>) {
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    const store = transaction.objectStore(storeName)
    for (const [key, value] of Object.entries(entries)) store.put(value, key)
  })
}

function field(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, key) : undefined
}

function roundKey(mode: ExploreMode, source: IndexSource) {
  return source === 'full' ? mode : `${source}:${mode}`
}

export async function restoreRound(mode: ExploreMode, source: IndexSource) {
  const db = await database()
  const store = db.transaction(storeName).objectStore(storeName)
  const key = roundKey(mode, source)
  const [saved, progress] = await Promise.all([
    read(store, `${key}:order`),
    read(store, `${key}:progress`),
  ])
  const order = field(saved, 'order')
  const number = field(saved, 'number')
  if (
    !Array.isArray(order) ||
    order.length === 0 ||
    !order.every((title): title is string => typeof title === 'string') ||
    typeof number !== 'number' ||
    !Number.isSafeInteger(number) ||
    number < 1
  )
    return undefined
  const next = field(progress, 'next')
  const pending = field(progress, 'pending')
  if (
    field(progress, 'number') !== number ||
    typeof next !== 'number' ||
    !Number.isInteger(next) ||
    next < 0 ||
    next > order.length ||
    !Array.isArray(pending) ||
    !pending.every(
      (index): index is number => Number.isInteger(index) && index >= 0 && index < next,
    )
  )
    return new ExplorationRound(order, number)
  return new ExplorationRound(order, number, { next, pending })
}

export async function saveRound(
  selection: { mode: ExploreMode; source: IndexSource },
  round: ExplorationRound,
  includeOrder: boolean,
) {
  const progress = { number: round.number, ...round.checkpoint() }
  const db = await database()
  const key = roundKey(selection.mode, selection.source)
  const entries: Record<string, unknown> = { [`${key}:progress`]: progress }
  if (includeOrder) entries[`${key}:order`] = { number: round.number, order: round.order }
  await write(db, entries)
}

export async function restoreMode(): Promise<ExploreMode> {
  const db = await database()
  const mode = await read(db.transaction(storeName).objectStore(storeName), 'mode')
  return mode === 'terms' ? 'terms' : 'characters'
}

export async function saveMode(mode: ExploreMode) {
  await write(await database(), { mode })
}

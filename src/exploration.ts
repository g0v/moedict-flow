import type { Grade } from './flow-settings'

export type ExploreMode = 'characters' | 'terms'
export type IndexSource = 'full' | 'simple' | `simple-${Exclude<Grade, 0>}`

export function splitIndex(titles: readonly string[]): Record<ExploreMode, string[]> {
  const result: Record<ExploreMode, string[]> = { characters: [], terms: [] }
  for (const title of new Set(titles)) {
    const count = Array.from(title).length
    if (count > 0) result[count === 1 ? 'characters' : 'terms'].push(title)
  }
  return result
}

export function shuffle(titles: readonly string[], random = Math.random): string[] {
  const order = [...titles]
  for (let end = order.length - 1; end > 0; end--) {
    const index = Math.floor(random() * (end + 1))
    const last = order[end]
    const picked = order[index]
    if (last === undefined || picked === undefined) throw new RangeError('Invalid shuffle position')
    order[index] = last
    order[end] = picked
  }
  return order
}

export interface Ticket {
  readonly index: number
  readonly title: string
}

export interface Checkpoint {
  readonly next: number
  readonly pending: readonly number[]
}

export class ExplorationRound {
  private next: number
  private readonly pending: Set<number>
  private available: number[] = []

  constructor(
    readonly order: readonly string[],
    readonly number = 1,
    checkpoint: Checkpoint = { next: 0, pending: [] },
  ) {
    this.next = checkpoint.next
    this.pending = new Set(checkpoint.pending)
    this.reclaim()
  }

  get explored() {
    return this.next - this.pending.size
  }

  get complete() {
    return this.explored === this.order.length
  }

  checkpoint(): Checkpoint {
    return { next: this.next, pending: [...this.pending] }
  }

  // Unfinished cards go back to the head of the queue when the lanes are rebuilt.
  reclaim() {
    this.available = [...this.pending].sort((a, b) => a - b).reverse()
  }

  take(): Ticket | undefined {
    const saved = this.available.pop()
    const index = saved ?? this.next
    const title = this.order[index]
    if (title === undefined) return undefined
    if (saved === undefined) this.next += 1
    this.pending.add(index)
    return { index, title }
  }

  pass(ticket: Ticket) {
    this.pending.delete(ticket.index)
  }
}

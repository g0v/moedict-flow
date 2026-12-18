import { describe, expect, it } from 'vitest'
import { ExplorationRound, shuffle, splitIndex } from '../exploration'

describe('探索順序', () => {
  it('去重並把輔助平面的單字算成一個字', () => {
    expect(splitIndex(['萌', '萌典', '𠮷', '萌典', '𠮷', ''])).toEqual({
      characters: ['萌', '𠮷'],
      terms: ['萌典'],
    })
  })

  it('Fisher–Yates 逐尾交換且不修改原始索引', () => {
    const source = ['萌', '典', '字', '流']
    expect(shuffle(source, () => 0)).toEqual(['典', '字', '流', '萌'])
    expect(source).toEqual(['萌', '典', '字', '流'])
  })

  it('只接續未流完的卡，不重播已先離開另一軌的卡', () => {
    const original = new ExplorationRound(['萌', '典', '字', '流'])
    original.take()
    const second = original.take()
    if (!second) throw new Error('第二張卡應能分配')
    original.pass(second)
    const resumed = new ExplorationRound(original.order, original.number, original.checkpoint())
    const remaining: string[] = []
    for (let ticket = resumed.take(); ticket; ticket = resumed.take()) {
      remaining.push(ticket.title)
      resumed.pass(ticket)
    }
    expect(remaining).toEqual(['萌', '字', '流'])
    expect(resumed.complete).toBe(true)
  })
})

import type { BrowserContext } from '@playwright/test'
import { deck } from '../src/deck'

const defaultIndex = [...deck.map(({ title }) => title), '字卡', '氣象', '越來越快']

export async function mockDictionary(
  context: BrowserContext,
  index = defaultIndex,
  readings: Record<string, string> = {},
) {
  await context.addInitScript(() => {
    Math.random = () => 0.999
  })
  await context.route(/^https:\/\/www\.moedict\.tw\/(?:api\/)?a\//, (route) => {
    const url = new URL(route.request().url())
    const headers = { 'Access-Control-Allow-Origin': '*' }
    if (url.pathname === '/a/index.json') return route.fulfill({ json: index, headers })
    const title = decodeURIComponent(url.pathname.slice('/api/a/'.length, -5))
    const fixture = deck.find((word) => word.title === title)
    return route.fulfill({
      headers,
      json: {
        title,
        heteronyms: [
          {
            bopomofo: readings[title] ?? fixture?.bopomofo ?? '',
            definitions: [{ def: `<a>${fixture?.definition ?? `${title}的釋義。`}</a>` }],
          },
        ],
      },
    })
  })
}

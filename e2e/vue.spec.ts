import { devices, expect, test, type BrowserContext, type Locator } from '@playwright/test'
import { deck } from '../src/deck'

const defaultIndex = [...deck.map(({ title }) => title), '字卡', '氣象', '越來越快']

async function mockDictionary(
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

test.beforeEach(async ({ context }) => {
  await mockDictionary(context)
})

function travelSpeed(lane: Locator, duration: number) {
  return lane.evaluate(async (element, ms) => {
    const start = element.scrollLeft
    const startTime = performance.now()
    let timestamp = startTime
    while (timestamp - startTime < ms) {
      timestamp = await new Promise<number>((resolve) => requestAnimationFrame(resolve))
    }
    return (element.scrollLeft - start) / (timestamp - startTime)
  }, duration)
}

test('首頁預設一軌，最多切到四軌再切回', async ({ page }) => {
  await page.goto('/')
  const lanes = page.getByRole('region', { name: /^第 \d 軌$/ })
  await expect(lanes).toHaveCount(1)
  const card = lanes.first().getByRole('heading', { name: '萌' })
  const fontSize = () => card.evaluate((heading) => parseFloat(getComputedStyle(heading).fontSize))
  const singleLaneFont = await fontSize()

  await expect(page.getByRole('button', { name: '5 軌' })).toHaveCount(0)
  await page.getByRole('button', { name: '4 軌' }).click()
  await expect(lanes).toHaveCount(4)
  await expect(
    page.getByRole('region', { name: '第 4 軌' }).getByRole('heading', { name: '春' }),
  ).toBeVisible()
  await expect(lanes.last()).toBeInViewport({ ratio: 1 })
  expect(await fontSize()).toBeLessThan(singleLaneFont)

  await page.getByRole('button', { name: '1 軌' }).click()
  await expect(lanes).toHaveCount(1)
})

test('舊的五軌設定以四軌開啟', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('moedict-flow:lane-count', '5'))
  await page.goto('/')
  await expect(page.getByRole('button', { name: '4 軌' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('region', { name: /^第 \d 軌$/ })).toHaveCount(4)
})

test('四軌各用一列鍵盤，按卡片標示的鍵可收藏及取消', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: '4 軌' }).click()

  for (const [laneNumber, title, nextTitle, key, nextKey] of [
    [1, '萌', '風', '1', '2'],
    [2, '字', '雨', 'q', 'w'],
    [3, '流', '山', 'a', 's'],
    [4, '春', '海', 'z', 'x'],
  ] as const) {
    const lane = page.getByRole('region', { name: `第 ${laneNumber} 軌` })
    const star = lane.getByRole('button', { name: `收藏「${title}」` })
    const nextStar = lane.getByRole('button', { name: `收藏「${nextTitle}」` })
    await expect(lane.locator('kbd').first()).toHaveText(key)
    await expect(star).toHaveAttribute('aria-keyshortcuts', key)
    await expect(nextStar).toHaveAttribute('aria-keyshortcuts', nextKey)
    await page.keyboard.down(key)
    await page.keyboard.down(key)
    await page.keyboard.up(key)
    await expect(star).toHaveAttribute('aria-pressed', 'true')
    await expect(nextStar).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press(key)
    await expect(star).toHaveAttribute('aria-pressed', 'false')
  }
})

test('車卡完全離開軌道才將快捷鍵移給下一張', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 600, height: 900 })
  await page.goto('/')
  const lane = page.getByRole('region', { name: '第 1 軌' })
  const viewport = lane.locator('.viewport')
  const first = lane.getByRole('button', { name: '收藏「萌」' })
  const second = lane.getByRole('button', { name: '收藏「字」' })
  await expect(first).toHaveAttribute('aria-keyshortcuts', '1')
  await expect(second).toHaveAttribute('aria-keyshortcuts', '2')

  await viewport.evaluate((element) => {
    const card = element.querySelector('article')
    if (!card) throw new Error('找不到第一張車卡')
    element.scrollLeft +=
      Math.ceil(card.getBoundingClientRect().right - element.getBoundingClientRect().left) - 24
  })
  await expect(first).toBeInViewport()
  await expect(first).toHaveAttribute('aria-keyshortcuts', '1')

  await viewport.evaluate((element) => {
    element.scrollLeft += 32
  })
  await expect(first).not.toHaveAttribute('aria-keyshortcuts', '1')
  await expect(second).toHaveAttribute('aria-keyshortcuts', '1')
  await page.keyboard.press('1')
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(first).toHaveAttribute('aria-pressed', 'false')

  // Resuming playback removes the off-screen card and compensates the scroll position.
  await page.getByRole('button', { name: /綠燈/ }).click()
  await expect(first).toHaveCount(0)
  await page.getByRole('button', { name: /紅燈/ }).click()
  await expect(second).toHaveAttribute('aria-keyshortcuts', '1')
  await page.keyboard.press('1')
  await expect(second).toHaveAttribute('aria-pressed', 'false')
})

test('重新整理後保留軌道數和速度，收藏車流也沿用', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: '3 軌' }).click()
  const slider = page.getByRole('slider', { name: '速度' })
  await slider.press('End')
  await page.getByRole('button', { name: '收藏「萌」' }).click()

  await page.reload()
  const lanes = page.getByRole('region', { name: /^第 \d 軌$/ })
  await expect(lanes).toHaveCount(3)
  await expect(page.getByRole('button', { name: '3 軌' })).toHaveAttribute('aria-pressed', 'true')
  await expect(slider).toHaveValue('10')

  await page.getByRole('link', { name: '收藏', exact: true }).click()
  await page.getByRole('button', { name: '只播放收藏' }).click()
  await expect(lanes).toHaveCount(3)
  await expect(slider).toHaveValue('10')
})

test('軌道設定無效或速度設定空白時使用預設值', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('moedict-flow:lane-count', '3.5')
    localStorage.setItem('moedict-flow:speed-level', '')
  })
  await page.goto('/')
  await expect(page.getByRole('region', { name: /^第 \d 軌$/ })).toHaveCount(1)
  await expect(page.getByRole('slider', { name: '速度' })).toHaveValue('2')
})

test('無法讀寫車流設定時仍可調整軌道和速度', async ({ page }) => {
  await page.addInitScript(() => {
    const { getItem, setItem } = Storage.prototype
    const deny = (key: string) => {
      if (key === 'moedict-flow:lane-count' || key === 'moedict-flow:speed-level') {
        throw new DOMException('無法存取車流設定', 'SecurityError')
      }
    }
    Storage.prototype.getItem = function (this: Storage, key: string) {
      deny(key)
      return getItem.call(this, key)
    }
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      deny(key)
      setItem.call(this, key, value)
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const lanes = page.getByRole('region', { name: /^第 \d 軌$/ })
  const slider = page.getByRole('slider', { name: '速度' })
  await expect(lanes).toHaveCount(1)
  await expect(slider).toHaveValue('2')

  await page.getByRole('button', { name: '3 軌' }).click()
  await slider.press('ArrowRight')
  await expect(lanes).toHaveCount(3)
  await expect(slider).toHaveValue('3')
})

test('紅燈保留當前位置，綠燈從原處往前移動', async ({ page }) => {
  await page.goto('/')
  const trackWindow = page.getByRole('region', { name: '第 1 軌' }).locator('.viewport')
  const position = () => trackWindow.evaluate((lane) => lane.scrollLeft)
  await expect.poll(position).toBeGreaterThan(10)
  await page.getByRole('button', { name: /紅燈/ }).click()
  const stopped = await position()

  const later = await trackWindow.evaluate(async (lane) => {
    for (let frame = 0; frame < 8; frame++) {
      await new Promise<number>((resolve) => requestAnimationFrame(resolve))
    }
    return lane.scrollLeft
  })
  expect(stopped).toBeGreaterThan(0)
  expect(later).toBe(stopped)

  await page.getByRole('button', { name: /綠燈/ }).click()
  await expect.poll(position).toBeGreaterThan(stopped + 4)
})

test('手動黃燈持續半速，並取消等待中的自動紅燈', async ({ page }) => {
  await page.goto('/')
  const lane = page.getByRole('region', { name: '第 1 軌' }).locator('.viewport')
  const yellow = page.getByRole('button', { name: /黃燈/ })
  await expect.poll(() => lane.evaluate((element) => element.scrollLeft)).toBeGreaterThan(2)

  const fullSpeed = await travelSpeed(lane, 500)
  await page.keyboard.press('Space')
  await expect(yellow).toHaveAttribute('aria-pressed', 'true')
  await yellow.click()

  const halfSpeed = await travelSpeed(lane, 1400)
  await expect(yellow).toHaveAttribute('aria-pressed', 'true')
  expect(halfSpeed / fullSpeed).toBeGreaterThan(0.35)
  expect(halfSpeed / fullSpeed).toBeLessThan(0.65)
})

test('空白鍵先減速再自動停下，下一次直接續播', async ({ page }) => {
  await page.goto('/')
  const red = page.getByRole('button', { name: /紅燈/ })
  const yellow = page.getByRole('button', { name: /黃燈/ })
  const green = page.getByRole('button', { name: /綠燈/ })
  await green.click()

  await page.keyboard.press('Space')
  await expect(yellow).toHaveAttribute('aria-pressed', 'true')
  await expect(red).toHaveAttribute('aria-pressed', 'true')

  await page.keyboard.press('Space')
  await expect(green).toHaveAttribute('aria-pressed', 'true')
})

test('點擊星星後，空白鍵只切燈，Enter 仍能切換收藏', async ({ page }) => {
  await page.goto('/')
  const red = page.getByRole('button', { name: /紅燈/ })
  await red.click()
  const star = page.getByRole('button', { name: '收藏「萌」' })
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await expect(star).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: /綠燈/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await star.press('Enter')
  await expect(star).toHaveAttribute('aria-pressed', 'false')
})

test('速度滑桿預設第 2 級，能以方向鍵逐級調整實際速度', async ({ page }) => {
  await page.goto('/')
  const slider = page.getByRole('slider', { name: '速度' })
  const lane = page.getByRole('region', { name: '第 1 軌' }).locator('.viewport')
  await expect(slider).toHaveValue('2')
  await expect.poll(() => lane.evaluate((element) => element.scrollLeft)).toBeGreaterThan(2)
  const normal = await travelSpeed(lane, 550)
  await slider.press('Home')
  await expect(slider).toHaveValue('1')
  const slow = await travelSpeed(lane, 550)
  for (const level of [2, 3, 4, 5]) {
    await slider.press('ArrowRight')
    await expect(slider).toHaveValue(String(level))
  }
  const fast = await travelSpeed(lane, 550)
  await slider.press('End')
  await expect(slider).toHaveValue('10')
  const fastest = await travelSpeed(lane, 350)
  expect(slow).toBeGreaterThan(0)
  expect(slow).toBeLessThan(normal * 0.75)
  expect(fast).toBeGreaterThan(normal * 2)
  expect(fastest).toBeGreaterThan(fast * 1.55)
})

test('收藏跨重新整理，能雙向翻卡、只播收藏，也能取消收藏', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: '收藏', exact: true }).click()
  await expect(page.getByRole('heading', { name: '還沒有收藏' })).toBeVisible()
  await page.getByRole('link', { name: '前往字流' }).click()
  await page.getByRole('button', { name: /紅燈/ }).click()
  const star = page.getByRole('button', { name: '收藏「萌」' })
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('link', { name: '收藏', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '已收藏 1 張' })).toBeVisible()
  await page.getByRole('button', { name: '看詞猜義' }).click()
  const study = page.getByRole('region', { name: '看詞猜義' })
  await expect(study.getByRole('button', { name: '隨機一張' })).toBeDisabled()
  await expect(study.getByText('草木初生的芽。')).toHaveCount(0)
  await study.getByRole('button', { name: '顯示答案' }).click()
  await expect(study.getByText('草木初生的芽。')).toBeVisible()
  await study.getByRole('button', { name: '完成這輪' }).click()
  await expect(study.getByRole('status')).toContainText('複習完成')

  await page.getByRole('button', { name: '看義猜詞' }).click()
  const reverse = page.getByRole('region', { name: '看義猜詞' })
  await expect(reverse.getByTitle('ㄇㄥˊ')).toHaveCount(0)
  await reverse.getByRole('button', { name: '顯示答案' }).click()
  await expect(reverse.getByTitle('ㄇㄥˊ')).toBeVisible()

  await page.getByRole('button', { name: '只播放收藏' }).click()
  const lane = page.getByRole('region', { name: '第 1 軌' })
  await expect(lane.getByRole('heading')).toHaveText('萌')
  await expect(lane.getByText('字', { exact: true })).toHaveCount(0)
  const red = page.getByRole('button', { name: /紅燈/ })
  await red.click()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: /綠燈/ })).toHaveAttribute('aria-pressed', 'true')
  await red.click()
  await expect(lane.locator('kbd').first()).toHaveText('1')
  await page.keyboard.press('1')
  await expect(page.getByRole('heading', { name: '還沒有收藏' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '還沒有收藏' })).toBeVisible()
})

test('收藏複習隨機起步，可依翻卡歷史往返且仍能看完整輪', async ({ page }) => {
  await page.addInitScript(
    (words) => {
      localStorage.setItem('moedict-flow:favorites:v2', JSON.stringify(words))
    },
    deck.slice(0, 3),
  )
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/favorites')
  await page.getByRole('button', { name: '看詞猜義' }).click()
  const study = page.getByRole('region', { name: '看詞猜義' })
  const next = study.getByRole('button', { name: '下一張' })
  const previous = study.getByRole('button', { name: '前一張' })
  await expect(study.getByText('流', { exact: true })).toBeVisible()
  await expect(study.getByText('第 3 / 3 張')).toBeVisible()
  await expect(previous).toHaveCount(0)
  await next.click()
  await expect(study.getByText('萌', { exact: true })).toBeVisible()
  await study.getByRole('button', { name: '顯示答案' }).click()
  await expect(study.getByText('草木初生的芽。')).toBeVisible()
  await study.getByRole('button', { name: '隨機一張' }).click()
  await expect(study.getByText('流', { exact: true })).toBeVisible()
  await expect(study.getByText('答案', { exact: true })).toHaveCount(0)
  await expect(study.getByText('第 3 / 3 張')).toBeVisible()
  await previous.click()
  await expect(study.getByText('萌', { exact: true })).toBeVisible()
  await expect(study.getByText('答案', { exact: true })).toHaveCount(0)
  await expect(study.getByText('第 1 / 3 張')).toBeVisible()
  await previous.click()
  await expect(study.getByText('流', { exact: true })).toBeVisible()
  await expect(previous).toHaveCount(0)
  await expect(next).toBeFocused()
  await next.click()
  await expect(study.getByText('萌', { exact: true })).toBeVisible()
  await next.click()
  await expect(study.getByText('流', { exact: true })).toBeVisible()

  await next.click()
  await expect(study.getByText('萌', { exact: true })).toBeVisible()
  await next.click()
  await expect(study.getByText('字', { exact: true })).toBeVisible()
  await study.getByRole('button', { name: '完成這輪' }).click()
  await expect(study.getByRole('status')).toContainText('這一輪共看了 3 張字卡')

  await page.getByRole('button', { name: '看義猜詞' }).click()
  const reverse = page.getByRole('region', { name: '看義猜詞' })
  await expect(reverse.getByText('水的通稱。')).toBeVisible()
  await expect(reverse.getByText('第 3 / 3 張')).toBeVisible()
  await expect(reverse.getByRole('button', { name: '前一張' })).toHaveCount(0)
  await reverse.getByRole('button', { name: '顯示答案' }).click()
  await expect(reverse.getByText('流', { exact: true })).toBeVisible()
  await reverse.getByRole('button', { name: '隨機一張' }).click()
  await expect(reverse.getByText('文字，記錄語言的符號。')).toBeVisible()
  await expect(reverse.getByText('第 2 / 3 張')).toBeVisible()
  await expect(reverse.getByText('答案', { exact: true })).toHaveCount(0)
  await reverse.getByRole('button', { name: '前一張' }).click()
  await expect(reverse.getByText('水的通稱。')).toBeVisible()
})

test('收藏翻卡顯示完整釋義，列表和車流仍只顯示三行', async ({ page }) => {
  const definition = '做得過頭，和做得不夠一樣，都不恰當。'.repeat(18)
  await page.addInitScript(
    (word) => {
      localStorage.setItem('moedict-flow:favorites:v2', JSON.stringify([word]))
    },
    { title: '過猶不及', bopomofo: '', definition },
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/favorites')

  async function clueHeights(clue: Locator) {
    await expect(clue).toBeVisible()
    return clue.evaluate((element) => ({
      visibleHeight: element.clientHeight,
      fullHeight: element.scrollHeight,
      lineHeight: parseFloat(getComputedStyle(element).lineHeight),
    }))
  }

  async function expectExcerpt(clue: Locator) {
    const { visibleHeight, fullHeight, lineHeight } = await clueHeights(clue)
    expect(fullHeight).toBeGreaterThan(visibleHeight)
    expect(Math.abs(visibleHeight - 3 * lineHeight)).toBeLessThan(1)
  }

  async function expectFullDefinition(clue: Locator) {
    const { visibleHeight, fullHeight, lineHeight } = await clueHeights(clue)
    expect(visibleHeight).toBeGreaterThan(3 * lineHeight)
    expect(visibleHeight).toBe(fullHeight)
  }

  await expectExcerpt(page.getByRole('article').getByText(definition, { exact: true }))
  await page.getByRole('button', { name: '看詞猜義' }).click()
  await page.getByRole('button', { name: '顯示答案' }).click()
  await expectFullDefinition(page.getByText(definition, { exact: true }))
  await page.getByRole('button', { name: '看義猜詞' }).click()
  await expectFullDefinition(page.getByText(definition, { exact: true }))
  await page.getByRole('button', { name: '只播放收藏' }).click()
  const lane = page.getByRole('region', { name: '第 1 軌' })
  const clue = lane.getByRole('article').getByText(definition, { exact: true })
  await expectExcerpt(clue)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expectExcerpt(clue)
})

test('320px 手機可使用四軌與三頁導覽，不撐寬畫面', async ({ browser, browserName, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 320, height: 740 },
    hasTouch: true,
    isMobile: browserName !== 'firefox',
    deviceScaleFactor: devices['Pixel 5'].deviceScaleFactor,
    reducedMotion: 'reduce',
  })
  try {
    await mockDictionary(context)
    const page = await context.newPage()
    const width = () => page.evaluate(() => document.documentElement.scrollWidth)
    await page.goto('/')
    const red = page.getByRole('button', { name: /紅燈/ })
    const yellow = page.getByRole('button', { name: /黃燈/ })
    await expect(red).toHaveAttribute('aria-pressed', 'true')
    await yellow.tap()
    await expect(yellow).toHaveAttribute('aria-pressed', 'true')
    await red.tap()
    await page.getByRole('button', { name: '4 軌' }).tap()
    const lastLane = page.getByRole('region', { name: '第 4 軌' })
    await expect(lastLane).toBeInViewport({ ratio: 1 })
    await expect(lastLane.locator('kbd').first()).toHaveText('z')
    expect(await width()).toBe(320)
    await page.getByRole('button', { name: '收藏「萌」' }).tap()
    await page.getByRole('link', { name: '收藏', exact: true }).tap()
    await expect(page.getByRole('heading', { name: '已收藏 1 張' })).toBeVisible()
    expect(await width()).toBe(320)
    await page.getByRole('link', { name: '關於', exact: true }).tap()
    await expect(page.getByRole('link', { name: '前往 GitHub ↗', exact: true })).toHaveAttribute(
      'href',
      'https://github.com/g0v/moedict-flow',
    )
    const feedback = page.locator('section').filter({
      has: page.getByRole('heading', { name: '錯誤回報與功能許願' }),
    })
    await expect(feedback.getByRole('link', { name: /GitHub Issues/ })).toHaveAttribute(
      'href',
      'https://github.com/g0v/moedict-flow/issues',
    )
    expect(await width()).toBe(320)
    await feedback.evaluate((card) => card.scrollIntoView({ block: 'center' }))
    await expect(feedback).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(feedback).toBeInViewport({ ratio: 1 })
  } finally {
    await context.close()
  }
})

test('注音在各字右方直排，輕聲點在上方而三聲在右側', async ({ context, page }) => {
  await mockDictionary(context, ['萌', '大好嗎'], { 大好嗎: 'ㄉㄚˋ ㄏㄠˇ ˙ㄇㄚ' })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '萌' }).getByTitle('ㄇㄥˊ')).toBeVisible()
  await page.getByRole('button', { name: '詞', exact: true }).click()
  const heading = page.getByRole('heading', { name: '大好嗎' })
  await expect(heading.getByTitle('ㄇㄚ˙')).toBeVisible()
  const geometry = await heading.evaluate((node) => {
    const bounds = (scope: Element, selector: string) => {
      const element = scope.querySelector(selector)
      if (!element) throw new Error(`找不到 ${selector}`)
      return element.getBoundingClientRect()
    }
    return Array.from(node.querySelectorAll('.segment')).map((segment) => {
      const base = bounds(segment, '.letter')
      const first = bounds(segment, '.symbol:first-of-type, .neutral + .symbol')
      const last = bounds(segment, '.symbol:last-of-type')
      const tone = segment.querySelector('.neutral, .tone')
      const mark = tone?.getBoundingClientRect()
      return {
        rightOfLetter: first.left >= base.right,
        vertical: last.top >= first.bottom && last.left === first.left,
        toneAligned:
          mark !== undefined &&
          (tone?.matches('.neutral')
            ? mark.bottom <= first.top && mark.left >= first.left && mark.right <= first.right
            : mark.left >= last.right && mark.bottom < last.bottom),
      }
    })
  })
  expect(geometry).toEqual(
    Array.from({ length: 3 }, () => ({
      rightOfLetter: true,
      vertical: true,
      toneAligned: true,
    })),
  )
})

test('詞卡左欄由右向左直書、右欄顯示釋義，單字維持原版面', async ({ context, page }) => {
  const short = '一點點'
  const four = '章決句斷'
  const long = '肘頭霍散腦'
  await mockDictionary(context, ['萌', short, four, long], {
    章決句斷: 'ㄓㄤ ㄐㄩㄝˊ ㄐㄩˋ ㄉㄨㄢˋ',
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const star = (title: string) => page.getByRole('button', { name: `收藏「${title}」` })
  await expect(star('萌')).toHaveCSS('position', 'static')
  await page.getByRole('button', { name: '詞', exact: true }).click()

  const geometry = (title: string) =>
    star(title).evaluate((button) => {
      const card = button.closest('article')
      const heading = card?.querySelector('h3')
      const definition = card?.querySelector('p')
      if (!card || !heading || !definition) throw new Error('找不到詞卡')
      const outer = card.getBoundingClientRect()
      const icon = button.getBoundingClientRect()
      const title = heading.getBoundingClientRect()
      const meaning = definition.getBoundingClientRect()
      const segments = Array.from(heading.querySelectorAll('.segment'))
      const [first, second, third, fourth] = segments.map((segment) =>
        segment.querySelector('.letter')?.getBoundingClientRect(),
      )
      const scale = parseFloat(getComputedStyle(heading).fontSize)
      return {
        top: icon.top - outer.top,
        right: outer.right - icon.right,
        titleGap: icon.left - title.right,
        definitionGap: meaning.left - title.right,
        titleFraction: title.width / (title.width + meaning.width),
        fitsTitle: segments.every((segment) => {
          const { left, right } = segment.getBoundingClientRect()
          return left >= title.left - 1 && right <= title.right + 1
        }),
        readsVertically: Boolean(
          first &&
          second &&
          third &&
          fourth &&
          Math.abs(second.left - first.left) < 1 &&
          second.top >= first.bottom &&
          third.right <= first.left &&
          third.top < second.top &&
          Math.abs(fourth.left - third.left) < 1 &&
          fourth.top >= third.bottom,
        ),
        columnIndent: first && third ? (third.top - first.top) / scale : null,
        scale,
        overflow: card.scrollWidth - card.clientWidth,
      }
    })
  for (const [count, width, height] of [
    [1, 1440, 900],
    [3, 320, 740],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: `${count} 軌` }).click()
    await expect(star(long)).toHaveCSS('position', 'absolute')
    const shortCard = await geometry(short)
    const longCard = await geometry(long)
    await expect(page.getByRole('heading', { name: four }).getByTitle('ㄓㄤ')).toBeVisible()
    const fourCard = await geometry(four)
    expect(fourCard.readsVertically).toBe(true)
    expect(fourCard.columnIndent).toBeCloseTo(0.5, 2)
    expect(fourCard.fitsTitle).toBe(true)
    expect(shortCard.titleFraction).toBeCloseTo(0.4, 2)
    expect(fourCard.titleFraction).toBeCloseTo(0.6, 2)
    expect(longCard.titleFraction).toBeCloseTo(0.6, 2)
    expect(fourCard.definitionGap).toBeGreaterThan(0)
    expect(fourCard.overflow).toBe(0)
    expect(longCard.scale).toBeLessThan(shortCard.scale)
    expect(longCard.scale).toBeGreaterThan(shortCard.scale * 0.75)
    expect(longCard.top).toBeGreaterThan(0)
    expect(longCard.right).toBeGreaterThan(0)
    expect(longCard.titleGap).toBeGreaterThan(0)
    expect(longCard.overflow).toBe(0)
  }
})

test('只預載鄰近字卡，並可收藏舊版沒有的詞', async ({ page }) => {
  const requested: string[] = []
  page.on('request', (request) => {
    if (request.url().startsWith('https://www.moedict.tw/api/a/')) requested.push(request.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: /紅燈/ }).click()
  const lane = page.getByRole('region', { name: '第 1 軌' })
  await expect(lane.getByText('草木初生的芽。')).toBeVisible()
  expect(requested).not.toContain(`https://www.moedict.tw/api/a/${encodeURIComponent('潮')}.json`)
  expect(requested).not.toContain(`https://www.moedict.tw/api/a/${encodeURIComponent('字卡')}.json`)
  await page.getByRole('button', { name: '詞', exact: true }).click()
  await expect(lane.getByRole('heading')).toHaveText(['字卡', '氣象', '越來越快'])
  await lane.getByRole('button', { name: '收藏「字卡」' }).click()
  await page.goto('/favorites')
  await expect(page.getByText('字卡的釋義。')).toBeVisible()
})

test('重開頁面保留字詞各自進度，走完全輪才開始下一輪', async ({ context, page }) => {
  await mockDictionary(context, ['𠮷', '萌', '風', '萌', '字卡', '氣象', '氣象'])
  await page.goto('/')
  const lane = page.getByRole('region', { name: '第 1 軌' })
  await expect(lane.getByRole('heading')).toHaveText(['𠮷', '萌', '風'])
  await page.getByRole('slider', { name: '速度' }).press('End')
  await expect(page.getByText(/第 1 輪 · 1 \/ 3/)).toBeVisible()
  await page.getByRole('button', { name: /紅燈/ }).click()
  await page.getByRole('button', { name: '詞', exact: true }).click()
  await expect(page.getByText(/第 1 輪 · 0 \/ 2/)).toBeVisible()
  await page.close()

  const reopened = await context.newPage()
  await reopened.emulateMedia({ reducedMotion: 'reduce' })
  await reopened.goto('/')
  await expect(reopened.getByRole('button', { name: '詞', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(reopened.getByText(/第 1 輪 · 0 \/ 2/)).toBeVisible()
  await reopened.getByRole('button', { name: '字', exact: true }).click()
  await expect(reopened.getByText(/第 1 輪 · 1 \/ 3/)).toBeVisible()
  await expect(reopened.getByRole('region', { name: '第 1 軌' }).getByRole('heading')).toHaveText([
    '萌',
    '風',
  ])
  await reopened.getByRole('slider', { name: '速度' }).press('End')
  await reopened.getByRole('button', { name: /綠燈/ }).click()
  await expect(reopened.getByText(/第 2 輪 · 0 \/ 3/)).toBeVisible()
})

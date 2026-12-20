import { expect, test } from '@playwright/test'
import { mockDictionary } from './dictionary-fixture'

const fullIndex = 'https://www.moedict.tw/a/index.json'

test('直接重開首頁會延續簡易版的勾選和取消勾選', async ({ context, page }) => {
  await mockDictionary(context)
  await context.route('**/simple-index.json', (route) => route.fulfill({ json: ['你'] }))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  const simpleCard = page.getByRole('heading', { name: '你', exact: true })
  const fullCard = page.getByRole('heading', { name: '萌', exact: true })
  await page.goto('/')
  await expect(fullCard).toBeVisible()
  await simple.click()
  await expect(simpleCard).toBeVisible()

  await page.goto('/')
  await expect(simple).toBeChecked()
  await expect(simpleCard).toBeVisible()
  await simple.press('Enter')
  await expect(fullCard).toBeVisible()

  await page.goto('/')
  await expect(simple).not.toBeChecked()
  await expect(fullCard).toBeVisible()
})

test('完整版本網址優先於已儲存的簡易版，但不改寫偏好', async ({ context, page }) => {
  await mockDictionary(context)
  await context.route('**/simple-index.json', (route) => route.fulfill({ json: ['你'] }))
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  await page.goto('/?mode=characters&signal=red')
  await simple.click()
  await expect(page.getByRole('heading', { name: '你', exact: true })).toBeVisible()

  await page.goto('/?mode=characters&signal=red&simple=0')
  await expect(simple).not.toBeChecked()
  await expect(page.getByRole('heading', { name: '萌', exact: true })).toBeVisible()

  await page.goto('/')
  await expect(simple).toBeChecked()
})

test('簡易版核取方塊聚焦時，空白鍵只切換車流燈號', async ({ context, page }) => {
  await mockDictionary(context)
  await page.goto('/?mode=characters&signal=red')
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  const green = page.getByRole('button', { name: /綠燈/ })
  await expect(simple).not.toBeChecked()

  await simple.press('Space')
  await expect(simple).not.toBeChecked()
  await expect(green).toHaveAttribute('aria-pressed', 'true')
})

test('兩個切換方向都請求索引並重新洗牌，不沿用上一版的牌序', async ({ context, page }) => {
  await mockDictionary(context)
  let fullRequests = 0
  let simpleRequests = 0
  await context.route(fullIndex, (route) => {
    fullRequests += 1
    return route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: fullRequests === 1 ? ['甲', '乙', '丙'] : ['甲', '乙', '丁'],
    })
  })
  await context.route('**/simple-index.json', (route) => {
    simpleRequests += 1
    return route.fulfill({ json: ['你_1', '我_1', '他_2', '學校_3', '老師_'] })
  })
  await page.goto('/?mode=characters&signal=red')
  const cards = page.getByRole('region', { name: '第 1 軌' }).getByRole('heading')
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  await expect(cards).toHaveText(['甲', '乙', '丙'])
  await expect(simple).not.toBeChecked()

  await page.evaluate(() => {
    Math.random = () => 0
  })
  await simple.press('Enter')
  await expect(simple).toBeChecked()
  await expect(page.getByRole('button', { name: /紅燈/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(cards).toHaveText(['我', '他', '你'])
  await expect(page.getByText('第 1 輪 · 0 / 3 已探索')).toBeVisible()

  await page.getByRole('button', { name: '詞', exact: true }).click()
  await expect(cards).toHaveText(['老師', '學校'])
  await page.getByRole('button', { name: '字', exact: true }).click()
  await expect(cards).toHaveText(['我', '他', '你'])
  expect(simpleRequests).toBe(1)

  await simple.click()
  await expect(simple).not.toBeChecked()
  await expect(cards).toHaveText(['乙', '丁', '甲'])
  await expect.poll(() => new URL(page.url()).searchParams.get('simple')).toBe('0')
  expect(fullRequests).toBe(2)
})

test('分享簡易版年級可在新瀏覽器直接載入對應字詞索引', async ({
  browser,
  baseURL,
  context,
  page,
}) => {
  await mockDictionary(context)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: ({ url }: { url: string }) => {
        sessionStorage.setItem('test-shared-url', url)
        return Promise.resolve()
      },
    })
  })
  await page.goto('/?mode=terms&signal=red&lanes=2')
  await page.getByRole('checkbox', { name: '簡易版' }).click()
  const grade = page.getByRole('combobox', { name: '簡易版年級' })
  await expect(grade).toHaveValue('0')
  await expect(page.getByText('第 1 輪 · 0 / 5,000 已探索')).toBeVisible()
  await grade.selectOption({ label: '一年級' })
  await expect(page.getByText('第 1 輪 · 0 / 180 已探索')).toBeVisible()
  await page.getByRole('button', { name: '分享目前頁面' }).click()
  const sharedUrl = await page.evaluate(() => sessionStorage.getItem('test-shared-url') ?? '')
  expect(sharedUrl).toMatch(/^https?:\/\//)
  expect(Object.fromEntries(new URL(sharedUrl).searchParams)).toEqual({
    mode: 'terms',
    lanes: '2',
    speed: '2',
    signal: 'red',
    simple: '1',
    grade: '1',
  })

  const receiver = await browser.newContext({ baseURL })
  try {
    await mockDictionary(receiver)
    let fullRequests = 0
    await receiver.route(fullIndex, (route) => {
      fullRequests += 1
      return route.fulfill({ status: 503 })
    })
    const fresh = await receiver.newPage()
    await fresh.goto(sharedUrl)
    await expect(fresh.getByRole('checkbox', { name: '簡易版' })).toBeChecked()
    await expect(fresh.getByRole('combobox', { name: '簡易版年級' })).toHaveValue('1')
    await expect(fresh.getByText('第 1 輪 · 0 / 180 已探索')).toBeVisible()
    await fresh.getByRole('button', { name: '字', exact: true }).click()
    await expect(fresh.getByText('第 1 輪 · 0 / 243 已探索')).toBeVisible()
    expect(fullRequests).toBe(0)
  } finally {
    await receiver.close()
  }
})

test('重開首頁沿用年級偏好，網址指定全年級時不覆寫偏好或年級牌序', async ({ context, page }) => {
  await mockDictionary(context)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const grade = page.getByRole('combobox', { name: '簡易版年級' })
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  await expect(grade).toHaveCount(0)
  await simple.check()
  await expect(grade.getByRole('option')).toHaveText([
    '全年級',
    '一年級',
    '二年級',
    '三年級',
    '四年級',
    '五年級',
    '六年級',
  ])
  await grade.selectOption({ label: '二年級' })
  await expect(page.getByText('第 1 輪 · 0 / 497 已探索')).toBeVisible()
  await expect(page).toHaveURL(/[?&]grade=2(?:&|$)/)

  await page.goto('/?simple=1&grade=all')
  await expect(grade).toHaveValue('0')
  await expect(page.getByText('第 1 輪 · 0 / 2,000 已探索')).toBeVisible()

  await page.goto('/')
  await expect(grade).toHaveValue('2')
  await expect(page.getByText('第 1 輪 · 0 / 497 已探索')).toBeVisible()
  await expect(page).toHaveURL(/[?&]grade=2(?:&|$)/)
  await simple.uncheck()
  await expect(grade).toHaveCount(0)
  await expect(page).toHaveURL(/[?&]simple=0(?:&|$)/)
  await expect(page).not.toHaveURL(/[?&]grade=/)
})

test('手機只在勾選簡易版時將標題的位置換成年級選單', async ({ context, page }) => {
  await mockDictionary(context)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?mode=characters&signal=red')
  const title = page.getByRole('heading', { name: '字卡車流', level: 1 })
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  const grade = page.getByRole('combobox', { name: '簡易版年級' })
  const titleBefore = await title.boundingBox()
  expect(titleBefore?.width).toBeGreaterThan(50)

  await simple.check()
  await expect(grade).toBeVisible()
  const selector = await grade.boundingBox()
  const checkbox = await simple.boundingBox()
  expect(selector?.x).toBe(titleBefore?.x)
  expect(selector?.x).toBeLessThan(checkbox?.x ?? 0)
  expect((await title.boundingBox())?.width).toBeLessThan(2)

  await simple.uncheck()
  await expect(grade).toHaveCount(0)
  expect((await title.boundingBox())?.width).toBe(titleBefore?.width)
})

test('簡易版索引載入失敗時可重試，不顯示完整版本的字卡', async ({ context, page }) => {
  await mockDictionary(context)
  let requests = 0
  await context.route('**/simple-index.json', (route) => {
    requests += 1
    return requests === 1
      ? route.fulfill({ status: 503 })
      : route.fulfill({ json: ['你', '我', '他'] })
  })
  await page.goto('/?mode=characters&signal=red')
  await expect(page.getByRole('heading', { name: '萌' })).toBeVisible()
  const simple = page.getByRole('checkbox', { name: '簡易版' })
  await simple.click()
  await expect(page.getByText(/目前無法載入萌典索引/)).toBeVisible()
  await expect(simple).toBeChecked()
  await expect(page.getByRole('heading', { name: '萌' })).toHaveCount(0)
  await page.getByRole('button', { name: '重新載入' }).click()
  await expect(page.getByRole('heading', { name: '你' })).toBeVisible()
})

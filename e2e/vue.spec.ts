import { devices, expect, test } from '@playwright/test'

test('首頁預設一軌，可切到五軌再切回', async ({ page }) => {
  await page.goto('/')
  const lanes = page.getByRole('region', { name: /^第 \d 軌$/ })
  await expect(lanes).toHaveCount(1)

  await page.getByRole('button', { name: '5 軌' }).click()
  await expect(lanes).toHaveCount(5)
  await expect(
    page.getByRole('region', { name: '第 5 軌' }).getByRole('heading', { name: '風' }),
  ).toBeVisible()

  await page.getByRole('button', { name: '1 軌' }).click()
  await expect(lanes).toHaveCount(1)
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
  await expect(study.getByText('草木初生的芽。')).toHaveCount(0)
  await study.getByRole('button', { name: '顯示答案' }).click()
  await expect(study.getByText('草木初生的芽。')).toBeVisible()
  await study.getByRole('button', { name: '完成這輪' }).click()
  await expect(study.getByRole('status')).toContainText('複習完成')

  await page.getByRole('button', { name: '看義猜詞' }).click()
  const reverse = page.getByRole('region', { name: '看義猜詞' })
  await expect(reverse.getByText('ㄇㄥˊ')).toHaveCount(0)
  await reverse.getByRole('button', { name: '顯示答案' }).click()
  await expect(reverse.getByText('ㄇㄥˊ')).toBeVisible()

  await page.getByRole('button', { name: '只播放收藏' }).click()
  const lane = page.getByRole('region', { name: '第 1 軌' })
  await expect(lane.getByRole('heading')).toHaveText('萌')
  await expect(lane.getByText('字', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: /紅燈/ }).click()
  await star.click()
  await expect(page.getByRole('heading', { name: '還沒有收藏' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '還沒有收藏' })).toBeVisible()
})

test('320px 手機可使用五軌與三頁導覽，不撐寬畫面', async ({ browser, browserName, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 320, height: 740 },
    hasTouch: true,
    isMobile: browserName !== 'firefox',
    deviceScaleFactor: devices['Pixel 5'].deviceScaleFactor,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    const width = () => page.evaluate(() => document.documentElement.scrollWidth)
    await page.goto('/')
    await expect(page.getByRole('button', { name: /紅燈/ })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: '5 軌' }).tap()
    await expect(page.getByRole('region', { name: '第 5 軌' })).toBeVisible()
    expect(await width()).toBe(320)
    await page.getByRole('button', { name: '收藏「萌」' }).tap()
    await page.getByRole('link', { name: '收藏', exact: true }).tap()
    await expect(page.getByRole('heading', { name: '已收藏 1 張' })).toBeVisible()
    expect(await width()).toBe(320)
    await page.getByRole('link', { name: '關於', exact: true }).tap()
    await expect(page.getByRole('link', { name: /前往 GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/g0v/moedict-flow',
    )
    expect(await width()).toBe(320)
  } finally {
    await context.close()
  }
})

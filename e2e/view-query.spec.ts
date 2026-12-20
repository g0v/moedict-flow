import { expect, test, type Page } from '@playwright/test'
import { deck } from '../src/deck'
import { mockDictionary } from './dictionary-fixture'

test.beforeEach(async ({ context }) => {
  await mockDictionary(context)
})

function query(page: Page) {
  return Object.fromEntries(new URL(page.url()).searchParams)
}

test('首頁從網址開啟指定字流，調整選項後可重新載入', async ({ page }) => {
  await page.goto('/?mode=terms&lanes=3&speed=6&signal=red&from=example')
  await expect(page.getByRole('button', { name: '詞', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('heading', { name: '字卡', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: /^第 \d 軌$/ })).toHaveCount(3)
  const slider = page.getByRole('slider', { name: '速度' })
  await expect(slider).toHaveValue('6')
  const red = page.getByRole('button', { name: /紅燈/ })
  await expect(red).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: '字', exact: true }).click()
  await page.getByRole('button', { name: '2 軌' }).click()
  await slider.press('Home')
  await page.getByRole('button', { name: /黃燈/ }).click()
  await expect
    .poll(() => query(page))
    .toEqual({
      mode: 'characters',
      lanes: '2',
      speed: '1',
      signal: 'yellow',
      from: 'example',
      simple: '0',
    })

  await page.reload()
  await expect(page.getByRole('heading', { name: '萌' })).toBeVisible()
  await expect(page.getByRole('button', { name: '2 軌' })).toHaveAttribute('aria-pressed', 'true')
  await expect(slider).toHaveValue('1')
  await expect(page.getByRole('button', { name: /黃燈/ })).toHaveAttribute('aria-pressed', 'true')
})

test('無效或重複的首頁參數回到可用設定', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?mode=missing&lanes=2&lanes=3&speed=11&signal=bad')
  await expect(page.getByRole('heading', { name: '萌' })).toBeVisible()
  await expect
    .poll(() => query(page))
    .toEqual({
      mode: 'characters',
      lanes: '1',
      speed: '2',
      signal: 'red',
      simple: '0',
    })
})

test('收藏網址可直接進入複習或指定車流，回上一頁仍保留選項', async ({ page }) => {
  await page.addInitScript(
    (words) => {
      localStorage.setItem('moedict-flow:favorites:v2', JSON.stringify(words))
    },
    deck.slice(0, 3),
  )
  await page.goto('/favorites?mode=definition')
  await expect(page.getByRole('region', { name: '看義猜詞' })).toBeVisible()
  await page.getByRole('button', { name: '看詞猜義' }).click()
  await expect.poll(() => query(page)).toEqual({ mode: 'word' })

  await page.goto('/favorites?mode=flow&lanes=3&speed=5&signal=red')
  const slider = page.getByRole('slider', { name: '速度' })
  await expect(page.getByRole('region', { name: /^第 \d 軌$/ })).toHaveCount(3)
  await expect(slider).toHaveValue('5')
  await page.getByRole('link', { name: '關於', exact: true }).click()
  await expect(page.getByRole('heading', { name: '關於萌典字流' })).toBeVisible()
  await page.goBack()
  await expect(slider).toHaveValue('5')
  await expect(page.getByRole('button', { name: /紅燈/ })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: '收藏列表' }).click()
  await expect.poll(() => query(page)).toEqual({ mode: 'list' })
  await expect(page.getByRole('heading', { name: '已收藏 3 張' })).toBeVisible()
})

test('桌面分享會傳送更新過的網址，按空白鍵不會切燈', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: ({ url }: { url: string }) => {
        sessionStorage.setItem('test-shared-url', url)
        return Promise.resolve()
      },
    })
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/?mode=terms&lanes=2&speed=4&signal=red')
  await page.getByRole('slider', { name: '速度' }).press('ArrowRight')
  await expect.poll(() => query(page)).toMatchObject({ speed: '5' })

  const share = page.getByRole('button', { name: '分享目前頁面' })
  await expect(share.getByText('分享', { exact: true })).toBeVisible()
  await expect(share.locator('svg')).toBeVisible()
  await share.press('Space')
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('test-shared-url')))
    .toMatch(/\/\?mode=terms&lanes=2&speed=5&signal=red&simple=0$/)
  await expect(page.getByRole('button', { name: /紅燈/ })).toHaveAttribute('aria-pressed', 'true')
})

test('320px 分享只顯示圖示，可複製網址或手動選取', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText(url: string) {
          if (sessionStorage.getItem('test-copied-url')) {
            return Promise.reject(new DOMException('Clipboard denied', 'NotAllowedError'))
          }
          sessionStorage.setItem('test-copied-url', url)
          return Promise.resolve()
        },
      },
    })
  })
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/favorites?mode=word')
  const share = page.getByRole('button', { name: '分享目前頁面' })
  await expect(share.getByText('分享', { exact: true })).toBeHidden()
  await expect(share.locator('svg')).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const header = page.getByRole('banner')
  const sameRow = await header.evaluate((element) => {
    const brand = element.querySelector('.brand')?.getBoundingClientRect()
    const nav = element.querySelector('nav')?.getBoundingClientRect()
    return brand && nav && Math.abs(brand.top + brand.height / 2 - nav.top - nav.height / 2) < 1
  })
  expect(sameRow).toBe(true)

  await share.click()
  await expect(header.getByRole('status')).toHaveText('已複製分享連結')
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('test-copied-url')))
    .toMatch(/\/favorites\?mode=word$/)

  await share.click()
  const manual = header.getByRole('textbox', { name: '目前頁面的分享連結' })
  await expect(manual).toHaveValue(/\/favorites\?mode=word$/)
  await expect(manual).toBeFocused()
  await manual.press('Escape')
  await expect(manual).toHaveCount(0)
  await expect(share).toBeFocused()
})

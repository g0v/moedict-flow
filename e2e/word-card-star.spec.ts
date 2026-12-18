import { expect, test } from '@playwright/test'
import { mockDictionary } from './dictionary-fixture'

test.use({ reducedMotion: 'reduce' })

for (const [orientation, lanes, width, height] of [
  ['直向', 1, 820, 1180],
  ['橫向', 4, 1180, 820],
] as const) {
  test(`iPad ${orientation} ${lanes} 軌：詞卡星號位於整張卡片右上角`, async ({ context, page }) => {
    await mockDictionary(context, ['字卡'])
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.getByRole('button', { name: '詞', exact: true }).click()
    await page.getByRole('button', { name: `${lanes} 軌` }).click()

    const star = page
      .getByRole('region', { name: '第 1 軌' })
      .getByRole('button', { name: '收藏「字卡」' })
    await expect(star).toBeEnabled()
    const { top, right } = await star.evaluate((button) => {
      const card = button.closest('article')
      const heading = card?.querySelector('h3')
      if (!card || !heading) throw new Error('找不到詞卡或詞目')

      // Reproduce the layout containment that older WebKit applied to size query containers.
      for (let node = heading.parentElement; node && node !== card; node = node.parentElement) {
        if (getComputedStyle(node).containerType === 'inline-size') node.style.contain = 'layout'
      }

      const outer = card.getBoundingClientRect()
      const icon = button.getBoundingClientRect()
      return { top: icon.top - outer.top, right: outer.right - icon.right }
    })

    expect(top).toBeGreaterThan(0)
    expect(top).toBeLessThan(16)
    expect(right, '星號應靠整張詞卡的右邊，而不是詞目欄的右邊').toBeGreaterThan(0)
    expect(right).toBeLessThan(16)
  })
}

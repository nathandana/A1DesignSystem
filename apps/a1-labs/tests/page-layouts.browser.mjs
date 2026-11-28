import test from 'node:test'
import { chromium, expect } from '@playwright/test'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'

test('template navigation stays inside the device preview with article and card content', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    await page.goto(`${origin}/experiments/page-layouts`)
    const preview = page.frameLocator('iframe')
    for (const name of ['Single column', 'Two columns', 'Three columns', 'Left sidebar', 'Right sidebar']) {
      await page.getByRole('radio', { name, exact: true }).check({ force: true })
      await expect(preview.locator('.a1-top-header')).toHaveCount(1)
      await expect(preview.getByRole('banner')).toHaveCount(1)
      await expect(preview.getByRole('contentinfo')).toHaveCount(1)
      await preview.getByRole('link', { name: 'Column 1', exact: true }).focus()
      await page.keyboard.press('Enter')
      await expect(preview.locator('#column-1')).toBeFocused()
      await preview.getByRole('link', { name: 'Back to top' }).click()
      await expect(preview.locator('#page-title')).toBeFocused()
      await expect(preview.locator('.a1-top-header')).toHaveCount(1)
    }
    await page.getByRole('radio', { name: 'Phone', exact: true }).click()
    await preview.getByRole('button', { name: 'Open navigation menu', exact: true }).click()
    const mobileLink = preview.getByRole('link', { name: 'Column 1', exact: true })
    await expect(mobileLink).toBeVisible()
    await mobileLink.focus()
    await page.keyboard.press('Escape')
    await expect(preview.getByRole('button', { name: 'Open navigation menu', exact: true })).toBeFocused()
    await preview.getByRole('button', { name: 'Open navigation menu', exact: true }).click()
    await mobileLink.click()
    await expect(preview.getByRole('button', { name: 'Close navigation', exact: true })).toBeHidden()
    await expect(preview.locator('#column-1')).toBeFocused()
  } finally {
    await browser.close()
  }
})

test('section controls and independent column content survive layout and mobile panel changes', async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  try {
    const page = await context.newPage({ viewport: { width: 1440, height: 1000 } })
    await page.goto(`${origin}/experiments/page-layouts`)
    const preview = page.frameLocator('iframe')
    const column = number => preview.locator(`[data-template-column="${number}"]`)
    await expect(column(1).locator('blockquote')).toHaveCount(1)
    await expect(column(1).locator('img')).toHaveCount(2)
    await expect.poll(() => column(1).locator('img').evaluateAll(images => images.every(img => img.complete && img.naturalWidth > 0))).toBe(true)
    await page.getByRole('radio', { name: 'Three columns', exact: true }).check({ force: true })
    await page.getByLabel('Column 1 content', { exact: true }).selectOption('cards')
    await page.getByLabel('Column 2 content', { exact: true }).selectOption('article')
    await page.getByLabel('Column 3 content', { exact: true }).selectOption('article')
    await expect(column(1).locator('.a1-card')).toHaveCount(3)
    await expect(column(2).locator('blockquote')).toHaveCount(1)
    await expect(column(3).locator('blockquote')).toHaveCount(1)
    const grid = preview.locator('[data-page-template-section] .a1-grid').first()
    const section = preview.locator('[data-page-template-section]')
    const sectionSpacing = () => grid.evaluate(node => parseFloat(getComputedStyle(node).marginBlockStart))
    const childSpacing = () => grid.evaluate(gridNode => [gridNode, ...gridNode.querySelectorAll('*')].map(node => {
      const style = getComputedStyle(node)
      return [style.rowGap, style.columnGap]
    }))
    const originalChildSpacing = await childSpacing()
    await page.getByRole('slider', { name: 'Gap', exact: true }).press('Home')
    await expect(section).not.toHaveClass(/a1-section--gap-/)
    expect(await childSpacing()).toEqual(originalChildSpacing)
    await page.getByRole('slider', { name: 'Gap', exact: true }).press('ArrowRight')
    const smallGap = await sectionSpacing()
    await page.getByRole('slider', { name: 'Gap', exact: true }).press('End')
    await expect.poll(sectionSpacing).toBeGreaterThan(smallGap)
    expect(await childSpacing()).toEqual(originalChildSpacing)
    await page.getByRole('slider', { name: 'Content width', exact: true }).press('Home')
    await page.getByRole('slider', { name: 'Content width', exact: true }).press('ArrowRight')
    await page.getByRole('slider', { name: 'Content width', exact: true }).press('ArrowRight')
    const narrowWidth = (await grid.boundingBox()).width
    await page.getByRole('slider', { name: 'Content width', exact: true }).press('Home')
    await expect.poll(async () => (await grid.boundingBox()).width).toBeGreaterThan(narrowWidth)
    await page.getByRole('radio', { name: 'Single column', exact: true }).check({ force: true })
    await expect(preview.locator('[data-template-column]')).toHaveCount(1)
    await expect(column(1).locator('.a1-card')).toHaveCount(3)
    await page.getByRole('radio', { name: 'Three columns', exact: true }).check({ force: true })
    await expect(page.getByLabel('Column 3 content', { exact: true })).toHaveValue('article')
    await page.getByRole('button', { name: 'Show code', exact: true }).click()
    await page.getByRole('button', { name: 'Copy code', exact: true }).click()
    const code = await page.evaluate(() => navigator.clipboard.readText())
    await page.keyboard.press('Escape')
    expect(code).toContain('gap="xl"')
    expect(code).not.toContain('contentWidth=')
    expect(code).toContain('{/* Column 1 content */}')
    expect(code).not.toMatch(/ExampleArticle|ExampleCards|Yosemite|useState|className|import/)
    await expect(page.getByRole('link', { name: /Download .* photo/ })).toHaveCount(0)
    for (const device of ['Phone', 'Landscape phone', 'Tablet', 'Laptop', 'Desktop']) {
      await page.getByRole('radio', { name: device, exact: true }).click()
      await expect.poll(() => preview.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.documentElement.clientWidth)).toBe(true)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Resize sheet', exact: true }).click()
    await expect(page.getByRole('slider', { name: 'Gap', exact: true })).toHaveValue('5')
    await expect(page.getByRole('slider', { name: 'Content width', exact: true })).toHaveValue('0')
    await page.getByLabel('Column 2 content', { exact: true }).selectOption('cards')
    await expect(column(2).locator('.a1-card')).toHaveCount(3)
    await page.setViewportSize({ width: 1440, height: 1000 })
    await expect(page.getByLabel('Column 2 content', { exact: true })).toHaveValue('cards')
  } finally {
    await browser.close()
  }
})

test('fraction presets fill the grid and retain their responsive and copied configuration', async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  try {
    const page = await context.newPage({ viewport: { width: 1440, height: 1000 } })
    await page.goto(`${origin}/experiments/page-layouts`)
    const proportion = page.getByLabel('Column proportions', { exact: true })
    await expect(proportion).toHaveCount(0)
    const preview = page.frameLocator('iframe')
    const geometry = () => preview.locator('[data-page-template-section] .a1-grid').first().evaluate(grid => ({
      width: grid.getBoundingClientRect().width,
      gap: parseFloat(getComputedStyle(grid).columnGap),
      items: [...grid.children].map(item => {
        const rect = item.getBoundingClientRect()
        return { width: rect.width, top: rect.top, left: rect.left }
      }),
      overflow: grid.ownerDocument.body.scrollWidth > grid.ownerDocument.documentElement.clientWidth,
    }))
    for (const name of ['Two columns', 'Three columns']) {
      await page.getByRole('radio', { name, exact: true }).check({ force: true })
      const choices = await proportion.locator('option').evaluateAll(options => options.map(option => ({ value: option.value, label: option.textContent })))
      expect(choices).toHaveLength(name === 'Two columns' ? 5 : 7)
      for (const choice of choices) {
        const fractions = choice.label.split(' | ').map(value => {
          const [numerator, denominator] = value.split('/').map(Number)
          return numerator / denominator
        })
        expect(fractions.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1)
        await proportion.selectOption(choice.value)
        await expect.poll(async () => {
          const result = await geometry()
          // CSS grid spans include their internal gutters. Adding one gutter to
          // each span recovers its fraction of the common grid unit.
          return result.items.every((item, index) => Math.abs((item.width + result.gap) / (result.width + result.gap) - fractions[index]) < 0.001)
        }).toBe(true)
        const result = await geometry()
        expect(result.items.every(item => Math.abs(item.top - result.items[0].top) < 1)).toBe(true)
        expect(result.overflow).toBe(false)
      }
    }
    await proportion.selectOption('1-2-1')
    await page.getByRole('radio', { name: 'Tablet', exact: true }).click()
    await expect.poll(async () => {
      const { items } = await geometry()
      return Math.abs(items[0].width - items[1].width) < 1 && items[2].top > items[0].top
    }).toBe(true)
    await page.getByRole('radio', { name: 'Phone', exact: true }).click()
    await expect.poll(async () => {
      const { items, width } = await geometry()
      return items.every(item => Math.abs(item.width - width) < 1) && items[1].top > items[0].top && items[2].top > items[1].top
    }).toBe(true)
    await page.getByRole('radio', { name: 'Laptop', exact: true }).click()
    await page.getByRole('radio', { name: 'Left sidebar', exact: true }).check({ force: true })
    await expect(proportion).toHaveValue('1-2')
    await proportion.selectOption('1-3')
    await page.getByRole('radio', { name: 'Right sidebar', exact: true }).check({ force: true })
    await expect(proportion).toHaveValue('2-1')
    await page.getByRole('radio', { name: 'Left sidebar', exact: true }).check({ force: true })
    await expect(proportion).toHaveValue('1-3')
    await page.getByRole('radio', { name: 'Single column', exact: true }).check({ force: true })
    await expect(proportion).toHaveCount(0)
    await page.getByRole('radio', { name: 'Three columns', exact: true }).check({ force: true })
    await expect(proportion).toHaveValue('1-2-1')
    await page.getByRole('button', { name: 'Show code', exact: true }).click()
    await page.getByRole('button', { name: 'Copy code', exact: true }).click()
    const code = await page.evaluate(() => navigator.clipboard.readText())
    await page.keyboard.press('Escape')
    expect(code).toContain('columns={{ xs: 1, md: 2, lg: 4 }}')
    expect(code).toContain('span={{ xs: 1, md: 1, lg: 2 }}')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Resize sheet', exact: true }).click()
    await expect(proportion).toHaveValue('1-2-1')
    await proportion.selectOption('2-1-1')
    await page.setViewportSize({ width: 1440, height: 1000 })
    await expect(proportion).toHaveValue('2-1-1')
  } finally {
    await browser.close()
  }
})

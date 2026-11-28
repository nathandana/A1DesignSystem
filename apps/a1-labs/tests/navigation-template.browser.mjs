import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'

test('documentation navigation changes content and persists between previews', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`${origin}/experiments/template-navigation-workspace`)
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Overview')
    await expect(page.getByRole('radiogroup', { name: 'Section variation' })).toHaveCount(0)
    await frame.locator('[data-tree-id="docs-install"]').press('Enter')
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Installation')
    await expect(frame.getByText('Import the foundation styles')).toBeVisible()
    await frame.getByRole('searchbox', { name: 'Search page navigation' }).fill('accessibility')
    await frame.locator('[data-tree-id="docs-accessibility"]').click()
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Accessibility')
    await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    await expect(page.frameLocator('.a1-template-canvas__iframe').getByRole('heading', { level: 1 })).toHaveText('Accessibility')
    await page.getByRole('button', { name: 'Show page JSON' }).click()
    const json = page.locator('#template-page-json').getByRole('textbox', { name: 'A1 page JSON' })
    await expect(json).toHaveAttribute('readonly', '')
    assert.ok((await json.inputValue()).includes('NavigationTree'))
    await page.getByRole('button', { name: 'Hide page JSON' }).click()
    await page.getByRole('radio', { name: 'Device preview', exact: true }).press('Space')
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Accessibility')
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('embedded navigation supports keyboard and compact layouts', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-navigation-workspace`)
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    for (const size of ['XS', 'SM', 'MD']) {
      await page.getByRole('radio', { name: size, exact: true }).press('Space')
      const trigger = frame.getByRole('button', { name: 'Open page navigation' })
      await trigger.press('Enter')
      await expect(frame.getByRole('searchbox', { name: 'Search page navigation' })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
      await trigger.press('Enter')
      await frame.locator('[data-tree-id="docs-install"]').click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
      await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Installation')
      assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, size)
    }
    for (const size of ['LG', 'XL']) {
      await page.getByRole('radio', { name: size, exact: true }).press('Space')
      await expect(frame.getByRole('tree', { name: 'Page navigation' })).toBeVisible()
      assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, size)
    }
  } finally { await browser.close() }
})

test('documentation example remains accessible across themes', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(`${origin}/experiments/template-navigation-workspace`)
    for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
      for (const mode of ['Light', 'Dark']) {
        await page.getByRole('radio', { name: mode, exact: true }).press('Space')
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(axe.violations.filter(item => ['serious', 'critical'].includes(item.impact)), [], `${theme} ${mode}`)
      }
    }
  } finally { await browser.close() }
})

test('documentation header stays visible while its content scrolls', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-navigation-workspace`)
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    for (const size of ['XS', 'LG']) {
      await page.getByRole('radio', { name: size, exact: true }).press('Space')
      const header = frame.locator('.a1-page-layout__header')
      const before = await header.evaluate(node => node.getBoundingClientRect().top)
      await header.evaluate(node => node.ownerDocument.defaultView.scrollTo(0, 100))
      await expect.poll(() => header.evaluate(node => node.ownerDocument.defaultView.scrollY)).toBeGreaterThan(0)
      await expect.poll(() => header.evaluate(node => node.getBoundingClientRect().top)).toBeCloseTo(before, 0)
      if (size === 'LG') {
        const positions = await frame.locator('.a1-side-nav').evaluate(node => ({ nav: node.getBoundingClientRect().top, header: node.ownerDocument.querySelector('.a1-page-layout__header').getBoundingClientRect().bottom }))
        assert.ok(positions.nav >= positions.header - 1, 'navigation remains below the header')
      }
    }
  } finally { await browser.close() }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { experimentCategories, experiments, templates } from '../src/experiments.js'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'

test('each category has a parent page with its own experiments and working navigation', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(origin)
    for (const category of experimentCategories.filter(item => item.id !== 'templates')) {
      const link = page.getByRole('navigation', { name: 'Experiment categories' }).getByRole('link', { name: category.label, exact: true })
      await expect(link).toHaveAttribute('href', `/categories/${category.id}`)
    }
    await page.goto(`${origin}/templates`)
    for (const category of experimentCategories.filter(item => item.id !== 'templates')) {
      await page.goto(`${origin}/categories/${category.id}`)
      await expect(page.getByRole('heading', { level: 1, name: category.label, exact: true })).toBeVisible()
      await expect(page).toHaveTitle(`${category.label} · A1 Labs`)
      const expected = (category.id === 'templates' ? templates : experiments).filter(item => item.category === category.id).map(item => item.id).sort()
      assert.deepEqual((await page.locator('main [data-experiment]').evaluateAll(nodes => nodes.map(node => node.dataset.experiment))).sort(), expected)
      await expect(page.getByRole('tree', { name: 'Labs navigation tree' }).locator(`[data-tree-id="category-${category.id}"]`)).toHaveAttribute('href', `/categories/${category.id}`)
    }
    await page.goto(`${origin}/templates/relay`)
    const categoryLink = page.getByRole('tree', { name: 'Template navigation tree' }).getByRole('link', { name: 'Landing & discovery', exact: true })
    await categoryLink.focus()
    await categoryLink.press('Enter')
    await expect(page).toHaveURL(`${origin}/templates/category/landing`)
    await page.locator('[data-experiment="template-relay"]').click()
    await expect(page).toHaveURL(`${origin}/templates/relay`)
  } finally { await browser.close() }
})

test('category pages and differentiated templates are responsive and accessible', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(`${origin}/templates/category/landing`)
    for (const width of [390, 640, 768, 1024, 1441]) {
      await page.setViewportSize({ width, height: 900 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, `${width}px`)
    }
    await page.setViewportSize({ width: 1600, height: 1000 })
    for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
      for (const mode of ['Light', 'Dark']) {
        await page.getByRole('radio', { name: mode, exact: true }).press('Space')
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${theme} ${mode}`)
      }
    }
    await page.goto(`${origin}/experiments/template-gatherworks`)
    const frame = page.frameLocator('iframe')
    await expect(frame.locator('[data-template-slot="0"]')).toHaveClass(/a1-section--gradient-accent/)
    await expect(frame.getByRole('heading', { level: 1 })).toContainText('Ideas are better')
    for (const variation of ['Alternating surfaces', 'Borders and dividers', 'Inverse contrast']) {
      await page.getByRole('radio', { name: variation, exact: true }).press('Space')
      for (const size of ['XS', 'SM', 'MD', 'LG', 'XL']) {
        await page.getByRole('radio', { name: size, exact: true }).press('Space')
        assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, `${variation} ${size}`)
      }
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], variation)
    }
    await page.goto(`${origin}/experiments/template-motion-yard`)
    await expect(page.frameLocator('iframe').locator('[data-template-slot="0"]')).toHaveClass(/a1-section--has-bg-image/)
  } finally { await browser.close() }
})

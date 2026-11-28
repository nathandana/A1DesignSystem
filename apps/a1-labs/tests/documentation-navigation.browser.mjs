import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'
const modes = ['Page title button', 'Icon beside page title', 'Header menu icon', 'Floating round icon', 'Floating button', 'Bottom bar', 'Edge tab']

test('each trigger opens the same navigation tree and returns focus', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`${origin}/experiments/documentation-navigation`)
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    for (const mode of modes) {
      await page.getByRole('radio', { name: mode }).press('Space')
      const trigger = frame.getByRole('button', { name: 'Open page navigation' })
      await expect(trigger.locator('.a1-icon')).toHaveText('account_tree')
      await trigger.press('Enter')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      const nav = frame.getByRole('navigation', { name: 'Page navigation' })
      await expect(nav.getByRole('searchbox', { name: 'Search page navigation' })).toBeVisible()
      await expect(nav.getByRole('tree', { name: 'Page navigation' })).toBeVisible()
      const item = nav.locator('[data-tree-id="docs-install"]')
      await item.focus(); await item.press('Enter')
      await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Installation')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
      await trigger.press('Enter')
      await page.keyboard.press('Escape')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
      assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, mode)
    }
    await page.getByRole('radio', { name: 'LG', exact: true }).press('Space')
    await expect(frame.getByRole('tree', { name: 'Page navigation' })).toBeVisible()
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Installation')
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('open trees have no serious accessibility violations in supported themes', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(`${origin}/experiments/documentation-navigation`)
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
      for (const colorMode of ['Light', 'Dark']) for (const mode of modes) {
        await page.getByRole('radio', { name: colorMode, exact: true }).press('Space')
        await page.getByRole('radio', { name: mode }).press('Space')
        const trigger = frame.getByRole('button', { name: 'Open page navigation' })
        await trigger.click()
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(results.violations.filter(item => ['serious', 'critical'].includes(item.impact)), [], `${theme} ${colorMode}: ${mode}`)
        await page.keyboard.press('Escape')
      }
    }
  } finally { await browser.close() }
})

test('all triggers remain usable at small and medium preview widths', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/documentation-navigation`)
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    for (const size of ['SM', 'MD']) {
      await page.getByRole('radio', { name: size, exact: true }).press('Space')
      for (const mode of modes) {
        await page.getByRole('radio', { name: mode }).press('Space')
        const trigger = frame.getByRole('button', { name: 'Open page navigation' })
        await trigger.click()
        await expect(frame.getByRole('searchbox', { name: 'Search page navigation' })).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(trigger).toBeFocused()
        assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, `${size}: ${mode}`)
      }
    }
  } finally { await browser.close() }
})

test('title icon sits beside the page heading inside the flush title band', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/documentation-navigation`)
    await page.getByRole('radio', { name: 'Icon beside page title' }).press('Space')
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    const band = frame.locator('.a1-page-title')
    const trigger = await frame.getByRole('button', { name: 'Open page navigation' }).boundingBox()
    const heading = await frame.getByRole('heading', { level: 1 }).boundingBox()
    assert.ok(trigger.x + trigger.width <= heading.x, 'icon is to the left of the title')
    assert.ok(trigger.y < heading.y + heading.height && heading.y < trigger.y + trigger.height, 'icon aligns with the title')
    const badge = await band.locator('.a1-section__inner > .a1-stack > .a1-stack').boundingBox()
    const description = await band.getByText('Build consistent, accessible React interfaces with A1 components, patterns and design tokens.').boundingBox()
    assert.ok(Math.abs(badge.x - trigger.x) < 1, 'metadata starts at the normal content edge')
    assert.ok(Math.abs(description.x - trigger.x) < 1, 'description starts at the normal content edge')
    assert.equal(await band.evaluate(node => Math.abs(node.getBoundingClientRect().left - node.parentElement.getBoundingClientRect().left) < 1), true)
  } finally { await browser.close() }
})

test('round floating icon uses primary styling and stays at the bottom left', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/documentation-navigation`)
    await page.getByRole('radio', { name: 'Floating round icon' }).press('Space')
    const frame = page.frameLocator('iframe[title="Responsive preview"]')
    const button = frame.getByRole('button', { name: 'Open page navigation' })
    await expect(button).toHaveClass(/a1-button--primary/)
    const geometry = await button.evaluate(element => {
      const rect = element.getBoundingClientRect()
      const view = element.ownerDocument.defaultView
      return { left: rect.left, bottom: view.innerHeight - rect.bottom, width: rect.width, height: rect.height, radius: parseFloat(view.getComputedStyle(element).borderRadius) }
    })
    assert.equal(geometry.left, 16)
    assert.equal(geometry.bottom, 16)
    assert.equal(geometry.width, geometry.height)
    assert.ok(geometry.radius >= geometry.width / 2)
    await button.evaluate(element => element.ownerDocument.defaultView.scrollTo(0, 200))
    await expect.poll(() => button.evaluate(element => element.ownerDocument.defaultView.innerHeight - element.getBoundingClientRect().bottom)).toBe(16)
  } finally { await browser.close() }
})

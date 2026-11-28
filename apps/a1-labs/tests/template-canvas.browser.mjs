import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { experiments } from '../src/experiments.js'
const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'

test('every template has a full-height canvas with working fit and viewport controls', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const item of experiments.filter(item => item.category === 'templates')) {
      await page.goto(`${origin}${item.href}`)
      await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
      const iframe = page.locator('.a1-template-canvas__iframe')
      await expect(iframe).toHaveCount(1)
      await expect(page.locator('.a1-canvas__frame-title')).toContainText(item.title)
      await expect.poll(() => iframe.evaluate(node => node.contentDocument?.querySelector('.a1-template')?.getBoundingClientRect().height ?? 0)).toBeGreaterThan(800)
      await expect.poll(() => iframe.evaluate(node => Math.abs(parseFloat(node.style.blockSize) - Math.ceil(node.contentDocument.querySelector('.a1-template').getBoundingClientRect().height)))).toBeLessThanOrEqual(1)
      await expect(page.getByRole('button', { name: 'Zoom to fit all nodes' })).toBeVisible()
      const frame = page.frameLocator('.a1-template-canvas__iframe')
      assert.ok(await frame.locator('footer').count() > 0 || item.template === 'dashboard', item.title)
    }
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('canvas zoom, width, theme and switching preserve the interactive device preview', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(`${origin}/experiments/template-haven-house`)
    const device = page.frameLocator('iframe[title="Responsive preview"]')
    await device.getByLabel('Property type').selectOption('Apartment')
    await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    const iframe = page.locator('.a1-template-canvas__iframe')
    await expect(page.locator('.a1-labs-configuration').getByRole('radio', { name: 'Full page' })).toBeChecked()
    await expect(page.locator('.a1-page-layout__main').getByRole('radio', { name: 'Full page' })).toHaveCount(0)
    const mainBounds = await page.locator('.a1-page-layout__main-scroll').boundingBox()
    const canvasBounds = await page.locator('.a1-template-canvas').boundingBox()
    for (const key of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(mainBounds[key] - canvasBounds[key]) <= 1, `canvas ${key} fills the center`)
    await expect.poll(() => iframe.evaluate(node => node.contentDocument?.querySelector('.a1-template')?.offsetHeight ?? 0)).toBeGreaterThan(800)
    await expect(page.frameLocator('.a1-template-canvas__iframe').getByRole('status')).toHaveText('Showing 1 sample home.')
    await expect.poll(() => page.locator('.a1-canvas__zoom-pct').textContent()).not.toBe('20%')
    const canvas = page.getByRole('application', { name: 'Full page preview canvas' })
    const layer = page.locator('.a1-canvas__viewport')
    const originalTransform = await layer.evaluate(node => node.style.transform)
    await canvas.focus(); await canvas.press('ArrowDown')
    await expect.poll(() => layer.evaluate(node => node.style.transform)).not.toBe(originalTransform)
    const panned = await layer.evaluate(node => node.style.transform)
    await page.getByRole('button', { name: 'Zoom in', exact: true }).focus()
    await page.keyboard.press('ArrowDown')
    assert.equal(await layer.evaluate(node => node.style.transform), panned, 'arrow keys on nested controls do not pan')
    const before = await page.locator('.a1-canvas__zoom-pct').textContent()
    await page.getByRole('button', { name: 'Zoom in', exact: true }).press('Enter')
    await expect(page.locator('.a1-canvas__zoom-pct')).not.toHaveText(before)
    await page.getByRole('button', { name: 'Zoom out', exact: true }).press('Enter')
    await page.getByRole('button', { name: 'Zoom to fit all nodes' }).press('Enter')
    const width = page.getByRole('spinbutton', { name: 'Viewport width' })
    await width.fill('390'); await width.press('Enter')
    await expect(iframe).toHaveJSProperty('clientWidth', 390)
    await expect.poll(() => iframe.evaluate(node => Math.abs(parseFloat(node.style.blockSize) - Math.ceil(node.contentDocument.querySelector('.a1-template').getBoundingClientRect().height)))).toBeLessThanOrEqual(1)
    const narrowHeight = await iframe.evaluate(node => parseFloat(node.style.blockSize))
    await width.fill('1280'); await width.press('Enter')
    await expect(iframe).toHaveJSProperty('clientWidth', 1280)
    await expect.poll(() => iframe.evaluate(node => parseFloat(node.style.blockSize))).toBeLessThan(narrowHeight)
    await page.getByRole('radio', { name: 'XS', exact: true }).press('Space')
    await expect(width).toHaveValue('390')
    await expect(iframe).toHaveJSProperty('clientWidth', 390)
    await width.fill('20'); await width.press('Enter')
    await expect(width).toHaveValue('320')
    await expect(iframe).toHaveJSProperty('clientWidth', 320)
    for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
      for (const mode of ['Light', 'Dark']) {
        await page.getByRole('radio', { name: mode, exact: true }).press('Space')
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${theme} ${mode}`)
      }
    }
    await page.getByRole('radio', { name: 'Device preview', exact: true }).press('Space')
    await expect(device.getByLabel('Property type')).toHaveValue('Apartment')
    await expect(device.getByRole('status')).toHaveText('Showing 1 sample home.')
  } finally { await browser.close() }
})


test('canvas controls work on a narrow screen and show the current agent conversation', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-dayline`)
    const device = page.frameLocator('iframe[title="Responsive preview"]')
    await device.getByRole('textbox', { name: 'Message' }).fill('Plan the next step')
    await device.getByRole('button', { name: 'Send message' }).click()
    const sheet = page.getByRole('button', { name: 'Resize sheet' })
    await sheet.press('Enter')
    await page.getByRole('radio', { name: 'Full page' }).press('Space')
    await sheet.press('Enter')
    const canvasBounds = await page.locator('.a1-template-canvas').boundingBox()
    const sheetBounds = await page.getByRole('region', { name: 'Configure' }).boundingBox()
    assert.ok(canvasBounds.y + canvasBounds.height <= sheetBounds.y + 1, 'canvas stays above the collapsed sheet')
    await expect(page.frameLocator('.a1-template-canvas__iframe').locator('[role="log"]')).toContainText('Plan the next step')
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true)
    await sheet.press('Enter')
    await page.getByRole('radio', { name: 'Device preview' }).press('Space')
    await sheet.press('Enter')
    await expect(device.getByRole('log')).toContainText('Plan the next step')
  } finally { await browser.close() }
})


test('the canvas fills the center in a short landscape viewport', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 740, height: 360 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-relay`)
    await page.getByRole('radio', { name: 'Full page' }).press('Space')
    const main = await page.locator('.a1-page-layout__main-scroll').boundingBox()
    const canvas = await page.locator('.a1-template-canvas').boundingBox()
    assert.ok(Math.abs(canvas.x - main.x) <= 1 && Math.abs(canvas.width - main.width) <= 1)
    assert.ok(Math.abs(canvas.y + canvas.height - main.y - main.height) <= 1)
    const zoom = page.getByRole('button', { name: 'Zoom in', exact: true })
    await zoom.click()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true)
  } finally { await browser.close() }
})

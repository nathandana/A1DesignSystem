import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'

test('preview mode, viewport and custom width follow navigation between templates', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-relay`)
    await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    await page.getByRole('radio', { name: 'SM', exact: true }).press('Space')
    const width = page.getByRole('spinbutton', { name: 'Viewport width' })
    await width.fill('710'); await width.press('Enter')
    await expect(page.locator('.a1-template-canvas__iframe')).toHaveJSProperty('clientWidth', 710)
    await page.getByRole('tree', { name: 'Experiment tree' }).locator('[data-tree-id="template-dayline"]').click()
    await expect(page).toHaveURL(`${origin}/experiments/template-dayline`)
    await expect(page.getByRole('radio', { name: 'Full page', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'SM', exact: true })).toBeChecked()
    await expect(page.getByRole('spinbutton', { name: 'Viewport width' })).toHaveValue('710')
    await expect(page.locator('.a1-template-canvas__iframe')).toHaveJSProperty('clientWidth', 710)
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Full page', exact: true })).toBeChecked()
    await expect(page.getByRole('spinbutton', { name: 'Viewport width' })).toHaveValue('710')
    await page.getByRole('radio', { name: 'Device preview', exact: true }).press('Space')
    await page.getByRole('radio', { name: 'XS', exact: true }).press('Space')
    await page.getByRole('tree', { name: 'Experiment tree' }).locator('[data-tree-id="template-haven-house"]').click()
    await expect(page.getByRole('radio', { name: 'Device preview', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'XS', exact: true })).toBeChecked()
    await expect(page.locator('iframe[title="Responsive preview"]')).toHaveJSProperty('clientWidth', 390)
    await expect(page.frameLocator('iframe[title="Responsive preview"]').getByRole('heading', { level: 1 })).toHaveText('A place to put down roots.')
    await page.goBack()
    await expect(page.getByRole('radio', { name: 'Device preview', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'XS', exact: true })).toBeChecked()
  } finally { await browser.close() }
})

test('invalid or unavailable session storage does not break template previews', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
    await page.goto(origin)
    await page.evaluate(() => sessionStorage.setItem('a1-labs-template-preview', '{bad json'))
    await page.goto(`${origin}/experiments/template-relay`)
    await expect(page.getByRole('radio', { name: 'Device preview', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'LG', exact: true })).toBeChecked()
    await page.evaluate(() => sessionStorage.setItem('a1-labs-template-preview', JSON.stringify({ viewport: 'xs', previewMode: 'invalid', canvasWidth: 99999 })))
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Device preview', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'XS', exact: true })).toBeChecked()
    await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    await expect(page.getByRole('spinbutton', { name: 'Viewport width' })).toHaveValue('390')
    const separate = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
    await separate.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('Storage blocked') } }))
    await separate.goto(`${origin}/experiments/template-relay`)
    await expect(separate.getByRole('radio', { name: 'Device preview', exact: true })).toBeChecked()
    await separate.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    await expect(separate.locator('.a1-template-canvas')).toBeVisible()
    assert.equal(await separate.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true)
  } finally { await browser.close() }
})

test('mobile configuration is retained when changing templates', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-relay`)
    const sheet = page.getByRole('button', { name: 'Resize sheet' })
    await sheet.press('Enter')
    await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    await page.getByRole('radio', { name: 'XS', exact: true }).press('Space')
    await sheet.press('Enter')
    await page.getByRole('button', { name: 'Open experiments' }).click()
    await expect(page.getByRole('button', { name: 'Resize sheet' })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Resize sheet' })).toBeVisible()
    await page.getByRole('button', { name: 'Open experiments' }).click()
    await page.getByRole('tree', { name: 'Experiment tree' }).locator('[data-tree-id="template-dayline"]').click()
    await expect(page.locator('.a1-template-canvas__iframe')).toHaveJSProperty('clientWidth', 390)
    await page.getByRole('button', { name: 'Resize sheet' }).press('Enter')
    await expect(page.getByRole('radio', { name: 'Full page', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'XS', exact: true })).toBeChecked()
  } finally { await browser.close() }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const origin = process.env.WEB_ORIGIN ?? 'http://127.0.0.1:5196'
test('banner pattern library shows controls, contracts and correct snippets', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const [slug, type, position] of [['split-banner', 'SplitBanner', 'Image position'], ['background-banner', 'BackgroundBanner', 'Content alignment']]) {
      await page.goto(`${origin}/pattern-library/${slug}`)
      const title = page.getByLabel('Title', { exact: true })
      await title.fill(`New ${type}`)
      await expect(page.getByRole('heading', { name: `New ${type}`, exact: true })).toBeVisible()
      await expect(type === 'SplitBanner' ? page.getByRole('group', { name: position, exact: true }) : page.getByLabel(position, { exact: true })).toBeVisible()
      if (type === 'SplitBanner') {
        await expect(page.locator('.a1-figure')).toHaveAttribute('aria-hidden', 'true')
        await page.getByLabel('Image alternative text').fill('A useful image')
        await expect(page.getByRole('img', { name: 'A useful image' })).toBeVisible()
      }
      await expect(page.locator('code').filter({ hasText: `<${type}` }).first()).toBeVisible()
      await page.getByRole('tab', { name: 'Rules', exact: true }).click()
      await expect(page.getByText(/at most four controls/).first()).toBeVisible()
      await page.getByRole('tab', { name: 'Properties', exact: true }).click()
      await expect(page.getByRole('cell', { name: 'imageSrc', exact: true })).toBeVisible()
      await expect(page.getByRole('cell', { name: 'actions', exact: true })).toBeVisible()
    }
    for (const [locale, label] of [['es', 'Posición de la imagen'], ['fr', 'Position de l’image'], ['de', 'Bildposition'], ['pt', 'Posição da imagem'], ['ja', '画像の位置'], ['zh', '图片位置'], ['ar', 'موضع الصورة']]) {
      await page.evaluate(value => localStorage.setItem('a1-web-locale', value), locale)
      await page.goto(`${origin}/pattern-library/split-banner`)
      await expect(page.getByRole('group', { name: label, exact: true })).toBeVisible()
    }
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

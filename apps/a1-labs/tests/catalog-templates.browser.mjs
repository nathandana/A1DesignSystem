import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { catalogTemplates } from '../src/templates/catalogTemplates.js'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'
const variations = ['Alternating surfaces', 'Borders and dividers', 'Inverse contrast']

test('catalog templates support navigation, responsive sizes and all section treatments', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const entry of catalogTemplates) {
      await page.goto(`${origin}/experiments/template-${entry.slug}`)
      const frame = page.frameLocator('iframe')
      const template = frame.locator('.a1-template')
      await expect(template.locator('header.a1-top-header')).toHaveCount(1)
      await expect(template.getByRole('heading', { level: 1 })).toHaveCount(1)
      const links = template.locator('a[href^="#"]')
      const broken = await links.evaluateAll(nodes => nodes.filter(link => !link.ownerDocument.getElementById(link.getAttribute('href').slice(1))).map(link => link.getAttribute('href')))
      assert.deepEqual(broken, [], entry.slug)
      const destination = await links.nth(1).getAttribute('href')
      await links.nth(1).click()
      await expect(template.locator(destination)).toBeVisible()
      assert.equal(page.frames().length, 2, `${entry.slug}: navigation stays in the preview`)
      for (const size of ['XS', 'SM', 'MD', 'LG', 'XL']) {
        await page.getByRole('radio', { name: size, exact: true }).press('Space')
        assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, `${entry.slug}: ${size}`)
      }
      const sections = frame.locator('[data-template-slot]')
      assert.ok(await sections.count() >= 3, entry.slug)
      const signatures = []
      for (const variation of variations) {
        const radio = page.getByRole('radio', { name: variation, exact: true })
        await radio.press('Space')
        await expect(radio).toBeChecked()
        signatures.push(await sections.evaluateAll(nodes => nodes.map(node => node.className).join('|')))
        if (variation === 'Borders and dividers') {
          assert.equal(await frame.locator('[data-template-slot].a1-section--border-xs').count(), await sections.count())
          assert.ok(await frame.locator('main .a1-divider').count() > 0, entry.slug)
        }
        if (variation === 'Inverse contrast') assert.ok(await frame.locator('[data-template-slot].a1-inverse').count() > 0, entry.slug)
        for (const size of ['XS', 'XL']) {
          await page.getByRole('radio', { name: size, exact: true }).press('Space')
          assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, `${entry.slug}: ${variation} ${size}`)
        }
      }
      assert.equal(new Set(signatures).size, 3, entry.slug)
      await page.getByRole('radio', { name: 'LG', exact: true }).press('Space')
      for (const mode of ['Light', 'Dark']) {
        await page.getByRole('radio', { name: mode, exact: true }).press('Space')
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${entry.slug}: ${mode}`)
      }
    }
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('representative catalog layouts retain accessibility across themes and section treatments', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    for (const slug of ['common-spring', 'circuit-guide', 'margin-notes', 'nest-egg', 'tidehouse', 'trace-research']) {
      await page.goto(`${origin}/experiments/template-${slug}`)
      for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
        await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
        for (const mode of ['Light', 'Dark']) {
          await page.getByRole('radio', { name: mode, exact: true }).press('Space')
          for (const variation of variations) {
            await page.getByRole('radio', { name: variation, exact: true }).press('Space')
            const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
            assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${slug}: ${theme}, ${mode}, ${variation}`)
          }
        }
      }
    }
  } finally { await browser.close() }
})

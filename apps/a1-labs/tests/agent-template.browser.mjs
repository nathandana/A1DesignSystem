import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'

test('Dayline centers a local, keyboard-accessible agent conversation', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(`${origin}/experiments/template-dayline`)
    await expect(page).toHaveTitle('32 · Dayline · A1 Labs')
    const frame = page.frameLocator('iframe')
    await expect(frame.locator('header.a1-top-header')).toHaveCount(1)
    await expect(frame.getByRole('heading', { level: 1, name: 'What can we make easier today?' })).toBeVisible()
    const log = frame.getByRole('log', { name: 'Agent conversation' })
    await expect(log).toContainText('Hello!')
    await expect(frame.getByText('Interactive demo: replies are examples. No messages are sent or saved.')).toBeVisible()
    const message = frame.getByRole('textbox', { name: 'Message' })
    const send = frame.getByRole('button', { name: 'Send message' })
    await expect(send).toBeDisabled()
    await message.fill('  '); await expect(send).toBeDisabled()
    await message.fill('Help me plan my week')
    await message.press('Tab'); await expect(send).toBeFocused(); await send.press('Enter')
    await expect(log).toContainText('Help me plan my week')
    await expect(log).toContainText('In a connected experience')
    await expect(message).toHaveValue('')
    await page.getByRole('radio', { name: 'Borders and dividers' }).press('Space')
    await expect(log).toContainText('Help me plan my week')
    const sections = frame.locator('[data-template-slot]')
    await expect(sections).toHaveCount(3)
    for (const variation of ['Alternating surfaces', 'Borders and dividers', 'Inverse contrast']) {
      await page.getByRole('radio', { name: variation, exact: true }).press('Space')
      for (const size of ['XS', 'SM', 'MD', 'LG', 'XL']) {
        await page.getByRole('radio', { name: size, exact: true }).press('Space')
        assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, `${variation} ${size}`)
      }
    }
    await page.getByRole('radio', { name: 'LG', exact: true }).press('Space')
    for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
      for (const mode of ['Light', 'Dark']) {
        await page.getByRole('radio', { name: mode, exact: true }).press('Space')
        for (const variation of ['Alternating surfaces', 'Borders and dividers', 'Inverse contrast']) {
          await page.getByRole('radio', { name: variation, exact: true }).press('Space')
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
          assert.deepEqual(axe.violations.filter(item => ['serious', 'critical'].includes(item.impact)), [], `${theme} ${mode} ${variation}`)
        }
      }
    }
  } finally { await browser.close() }
})

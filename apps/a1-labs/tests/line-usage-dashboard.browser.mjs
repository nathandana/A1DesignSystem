import test from 'node:test'
import { chromium, expect } from '@playwright/test'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'
test('line usage dashboard changes chart controls and remains headerless at preview sizes', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    await page.goto(`${origin}/templates/dashboards/line-usage`)
    const preview = page.frameLocator('iframe')
    await expect(preview.getByRole('heading', { name: 'Line overview', exact: true })).toBeVisible()
    await expect(preview.locator('.a1-top-header')).toHaveCount(0)
    await expect(preview.getByLabel('domestic data usage by date in GB')).toBeVisible()
    await preview.getByRole('radio', { name: 'International', exact: true }).click()
    await preview.getByRole('radio', { name: 'Text', exact: true }).click()
    await expect(preview.getByLabel('international text usage by date in messages')).toBeVisible()
    await preview.getByRole('radio', { name: 'Bar', exact: true }).click()
    await expect(preview.getByRole('radio', { name: 'Bar', exact: true })).toBeChecked()
    await preview.getByRole('radio', { name: 'Advanced', exact: true }).click()
    await expect(preview.getByText('The chart shows usage for each recorded day in the selected region.')).toBeVisible()
    for (const size of ['XS', 'MD', 'LG']) {
      await page.locator('.a1-labs-configuration').getByRole('radio', { name: size, exact: true }).click()
      expect(await preview.locator('body').evaluate(body => body.scrollWidth <= body.clientWidth)).toBe(true)
      await expect(preview.getByRole('radio', { name: 'International', exact: true })).toBeChecked()
    }
  } finally { await browser.close() }
})

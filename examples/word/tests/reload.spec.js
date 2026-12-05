import { expect, test } from '@playwright/test'

test('inputs survive a reload and reset stays cleared', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/examples/word/')
  await expect(page.getByRole('textbox', { name: 'Your letters' })).toBeFocused()
  for (const [label, value] of [['Your letters', 'retains'], ['Starts with', 's'], ['Contains', 't'], ['Ends with', 'd']]) {
    await page.getByRole('textbox', { name: label, exact: true }).fill(value)
  }
  await page.reload()
  for (const [label, value] of [['Your letters', 'retains'], ['Starts with', 's'], ['Contains', 't'], ['Ends with', 'd']]) {
    await expect(page.getByRole('textbox', { name: label, exact: true })).toHaveValue(value)
  }
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await page.reload()
  for (const label of ['Your letters', 'Starts with', 'Contains', 'Ends with']) {
    await expect(page.getByRole('textbox', { name: label, exact: true })).toHaveValue('')
  }
})

test('search remains usable when local storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage unavailable') } })
  })
  await page.goto('/examples/word/')
  const rack = page.getByRole('textbox', { name: 'Your letters' })
  await rack.fill('cat')
  await expect(rack).toHaveValue('cat')
  await expect(page.getByRole('table', { name: 'Playable words' })).toBeVisible()
})

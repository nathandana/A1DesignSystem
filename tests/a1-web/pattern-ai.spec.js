import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('pattern AI dialog is keyboard accessible and leaves the pattern unchanged when signed out', async ({ page }) => {
  await page.goto('/pattern-library/overflow-menu')
  const trigger = page.getByRole('button', { name: 'Configure with AI' })
  await expect(trigger).toBeVisible()
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Configure with AI' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Configure', exact: true })).toBeDisabled()
  await dialog.getByRole('textbox', { name: 'What should this pattern do?' }).fill('Add an edit action')
  expect((await new AxeBuilder({ page }).include('[role="dialog"], dialog').analyze()).violations).toEqual([])
  await dialog.getByRole('button', { name: 'Configure', exact: true }).click()
  await expect(dialog.getByRole('alert')).toContainText('Sign in to use AI configuration.')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

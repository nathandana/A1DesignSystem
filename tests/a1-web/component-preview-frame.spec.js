import { test, expect } from '@playwright/test'

test('framed component examples share Button padding and centered placement', async ({ page }) => {
  let buttonFrame
  for (const [id, selector] of [
    ['button', '.a1-section--border-xs .a1-button'],
    ['step-tracker', '.a1-step-tracker'],
    ['notification', '.a1-section--border-xs .a1-notification'],
    ['text-field', '.a1-section--border-xs .a1-field'],
    ['data-table', '.a1-data-table'],
    ['calendar', '.a1-calendar'],
  ]) {
    await page.goto(`/components/${id}`)
    const component = page.locator(selector).first()
    await expect(component).toBeVisible()
    const frame = await component.evaluate(node => {
      const section = node.closest('.a1-section--border-xs')
      const style = getComputedStyle(section)
      return { padding: style.padding, justify: style.justifyItems, overflow: node.getBoundingClientRect().width > section.clientWidth }
    })
    if (id === 'button') buttonFrame = frame
    expect(parseFloat(frame.padding)).toBeGreaterThan(0)
    expect(frame.padding).toBe(buttonFrame.padding)
    expect(frame.justify).toBe('center')
    expect(frame.overflow).toBe(false)
  }
  await page.goto('/components/step-tracker')
  await expect(page.locator('.a1-step-tracker')).toHaveClass(/a1-step-tracker--center/)
  await page.getByRole('radio', { name: 'Right', exact: true }).click()
  await expect(page.locator('.a1-step-tracker')).toHaveClass(/a1-step-tracker--right/)
})

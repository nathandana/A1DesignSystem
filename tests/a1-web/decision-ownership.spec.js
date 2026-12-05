import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('article reflows and has no blocking accessibility violations', async ({ page }) => {
  for (const mode of ['light', 'dark']) {
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.addInitScript(mode => { localStorage.setItem('a1-web-color-mode', mode) }, mode)
      await page.goto('/blog/design-systems-should-eliminate-decisions')
      await expect(page.getByRole('heading', { name: 'Who decides?' })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      expect(overflow, `${mode} ${width}px`).toBe(false)
      const results = await new AxeBuilder({ page }).include('article').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
      expect(results.violations).toEqual([])
    }
  }
})


test('blog index and initial HTML expose article share metadata', async ({ page, request }) => {
  const response = await request.get('/blog/design-systems-should-eliminate-decisions/')
  const html = await response.text()
  expect(html).toContain('<meta property="og:title" content="Which decisions should a design system make?')
  expect(html).toContain('<meta property="og:description"')
  await page.goto('/blog')
  await expect(page.getByRole('link', { name: 'Which decisions should a design system make?' })).toBeVisible()
})

test('decision article updates one labeled chart from both sliders', async ({ page }) => {
  await page.goto('/blog')
  await page.getByRole('link', { name: 'Which decisions should a design system make?' }).click()
  const article = page.locator('article').first()
  const chart = article.getByRole('figure', { name: 'Illustrative share of decisions' })
  await expect(article.getByRole('slider')).toHaveCount(2)
  await expect(article.getByRole('figure')).toHaveCount(1)
  const maturity = article.getByRole('slider', { name: 'Design system maturity' })
  const familiarity = article.getByRole('slider', { name: 'Project familiarity' })
  await expect(chart.locator('strong')).toHaveText(['70%', '15%', '5%', '10%'])
  await maturity.press('Home')
  await expect(chart.locator('strong')).toHaveText(['0%', '40%', '50%', '10%'])
  await familiarity.press('Home')
  await expect(chart.locator('strong')).toHaveText(['0%', '20%', '55%', '25%'])
  await maturity.press('ArrowRight')
  await expect(maturity).toHaveAttribute('aria-valuetext', 'Shared components')
  await expect(chart.locator('strong')).toHaveText(['25%', '15%', '35%', '25%'])
  await expect(article.getByRole('link', { name: 'Read the full article' })).toHaveCount(0)
  await expect(page).toHaveURL(/\/blog\/design-systems-should-eliminate-decisions\/?$/)
  await page.goto('/blog/design-systems-should-eliminate-decisions-short')
  await expect(chart).toBeVisible()
  await expect(page).toHaveTitle(/Which decisions should a design system make/)
})

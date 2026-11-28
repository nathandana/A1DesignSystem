import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'
const groups = [
  ['billboard-split', 6], ['billboard-background', 3],
  ['billboard-editorial', 5], ['billboard-features', 5],
]

test('billboard groups retain every layout, alignment, page context and accessibility', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`${origin}/experiments/banner-patterns`)
    await expect(page).toHaveURL(/\/experiments\/billboard-split$/)
    const frame = page.frameLocator('iframe')
    const header = frame.locator('.a1-banner-wireframe__header')
    const body = frame.locator('.a1-banner-wireframe__body')
    const footer = frame.locator('.a1-banner-wireframe__footer')
    for (const element of [header, body, footer]) await expect(element).toHaveAttribute('aria-hidden', 'true')
    const headerBefore = await header.evaluate(node => node.getBoundingClientRect().top)
    await body.evaluate(node => node.ownerDocument.defaultView.scrollTo(0, node.offsetTop))
    await expect.poll(() => body.evaluate(node => node.ownerDocument.defaultView.scrollY)).toBeGreaterThan(0)
    assert.ok(Math.abs((await header.evaluate(node => node.getBoundingClientRect().top)) - headerBefore) < 1)
    await body.evaluate(node => node.ownerDocument.defaultView.scrollTo(0, 0))

    let total = 0
    for (const [group, count] of groups) {
      await page.goto(`${origin}/experiments/${group}`)
      const layout = page.getByRole('group', { name: 'Layout', exact: true })
      const choices = await layout.getByRole('radio').evaluateAll(options => options.map(option => option.value))
      assert.equal(choices.length, count, group)
      const firstChoice = layout.getByRole('radio').first()
      const secondChoice = layout.getByRole('radio').nth(1)
      await firstChoice.focus()
      await page.keyboard.press('ArrowDown')
      await expect(secondChoice).toBeChecked()
      await expect(layout.locator('input:checked')).toHaveCount(1)
      total += choices.length
      const alignment = page.getByRole('radiogroup', { name: 'Content alignment', exact: true })
      await alignment.getByRole('radio', { name: 'Left', exact: true }).focus()
      await page.keyboard.press('ArrowRight')
      await expect(alignment.getByRole('radio', { name: 'Center', exact: true })).toBeChecked()
      for (const choice of choices) {
        await layout.locator(`label:has(input[value="${choice}"])`).click()
        await expect(layout.locator(`input[value="${choice}"]`)).toBeChecked()
        const hero = frame.locator('.a1-banner-patterns-study')
        await expect(hero).toHaveClass(/a1-section--height-hero/)
        await expect(header).toHaveCount(1)
        await expect(footer).toHaveCount(1)
        const heading = frame.getByRole('heading', { name: 'Make room for what matters.', level: 2 })
        await expect(heading).toBeVisible()
        assert.ok((await heading.boundingBox()).width > 150, `${choice}: heading too narrow`)
        for (const value of ['Left', 'Center', 'Right']) {
          await alignment.getByRole('radio', { name: value, exact: true }).press('Space')
          const actual = await heading.evaluate(node => getComputedStyle(node).textAlign)
          assert.ok([value.toLowerCase(), value === 'Left' ? 'start' : value === 'Right' ? 'end' : 'center'].includes(actual), `${choice}: ${value} = ${actual}`)
        }
        await frame.getByRole('link', { name: 'Learn more' }).focus()
        await frame.getByRole('link', { name: 'Learn more' }).press('Tab')
        await expect(frame.getByRole('link', { name: 'Explore the collection' })).toBeFocused()
      }
    }
    assert.equal(total, 19)
    await page.goto(`${origin}/experiments/billboard-features`)
    await page.getByRole('group', { name: 'Layout' }).locator('label:has(input[value="features-stack"])').click()
    await page.getByRole('radiogroup', { name: 'Content alignment' }).getByRole('radio', { name: 'Center' }).press('Space')
    const widths = await frame.locator('.a1-banner-patterns-study .a1-card').evaluateAll(cards => cards.map(card => card.getBoundingClientRect().width))
    assert.equal(widths.length, 3)
    assert.ok(widths.every(width => width > 150), `Feature cards collapsed: ${widths}`)
    await page.getByLabel('Headline').fill('A custom heading')
    await expect(frame.getByRole('heading', { name: 'A custom heading' })).toBeVisible()
    await page.getByRole('radio', { name: 'Primary', exact: true }).press('Space')
    await expect(frame.getByRole('link', { name: 'Learn more' })).toHaveCount(0)

    for (const value of ['a1Light', 'a1Accessible', 'a1Heritage']) {
      await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(value)
      for (const mode of ['Light', 'Dark']) {
        await page.getByRole('radio', { name: mode, exact: true }).press('Space')
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        assert.deepEqual(results.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${value} ${mode}`)
      }
    }
    for (const [group] of groups) {
      await page.goto(`${origin}/experiments/${group}`)
      for (const device of ['Phone', 'Landscape phone', 'Tablet', 'Laptop', 'Desktop']) {
        await page.getByRole('radio', { name: device, exact: true }).press('Space')
        const layout = page.getByRole('group', { name: 'Layout', exact: true })
        const choices = await layout.getByRole('radio').evaluateAll(options => options.map(option => option.value))
        for (const choice of choices) {
          await layout.locator(`label:has(input[value="${choice}"])`).click()
          await expect(layout.locator(`input[value="${choice}"]`)).toBeChecked()
          assert.equal(await frame.locator('body').evaluate(el => el.scrollWidth <= el.ownerDocument.defaultView.innerWidth + 1), true, `${device} ${choice}`)
        }
      }
    }
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('section properties remain independent within each billboard group', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
    const page = await context.newPage()
    await page.goto(`${origin}/experiments/billboard-split`)
    const frame = page.frameLocator('iframe')
    const layout = page.getByRole('group', { name: 'Layout', exact: true })
    await page.getByRole('button', { name: /Section properties/ }).click()
    await page.getByRole('button', { name: /Advanced/ }).click()
    const height = page.getByRole('radiogroup', { name: 'Height', exact: true })
    await height.getByRole('radio', { name: 'Screen', exact: true }).press('Space')
    await expect(frame.locator('.a1-banner-patterns-study')).toHaveClass(/a1-section--height-screen/)
    await layout.locator('label:has(input[value="split-portrait"])').click()
    await expect(frame.locator('.a1-banner-patterns-study')).toHaveClass(/a1-section--height-hero/)
    await height.getByRole('radio', { name: 'None', exact: true }).press('Space')
    await layout.locator('label:has(input[value="split"])').click()
    await expect(frame.locator('.a1-banner-patterns-study')).toHaveClass(/a1-section--height-screen/)
    await layout.locator('label:has(input[value="split-portrait"])').click()
    await expect(frame.locator('.a1-banner-patterns-study')).not.toHaveClass(/a1-section--height-(hero|screen)/)
    await page.goto(`${origin}/experiments/billboard-background`)
    await page.getByRole('button', { name: /Section properties/ }).click()
    const surface = page.getByRole('radiogroup', { name: 'Surface', exact: true })
    await surface.getByRole('radio', { name: 'Panel', exact: true }).press('Space')
    const hero = frame.locator('.a1-banner-patterns-study')
    await expect(hero).toHaveClass(/a1-section--surface-panel/)
    assert.match(await hero.evaluate(node => getComputedStyle(node).backgroundImage), /url\(/)
    await page.getByRole('radiogroup', { name: 'Image fit' }).getByRole('radio', { name: 'Contain' }).press('Space')
    assert.match(await hero.evaluate(node => getComputedStyle(node).backgroundSize), /contain/)
    await page.getByRole('radiogroup', { name: 'Image position' }).getByRole('radio', { name: 'Bottom right' }).press('Space')
    await expect.poll(() => hero.evaluate(node => getComputedStyle(node).backgroundPosition)).toMatch(/100% 100%/)
  } finally { await browser.close() }
})

test('layout choices work in the mobile configuration sheet', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/billboard-split`)
    await page.getByRole('button', { name: 'Resize sheet' }).press('Enter')
    const choices = page.getByRole('group', { name: 'Layout', exact: true })
    const choice = choices.locator('input[value="split-portrait"]')
    await choices.locator('label:has(input[value="split-portrait"])').click()
    await expect(choice).toBeChecked()
    await expect(choices.locator('input:checked')).toHaveCount(1)
    assert.equal(await choices.evaluate(node => node.scrollWidth <= node.clientWidth + 1), true)
  } finally { await browser.close() }
})

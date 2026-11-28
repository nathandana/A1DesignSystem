import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const origin = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'
const examples = ['relay', 'fieldwork-studio', 'store-overview', 'avery-chen', 'still-earth', 'showcase', 'haven-house', 'juniper-table', 'kindred', 'motion-yard', 'gatherworks']

test('template routes render and internal links have real targets at each preview size', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const previousNames = { relay: 'launch', 'fieldwork-studio': 'agency', 'store-overview': 'dashboard', 'avery-chen': 'folio', 'still-earth': 'market' }
    for (const example of examples) {
      await page.goto(`${origin}/experiments/template-${previousNames[example] ?? example}`)
      await expect(page).toHaveURL(`${origin}/experiments/template-${example}`)
      const frame = page.frameLocator('iframe')
      const template = frame.locator('.a1-template')
      await expect(template.locator('header.a1-top-header')).toHaveCount(1)
      await expect(template.getByRole('heading', { level: 1 })).toHaveCount(1)
      const links = template.locator('a[href^="#"]')
      const destination = await links.nth(1).getAttribute('href')
      await links.nth(1).click()
      await expect(template.locator(destination)).toBeVisible()
      assert.equal(page.frames().length, 2, `${example}: navigation must stay in the preview`)
      const broken = await template.locator('a[href^="#"]').evaluateAll(links => links.filter(link => !link.ownerDocument.getElementById(link.getAttribute('href').slice(1))).map(link => link.getAttribute('href')))
      assert.deepEqual(broken, [], example)
      for (const size of ['XS', 'SM', 'MD', 'LG', 'XL']) {
        await page.getByRole('radio', { name: size, exact: true }).press('Space')
        assert.equal(await frame.locator('body').evaluate(el => el.scrollWidth <= el.ownerDocument.defaultView.innerWidth + 1), true, `${example} ${size}`)
      }
      await page.getByRole('radio', { name: 'LG', exact: true }).press('Space')
      const firstLink = template.locator('a[href^="#"]').first()
      await firstLink.focus()
      await expect(firstLink).toBeFocused()
      for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
        await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
        for (const mode of ['Light', 'Dark']) {
          await page.getByRole('radio', { name: mode, exact: true }).press('Space')
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
          assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${example}: ${theme} ${mode}`)
        }
      }
    }
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('Relay applies the requested A1 hero and pricing treatments', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
    await page.goto(`${origin}/experiments/template-relay`)
    const frame = page.frameLocator('iframe')
    const hero = frame.locator('.a1-template__launch-hero')
    await expect(hero).toHaveClass(/a1-section--gradient-accent/)
    await expect(hero).toHaveClass(/a1-section--gradient-top/)
    await expect(hero.locator('.a1-message-badge')).toHaveText('Made for momentum')
    await expect(hero.locator('h1 .a1-heading-mark--highlight')).toHaveText('room to move.')
    const primary = hero.getByRole('link', { name: 'Explore plans' })
    const secondary = hero.getByRole('link', { name: 'Explore features' })
    await expect(primary).toHaveClass(/a1-button--lg/)
    await expect(secondary).toHaveClass(/a1-button--lg/)
    await expect(primary.locator('.a1-button__icon')).toHaveText('arrow_forward')
    await expect(frame.locator('#pricing')).toHaveClass(/a1-inverse/)
  } finally { await browser.close() }
})

test('Product showcase uses section backgrounds and alternating inverse treatments', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
    await page.goto(`${origin}/experiments/template-showcase`)
    const tiles = page.frameLocator('iframe').locator('.a1-showcase__tile')
    await expect(tiles).toHaveCount(5)
    for (let i = 0; i < 5; i++) {
      await expect(tiles.nth(i)).toHaveClass(/a1-section--has-bg-image/)
      await expect(tiles.nth(i)).toHaveClass(i % 2 === 0 ? /a1-inverse/ : /a1-section--bg-overlay-lighten/)
    }
  } finally { await browser.close() }
})

test('Haven House filters and restores its sample listings', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
    await page.goto(`${origin}/experiments/template-haven-house`)
    const frame = page.frameLocator('iframe')
    const filter = frame.getByLabel('Property type')
    await expect(frame.getByRole('status')).toHaveText('Showing 3 sample homes.')
    await filter.selectOption('Apartment')
    await expect(frame.getByRole('status')).toHaveText('Showing 1 sample home.')
    await expect(frame.getByRole('heading', { name: 'Parkside apartment' })).toBeVisible()
    await expect(frame.getByRole('heading', { name: 'Garden house' })).toHaveCount(0)
    await filter.selectOption('all')
    await expect(frame.getByRole('status')).toHaveText('Showing 3 sample homes.')
  } finally { await browser.close() }
})


test('template top header navigation works inside narrow preview frames', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
    await page.goto(`${origin}/experiments/template-relay`)
    const frame = page.frameLocator('iframe')
    for (const size of ['XS', 'SM']) {
      await page.getByRole('radio', { name: size, exact: true }).press('Space')
      const trigger = frame.getByRole('button', { name: 'Open navigation menu' })
      const outerOverflow = await page.evaluate(() => document.body.style.overflow)
      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect.poll(() => frame.locator('body').evaluate(node => node.style.overflow)).toBe('hidden')
      assert.equal(await page.evaluate(() => document.body.style.overflow), outerOverflow)
      await expect(frame.getByRole('navigation').filter({ has: frame.getByRole('link', { name: 'Features', exact: true }) })).toBeVisible()
      await frame.getByRole('link', { name: 'Features', exact: true }).click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect.poll(() => frame.locator('body').evaluate(node => node.style.overflow)).not.toBe('hidden')
      assert.equal(page.frames().length, 2, 'mobile navigation must stay in the preview')
      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await trigger.press('Escape')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    }
  } finally { await browser.close() }
})

test('every template offers three responsive and accessible section treatments', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    for (const example of examples) {
      await page.goto(`${origin}/experiments/template-${example}`)
      const frame = page.frameLocator('iframe')
      const sections = frame.locator('[data-template-slot]')
      assert.ok(await sections.count() >= 3, `${example} needs multiple styled sections`)
      const group = page.getByRole('group', { name: 'Section variation' })
      const signatures = []
      for (const name of ['Alternating surfaces', 'Borders and dividers', 'Inverse contrast']) {
        await group.getByRole('radio', { name, exact: true }).press('Space')
        await expect(group.getByRole('radio', { name, exact: true })).toBeChecked()
        signatures.push(await sections.evaluateAll(nodes => nodes.map(node => node.className).join('|')))
        if (name === 'Borders and dividers') {
          assert.equal(await frame.locator('[data-template-slot].a1-section--border-xs').count(), await sections.count())
          assert.ok(await frame.locator('main .a1-divider').count() > 0, `${example} needs a divider`)
        }
        if (name === 'Inverse contrast') assert.ok(await frame.locator('[data-template-slot].a1-inverse').count() > 0, `${example} needs an inverse section`)
        for (const size of ['XS', 'XL']) {
          await page.getByRole('radio', { name: size, exact: true }).press('Space')
          assert.equal(await frame.locator('body').evaluate(node => node.scrollWidth <= node.ownerDocument.defaultView.innerWidth + 1), true, `${example} ${name} ${size}`)
        }
        await page.getByRole('radio', { name: 'LG', exact: true }).press('Space')
        for (const mode of ['Light', 'Dark']) {
          await page.getByRole('radio', { name: mode, exact: true }).press('Space')
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
          assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${example}: ${name}, ${mode}`)
        }
      }
      assert.equal(new Set(signatures).size, 3, `${example} treatments must differ`)
    }
  } finally { await browser.close() }
})

test('changing section treatments preserves template interaction state', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
    await page.goto(`${origin}/experiments/template-haven-house`)
    const frame = page.frameLocator('iframe')
    await frame.getByLabel('Property type').selectOption('Apartment')
    await page.getByRole('radio', { name: 'Borders and dividers' }).press('Space')
    await expect(frame.getByLabel('Property type')).toHaveValue('Apartment')
    await expect(frame.getByRole('status')).toHaveText('Showing 1 sample home.')
    await page.getByRole('radio', { name: 'Inverse contrast' }).press('Space')
    await expect(frame.getByLabel('Property type')).toHaveValue('Apartment')
  } finally { await browser.close() }
})

test('section treatments work in the mobile configuration sheet', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await page.goto(`${origin}/experiments/template-relay`)
    await page.getByRole('button', { name: 'Resize sheet' }).press('Enter')
    const option = page.getByRole('radio', { name: 'Borders and dividers' })
    await option.press('Space')
    await expect(option).toBeChecked()
    await expect(page.frameLocator('iframe').locator('[data-template-slot="0"]')).toHaveClass(/a1-section--border-xs/)
  } finally { await browser.close() }
})

test('section treatments retain accessible contrast across themes', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    for (const example of ['relay', 'showcase', 'kindred', 'fieldwork-studio', 'avery-chen', 'still-earth']) {
      await page.goto(`${origin}/experiments/template-${example}`)
      for (const theme of ['a1Light', 'a1Accessible', 'a1Heritage']) {
        await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme)
        for (const mode of ['Light', 'Dark']) {
          await page.getByRole('radio', { name: mode, exact: true }).press('Space')
          for (const variation of ['Alternating surfaces', 'Borders and dividers', 'Inverse contrast']) {
            await page.getByRole('radio', { name: variation, exact: true }).press('Space')
            const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
            assert.deepEqual(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact)), [], `${example}: ${theme} ${mode} ${variation}`)
          }
        }
      }
    }
  } finally { await browser.close() }
})

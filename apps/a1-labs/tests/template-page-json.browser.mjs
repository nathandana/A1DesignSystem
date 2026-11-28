import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { templates as allTemplates } from '../src/experiments.js'
import { templatePageJson } from '../src/templates/templatePageJson.js'

const labs = process.env.LABS_ORIGIN ?? 'http://127.0.0.1:5187'
const web = process.env.A1_WEB_ORIGIN ?? 'http://127.0.0.1:5196'
const templates = allTemplates.filter(item => item.templateNumber != null)
const walk = nodes => nodes.flatMap(node => [node, ...walk(node.children ?? [])])

test('every template exposes its own copyable, current-variation page JSON', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] })
    const page = await context.newPage()
    for (const item of templates) {
      await page.goto(`${labs}${item.href}`)
      await page.getByRole('button', { name: 'Show page JSON' }).click()
      const region = page.locator('#template-page-json')
      assert.equal(await region.evaluate(node => !!node.closest('.a1-page-layout__main') && !node.closest('.a1-labs-configuration')), true, item.title)
      await expect(region.getByRole('heading', { name: 'A1 page JSON' })).toBeVisible()
      await expect(region.getByText(/static A1 page adaptation/)).toBeVisible()
      const text = await region.getByRole('textbox', { name: 'A1 page JSON' }).inputValue()
      assert.equal(JSON.parse(text).page.name, item.title)
    }
    await page.goto(`${labs}/experiments/template-relay`)
    await page.getByRole('button', { name: 'Show page JSON' }).click()
    await page.getByRole('radio', { name: 'Borders and dividers' }).press('Space')
    const region = page.locator('#template-page-json')
    const text = await region.getByRole('textbox', { name: 'A1 page JSON' }).inputValue()
    const field = region.getByRole('textbox', { name: 'A1 page JSON' })
    assert.equal(await field.evaluate(node => node.scrollHeight > node.clientHeight), true)
    await field.focus()
    await field.press('ControlOrMeta+End')
    assert.ok(await field.evaluate(node => node.scrollTop) > 0)
    await expect(field).toHaveAttribute('readonly', '')
    const document = JSON.parse(text)
    assert.ok(walk(document.page.layout.regions[0].nodes).some(node => node.type === 'Section' && node.props?.borderSize === 'xs'))
    await region.getByRole('button', { name: /copy/i }).click()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), text)
    await page.getByRole('button', { name: 'Hide page JSON' }).click()
    await expect(region).toHaveCount(0)
  } finally { await browser.close() }
})

test('all exported pages render in A1 preview at mobile and desktop widths', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    let document
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/previews/**', route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ kind: 'page', document, expiresAt: new Date(Date.now() + 3600000).toISOString() }) }))
    for (const item of templates) {
      document = templatePageJson(item)
      const titleNode = walk(document.page.layout.regions[0].nodes).find(node => (node.type === 'Heading' && node.props?.as === 'h1') || node.type === 'PageTitle')
      const title = (titleNode.type === 'PageTitle' ? titleNode.props.title : titleNode.content.fallback).replace(/<[^>]*>/g, '')
      await page.goto(`${web}/json-preview.html?id=1796178871905-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`)
      await expect(page.locator('html')).toHaveAttribute('data-a1-preview-state', 'ready')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
      await expect(page.locator('header.a1-top-header')).toHaveCount(1)
      await page.setViewportSize({ width: 390, height: 844 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, `${item.title} mobile overflow`)
      await page.setViewportSize({ width: 1280, height: 900 })
    }
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})

test('page definitions import into a new A1 project in an isolated browser workspace', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.goto(`${web}/`)
    for (const id of ['template-relay', 'template-common-spring', 'template-showcase', 'template-dayline']) {
      const item = templates.find(entry => entry.id === id)
      const definition = templatePageJson(item)
      const imported = await page.evaluate(async definition => {
        const store = await import('/src/projects/projectStore.ts')
        const project = store.importProjectJson(definition)
        const pages = store.loadPages(project.id)
        return { id: project.id, pageId: pages[0]?.id, name: project.name, pageCount: pages.length, title: pages[0]?.title, saved: JSON.parse(store.resolvePageJson(pages[0].id)) }
      }, definition)
      assert.equal(imported.name, item.title)
      assert.equal(imported.pageCount, 1)
      assert.equal(imported.title, item.title)
      assert.equal(imported.saved.page.name, item.title)
      if (id === 'template-dayline') {
        await page.goto(`${web}/editor-preview?standalone&screen=${imported.pageId}&project=${imported.id}`)
        await expect(page.getByRole('heading', { level: 1, name: 'What can we make easier today?' })).toBeVisible()
        await expect(page.locator('.a1-web-generated-header')).toHaveCount(0)
        await expect(page.locator('header.a1-top-header#top')).toHaveCount(1)
        await expect(page.locator('header.a1-top-header')).toHaveCount(1)
        await page.goto(`${web}/editor?project=${imported.id}&doc=${imported.pageId}`)
        await expect(page.locator('.a1-web-generated-header')).toHaveCount(0)
      }
    }
    const withoutHeader = templatePageJson(templates.find(entry => entry.id === 'template-dayline'))
    withoutHeader.page.layout.regions[0].nodes = withoutHeader.page.layout.regions[0].nodes.filter(node => node.type !== 'TopHeader')
    const blank = await page.evaluate(async definition => {
      const store = await import('/src/projects/projectStore.ts')
      const project = store.importProjectJson(definition)
      return { id: project.id, pageId: store.loadPages(project.id)[0].id }
    }, withoutHeader)
    await page.goto(`${web}/editor-preview?standalone&screen=${blank.pageId}&project=${blank.id}`)
    await expect(page.locator('header.a1-top-header')).toHaveCount(1)
    await expect(page.locator('header.a1-top-header#top')).toHaveCount(0)
  } finally { await browser.close() }
})


test('center JSON preserves preview settings and works with the mobile sheet', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] })
    const page = await context.newPage()
    await page.goto(`${labs}/experiments/template-haven-house`)
    const device = page.frameLocator('iframe[title="Responsive preview"]')
    await device.getByLabel('Property type').selectOption('Apartment')
    await page.getByRole('radio', { name: 'Full page', exact: true }).press('Space')
    const width = page.getByRole('spinbutton', { name: 'Viewport width' })
    await width.fill('710'); await width.press('Enter')
    await page.getByRole('button', { name: 'Show page JSON' }).click()
    await expect(page.locator('#template-page-json')).toBeVisible()
    await expect(page.locator('.a1-template-canvas')).toHaveCount(0)
    await page.getByRole('button', { name: 'Hide page JSON' }).click()
    await expect(page.getByRole('radio', { name: 'Full page', exact: true })).toBeChecked()
    await expect(width).toHaveValue('710')
    await expect(page.locator('.a1-template-canvas__iframe')).toHaveJSProperty('clientWidth', 710)
    await page.getByRole('radio', { name: 'Device preview', exact: true }).press('Space')
    await expect(device.getByLabel('Property type')).toHaveValue('Apartment')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Resize sheet' }).press('Enter')
    await page.getByRole('button', { name: 'Show page JSON' }).click()
    await expect(page.getByRole('button', { name: 'Resize sheet' })).toHaveAttribute('aria-expanded', 'false')
    const region = page.locator('#template-page-json')
    await expect(region).toBeFocused()
    await expect(region.getByRole('heading', { name: 'A1 page JSON' })).toBeVisible()
    await region.getByRole('button', { name: /copy/i }).click()
    assert.equal(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).page.name, 'Haven House')
  } finally { await browser.close() }
})

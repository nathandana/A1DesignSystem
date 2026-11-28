import { catalogTemplates } from '../src/templates/catalogTemplates.js'
import { templates } from '../src/experiments.js'
const layoutTemplates = templates.filter(item => item.layout)

export async function captureBuilders(page, origin, output, only) {
  for (const id of only === 'template-categories' ? layoutTemplates.map(item => item.id) : only ? [only] : [...layoutTemplates.map(item => item.id), ...['documentation-navigation', ...catalogTemplates.map(entry => `template-${entry.slug}`), 'template-navigation-workspace', 'template-dayline', 'template-haven-house', 'template-juniper-table', 'template-kindred', 'template-motion-yard', 'template-gatherworks', 'template-showcase', 'template-relay', 'template-fieldwork-studio', 'template-store-overview', 'template-avery-chen', 'template-still-earth', 'billboard-split', 'billboard-background', 'billboard-editorial', 'billboard-features', 'automation-builder', 'token-styling', 'token-hierarchy', 'data-tables', 'pagination-types', 'avatars', 'tabs', 'code-highlighting', 'button-configurator-menu', 'text-selection', 'touch-card', 'toolbar-group'], 'page-layouts']) {
    const layoutTemplate = layoutTemplates.find(item => item.id === id)
    await page.goto(`${origin}${layoutTemplate?.href ?? `/experiments/${id}`}`)
    if (id === 'page-layouts' || layoutTemplate) {
      await page.frameLocator('iframe').locator(id === 'page-layouts' ? '#page-title' : '.a1-template-catalog').waitFor()
      // Static template: clone the rendered page, not its iframe or Labs chrome.
      await page.evaluate(async () => {
        await document.fonts.ready
        const frame = document.querySelector('iframe')
        await Promise.all([...frame.contentDocument.images].map(img => img.decode().catch(() => {})))
        const source = frame.contentDocument.querySelector('.a1-page-layout').cloneNode(true)
        const stage = document.createElement('div')
        stage.id = 'builder-capture'
        // Export dimensions only; all page styling comes from A1.
        Object.assign(stage.style, { position: 'fixed', inset: '0 auto auto 0', width: '640px', height: '360px', overflow: 'hidden', background: 'var(--semantic-color-surface-page)' })
        Object.assign(source.style, { position: 'absolute', left: '32px', top: '0', width: '1280px', minHeight: '800px', transformOrigin: 'top left', transform: 'scale(0.45)' })
        stage.appendChild(source)
        document.body.appendChild(stage)
        document.getElementById('root').style.visibility = 'hidden'
      })
      await page.locator('#builder-capture').screenshot({ path: new URL(`${id}.png`, output).pathname })
      continue
    }
    if (id === 'documentation-navigation') {
      await page.getByRole('radio', { name: 'Light', exact: true }).press('Space')
      await page.getByRole('radio', { name: 'LG', exact: true }).press('Space')
    }
    if (id.startsWith('template-') || id === 'documentation-navigation') {
      await page.getByRole('radio', { name: 'Light', exact: true }).press('Space')
      const frame = page.frameLocator('iframe')
      await frame.locator('.a1-template').waitFor()
      await frame.locator('.a1-template').evaluate(async node => {
        await node.ownerDocument.fonts.ready
        const background = node.querySelector('.a1-showcase__tile, .a1-service-template .a1-section--has-bg-image, .a1-catalog-template .a1-section--has-bg-image')?.style.getPropertyValue('--a1-section-bg-image')
        const backgroundUrl = background?.match(/^url\(["']?(.*?)["']?\)$/)?.[1]
        if (backgroundUrl) {
          const image = new Image()
          image.src = backgroundUrl
          await image.decode().catch(() => {})
        }
        await Promise.all([...node.querySelectorAll('img')].filter(image => image.getBoundingClientRect().top < node.ownerDocument.defaultView.innerHeight).map(image => image.decode().catch(() => {})))
      })
      const bounds = await page.locator('iframe').boundingBox()
      await page.screenshot({ path: new URL(`${id}.png`, output).pathname, clip: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.width * 9 / 16 } })
      continue
    }
    if (id.startsWith('billboard-') && id !== 'billboard-actions') {
      const frame = page.frameLocator('iframe')
      await frame.locator('.a1-banner-patterns-study').waitFor()
      await frame.locator('.a1-banner-patterns-study').screenshot({ path: new URL(`${id}.png`, output).pathname })
      continue
    }
    if (id === 'text-selection') {
      const study = page.locator('.a1-selection-study')
      await study.waitFor()
      const choose = name => page.locator('.a1-labs-configuration').getByRole('radio', { name }).check({ force: true })
      const select = locator => locator.evaluate(element => {
        const range = document.createRange()
        range.selectNodeContents(element)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
      })
      await choose(/Information/)
      await select(study.getByText(/The new review workspace keeps/))
      await choose(/Warning/)
      await select(study.getByText(/Publishing is operating normally/))
      await page.evaluate(async () => {
        await document.fonts.ready
        const source = document.querySelector('.a1-selection-study')
        const bounds = source.getBoundingClientRect()
        const stage = document.createElement('div')
        stage.id = 'builder-capture'
        Object.assign(stage.style, { position: 'fixed', inset: '0 auto auto 0', zIndex: '9999', width: '640px', height: '360px', background: 'var(--semantic-color-surface-page)', overflow: 'hidden' })
        const scale = Math.min(592 / bounds.width, 312 / bounds.height)
        Object.assign(source.style, { position: 'absolute', width: `${bounds.width}px`, left: `${(640 - bounds.width * scale) / 2}px`, top: `${(360 - bounds.height * scale) / 2}px`, transformOrigin: 'top left', transform: `scale(${scale})` })
        stage.appendChild(source)
        document.body.appendChild(stage)
      })
      await page.locator('#builder-capture').screenshot({ path: new URL(`${id}.png`, output).pathname })
      continue
    }
    if (id === 'button-configurator-menu') {
      const button = page.getByRole('button', { name: 'Save changes', exact: true })
      await button.click()
      const menu = page.getByRole('dialog', { name: 'Configure button' })
      await menu.waitFor()
      const buttonBox = await button.boundingBox(), menuBox = await menu.boundingBox()
      const left = Math.min(buttonBox.x, menuBox.x) - 24
      const right = Math.max(buttonBox.x + buttonBox.width, menuBox.x + menuBox.width) + 24
      const top = Math.min(buttonBox.y, menuBox.y) - 24
      const width = right - left
      await page.screenshot({ path: new URL(`${id}.png`, output).pathname, clip: { x: left, y: top, width, height: width * 9 / 16 } })
      continue
    }
    if (id === 'tabs') await page.getByRole('radio', { name: 'Folder tabs', exact: true }).press('Space')
    const selector = { 'toolbar-group': '.a1-toolbar-hover-demo', 'touch-card': '.a1-touch-card', 'code-highlighting': '.a1-code-highlighting-lab', tabs: '.a1-tabs-study', avatars: '.a1-avatars-lab', 'pagination-types': '.a1-pagination-types-lab', 'data-tables': '.a1-data-tables-lab', 'automation-builder': '.a1-automation-builder', 'token-styling': '.a1-token-study', 'token-hierarchy': '.a1-token-hierarchy' }[id]
    await page.locator(selector).waitFor()
    // Keep only the parts that read at card size (for avatars: profile and sizes).
    const keep = { 'toolbar-group': ':scope > :nth-child(1), :scope > :nth-child(2)', avatars: ':scope > :nth-child(1), :scope > :nth-child(2)', 'code-highlighting': ':scope > :nth-child(1)' }[id]
    await page.evaluate(async ({ selector, keep }) => {
      await document.fonts.ready
      const stage = document.createElement('div'); stage.id = 'builder-capture'
      // Export dimensions only; the captured UI is the real experiment renderer.
      Object.assign(stage.style, { position: 'fixed', inset: '0 auto auto 0', width: '640px', height: '360px', background: 'var(--semantic-color-surface-page)', overflow: 'hidden' })
      const source = document.querySelector(selector)
      const preview = source.cloneNode(true)
      // cloneNode does not preserve a select's current value.
      const fields = source.querySelectorAll('select, input, textarea')
      preview.querySelectorAll('select, input, textarea').forEach((field, index) => { field.value = fields[index].value })
      Object.assign(preview.style, { position: 'absolute', width: '640px', transformOrigin: 'top left' })
      if (keep) { const kept = new Set(preview.querySelectorAll(keep)); [...preview.children].forEach(child => kept.has(child) || child.remove()) }
      stage.appendChild(preview); document.body.appendChild(stage)
      const bounds = preview.getBoundingClientRect(), scale = Math.min(592 / bounds.width, 312 / bounds.height)
      Object.assign(preview.style, { left: `${(640-bounds.width*scale)/2}px`, top: `${(360-bounds.height*scale)/2}px`, transform: `scale(${scale})` })
      document.getElementById('root').style.visibility = 'hidden'
    }, { selector, keep })
    await page.locator('#builder-capture').screenshot({ path: new URL(`${id}.png`, output).pathname })
  }
}

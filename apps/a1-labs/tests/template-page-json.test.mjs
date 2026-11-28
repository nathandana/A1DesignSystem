import test from 'node:test'
import assert from 'node:assert/strict'
import { templates } from '../src/experiments.js'
import { templatePageJson } from '../src/templates/templatePageJson.js'
import { validateJson } from '../../../system/json-model/validate.js'

const items = templates.filter(item => item.templateNumber != null)
const walk = nodes => nodes.flatMap(node => [node, ...walk(node.children ?? [])])

test('every template and section variation exports a valid, self-contained A1 page', () => {
  assert.equal(items.length, 33)
  for (const item of items) for (const variation of ['alternating', 'outlined', 'contrast']) {
    const document = templatePageJson(item, variation)
    const result = validateJson({ kind: 'page', document })
    assert.deepEqual(result.errors, [], `${item.title}: ${variation}`)
    assert.deepEqual(result.warnings, [], `${item.title}: ${variation}`)
    assert.equal(document.page.name, item.title)
    const nodes = walk(document.page.layout.regions.flatMap(region => region.nodes))
    assert.equal(nodes.filter(node => (node.type === 'Heading' && node.props?.as === 'h1') || node.type === 'PageTitle').length, 1, item.title)
    assert.equal(nodes.filter(node => node.type === 'TopHeader').length, 1, item.title)
    const ids = new Set(nodes.map(node => node.props?.id).filter(Boolean))
    for (const node of nodes) {
      for (const href of [node.props?.href, node.props?.logoHref, ...(node.props?.navItems ?? []).map(item => item.href)]) {
        if (typeof href === 'string' && href.startsWith('#')) assert.ok(ids.has(href.slice(1)), `${item.title}: ${href}`)
      }
    }
  }
})

test('documentation exports a navigation-tree page without section variations', () => {
  const item = items.find(item => item.id === 'template-navigation-workspace')
  const document = templatePageJson(item)
  assert.deepEqual(templatePageJson(item, 'outlined'), document)
  assert.deepEqual(templatePageJson(item, 'contrast'), document)
  const nodes = walk(document.page.layout.regions.flatMap(region => region.nodes))
  assert.equal(nodes.filter(node => node.type === 'PageTitle').length, 1)
  assert.equal(nodes.filter(node => node.type === 'NavigationTree').length, 1)
  assert.equal(nodes.filter(node => node.type === 'TreeMenu').length, 1)
  assert.ok(JSON.stringify(document).includes('npm install @gtivr4/a1-design-system-react'))
})

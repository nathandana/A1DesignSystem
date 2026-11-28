import test from 'node:test'
import assert from 'node:assert/strict'
import { templates, experiments, experimentRedirects, experimentTree, templateTree } from '../src/experiments.js'
import { templateCategories } from '../src/template-categories/catalog.js'
import { templateGroups } from '../src/template-categories/template-groups.js'

test('each layout is a separate categorized template with a unique route and preview', () => {
  const layouts = templateCategories.flatMap(category => category.layouts.map(layout => ({ category, layout })))
  assert.equal(templates.filter(item => item.layout).length, layouts.length)
  assert.equal(new Set(templates.map(item => item.href)).size, templates.length)
  for (const { category, layout } of layouts) {
    const item = templates.find(value => value.id === `template-layout-${category.key}-${layout.value}`)
    assert.equal(item.href, `/templates/${category.key}/${layout.value}`)
    assert.equal(item.templateGroup, category.key)
    assert.equal(item.preview, `/previews/${item.id}.png`)
    assert.ok(!experiments.includes(item))
  }
  const groups = templateTree()
  assert.equal(groups.flatMap(group => group.children).length, templates.length)
  assert.ok(templates.every(item => templateGroups.some(group => group.key === item.templateGroup)))
  assert.ok(!experimentTree().some(group => group.id === 'category-templates'))
})

test('old template links redirect to the corresponding template or category', () => {
  for (const category of templateCategories) assert.equal(experimentRedirects[`/experiments/${category.id}`], `/templates/category/${category.key}`)
  for (const item of templates.filter(item => !item.layout)) assert.equal(experimentRedirects[`/experiments/${item.id}`], item.href)
})

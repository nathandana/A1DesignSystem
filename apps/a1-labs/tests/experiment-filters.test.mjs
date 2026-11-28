import test from 'node:test'
import assert from 'node:assert/strict'
import { experiments, templates, listedEntries, experimentCategories, experimentTypes } from '../src/experiments.js'
import { filterExperiments, readExperimentFilters } from '../src/experiment-filters.js'

test('every experiment has a valid category and unique, governed type tags', () => {
  const categories = new Set(experimentCategories.map(item => item.id))
  const types = new Set(experimentTypes.map(item => item.id))
  for (const item of experiments) {
    assert.ok(categories.has(item.category), item.id)
    assert.ok(item.types.length > 0, item.id)
    assert.equal(new Set(item.types).size, item.types.length)
    assert.ok(item.types.every(type => types.has(type)), item.id)
  }
  for (const type of types) assert.ok(experiments.some(item => item.types.includes(type)), type)
})
test('sorting uses release chronology and names without mutating the registry', () => {
  const before = [...experiments]
  const oldest = filterExperiments(experiments, { sort: 'oldest' })
  assert.equal(oldest[0].id, 'ai-image-generation')
  assert.deepEqual(filterExperiments(experiments), [...oldest].reverse())
  const ascending = filterExperiments(experiments, { sort: 'az' })
  assert.deepEqual(filterExperiments(experiments, { sort: 'za' }).map(item => item.title), ascending.map(item => item.title).reverse())
  assert.deepEqual(experiments, before)
  for (const item of experiments) assert.match(item.addedIn, /^\d+\.\d+\.\d+$/)
  assert.ok(filterExperiments(experiments, { query: 'design tool' }).some(item => item.id === 'token-visualizer'))
})
test('URL state retains search and sort while retiring category/type filters', () => {
  assert.deepEqual(readExperimentFilters('?category=forms&type=form-pattern&q=date+of+birth&sort=az'), { query: 'date of birth', sort: 'az' })
  assert.deepEqual(readExperimentFilters('?sort=unknown'), { query: '', sort: 'newest' })
})

test('all experiments carry unique search aliases and gallery/tree share matching', async () => {
  const { experimentTree } = await import('../src/experiments.js')
  for (const item of experiments) {
    assert.ok(item.tags?.length > 0, `${item.id} needs search tags`)
    assert.ok(item.tags.every(tag => typeof tag === 'string' && tag.trim()), item.id)
    assert.equal(new Set(item.tags.map(tag => tag.toLowerCase())).size, item.tags.length, item.id)
  }
  for (const query of ['Drag', ' DOB ', 'magnetic spring', 'modal', 'micro interaction']) {
    const gallery = filterExperiments(experiments, { query }).map(item => item.id).sort()
    const tree = experimentTree(query).flatMap(group => group.children.map(item => item.id)).sort()
    assert.deepEqual(tree, gallery, query)
    assert.ok(gallery.length, query)
  }
  assert.ok(filterExperiments(experiments, { query: ' DRAG ', category: 'interaction' }).some(item => item.id === 'reordering'))
})

test('experiment navigation excludes templates and stays alphabetically sorted', async () => {
  const { experimentTree } = await import('../src/experiments.js')
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
  const sorted = labels => [...labels].sort(collator.compare)
  const tree = experimentTree()
  assert.ok(!tree.some(group => group.id === 'category-templates'))
  assert.deepEqual(tree.map(group => group.label), sorted(tree.map(group => group.label)))
  for (const group of tree) {
    const labels = group.children.map(item => item.label)
    assert.deepEqual(labels, sorted(labels), group.label)
  }
})

test('hidden experiments stay reachable but are left out of the gallery, sidebar and search', async () => {
  const { allExperiments, experimentTree } = await import('../src/experiments.js')
  const hidden = allExperiments.filter(item => item.hidden)
  assert.ok(hidden.some(item => item.id === 'fenex'))
  for (const item of hidden) {
    assert.ok(!experiments.includes(item), item.id)
    assert.ok(!experimentTree(item.title).some(group => group.children.some(child => child.id === item.id)), item.id)
    assert.ok(!filterExperiments(experiments, { query: item.title }).includes(item), item.id)
  }
  assert.equal(experiments.length + templates.length, allExperiments.length - hidden.length)
  assert.equal(listedEntries.length, experiments.length + templates.length)
})

test('billboards have their own category and four focused pattern experiments', async () => {
  const { experimentRedirects, experimentTree } = await import('../src/experiments.js')
  const expected = ['billboard-split', 'billboard-background', 'billboard-editorial', 'billboard-features', 'billboard-actions', 'flip-billboard']
  const section = experimentTree().find(group => group.id === 'category-billboards')
  assert.ok(section)
  assert.deepEqual(section.children.map(item => item.id).sort(), [...expected].sort())
  assert.equal(experimentRedirects['/experiments/banner-patterns'], '/experiments/billboard-split')
  for (const id of expected) assert.equal(experiments.find(item => item.id === id)?.category, 'billboards')
})

test('templates have their own category and thirty-three page examples', async () => {
  const { templateTree, experimentRedirects } = await import('../src/experiments.js')
  const sections = templateTree()
  assert.ok(sections.length > 0)
  const { catalogTemplates } = await import('../src/templates/catalogTemplates.js')
  const existing = ['template-navigation-workspace', 'template-dayline', 'template-avery-chen', 'template-fieldwork-studio', 'template-gatherworks', 'template-haven-house', 'template-juniper-table', 'template-kindred', 'template-motion-yard', 'template-relay', 'template-showcase', 'template-still-earth', 'template-store-overview']
  assert.deepEqual(sections.flatMap(section => section.children).filter(item => item.id.startsWith('template-') && !item.id.startsWith('template-layout-')).map(item => item.id).sort(), [...existing, ...catalogTemplates.map(item => `template-${item.slug}`)].sort())
  for (const [oldName, newName] of Object.entries({ launch: 'relay', agency: 'fieldwork-studio', dashboard: 'store-overview', folio: 'avery-chen', market: 'still-earth' })) {
    assert.equal(experimentRedirects[`/experiments/template-${oldName}`], `/templates/${newName}`)
  }
})

test('template titles stay unnumbered while historical metadata remains stable', async () => {
  const { experimentDisplayTitle, templateTree, templateNumberLabel } = await import('../src/experiments.js')
  const numbered = templates.filter(item => item.templateNumber != null)
  assert.deepEqual(numbered.map(item => item.templateNumber).sort((a, b) => a - b), Array.from({ length: 33 }, (_, index) => index + 1))
  const relay = numbered.find(item => item.id === 'template-relay')
  assert.equal(templateNumberLabel(relay), '01')
  assert.equal(experimentDisplayTitle(relay), 'Relay')
  assert.deepEqual(templateTree('relay').flatMap(group => group.children.map(item => item.id)), [relay.id])
  assert.deepEqual(filterExperiments(numbered, { sort: 'az' }).map(item => item.title), numbered.map(item => item.title).sort((a, b) => new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare(a, b)))
})

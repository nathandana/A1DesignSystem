import test from 'node:test'
import assert from 'node:assert/strict'
import { experimentMenu, templateMenu } from '../src/experiment-menu.js'
import { allExperiments, experiments, templates } from '../src/experiments.js'

test('header menu includes every visible experiment once in the sidebar categories', () => {
  const menu = experimentMenu('', '/experiments/mobile-tables')
  const groups = menu.items.filter(item => item.items)
  const links = groups.flatMap(group => group.items.filter(item => !item.id.endsWith('-overview')))
  assert.deepEqual(links.map(item => item.id).sort(), experiments.map(item => item.id).sort())
  assert.equal(new Set(links.map(item => item.id)).size, links.length)
  assert.equal(links.filter(item => item.active).length, 1)
  assert.equal(groups.filter(item => item.active).length, 1)
  for (const hidden of allExperiments.filter(item => item.hidden)) assert.ok(!links.some(item => item.id === hidden.id))
  assert.equal(menu.items[0].href, '/')
})
test('search uses tags, returns direct links and keeps gallery access for empty results', () => {
  const drag = experimentMenu('drag')
  assert.ok(drag.matches.some(item => item.id === 'reordering'))
  assert.ok(drag.items.filter(item => item.href).every(item => !item.items))
  const empty = experimentMenu('zznothingmatcheszz')
  assert.deepEqual(empty.matches, [])
  assert.equal(empty.items.length, 1)
  assert.equal(empty.items[0].href, '/')
})

test('templates have their own menu and stay out of experiment browsing and search', () => {
  const template = templates.find(item => item.id === 'page-layouts')
  assert.ok(template)
  assert.ok(!experiments.includes(template))
  assert.equal(experimentMenu('single column').matches.length, 0)
  assert.ok(!experimentMenu().matches.some(item => item.id === template.id))
  const menu = templateMenu(template.href)
  assert.equal(menu[0].href, '/templates')
  assert.equal(menu.find(item => item.active)?.id, 'template-group-application')
  assert.ok(menu.flatMap(item => item.items ?? []).some(item => item.id === 'page-layouts' && item.active))
  assert.deepEqual(menu.slice(2).flatMap(item => item.items.map(child => child.id)).sort(), templates.map(item => item.id).sort())
})

test('sitewide search retains templates and their gallery', async () => {
  const { labsSearchEntries } = await import('../src/labs-search.js')
  assert.equal(labsSearchEntries.find(item => item.id === 'page-layouts').category, 'Application & data')
  assert.equal(labsSearchEntries.find(item => item.id === 'page-templates').href, '/templates')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import labels from '../../../system/labels/documentation-navigation.json' with { type: 'json' }

test('documentation navigation labels have descriptions and supported translations', () => {
  for (const [key, item] of Object.entries(labels.label.documentationNavigation)) {
    assert.ok(item.$value && item.$description, key)
    for (const locale of ['es', 'fr', 'de', 'pt', 'ja', 'zh', 'ar']) assert.ok(item.locale[locale], `${key}: ${locale}`)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import labels from '../../../system/labels/template-variations.json' with { type: 'json' }

test('section variation labels describe every supported locale', () => {
  for (const [key, value] of Object.entries(labels.label.templateVariations)) {
    assert.ok(value.$value && value.$description, key)
    for (const locale of ['es', 'fr', 'de', 'pt', 'ja', 'zh', 'ar']) assert.ok(value.locale?.[locale], `${key}: ${locale}`)
  }
})
